"""Fase RS4: bases mínimas y máximas de los autónomos (RETA) desde 1992 y reglas propias de su jubilación.

Lee las órdenes de cotización y las leyes de data-raw/boe/ y data-raw/boe-rs4/ (origen, fecha y SHA-256 en
data-raw/boe-rs4/LEEME-rs4.txt) y escribe en data/parametros/:

  reta-base-minima           base mínima general del RETA; desde 2023, la más baja de las tablas (tramo 1 de la reducida)
  reta-base-maxima           base máxima del RETA
  reta-base-minima-general   base mínima del tramo 1 de la tabla general (desde 2023)
  reta-jubilacion-reglas     exención de cotizar desde la edad de jubilación (arts. 311 y 320), lagunas tras el cese de
                             actividad (art. 322), exclusiones del art. 318.d y garantía de la DT 4.ª del RDL 13/2022

Los identificadores de las bases son el mes desde el que rige cada valor (AAAA-MM): hay cambios a mitad de año en 2017 y
2018. Cada cifra lleva su cita literal, que el script comprueba en el texto. Ejecutar con `python3 -I`."""
import html
import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import comun
from comun import BOE, REPO, dato, fusionar, num, url_boe

comun.HOY = '2026-12-22'
PTS_POR_EURO = 166.386
CARPETAS = [f'{REPO}/data-raw/boe-rs4', f'{REPO}/data-raw/boe']
# Documentos que solo constan como texto: título oficial (el identificador es el del BOE).
TITULOS = {
    'BOE-A-2018-9268': ('ley-6-2018.txt', 'Ley 6/2018, de 3 de julio, de Presupuestos Generales del Estado para el año 2018.'),
    'BOE-A-2020-17339': ('BOE-A-2020-17339.txt', 'Ley 11/2020, de 30 de diciembre, de Presupuestos Generales del Estado para el año 2021.'),
}


def cargar(doc):
    """(texto plano, título) de un documento de data-raw."""
    if doc in TITULOS:
        fichero, titulo = TITULOS[doc]
        with open(f'{REPO}/data-raw/boe/{fichero}', encoding='utf-8') as f:
            return re.sub(r'\s+', ' ', f.read()), titulo
    for carpeta in CARPETAS:
        ruta = f'{carpeta}/{doc}.xml'
        if os.path.exists(ruta):
            with open(ruta, encoding='utf-8') as f:
                crudo = f.read()
            titulo = re.sub(r'\s+', ' ', html.unescape(re.search(r'<titulo>([^<]*)', crudo).group(1))).strip()
            cuerpo = re.sub(r'</t[dh]>', ' | ', crudo)
            return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', cuerpo))), titulo
    raise SystemExit(f'documento no encontrado: {doc}')


def articulo(t, pos):
    """Último encabezado «Artículo N» anterior a la cita."""
    previos = re.findall(r'(?:Artículo|Art\.|ART\.) (\d{1,3})\. ', t[:pos])
    return f'Artículo {previos[-1]}' if previos else None


def extraer(doc, patron, loc=None):
    """(valor numérico, cita literal, ubicación, fuente): el patrón debe aparecer y llevar la cifra en el grupo 1."""
    t, titulo = cargar(doc)
    m = re.search(patron, t)
    if not m:
        raise SystemExit(f'SIN COINCIDENCIA en {doc}: {patron}')
    lugar = loc or articulo(t, m.start())
    if lugar is None:
        raise SystemExit(f'SIN ARTÍCULO en {doc}: {patron}')
    fuente = {'title': titulo, 'publisher': BOE, 'url': url_boe(doc), 'docId': doc}
    return num(m.group(1)), m.group(0).strip().rstrip('|').strip(), lugar, fuente


