"""Fases R11 y MT2 «Mitos y realidades»: cotizantes por pensionista e indicador de solvencia (Garvey et al.).

Escribe data/sistema/garvey-balance-actuarial.json. La referencia principal es el artículo publicado (Public Money & Management 43(8),
783-792, DOI 10.1080/09540962.2022.2144362); de él solo se ha podido leer el resumen, en IDEAS/RePEc (data-raw/mt2/ideas-garvey-2023.html):
el editor devuelve 403 (se anota en docs/PENDIENTE_DATOS.md). Los valores salen del documento de trabajo ICAE n.º 2105 (marzo de 2021) de
los mismos autores (data-raw/mt2/icae-wp-2105-garvey-et-al.pdf): tablas 7 y A2 (2014, 2015, 2017 y 2018), tabla 8 (sensibilidad), tipo de
descuento y crecimiento de activos y pasivos. Confianza «media»: es una fuente académica, atribuida.

Las citas y las filas de las tablas se comprueban en el texto: si no están, el script se detiene. Necesita pdftotext.
Uso: python3 -I scripts/etl/r11_garvey.py
"""
import hashlib
import html
import json
import os
import re
import subprocess
import sys

sys.path.insert(0, os.path.dirname(__file__))
from comun import REPO  # noqa: E402

RAW = f'{REPO}/data-raw/mt2'
SALIDA = os.environ.get('SALIDA_MT2', f'{REPO}/data')
FECHA = '2026-12-23'
URL_PDF = 'https://docta.ucm.es/bitstreams/a4f92ad2-a4ed-4fb3-b1d0-37e7d7db2ff3/download'
FICHERO = 'icae-wp-2105-garvey-et-al.pdf'
FUENTE = {
    'title': ('Garvey, A. M.; Pérez-Salamero González, J. M.; Ventura-Marco, M.; Vidal-Meliá, C.: «From “Table 29” to the actuarial balance sheet: '
              'is it really that big a leap?», documento de trabajo del ICAE n.º 2105 (marzo de 2021)'),
    'publisher': 'Instituto Complutense de Análisis Económico (ICAE), Universidad Complutense de Madrid',
    'url': 'https://docta.ucm.es/entities/publication/e14015d6-dcbb-42c6-8608-b1de3fe3dfaf',
}


ARTICULO = {
    'title': ('Garvey, A. M.; Pérez-Salamero González, J. M.; Ventura-Marco, M.; Vidal-Meliá, C. (2023): «Transforming the supplementary table on pension liabilities '
              '(Table 29) into an actuarial balance sheet», Public Money & Management 43(8), 783-792'),
    'publisher': 'Public Money & Management (Taylor & Francis)',
    'url': 'https://doi.org/10.1080/09540962.2022.2144362',
}


def norm(s):
    return re.sub(r'\s+', ' ', s).strip()


def paginas():
    t = subprocess.run(['pdftotext', '-layout', f'{RAW}/{FICHERO}', '-'], check=True, capture_output=True, text=True).stdout
    return [norm(p) for p in t.split('\f')]


PAGS = paginas()


def pagina(cita):
    for i, p in enumerate(PAGS, 1):
        if norm(cita) in p:
            return i
    raise SystemExit(f'Cita no encontrada: {cita[:90]}…')


def sha256(fichero):
    with open(f'{RAW}/{fichero}', 'rb') as f:
        return hashlib.sha256(f.read()).hexdigest()


NOTA = (f'Leído en data-raw/mt2/{FICHERO} (SHA-256 {sha256(FICHERO)}), descargado de {URL_PDF}. Es un documento de trabajo; del artículo publicado '
        'por los mismos autores solo se ha podido leer el resumen.')


def dato(id_, valor, unidad, periodo, cita, ubicacion, notas):
    return {'id': id_, 'value': valor, 'unit': unidad, 'period': periodo, 'source': FUENTE, 'fetchedAt': FECHA, 'confidence': 'media',
            'quote': cita, 'location': ubicacion, 'notes': f'{notas} {NOTA}'}


def con_pagina(cita, donde):
    return f'{donde}, página {pagina(cita)} del PDF'


C_RESUMEN = ('According to our best estimate assumptions, it can be said that the Spanish pension system is partially insolvent because only part '
             'of the pension entitlements is backed up by assets, and that the system\'s sustainability has markedly deteriorated over the '
             'period 2015-2018.')
