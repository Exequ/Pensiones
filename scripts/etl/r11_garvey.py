"""Fase R11 «Mitos y realidades»: relación cotizantes/pensionistas e indicador de solvencia (Garvey et al.).

Escribe data/sistema/garvey-balance-actuarial.json con lo que dice, y solo lo que dice, el documento de trabajo ICAE n.º 2105
(marzo de 2021) de Garvey, Pérez-Salamero González, Ventura-Marco y Vidal-Meliá sobre el balance actuarial del sistema español:
las citas literales (con su página) y los valores de la tabla 7 (relación cotizantes/pensionistas e indicador de solvencia, 2017 y
2018). El artículo publicado (Public Money & Management 43(8), 783-792, DOI 10.1080/09540962.2022.2144362) no se pudo leer: el
editor devuelve 403 (se anota en docs/PENDIENTE_DATOS.md). Confianza «media»: es una fuente académica, atribuida.

El PDF se guarda en R11_CACHE (data-raw no se modifica). `MODO=local` solo lee la caché. Las citas se comprueban en el texto del
documento: si no están, el script se detiene. Uso: R11_CACHE=/ruta python3 -I scripts/etl/r11_garvey.py
"""
import hashlib
import json
import os
import re
import subprocess
import sys

sys.path.insert(0, os.path.dirname(__file__))
from comun import REPO  # noqa: E402

CACHE = os.environ.get('R11_CACHE', os.path.expanduser('~/.cache/pensiones-r11'))
MODO = os.environ.get('MODO', 'descargar')
FECHA = os.environ.get('FECHA_R11', '2026-12-02')
URL_PDF = 'https://docta.ucm.es/bitstreams/a4f92ad2-a4ed-4fb3-b1d0-37e7d7db2ff3/download'
FICHERO = 'icae-wp-2105-garvey-et-al.pdf'
FUENTE = {
    'title': ('Garvey, A. M.; Pérez-Salamero González, J. M.; Ventura-Marco, M.; Vidal-Meliá, C.: «From “Table 29” to the actuarial balance sheet: '
              'is it really that big a leap?», documento de trabajo del ICAE n.º 2105 (marzo de 2021)'),
    'publisher': 'Instituto Complutense de Análisis Económico (ICAE), Universidad Complutense de Madrid',
    'url': 'https://docta.ucm.es/entities/publication/e14015d6-dcbb-42c6-8608-b1de3fe3dfaf',
}


def ruta():
    return os.path.join(CACHE, FICHERO)


def asegura():
    r = ruta()
    if not os.path.exists(r):
        if MODO == 'local':
            raise SystemExit(f'Falta {r} (MODO=local)')
        os.makedirs(CACHE, exist_ok=True)
        subprocess.run(['curl', '-sS', '-L', '--max-time', '180', '-o', r, URL_PDF], check=True)
    return r


def norm(s):
    return re.sub(r'\s+', ' ', s).strip()


def paginas():
    t = subprocess.run(['pdftotext', '-layout', asegura(), '-'], check=True, capture_output=True, text=True).stdout
    return [norm(p) for p in t.split('\f')]


PAGS = paginas()


def pagina(cita):
    for i, p in enumerate(PAGS, 1):
        if norm(cita) in p:
            return i
    raise SystemExit(f'Cita no encontrada: {cita[:90]}…')


def sha256():
    with open(ruta(), 'rb') as f:
        return hashlib.sha256(f.read()).hexdigest()


NOTA = (f'Descargado en la sesión el {FECHA} de {URL_PDF} (SHA-256 del fichero leído: {sha256()}). Texto de la fuente en inglés. Es un documento de '
        'trabajo; el artículo publicado de los mismos autores (Public Money & Management, 2023) no se ha podido leer.')


def dato(id_, valor, unidad, periodo, cita, ubicacion, notas):
    return {'id': id_, 'value': valor, 'unit': unidad, 'period': periodo, 'source': FUENTE, 'fetchedAt': FECHA, 'confidence': 'media',
            'quote': cita, 'location': ubicacion, 'notes': f'{notas} {NOTA}'}


def con_pagina(cita, donde):
    return f'{donde}, página {pagina(cita)} del PDF'


C_RATIO = ('One thing we see that seems counterintuitive is that the solvency index worsens despite the fact that the ratio of contributors to '
           'pensioners improves over the period (Row 4 in Tables 7 and A2). This goes against the widely held belief that when this ratio '
           'improves, the system’s financial health improves due to the increase in its income and liquidity.')
C_EXPLICACION = ('This would be true if the system were actuarially balanced, i.e. if there were an equilibrium between the contributions that an '
                 'individual is expected to make over the course of their working life and the benefits they will receive. The Spanish system '
                 'suffers from a structural actuarial imbalance insofar as the relation between expected contributions and expected benefits '
                 '“yields” too high an implicit internal rate of return (IRR) for the contributor.')
