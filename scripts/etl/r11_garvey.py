"""Fases R11, MT2 y MT3 «Mitos y realidades»: cotizantes por pensionista e indicador de solvencia (Garvey et al.).

Escribe data/sistema/garvey-balance-actuarial.json. La fuente principal es el artículo publicado (Public Money & Management 43(8),
783-792, DOI 10.1080/09540962.2022.2144362), leído entero en la versión aceptada que guarda la Universidad de Alcalá. Ese PDF no se sube al
repositorio: las citas y las filas que se usan están transcritas aquí (ARTICULO_*), con su página, su huella y su origen en
data-raw/mt3/LEEME.txt, y el modo «comprobar» las busca en el PDF. Del documento de trabajo ICAE n.º 2105 (marzo de 2021) de los mismos
autores, versión previa del artículo (data-raw/mt2/icae-wp-2105-garvey-et-al.pdf), sale solo lo que no figura en el artículo: el criterio de
solvencia y la sensibilidad a la revalorización (tabla 8). Las cifras comunes se contrastan con él. Confianza «media»: es una fuente
académica, atribuida.

Las citas y las filas de las tablas se comprueban en el texto: si no están, el script se detiene. Necesita pdftotext.
Uso: python3 -I scripts/etl/r11_garvey.py
     python3 -I scripts/etl/r11_garvey.py comprobar articulo.pdf   (no escribe nada)
"""
import hashlib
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


def paginas(ruta):
    t = subprocess.run(['pdftotext', '-layout', ruta, '-'], check=True, capture_output=True, text=True).stdout
    return [norm(p) for p in t.split('\f')]


PAGS = paginas(f'{RAW}/{FICHERO}')


def pagina(cita):
    for i, p in enumerate(PAGS, 1):
        if norm(cita) in p:
            return i
    raise SystemExit(f'Cita no encontrada: {cita[:90]}…')


def sha256(fichero):
    with open(f'{RAW}/{fichero}', 'rb') as f:
        return hashlib.sha256(f.read()).hexdigest()


NOTA = (f'No figura en el artículo de 2023. Leído en data-raw/mt2/{FICHERO} (SHA-256 {sha256(FICHERO)}), descargado de {URL_PDF}. Es el documento de '
        'trabajo de los mismos autores, versión previa del artículo.')

# Artículo de 2023: huella del PDF leído, citas con su página del PDF y filas de las tablas (la primera columna es el año más reciente).
ARTICULO_SHA256 = '0e2e404e59d83a1a3c06407f641bb188e2145241c8675f7cbe5a6465c4e77197'
NOTA_ARTICULO = f'Leído en la versión aceptada del artículo (repositorio de la Universidad de Alcalá, SHA-256 {ARTICULO_SHA256}); las páginas son las de ese PDF.'
A_METODO = 'This paper develops a methodology to (easily) transform Table 29 into an actuarial balance sheet (ABS) and compile its associated income statement (IS).'
A_RESUMEN = ('According to our best estimate assumptions, the Spanish pension system is partially insolvent because only part of the pension entitlements is backed up by assets, '
             'showing a deterioration in sustainability from 2015-2018.')
A_DESCUENTO = 'the rate of average annual GDP growth for the 27 years immediately prior to the date the ABS was compiled is used as the discount rate.'
A_NOMINAL = '(4.14% and 4.15% for 2018 and 2017 respectively)'
A_REAL = ('The real discount rate used to calculate pension liabilities in 2018 was 2.10%, which corresponds to the annual real average growth of GDP for the last 27 '
          'years (1992-2018).')