C_DESCUENTO = ('the rate of average annual GDP growth for the 27 years immediately prior to the date the ABS was compiled is used as the discount rate.')
C_INDICADOR = 'The system’s solvency indicator is the ratio between its assets and liabilities'
C_SOLVENTE = 'system is said to be solvent at the valuation date when the ratio between its assets and liabilities is equal to or greater than 1.'
C_CRECIMIENTO = ('For the period under analysis the liabilities grew at a higher annual cumulative rate (6.47%) than the assets (2.41%).')
C_REAL = ('The real discount rate used to calculate pension liabilities in 2018 was 2.10%, which corresponds to the annual real average growth of GDP for the last 27 '
          'years (1992-2018).')
C_NOMINAL = '(4.14% and 4.15% for 2018 and 2017 respectively)'
C_LAMBDA = ('what would happen to the primary solvency indicator at the end of 2018 if there were a change in both the relative value of pensions in payment')
C_ARTICULO = ('In this timely article, the authors present a methodology to easily transform Table 29 into an actuarial balance sheet (ABS) and compile its associated income '
              'statement (IS). The ABS can be used to assess the solvency of pension schemes, whereas Table 29 cannot.')
T7 = 'Table 7: ABS and IS indicators for 2017 and 2018'
TA2 = 'Table A2: ABS and IS indicators for 2015 and 2014'
T8 = 'Table 8: Sensitivity analysis for the primary solvency indicator at the end of 2018'
# Cada tabla da primero el año más reciente.
TABLAS = ((T7, 'Tabla 7', ('2018', '2017'), ('2.15', '2.11'), ('0.7757', '0.7839')), (TA2, 'Tabla A2', ('2015', '2014'), ('2.02', '1.98'), ('0.8605', '0.9062')))
# Tabla 8, fila del tipo de descuento de los autores (4,14 %): indicador según la revalorización anual de las pensiones en curso.
SENSIBILIDAD = (('0.25', '0.8895'), ('0.5', '0.8480'), ('1', '0.7757'), ('2', '0.6628'))


