"""Fase R11 «Mitos y realidades»: lo que dice la OCDE sobre la brecha entre gasto en pensiones y cotizaciones.

Lee data-raw/oecd/OECD-Economic-Survey-Spain-2025-abc5c435-en.pdf (OCDE, OECD Economic Surveys: Spain 2025, vol. 2025/22; solo
lectura) y escribe data/internacional/ocde-estudio-espana-2025-pensiones.json con las citas literales del documento, su página
del PDF y las tres cifras que da el texto. Las citas se comprueban en el texto: si no están, el script se detiene.
Uso: python3 -I scripts/etl/r11_ocde.py
"""
import hashlib
import json
import os
import re
import subprocess
import sys

sys.path.insert(0, os.path.dirname(__file__))
from comun import REPO  # noqa: E402

PDF = f'{REPO}/data-raw/oecd/OECD-Economic-Survey-Spain-2025-abc5c435-en.pdf'
# Fecha en que se aportó el fichero (data-raw/LEEME-sesion-descargas-2026-11-30.txt).
FECHA = '2026-11-30'
FUENTE = {'title': 'OECD Economic Surveys: Spain 2025 (OECD Publishing, París, vol. 2025/22)', 'publisher': 'OCDE (Organización para la Cooperación y el Desarrollo Económicos)',
          'url': 'https://doi.org/10.1787/abc5c435-en'}


def norm(s):
    return re.sub(r'\s+', ' ', s).strip()


t = subprocess.run(['pdftotext', '-layout', PDF, '-'], check=True, capture_output=True, text=True).stdout
PAGS = [norm(p) for p in t.split('\f')]
SHA = hashlib.sha256(open(PDF, 'rb').read()).hexdigest()
NOTA = f'Fichero data-raw/oecd/OECD-Economic-Survey-Spain-2025-abc5c435-en.pdf aportado el {FECHA} (SHA-256: {SHA}). Texto de la fuente en inglés; la OCDE cita a la AIReF y al FMI.'


def pagina(cita, desde=1):
    for i, p in enumerate(PAGS, 1):
        if i >= desde and norm(cita) in p:
            return i
    raise SystemExit(f'Cita no encontrada: {cita[:90]}…')


def dato(id_, valor, unidad, periodo, cita, ubicacion, notas, desde=1):
    return {'id': id_, 'value': valor, 'unit': unidad, 'period': periodo, 'source': FUENTE, 'fetchedAt': FECHA, 'confidence': 'alta', 'quote': cita,
            'location': f'{ubicacion}, página {pagina(cita, desde)} del PDF', 'notes': f'{notas} {NOTA}'}


C_BRECHA = ('Despite high rates of contributions, the gap between pension spending and social security contributions will widen in the coming two decades '
            'without further reforms (AIReF, 2025[24]) (IMF, 2025[11]).')
C_COBERTURA = ('Spain now covers 70% of annual pension outlays with contribution revenues; the remainder is largely met by transfers from the Treasury, '
               'which surged from EU 15.6 billion in 2019 to EUR 41.6 billion in 2024 (about 3% of GDP).')
C_FIGURA = 'Ageing costs will increase with pension expenditure growing faster than social security contributions'
C_PANEL = 'B. Expected pension expenditure and financing'
C_RIESGO = ('Without further reforms and if pension deficits continue to be met by general revenues, maintaining pension benefits will come at the expense of '
            'other priorities, crowding out other priority spending.')


def main():
    for c in (C_BRECHA, C_COBERTURA, C_FIGURA, C_PANEL, C_RIESGO):
        pagina(c)
    cap = 'Capítulo 1, apartado sobre sostenibilidad fiscal'
    data = [
        dato('brecha-gasto-cotizaciones', 'Según la OCDE, la brecha entre el gasto en pensiones y las cotizaciones sociales se ampliará en las dos próximas décadas sin nuevas reformas.',
             'texto', '2025', C_BRECHA, cap, 'La OCDE cita a la AIReF (2025) y al FMI (2025).'),
        dato('cobertura-con-cotizaciones', 70, '% de los pagos anuales por pensiones cubierto con ingresos por cotizaciones', '2025', C_COBERTURA, cap,
             'Cifra de la OCDE; «now» no lleva fecha en el texto, por lo que se fecha en el año del estudio.'),
        dato('transferencias-tesoro-2019', 15.6, 'miles de millones de euros', '2019', C_COBERTURA, cap,
             'Cifra de la OCDE. El texto dice «EU 15.6 billion», que se lee como euros por el contexto de la frase.'),
        dato('transferencias-tesoro-2024', 41.6, 'miles de millones de euros', '2024', C_COBERTURA, cap, 'Cifra de la OCDE: unos tres puntos del PIB según el propio texto.'),
        dato('figura-financiacion-pensiones', 'La OCDE muestra con la figura 1.17, panel B, el gasto esperado en pensiones y su financiación (cotizaciones, transferencias y transferencias implícitas), con datos de la AIReF.',
             'texto', '2025', C_FIGURA, 'Figura 1.17, panel B', 'Se cita la figura (el índice de figuras del documento queda en las primeras páginas); esta web no reproduce sus valores.', desde=20),
        dato('advertencia-prioridades', 'La OCDE advierte de que, si los déficits de pensiones se siguen cubriendo con ingresos generales, mantener las prestaciones se hará a costa de otras prioridades.',
             'texto', '2025', C_RIESGO, 'Capítulo 1, apartado sobre sostenibilidad fiscal', 'Lectura de la OCDE, no una cifra.'),
    ]
    out = {'tipo': 'datos', 'id': 'ocde-estudio-espana-2025-pensiones',
           'title': 'OCDE, Estudio Económico de España 2025: brecha entre gasto en pensiones y cotizaciones',
           'description': 'Lo que dice el Estudio Económico de España 2025 de la OCDE (vol. 2025/22) sobre la brecha entre el gasto en pensiones y las cotizaciones sociales y sobre las transferencias del Tesoro, '
                          'con la cita literal y la página del PDF. La OCDE cita a la AIReF y al FMI.',
           'data': data}
    with open(f'{REPO}/data/internacional/ocde-estudio-espana-2025-pensiones.json', 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, indent=2)
        f.write('\n')
    print('escrito internacional/ocde-estudio-espana-2025-pensiones', len(data), 'datos')


if __name__ == '__main__':
    main()