# mes desde el que rige -> orden (o ley) que fija las bases mínima y máxima con carácter general
ORDENES = {
    '1992-01': 'BOE-A-1992-1212', '1993-01': 'BOE-A-1993-1381', '1994-01': 'BOE-A-1994-1413', '1995-01': 'BOE-A-1995-1739',
    '1996-01': 'BOE-A-1996-906', '1997-01': 'BOE-A-1997-1701', '1998-01': 'BOE-A-1998-1806', '1999-01': 'BOE-A-1999-1132',
    '2000-01': 'BOE-A-2000-1799', '2001-01': 'BOE-A-2001-2156', '2002-01': 'BOE-A-2002-2195', '2003-01': 'BOE-A-2003-2099',
    '2004-01': 'BOE-A-2004-3062', '2005-01': 'BOE-A-2005-1412', '2006-01': 'BOE-A-2006-842', '2007-01': 'BOE-A-2007-1113',
    '2008-01': 'BOE-A-2008-1466', '2009-01': 'BOE-A-2009-1169', '2010-01': 'BOE-A-2010-729', '2011-01': 'BOE-A-2011-1009',
    '2012-01': 'BOE-A-2012-1791', '2013-01': 'BOE-A-2013-835', '2014-01': 'BOE-A-2014-1051', '2015-01': 'BOE-A-2015-847',
    '2016-01': 'BOE-A-2016-886', '2017-01': 'BOE-A-2017-1369', '2018-01': 'BOE-A-2018-1142', '2019-01': 'BOE-A-2019-1366',
    '2022-01': 'BOE-A-2022-5063',
}
CIFRA = r'(\d{1,3}(?:\.\d{3})*(?:,\d{2})?)'
minimas, maximas, generales = [], [], []


def anota(lista, mes, extraido, nota=None):
    valor, cita, loc, fuente = extraido
    notas = [f'Rige desde {mes}.']
    if int(mes[:4]) < 2002:
        notas.append(f'Valor legal: {valor:,.0f} pesetas/mes, convertido a euros con 166,386 pesetas por euro.'.replace(f'{valor:,.0f}', f'{valor:,.0f}'.replace(',', '.')))
        valor = round(valor / PTS_POR_EURO, 2)
    if nota:
        notas.append(nota)
    d = dato(mes[:4], valor, 'euros/mes', fuente, cita, loc, ' '.join(notas))
    d['id'] = mes
    lista.append(d)


for mes, doc in ORDENES.items():
    anota(minimas, mes, extraer(doc, rf'Base mínima de cotización: {CIFRA} (?:euros|pesetas?) mensuales\.'))
    anota(maximas, mes, extraer(doc, rf'Base máxima de cotización:? {CIFRA} (?:euros|pesetas?) mensuales\.'))

LEY = rf'La base máxima de cotización será de [\d.,]+ euros mensuales\. La base mínima de cotización será de {CIFRA} euros mensuales\.'
LEY_MAX = rf'La base máxima de cotización será de {CIFRA} euros mensuales\. La base mínima de cotización será de [\d.,]+ euros mensuales\.'
for mes, doc, loc, nota in (
    ('2017-07', 'BOE-A-2017-7387', 'Artículo 106.Cinco.1',
     'La Ley 3/2017 la fija a partir del día primero del mes siguiente a su entrada en vigor (29-6-2017).'),
    ('2018-08', 'BOE-A-2018-9268', 'Artículo 130.Cinco.1',
     'La Ley 6/2018 la fija a partir del día primero del mes siguiente al de su entrada en vigor (5-7-2018).'),
    ('2021-01', 'BOE-A-2020-17339', 'Artículo 119.Cinco.1', None),
):
    anota(minimas, mes, extraer(doc, LEY, loc), nota)
    anota(maximas, mes, extraer(doc, LEY_MAX, loc), nota)

R19 = ('El Real Decreto-ley 18/2019 (artículo 7) mantuvo en 2020 las cuantías del Real Decreto-ley 28/2018.')
anota(minimas, '2020-01', extraer('BOE-A-2018-17992', rf'estableciéndose la cuantía de la base mínima aplicable con carácter general en {CIFRA} euros mensuales', 'Artículo 6.1'), R19)
anota(maximas, '2020-01', extraer('BOE-A-2018-17992', rf'de las bases máximas de cotización aplicables en cada uno de ellos, se establece en {CIFRA} euros mensuales', 'Artículo 3'), R19)
t19, _ = cargar('BOE-A-2019-18611')
for exigida in ('mantendrán las cuantías que hayan resultado de aplicar lo establecido en el apartado 1 del artículo 6 del Real Decreto-ley 28/2018',
                'Las cuantías del tope máximo y de la base máxima de cotización en el sistema de Seguridad Social serán las establecidas en el artículo 3 del Real Decreto-ley 28/2018'):
    assert exigida in t19, exigida