A_INDICADOR = 'The system’s solvency indicator is the ratio between its assets and liabilities'
A_T7 = 'Table 7. ABS and IS indicators for 2018 and 2017'
A_TB2 = 'Table B2. ABS and IS indicators for 2015 and 2014'
A_T6 = 'ASSETS 31-12-2018 3,412,517 4,399,065 LIABILITIES 31-12-2018'
A_TB1 = 'ASSETS 1-1-2015 3,102,315 3,423,538 LIABILITIES 1-1-2015'
ARTICULO_CITAS = ((A_METODO, 2), (A_RESUMEN, 2), (A_INDICADOR, 12), (A_T6, 20), (A_T7, 21), (A_NOMINAL, 21), (A_DESCUENTO, 21), (A_REAL, 22), (A_TB1, 29), (A_TB2, 30))
ARTICULO_PAGINA = dict(ARTICULO_CITAS)
ARTICULO_TABLAS = ((A_T7, 'Tabla 7', ('2018', '2017'), ('2.15', '2.11'), ('0.7757', '0.7839')), (A_TB2, 'Tabla B2', ('2015', '2014'), ('2.02', '1.98'), ('0.8605', '0.9062')))
# Total de activos y de compromisos (pasivos) al empezar 2015 (cierre de 2014) y al cerrar 2018, en millones de euros (tablas B1 y 6).
BALANCES = {'2014': (3102315, 3423538), '2018': (3412517, 4399065)}


def dato(id_, valor, unidad, periodo, cita, ubicacion, notas):
    return {'id': id_, 'value': valor, 'unit': unidad, 'period': periodo, 'source': FUENTE, 'fetchedAt': FECHA, 'confidence': 'media',
            'quote': cita, 'location': ubicacion, 'notes': f'{notas} {NOTA}'}


def del_articulo(id_, valor, unidad, periodo, cita, donde, notas, cita_2021=None, donde_2021=None):
    """Dato del artículo de 2023; con «cita_2021», contrastado con el documento de trabajo de 2021."""
    d = {'id': id_, 'value': valor, 'unit': unidad, 'period': periodo, 'source': ARTICULO, 'fetchedAt': FECHA, 'confidence': 'media',
         'quote': cita, 'location': f'{donde}, página {ARTICULO_PAGINA[cita]} del PDF', 'notes': f'{notas} {NOTA_ARTICULO}'}
    if cita_2021:
        d['crossCheck'] = {'source': FUENTE, 'fetchedAt': FECHA, 'matches': True, 'value': valor,
                           'notes': f'Localización: {donde_2021 or "documento de trabajo"}, página {pagina(cita_2021)} del PDF.'}
    return d


def con_pagina(cita, donde):
    return f'{donde}, página {pagina(cita)} del PDF'


def fila(tabla, numero, valores):
    """La fila «numero» de la tabla lleva los valores de los dos años, en ese orden."""
    return re.search(rf'(?<!\S){numero} [^.]*? {re.escape(" ".join(valores))}(?!\S)', tabla)


def comprobar(ruta):
    """Busca en el PDF del artículo lo transcrito: huella, citas con su página y filas 4 y 6 de las tablas 7 y B2."""
    with open(ruta, 'rb') as f:
        if hashlib.sha256(f.read()).hexdigest() != ARTICULO_SHA256:
            raise SystemExit('El PDF no es el que se leyó (la huella SHA-256 es otra)')
    pags = paginas(ruta)
    for cita, n in ARTICULO_CITAS:
        # «2015-» y «2018» van en líneas distintas del PDF.
        if norm(cita) not in pags[n - 1].replace('2015- 2018', '2015-2018'):
            raise SystemExit(f'Cita no encontrada en la página {n}: {cita[:90]}…')
    for titulo, nombre, _, r, i in ARTICULO_TABLAS:
        tabla = re.search(re.escape(titulo) + r'.*?Source: Own elaboration', pags[ARTICULO_PAGINA[titulo] - 1])
        if not tabla or not fila(tabla.group(0), 4, r) or not fila(tabla.group(0), 6, i):
            raise SystemExit(f'No se reconocen las filas 4 y 6 de la {nombre} del artículo')
    if '6.47' in ' '.join(pags) or 'Sensitivity analysis for' in ' '.join(pags):
        raise SystemExit('El artículo sí da el crecimiento o la tabla de sensibilidad: revisar qué se toma del documento de 2021')
    print(f'✓ {len(ARTICULO_CITAS)} citas y {len(ARTICULO_TABLAS)} tablas comprobadas en el artículo.')