C_RESUMEN = ('According to our best estimate assumptions, it can be said that the Spanish pension system is partially insolvent because only part '
             'of the pension entitlements is backed up by assets, and that the system\'s sustainability has markedly deteriorated over the '
             'period 2015-2018.')
C_DESCUENTO = ('the rate of average annual GDP growth for the 27 years immediately prior to the date the ABS was compiled is used as the discount rate.')
C_INDICADOR = 'The system’s solvency indicator is the ratio between its assets and liabilities'
C_SOLVENTE = 'system is said to be solvent at the valuation date when the ratio between its assets and liabilities is equal to or greater than 1.'
C_TABLA = 'Table 7: ABS and IS indicators for 2017 and 2018'


def main():
    t = ' '.join(PAGS)
    for c in (C_RATIO, C_EXPLICACION, C_RESUMEN, C_DESCUENTO, C_INDICADOR, C_SOLVENTE, C_TABLA):
        if norm(c) not in t:
            raise SystemExit(f'Cita no encontrada: {c[:90]}…')
    # Valores de la tabla 7 (filas 4 y 6), comprobados en el texto de la tabla.
    tabla = re.search(r'Table 7: ABS and IS indicators for 2017 and 2018.*?Source: Own elaboration', t)
    if not tabla or not all(v in tabla.group(0) for v in ('2.15 2.11', '0.7757 0.7839')):
        raise SystemExit('No se reconocen las filas 4 y 6 de la tabla 7')
    pt = pagina(C_TABLA)
    donde_tabla = f'Tabla 7, filas 4 y 6, página {pt} del PDF'
    notas_tabla = 'Valor que da la tabla; los autores lo calculan con sus hipótesis de mejor estimación.'
    data = [
        dato('relacion-contrasintuitiva', 'Los autores señalan que el indicador de solvencia empeora aunque mejora la relación entre cotizantes y pensionistas.',
             'texto', '2018', C_RATIO, con_pagina(C_RATIO, 'Apartado de resultados del caso de España'), 'Resultado de los autores para el periodo de la tabla 7.'),
        dato('explicacion-desequilibrio', 'Los autores lo atribuyen a un desequilibrio actuarial estructural del sistema.', 'texto', '2018', C_EXPLICACION,
             con_pagina(C_EXPLICACION, 'Apartado de resultados del caso de España'), 'Explicación de los autores, no un dato.'),
        dato('periodo-y-supuestos', 'Resultados con las hipótesis de mejor estimación de los autores, para el periodo que indican.', 'texto', '2018', C_RESUMEN,
             'Resumen (abstract), primera página del PDF', 'La hipótesis de descuento se cita en el dato «tipo-de-descuento».'),
        dato('tipo-de-descuento', 'Tipo de descuento de la valoración: el crecimiento medio anual del PIB de los años previos a la fecha de valoración.', 'texto', '2018',
             C_DESCUENTO, con_pagina(C_DESCUENTO, 'Apartado de resultados del caso de España'), 'Hipótesis de los autores.'),
        dato('definicion-indicador-solvencia', 'El indicador de solvencia es el cociente entre los activos y los pasivos del sistema.', 'texto', '2018',
             C_INDICADOR, con_pagina(C_INDICADOR, 'Apartado de metodología'), 'Definición de los autores.'),
        dato('criterio-solvencia', 'Un sistema es solvente en la fecha de valoración si ese cociente es igual o mayor que uno.', 'texto', '2018', C_SOLVENTE,
             con_pagina(C_SOLVENTE, 'Apartado de metodología'), 'Definición de los autores.'),
        dato('ratio-cotizantes-pensionistas-2017', 2.11, 'cotizantes por pensionista', '2017', C_TABLA, donde_tabla, notas_tabla),
        dato('ratio-cotizantes-pensionistas-2018', 2.15, 'cotizantes por pensionista', '2018', C_TABLA, donde_tabla, notas_tabla),
        dato('indicador-solvencia-2017', 0.7839, 'cociente activos/pasivos (0 a 1)', '2017', C_TABLA, donde_tabla, notas_tabla),
        dato('indicador-solvencia-2018', 0.7757, 'cociente activos/pasivos (0 a 1)', '2018', C_TABLA, donde_tabla, notas_tabla),
    ]
    out = {'tipo': 'datos', 'id': 'garvey-balance-actuarial',
           'title': 'Balance actuarial del sistema español: relación cotizantes/pensionistas e indicador de solvencia (Garvey et al., documento de trabajo de 2021)',
           'description': 'Lo que dice el documento de trabajo de Garvey, Pérez-Salamero González, Ventura-Marco y Vidal-Meliá sobre el comportamiento del indicador de solvencia del sistema '
                          'español de pensiones frente a la relación entre cotizantes y pensionistas, con sus hipótesis y los valores de su tabla 7. Fuente académica atribuida a los autores.',
           'data': data}
    with open(f'{REPO}/data/sistema/garvey-balance-actuarial.json', 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, indent=2)
        f.write('\n')
    print('escrito sistema/garvey-balance-actuarial', len(data), 'datos')


if __name__ == '__main__':
    main()