# Desde 2023, tablas por tramos de rendimientos: la base más baja es la mínima del tramo 1 de la tabla reducida.
TABLAS = {'2023-01': 'BOE-A-2023-2472', '2024-01': 'BOE-A-2024-1691', '2025-01': 'BOE-A-2025-3780', '2026-01': 'BOE-A-2026-7296'}
for mes, doc in TABLAS.items():
    anota(minimas, mes, extraer(doc, rf'Tabla reducida\.? \| Tramo 1\.? \| (?:<=|≤) ?670 \| {CIFRA} \| [\d.,]+'),
          'Base mínima del tramo 1 de la tabla reducida, la más baja de las tablas por rendimientos netos. La base mínima de cada persona depende de su tramo.')
    anota(generales, mes, extraer(doc, rf'Tabla general\.? \| Tramo 1\.? \| (?:>=|≥) ?1\.166,70 y (?:<=|≤) ?1\.300 \| {CIFRA} \| [\d.,]+'),
          'Base mínima del tramo 1 de la tabla general: la usan los artículos 320 y 322 de la Ley General de la Seguridad Social.')
    anota(maximas, mes, extraer(doc, rf'Tramo 12\.? \| > ?6\.000 \| [\d.,]+ \| {CIFRA}'),
          'Base máxima del último tramo de la tabla general, igual al tope máximo del Régimen General.')

# La máxima del RETA coincide con el tope del Régimen General de cada año (dato ya publicado en /data).
with open(f'{REPO}/data/parametros/base-maxima-rg.json', encoding='utf-8') as f:
    RG = {d['id']: d['value'] for d in json.load(f)['data']}
for d in maximas:
    if d['id'].endswith('-01') and d['period'] in RG:
        assert abs(d['value'] - RG[d['period']]) < 0.02, (d['id'], d['value'], RG[d['period']])

for nombre, lista, titulo, descripcion in (
    ('reta-base-minima', minimas, 'Base mínima de cotización de los autónomos (RETA), 1992-2026',
     'Base mínima mensual con carácter general del Régimen Especial de Trabajadores Autónomos desde el mes que indica cada identificador (AAAA-MM). Desde 2023, la mínima del tramo 1 de la tabla reducida, la más baja de las tablas por rendimientos netos. No recoge las bases inferiores de la venta ambulante ni las de otros colectivos.'),
    ('reta-base-maxima', maximas, 'Base máxima de cotización de los autónomos (RETA), 1992-2026',
     'Base máxima mensual del Régimen Especial de Trabajadores Autónomos desde el mes que indica cada identificador (AAAA-MM).'),
    ('reta-base-minima-general', generales, 'Base mínima del tramo 1 de la tabla general de los autónomos (RETA), desde 2023',
     'Base mínima mensual del tramo 1 de la tabla general, a la que remiten los artículos 320 y 322 de la Ley General de la Seguridad Social, desde el mes que indica cada identificador (AAAA-MM).'),
):
    lista.sort(key=lambda d: d['id'])
    fusionar('parametros', nombre, lista, titulo, descripcion)

# --- Reglas propias de la jubilación ---------------------------------------------------------------------------------
TRLGSS = {'title': 'Real Decreto Legislativo 8/2015, texto refundido de la Ley General de la Seguridad Social (texto consolidado, última actualización publicada el 21/10/2026)',
          'publisher': BOE, 'url': 'https://www.boe.es/buscar/act.php?id=BOE-A-2015-11724', 'docId': 'BOE-A-2015-11724'}
RDL13 = {'title': cargar('BOE-A-2022-12482')[1], 'publisher': BOE, 'url': url_boe('BOE-A-2022-12482'), 'docId': 'BOE-A-2022-12482'}


def version(bloque, vigencia):
    """Texto de una versión (por fecha de vigencia AAAAMMDD) de un artículo descargado de la API de legislación consolidada."""
    with open(f'{REPO}/data-raw/boe-rs4/BOE-A-2015-11724-bloque-{bloque}.xml', encoding='utf-8') as f:
        crudo = f.read()
    m = re.search(rf'<version [^>]*fecha_vigencia="{vigencia}"[^>]*>(.*?)</version>', crudo, re.S)
    if not m:
        raise SystemExit(f'sin versión {vigencia} de {bloque}')
    return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', m.group(1))))