def crecimiento(columna):
    """Crecimiento medio anual (%) entre el cierre de 2014 y el de 2018, con dos decimales."""
    return round(((BALANCES['2018'][columna] / BALANCES['2014'][columna]) ** (1 / 4) - 1) * 100, 2)


C_DESCUENTO = ('the rate of average annual GDP growth for the 27 years immediately prior to the date the ABS was compiled is used as the discount rate.')
C_INDICADOR = 'The system’s solvency indicator is the ratio between its assets and liabilities'
C_SOLVENTE = 'system is said to be solvent at the valuation date when the ratio between its assets and liabilities is equal to or greater than 1.'
C_CRECIMIENTO = ('For the period under analysis the liabilities grew at a higher annual cumulative rate (6.47%) than the assets (2.41%).')
C_REAL = ('The real discount rate used to calculate pension liabilities in 2018 was 2.10%, which corresponds to the annual real average growth of GDP for the last 27 '
          'years (1992-2018).')
C_NOMINAL = '(4.14% and 4.15% for 2018 and 2017 respectively)'
C_LAMBDA = ('what would happen to the primary solvency indicator at the end of 2018 if there were a change in both the relative value of pensions in payment')
T7 = 'Table 7: ABS and IS indicators for 2017 and 2018'
TA2 = 'Table A2: ABS and IS indicators for 2015 and 2014'
T8 = 'Table 8: Sensitivity analysis for the primary solvency indicator at the end of 2018'
# Cada tabla da primero el año más reciente.
TABLAS = ((T7, 'Tabla 7', ('2018', '2017'), ('2.15', '2.11'), ('0.7757', '0.7839')), (TA2, 'Tabla A2', ('2015', '2014'), ('2.02', '1.98'), ('0.8605', '0.9062')))
# Tabla 8, fila del tipo de descuento de los autores (4,14 %): indicador según la revalorización anual de las pensiones en curso.
SENSIBILIDAD = (('0.25', '0.8895'), ('0.5', '0.8480'), ('1', '0.7757'), ('2', '0.6628'))