def main():
    t = ' '.join(PAGS)
    for c in (C_RESUMEN, C_DESCUENTO, C_INDICADOR, C_SOLVENTE, C_CRECIMIENTO, C_REAL, C_NOMINAL, C_LAMBDA):
        pagina(c)
    with open(f'{RAW}/ideas-garvey-2023.html', encoding='utf-8') as f:
        ficha = norm(html.unescape(re.sub(r'<[^>]+>', ' ', f.read())))
    if C_ARTICULO not in ficha:
        raise SystemExit('El resumen del artículo no está en la ficha de IDEAS')
    notas_tabla = 'Valor que da la tabla; los autores lo calculan con sus hipótesis de mejor estimación.'
    ratios, solvencia = [], []
    for titulo, nombre, anios, r, i in TABLAS:
        tabla = re.search(re.escape(titulo) + r'.*?Source: Own elaboration', t)
        if not tabla or ' '.join(r) not in tabla.group(0) or ' '.join(i) not in tabla.group(0):
            raise SystemExit(f'No se reconocen las filas 4 y 6 de la {nombre}')
        donde = f'{nombre}, filas 4 y 6, página {pagina(titulo)} del PDF'
        for a, x, y in zip(anios, r, i):
            ratios.append(dato(f'ratio-cotizantes-pensionistas-{a}', float(x), 'cotizantes por pensionista', a, titulo, donde, notas_tabla))
            solvencia.append(dato(f'indicador-solvencia-{a}', float(y), 'cociente activos/pasivos (0 a 1)', a, titulo, donde, notas_tabla))
    tabla8 = re.search(re.escape(T8) + r'.*?Source: Own elaboration', t)
    if not tabla8 or ' '.join(x for x, _ in SENSIBILIDAD) not in tabla8.group(0) or '4.14 ' + ' '.join(y for _, y in SENSIBILIDAD) not in tabla8.group(0):
        raise SystemExit('No se reconoce la fila del 4,14 % de la tabla 8')
    donde8 = f'Tabla 8, fila del 4,14 %, página {pagina(T8)} del PDF'
    data = [
        {'id': 'articulo-2023', 'value': 'Los autores transforman la tabla 29 de la contabilidad nacional en un balance actuarial que permite medir la solvencia de un sistema de pensiones.',
         'unit': 'texto', 'period': '2023', 'source': ARTICULO, 'fetchedAt': FECHA, 'confidence': 'media', 'quote': C_ARTICULO, 'location': 'Resumen (abstract) del artículo',
         'notes': f'Artículo de referencia. Solo se ha leído su resumen, en https://ideas.repec.org/a/taf/pubmmg/v43y2023i8p783-792.html (data-raw/mt2/ideas-garvey-2023.html, SHA-256 '
                  f'{sha256("ideas-garvey-2023.html")}).'},
        dato('periodo-y-supuestos', 'Resultados con las hipótesis de mejor estimación de los autores, para el periodo que indican.', 'texto', '2018', C_RESUMEN,
             'Resumen (abstract), primera página del PDF', 'La hipótesis de descuento se cita en el dato «tipo-de-descuento».'),
        dato('tipo-de-descuento', 'Tipo de descuento de la valoración: el crecimiento medio anual del PIB de los años previos a la fecha de valoración.', 'texto', '2018',
             C_DESCUENTO, con_pagina(C_DESCUENTO, 'Apartado de resultados del caso de España'), 'Hipótesis de los autores.'),
        dato('descuento-nominal-2018', 4.14, '% anual', '2018', C_NOMINAL, con_pagina(C_NOMINAL, 'Apartado de resultados del caso de España'), 'Tipo de descuento nominal de la valoración de 2018.'),
        dato('descuento-real-2018', 2.1, '% anual', '2018', C_REAL, con_pagina(C_REAL, 'Apartado de resultados del caso de España'), 'Tipo de descuento real de la valoración de 2018.'),
        dato('crecimiento-compromisos', 6.47, '% anual', '2018', C_CRECIMIENTO, con_pagina(C_CRECIMIENTO, 'Apartado de resultados del caso de España'), 'Pasivos del balance actuarial, crecimiento medio anual del periodo que analizan los autores (balances de 2014 a 2018).'),
        dato('crecimiento-activos', 2.41, '% anual', '2018', C_CRECIMIENTO, con_pagina(C_CRECIMIENTO, 'Apartado de resultados del caso de España'), 'Activos del balance actuarial, crecimiento medio anual del periodo que analizan los autores (balances de 2014 a 2018).'),
        dato('definicion-indicador-solvencia', 'El indicador de solvencia es el cociente entre los activos y los pasivos del sistema.', 'texto', '2018',
             C_INDICADOR, con_pagina(C_INDICADOR, 'Apartado de metodología'), 'Definición de los autores.'),
        dato('criterio-solvencia', 'Un sistema es solvente en la fecha de valoración si ese cociente es igual o mayor que uno.', 'texto', '2018', C_SOLVENTE,
             con_pagina(C_SOLVENTE, 'Apartado de metodología'), 'Definición de los autores.'),
        *sorted(ratios, key=lambda d: d['period']),
        *sorted(solvencia, key=lambda d: d['period']),
        *(dato(f'solvencia-2018-revalorizacion-{x.replace(".", "-")}', float(y), 'cociente activos/pasivos (0 a 1)', '2018', C_LAMBDA, donde8,
               f'Indicador de solvencia de 2018 si las pensiones en curso cambian un {x.replace(".", ",")} % al año, con el mismo tipo de descuento. La hipótesis de mejor estimación es el 1 %.')
          for x, y in SENSIBILIDAD),
    ]
    out = {'tipo': 'datos', 'id': 'garvey-balance-actuarial',
           'title': 'Balance actuarial del sistema español: cotizantes por pensionista e indicador de solvencia (Garvey et al.)',
           'description': 'Resultados de Garvey, Pérez-Salamero González, Ventura-Marco y Vidal-Meliá sobre el balance actuarial del sistema español de pensiones: cotizantes por pensionista e '
                          'indicador de solvencia de 2014, 2015, 2017 y 2018, tipo de descuento, crecimiento de activos y pasivos y sensibilidad a la revalorización. El artículo publicado es de '
                          '2023; los valores salen de su documento de trabajo de 2021. Fuente académica atribuida a los autores.',
           'data': data}
    destino = f'{SALIDA}/sistema/garvey-balance-actuarial.json'
    os.makedirs(os.path.dirname(destino), exist_ok=True)
    with open(destino, 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, indent=2)
        f.write('\n')


if __name__ == '__main__':
    main()