with open(f'{REPO}/data-raw/boe/trlgss-2015-consolidado.txt', encoding='utf-8') as f:
    CONSOLIDADO = re.sub(r'\s+', ' ', f.read())
A311_2016, A311_2022 = version('a311', '20160102'), version('a311', '20220101')
A318, A320, A322 = version('a318', '20261021'), version('a320', '20230101'), version('a322', '20260101')
DT4 = cargar('BOE-A-2022-12482')[0]


def regla(id_, periodo, valor, unidad, texto, cita, loc, notas=None, fuente=TRLGSS):
    if cita not in texto:
        raise SystemExit(f'CITA NO ENCONTRADA ({id_}): {cita[:90]}')
    d = dato(periodo, valor, unidad, fuente, cita, loc, notas)
    d['id'] = id_
    return d


C318 = '209, excepto la letra b) del apartado 1'
reglas = [
    regla('exencion-2016-edad-a-meses', 2016, 780, 'meses de edad (exención de cotizar antes de 2022, supuesto a)', A311_2016,
          'a) Sesenta y cinco años de edad y treinta y ocho años y seis meses de cotización.', 'art. 311.1.a) TRLGSS (redacción de 2-1-2016 a 31-12-2021)', 'Conversión: 65 años = 780 meses.'),
    regla('exencion-2016-cotizacion-a-meses', 2016, 462, 'meses cotizados (exención de cotizar antes de 2022, supuesto a)', A311_2016,
          'a) Sesenta y cinco años de edad y treinta y ocho años y seis meses de cotización.', 'art. 311.1.a) TRLGSS (redacción de 2-1-2016 a 31-12-2021)', 'Conversión: 38 años y 6 meses = 462 meses.'),
    regla('exencion-2016-edad-b-meses', 2016, 804, 'meses de edad (exención de cotizar antes de 2022, supuesto b)', A311_2016,
          'b) Sesenta y siete años de edad y treinta y siete años de cotización.', 'art. 311.1.b) TRLGSS (redacción de 2-1-2016 a 31-12-2021)', 'Conversión: 67 años = 804 meses.'),
    regla('exencion-2016-cotizacion-b-meses', 2016, 444, 'meses cotizados (exención de cotizar antes de 2022, supuesto b)', A311_2016,
          'b) Sesenta y siete años de edad y treinta y siete años de cotización.', 'art. 311.1.b) TRLGSS (redacción de 2-1-2016 a 31-12-2021)', 'Conversión: 37 años = 444 meses.'),
    regla('exencion-edad-ordinaria-desde-anio', 2022, 2022, 'año desde el que la exención de cotizar empieza con la edad ordinaria de jubilación de cada persona', A311_2022,
          'quedarán exentos de cotizar a la Seguridad Social, salvo, por incapacidad temporal y por contingencias profesionales, una vez hayan alcanzado la edad de acceso a la pensión de jubilación que en cada caso resulte de aplicación según lo establecido en el artículo 205.1.a)',
          'art. 311 TRLGSS (redacción de la Ley 21/2021, en vigor desde el 1-1-2022)'),
    regla('bases-exentas-promedio-anio-anterior', 2023, 1, 'indicador (1 = la base de los meses exentos es el promedio de las del año natural anterior más la variación media del IPC de ese año)', A320,
          'las bases de cotización correspondientes a las mensualidades de cada ejercicio económico exentas de cotización serán equivalentes al resultado de incrementar, el promedio de las bases de cotización del año natural inmediatamente anterior en el porcentaje de variación media conocida del Índice de Precios de Consumo en el último año indicado, sin que las bases así calculadas puedan ser inferiores a la cuantía de la base mínima de cotización del tramo 1 de la tabla general de bases',
          'art. 320.2 TRLGSS', 'Antes de 2023 el suelo era la base mínima del régimen (redacción de 2-1-2016 a 31-12-2022).'),
    regla('periodo-previo-desde-fin-obligacion', 2022, 1, 'indicador (1 = los dos años cotizados se buscan en los quince anteriores al fin de la obligación de cotizar, no a la jubilación)', CONSOLIDADO,
          'En los supuestos en que se acceda a la pensión de jubilación desde una situación de alta o asimilada a la de alta, sin obligación de cotizar, el período de dos años a que se refiere el párrafo anterior deberá estar comprendido dentro de los quince años inmediatamente anteriores a la fecha en que cesó la obligación de cotizar.',
          'art. 205.1.b), párrafo 2.º, TRLGSS', 'El artículo 318.d) aplica el artículo 205 a los autónomos, exentos de cotizar desde la edad ordinaria (artículo 311).'),
    regla('lagunas-sin-integrar', 2022, 1, 'indicador (1 = los meses sin cotización no se rellenan con la base mínima)', A318,
          C318, 'art. 318.d) TRLGSS', 'El artículo 209.1.b), la integración de lagunas del Régimen General, queda excluido.'),
    regla('anticipada-involuntaria-aplicable', 2022, 0, 'indicador (0 = el artículo 207 no se aplica a este régimen)', A318,
          'En materia de jubilación, lo dispuesto en los artículos 205; 206 y 206 bis; 208; 209, excepto la letra b) del apartado 1; 210; 213, 214, 249 quater y la disposición transitoria trigésima cuarta',
          'art. 318.d) TRLGSS', 'La lista de artículos aplicables incluye el 208 (anticipada voluntaria) y no el 207 (anticipada por causa no imputable).'),
    regla('parcial-desarrollada', 2022, 0, 'indicador (0 = la jubilación parcial depende de un desarrollo reglamentario)', A318,
          'Lo dispuesto en el artículo 215 será de aplicación en los términos y condiciones que se establezcan reglamentariamente.', 'art. 318.d) TRLGSS'),
    regla('integracion-reforzada-aplicable', 2026, 0, 'indicador (0 = la integración reforzada de la DT 41.ª no alcanza a este régimen)', CONSOLIDADO,
          'para el cálculo de la pensión de jubilación de las mujeres trabajadoras por cuenta ajena a las que sea de aplicación la integración de períodos sin obligación de cotizar', 'DT 41.ª TRLGSS'),
    regla('cese-lagunas-desde-anio', 2026, 2026, 'año de la jubilación desde el que se integran lagunas tras la prestación por cese de actividad', A322,
          'con posterioridad a la extinción de la prestación económica por cese de actividad, períodos durante los cuales no hubiese existido obligación de cotizar',
          'art. 322, párrafo 2.º, TRLGSS (redacción del RDL 2/2023, en vigor desde el 1-1-2026)'),
    regla('cese-lagunas-meses', 2026, 6, 'meses que se integran tras la extinción de la prestación por cese de actividad', A322,
          'se integrarán las lagunas de cotización de los siguientes seis meses de cada uno de dichos períodos con la base mínima de la tabla general de este régimen especial', 'art. 322, párrafo 2.º, TRLGSS'),
    regla('cese-lagunas-pct', 2026, 100, '% de la base mínima de la tabla general con que se integran', A322,
          'con la base mínima de la tabla general de este régimen especial', 'art. 322, párrafo 2.º, TRLGSS', 'La norma no aplica reducción: el 100 % de esa base.'),
    regla('garantia-rdl13-base', 2023, 960, 'euros/mes (base garantizada a efectos de pensión en 2023 y 2024 con ingresos en la tabla reducida)', DT4,
          'se les aplicará durante seis meses en cada uno de estos ejercicios de una base mínima de cotización de 960 euros a efectos del cálculo de las pensiones del sistema',
          'Disposición transitoria cuarta', 'Autónomos en alta a 31-12-2022 con ingresos de 2023 y 2024 dentro de los tramos de la tabla reducida.', RDL13),
    regla('garantia-rdl13-meses', 2023, 6, 'meses de cada año (2023 y 2024) con la base garantizada', DT4,
          'se les aplicará durante seis meses en cada uno de estos ejercicios de una base mínima de cotización de 960 euros a efectos del cálculo de las pensiones del sistema',
          'Disposición transitoria cuarta', None, RDL13),
]
fusionar('parametros', 'reta-jubilacion-reglas', reglas, 'Reglas propias de la jubilación de los autónomos (RETA)',
         'Exención de cotizar desde la edad de jubilación y bases de esos meses (arts. 311 y 320 TRLGSS), lagunas tras el cese de actividad (art. 322), artículos del Régimen General que se aplican o no (art. 318.d) y garantía transitoria de bases del RDL 13/2022. Periodo = año desde el que rige cada regla.')