def main():
    t = ' '.join(PAGS)
    for c in (C_DESCUENTO, C_INDICADOR, C_SOLVENTE, C_CRECIMIENTO, C_REAL, C_NOMINAL, C_LAMBDA):
        pagina(c)
    notas_tabla = 'Valor que da la tabla; los autores lo calculan con sus hipótesis de mejor estimación.'
    ratios, solvencia = [], []
    for (titulo, nombre, anios, r, i), (cita, nombre_articulo, *del_2023) in zip(TABLAS, ARTICULO_TABLAS):
        tabla = re.search(re.escape(titulo) + r'.*?Source: Own elaboration', t)
        if not tabla or ' '.join(r) not in tabla.group(0) or ' '.join(i) not in tabla.group(0):
            raise SystemExit(f'No se reconocen las filas 4 y 6 de la {nombre}')
        if del_2023 != [anios, r, i]:
            raise SystemExit(f'La {nombre} del documento de 2021 no coincide con la {nombre_articulo} del artículo')
        for a, x, y in zip(anios, r, i):
            ratios.append(del_articulo(f'ratio-cotizantes-pensionistas-{a}', float(x), 'cotizantes por pensionista', a, cita, f'{nombre_articulo}, fila 4', notas_tabla,
                                       titulo, f'{nombre}, fila 4'))
            solvencia.append(del_articulo(f'indicador-solvencia-{a}', float(y), 'cociente activos/pasivos (0 a 1)', a, cita, f'{nombre_articulo}, fila 6', notas_tabla,
                                          titulo, f'{nombre}, fila 6'))
    for a, y in (('2014', '0.9062'), ('2018', '0.7757')):
        if round(BALANCES[a][0] / BALANCES[a][1], 4) != float(y):
            raise SystemExit(f'El cociente de los balances de {a} no da el indicador de la tabla')
    subidas = {'activos': crecimiento(0), 'compromisos': crecimiento(1)}
    if f'({subidas["compromisos"]}%) than the assets ({subidas["activos"]}%)' not in C_CRECIMIENTO:
        raise SystemExit('El crecimiento calculado con los balances del artículo no es el del documento de 2021')
    tabla8 = re.search(re.escape(T8) + r'.*?Source: Own elaboration', t)
    if not tabla8 or ' '.join(x for x, _ in SENSIBILIDAD) not in tabla8.group(0) or '4.14 ' + ' '.join(y for _, y in SENSIBILIDAD) not in tabla8.group(0):
        raise SystemExit('No se reconoce la fila del 4,14 % de la tabla 8')
    donde8 = f'Tabla 8, fila del 4,14 %, página {pagina(T8)} del PDF'
    caso = 'Apartado 5 (caso de España)'
    resultados = 'apartado de resultados del caso de España'
    balances = []
    for a, cita, tabla in (('2014', A_TB1, 'Tabla B1, balance al empezar 2015'), ('2018', A_T6, 'Tabla 6, balance al cerrar 2018')):
        for nombre, v in zip(('activos', 'compromisos'), BALANCES[a]):
            balances.append(del_articulo(f'{nombre}-{a}', v, 'millones de euros', a, cita, tabla, f'Total de {nombre} del balance actuarial al cierre de {a}.'))
    crecimientos = []
    for nombre in ('compromisos', 'activos'):
        d = del_articulo(f'crecimiento-{nombre}', subidas[nombre], '% anual', '2018', A_T6, 'Tabla 6 (y tabla B1, página 29)',
                         f'Crecimiento medio anual del total de {nombre} del balance actuarial entre el cierre de 2014 y el de 2018, calculado con las tablas B1 y 6 del artículo '
                         f'(datos «{nombre}-2014» y «{nombre}-2018»). El artículo no lo escribe; el documento de 2021, sí, y es el mismo.',
                         C_CRECIMIENTO, resultados)
        d['naturaleza'] = 'derivado'
        crecimientos.append(d)
    data = [
        del_articulo('articulo-2023', 'Los autores transforman la tabla 29 de la contabilidad nacional en un balance actuarial que permite medir la solvencia de un sistema de pensiones.',
                     'texto', '2023', A_METODO, 'Resumen (abstract)', 'Artículo de referencia, leído entero.'),
        del_articulo('periodo-y-supuestos', 'Resultados con las hipótesis de mejor estimación de los autores, para el periodo que indican.', 'texto', '2018', A_RESUMEN,
                     'Resumen (abstract)', 'La hipótesis de descuento se cita en el dato «tipo-de-descuento».'),
        del_articulo('tipo-de-descuento', 'Tipo de descuento de la valoración: el crecimiento medio anual del PIB de los años previos a la fecha de valoración.', 'texto', '2018',
                     A_DESCUENTO, caso, 'Hipótesis de los autores.', C_DESCUENTO, resultados),
        del_articulo('descuento-nominal-2018', 4.14, '% anual', '2018', A_NOMINAL, caso, 'Tipo de descuento nominal de la valoración de 2018.', C_NOMINAL, resultados),
        del_articulo('descuento-real-2018', 2.1, '% anual', '2018', A_REAL, caso, 'Tipo de descuento real de la valoración de 2018.', C_REAL, resultados),
        *crecimientos,
        *balances,
        del_articulo('definicion-indicador-solvencia', 'El indicador de solvencia es el cociente entre los activos y los pasivos del sistema.', 'texto', '2018',
                     A_INDICADOR, 'Apartado 3.3', 'Definición de los autores.', C_INDICADOR, 'apartado de metodología'),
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
                          'indicador de solvencia de 2014, 2015, 2017 y 2018, tipo de descuento, crecimiento de activos y compromisos y sensibilidad a la revalorización. Los valores son los del '
                          'artículo de 2023; la sensibilidad y el criterio de solvencia, que no figuran en él, salen de su documento de trabajo de 2021. Fuente académica atribuida a los autores.',
           'data': data}
    destino = f'{SALIDA}/sistema/garvey-balance-actuarial.json'
    os.makedirs(os.path.dirname(destino), exist_ok=True)
    with open(destino, 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, indent=2)
        f.write('\n')


if __name__ == '__main__':
    if sys.argv[1:2] == ['comprobar']:
        comprobar(sys.argv[2])
    else:
        main()
