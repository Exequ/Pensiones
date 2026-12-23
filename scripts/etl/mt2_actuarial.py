"""Fase MT2: revalorización consolidada y datos de las tarjetas 8, 11 y 13 de «Mitos y realidades».

Lee data-raw/mt2/, data-raw/mt1/, data-raw/boe/ y data/parametros/revalorizacion-general.json y escribe:
- parametros/revalorizacion-consolidada.json: porcentaje que queda incorporado a la pensión cada año. Es el de `revalorizacion-general`
  salvo en 2018 (1,7 %) y 2021 (2,5 %), cuando la desviación del IPC se pagó aparte y se consolidó en la pensión.
- normativa/revalorizacion-2018-compensacion.json y normativa/revalorizacion-2013-tramos.json: las reglas de esos dos años (BOE).
- internacional/eurostat-renta-mediana-mayores.json y internacional/eurostat-pobreza-sensibilidad.json (Eurostat, España).
- internacional/medidas-pobreza-mayores.json: umbral, escala y edad de las dos medidas de pobreza de los mayores (Eurostat y OCDE).
- demografia/ine-ecv-pobreza-escalas.json: riesgo de pobreza y mediana por edad con tres escalas de equivalencia (microdatos de la ECV de 2025).
- demografia/ine-ecv-vivienda-propia-sin-padres.json: vivienda propia por edad sin contar a quien vive con sus padres (microdatos, 2005 y 2025).
Las citas del BOE se comprueban en el texto descargado: si no están, el script se detiene.

Los microdatos (un ZIP del INE de 76 MB) no se versionan. `extraer` los lee y escribe data-raw/mt2/ine-ecv-escalas.csv: una fila por escala y
grupo de edad, con las personas de la muestra, sus pesos, los de quienes quedan por debajo de cada umbral y la mediana.
Uso: python3 -I scripts/etl/mt2_actuarial.py
     python3 -I scripts/etl/mt2_actuarial.py extraer datos_2025.zip
"""
import csv
import hashlib
import html
import io
import json
import math
import os
import re
import shutil
import subprocess
import sys
import zipfile
from collections import defaultdict

sys.path.insert(0, os.path.dirname(__file__))
from comun import BOE, INE, REPO  # noqa: E402

RAW = f'{REPO}/data-raw/mt2'
# SALIDA_MT2 la usa la prueba de reproducibilidad para no tocar el repositorio.
SALIDA = os.environ.get('SALIDA_MT2', f'{REPO}/data')
FECHA = '2026-12-23'
AGREGADO = 'ine-ecv-escalas.csv'
ZIP_2025 = 'https://www.ine.es/ftp/microdatos/ecv/ecv_b2013/datos_2025.zip'
ZIP_2005 = 'https://www.ine.es/ftp/microdatos/ecv/ecv_b2004/ecvb04_2005.zip'
WEB_ECV = 'https://www.ine.es/dyngs/INEbase/es/operacion.htm?c=Estadistica_C&cid=1254736176807&menu=resultados&secc=1254736195153&idp=1254735976608'
UMBRALES = (50, 60)
# Quien nació el año de la encuesta consta con edad −1.
GRUPOS = (('total', 'todas las edades', -1, 999), ('menos18', 'menores de 18 años', -1, 17), ('menos16', 'menores de 16 años', -1, 15),
          ('e16-29', 'de 16 a 29 años', 16, 29), ('e30-44', 'de 30 a 44 años', 30, 44), ('e45-64', 'de 45 a 64 años', 45, 64),
          ('ge65', '65 y más años', 65, 999), ('e65-74', 'de 65 a 74 años', 65, 74), ('ge75', '75 y más años', 75, 999))
ESCALAS = (('ocde-modificada', 'escala OCDE modificada'), ('raiz', 'raíz cuadrada del tamaño del hogar'), ('por-persona', 'renta por persona'))


def sha(ruta):
    with open(ruta, 'rb') as f:
        return hashlib.sha256(f.read()).hexdigest()


# ───────────── Microdatos de la ECV ─────────────
def tabla(zip_, letra):
    """Filas del CSV del fichero `letra` (d, h, r o p), que va dentro de un ZIP interior."""
    for n in zip_.namelist():
        if n.lower() == f'ecv_t{letra}_2025.zip':
            with zipfile.ZipFile(io.BytesIO(zip_.read(n))) as interior:
                csvs = [m for m in interior.namelist() if m.lower().endswith(f'esudb25{letra}.csv')]
                texto = interior.read(csvs[0]).decode('latin1')
            return [{k.strip(): (v or '').strip() for k, v in fila.items()} for fila in csv.DictReader(io.StringIO(texto))]
    raise SystemExit(f'Falta el fichero {letra}')


def mediana(pares):
    """Mediana ponderada: el primer valor que acumula la mitad del peso."""
    pares = sorted(pares)
    mitad, suma = sum(w for _, w in pares) / 2, 0.0
    for x, w in pares:
        suma += w
        if suma >= mitad:
            return x
    raise SystemExit('sin datos')


def extraer(ruta):
    with zipfile.ZipFile(ruta) as z:
        hogares = {h['HB030']: h for h in tabla(z, 'h')}
        personas = tabla(z, 'r')
    tamano = defaultdict(int)
    for p in personas:
        tamano[p['RB030'][:-2]] += 1
    divisor = {
        'ocde-modificada': lambda h: float(hogares[h]['HX240']),
        'raiz': lambda h: math.sqrt(tamano[h]),
        'por-persona': lambda h: tamano[h],
    }
    print(f'SHA-256 {sha(ruta)}; {len(hogares)} hogares y {len(personas)} personas')
    with open(f'{RAW}/{AGREGADO}', 'w', encoding='utf-8', newline='\n') as f:
        f.write('escala,grupo,personas_muestra,suma_pesos,pesos_bajo_50,pesos_bajo_60,mediana\n')
        for escala, _ in ESCALAS:
            filas = [(int(p['RB081']), float(hogares[p['RB030'][:-2]]['HY020']) / divisor[escala](p['RB030'][:-2]), float(p['RB050'])) for p in personas]
            referencia = mediana([(x, w) for _, x, w in filas])
            for cod, _, desde, hasta in GRUPOS:
                g = [(x, w) for a, x, w in filas if desde <= a <= hasta]
                bajo = [sum(w for x, w in g if x < referencia * u / 100) for u in UMBRALES]
                f.write(f'{escala},{cod},{len(g)},{sum(w for _, w in g):.4f},{bajo[0]:.4f},{bajo[1]:.4f},{mediana(g):.2f}\n')


if len(sys.argv) > 1:
    if sys.argv[1] != 'extraer' or len(sys.argv) != 3:
        raise SystemExit(__doc__)
    extraer(sys.argv[2])
    raise SystemExit(0)


def leer(ruta):
    with open(ruta, encoding='utf-8') as f:
        return json.load(f)


def escribir(rel, contenido):
    ruta = f'{SALIDA}/{rel}'
    os.makedirs(os.path.dirname(ruta), exist_ok=True)
    with open(ruta, 'w', encoding='utf-8') as f:
        json.dump(contenido, f, ensure_ascii=False, indent=2)
        f.write('\n')


# ───────────── BOE ─────────────
NORMAS = {
    'BOE-A-2012-15764': ('txt', 'Real Decreto-ley 29/2012, de 28 de diciembre, de mejora de gestión y protección social en el Sistema Especial para Empleados de Hogar y otras medidas de '
                         'carácter económico y social.'),
    'BOE-A-2018-9268': ('xml', 'Ley 6/2018, de 3 de julio, de Presupuestos Generales del Estado para el año 2018.'),
    'BOE-A-2018-17992': ('xml', 'Real Decreto-ley 28/2018, de 28 de diciembre, para la revalorización de las pensiones públicas y otras medidas urgentes en materia social, laboral y de '
                         'empleo.'),
    'BOE-A-2022-1189': ('txt', 'Real Decreto 65/2022, de 25 de enero, sobre actualización de las pensiones del sistema de la Seguridad Social, de las pensiones de Clases Pasivas y de otras '
                        'prestaciones sociales públicas para el ejercicio 2022.'),
}
_TEXTOS = {}


def texto_boe(norma):
    if norma not in _TEXTOS:
        with open(f'{REPO}/data-raw/boe/{norma}.{NORMAS[norma][0]}', encoding='utf-8') as f:
            t = f.read()
        if NORMAS[norma][0] == 'xml':
            t = html.unescape(re.sub(r'<[^>]+>', ' ', t))
        _TEXTOS[norma] = re.sub(r'\s+', ' ', t)
    return _TEXTOS[norma]


def regla(id_, valor, unidad, periodo, norma, lugar, cita, notas):
    if cita not in texto_boe(norma):
        raise SystemExit(f'{id_}: la cita no está en {norma}')
    ruta = f'data-raw/boe/{norma}.{NORMAS[norma][0]}'
    return {'id': id_, 'value': valor, 'unit': unidad, 'period': periodo,
            'source': {'title': NORMAS[norma][1], 'publisher': BOE, 'url': f'https://www.boe.es/buscar/doc.php?id={norma}', 'docId': norma},
            'fetchedAt': FECHA, 'confidence': 'alta', 'notes': f'{notas} Texto en {ruta} (SHA-256 {sha(f"{REPO}/{ruta}")}).', 'quote': cita, 'location': lugar}


IPC_2018 = ('experimentarán en 2019 un incremento del 1,6 por ciento respecto del importe que habrían tenido en 2018 si se hubieran revalorizado en el mismo porcentaje que el valor medio de la '
            'variación porcentual interanual del Índice de Precios al Consumo de cada uno de los meses desde diciembre de 2017 hasta noviembre de 2018, expresado con un decimal, que en 2018 es del '
            '1,7 por ciento')
IPC_2021 = ('el incremento porcentual igual al valor medio de los incrementos porcentuales del Índice de Precios al Consumo de los meses de diciembre de 2020 a noviembre de 2021, y que ha sido '
            'del 2,5 por 100')
CONSOLIDADAS = {
    '2018': regla('2018', 1.7, '%', '2018', 'BOE-A-2018-17992', 'Artículo 1.1', IPC_2018,
                  'Porcentaje consolidado de 2018: la subida de 2019 se calcula sobre la pensión que habría resultado con el 1,7 %. En enero de 2018 se aplicó el 0,25 % (Real Decreto 1079/2017) y, '
                  'desde la Ley 6/2018 (disposición adicional 51.ª), un 1,35 % adicional.'),
    '2021': regla('2021', 2.5, '%', '2021', 'BOE-A-2022-1189', 'Disposición adicional primera, letra a), y artículo 4', IPC_2021,
                  'Porcentaje consolidado de 2021: la subida de 2022 se aplica al importe de 31 de diciembre de 2021 «una vez aplicada la desviación del Índice de Precios al Consumo» (artículo 4). '
                  'En enero de 2021 se aplicó el 0,9 %.'),
}
general = leer(f'{REPO}/data/parametros/revalorizacion-general.json')
escribir('parametros/revalorizacion-consolidada.json', {
    'tipo': 'datos', 'id': 'revalorizacion-consolidada',
    'title': 'Revalorización consolidada de las pensiones contributivas, por año',
    'description': 'Porcentaje general que queda incorporado a la pensión cada año; es el que se encadena para actualizar una pensión de un año a otro. Coincide con la subida aplicada en enero '
                   '(`revalorizacion-general`) salvo en 2018 y en 2021: la desviación del IPC de esos años se abonó en un pago único y la subida del año siguiente se calculó sobre la pensión ya '
                   'corregida. No recoge los porcentajes distintos del general (mínimas, no contributivas, pensiones de hasta 1.000 euros en 2013). Generado por scripts/etl/mt2_actuarial.py.',
    'data': [CONSOLIDADAS.get(d['period'], d) for d in general['data']]})

escribir('normativa/revalorizacion-2018-compensacion.json', {
    'tipo': 'datos', 'id': 'revalorizacion-2018-compensacion',
    'title': 'Revalorización de 2018: subida inicial, incremento adicional y desviación del IPC',
    'description': 'Cómo se llegó al 1,7 % de 2018: incremento adicional de la ley de presupuestos, pago único de la diferencia con el IPC medio y consolidación en la pensión de 2019. La subida '
                   'inicial del 0,25 % está en parametros/revalorizacion-general.json. Generado por scripts/etl/mt2_actuarial.py.',
    'data': [
        regla('incremento-adicional-2018', 1.35, '%', '2018', 'BOE-A-2018-9268', 'Disposición adicional quincuagésima primera, apartado Uno',
              'se incrementarán en un 1,35 % adicional a lo previsto en el artículo 35 de esta Ley. Para la aplicación de este incremento se tomará la cuantía de pensión resultante de la '
              'revalorización efectuada el 1 de enero de 2018',
              'Se aplica sobre la pensión ya revalorizada el 0,25 %: en conjunto, un 1,6 %.'),
        regla('ipc-medio-compensado-2018', 1.7, '%', '2018', 'BOE-A-2018-17992', 'Artículo 1.1', IPC_2018,
              'La subida de 2019 se calcula sobre la pensión de 2018 corregida con este porcentaje: la desviación queda consolidada.'),
        regla('pago-unico-2018', 1, 'indicador (1 = la diferencia se abona en un pago único)', '2018', 'BOE-A-2018-17992', 'Artículo 2.1',
              'recibirán, antes de 1 de abril de 2019 y en un único pago, una cantidad equivalente a la diferencia entre la pensión percibida en 2018 y la que hubiera correspondido',
              'Cobra la diferencia quien tenía una pensión revalorizada en 2018.'),
    ]})

escribir('normativa/revalorizacion-2013-tramos.json', {
    'tipo': 'datos', 'id': 'revalorizacion-2013-tramos',
    'title': 'Revalorización de 2013 según la cuantía de la pensión',
    'description': 'En 2013 el incremento general fue del 1 % (parametros/revalorizacion-general.json) y el de las pensiones más bajas, del 2 %. Generado por scripts/etl/mt2_actuarial.py.',
    'data': [
        regla('incremento-hasta-umbral-2013', 2, '%', '2013', 'BOE-A-2012-15764', 'Artículo 5.1, párrafo segundo',
              'las pensiones cuya cuantía no exceda de 1.000 euros mensuales o 14.000 euros en cómputo anual, se incrementarán en un dos por ciento',
              'Incremento de las pensiones de hasta 1.000 euros al mes. Entre 1.000,01 y 1.009,90 euros, el necesario para llegar a 1.020 euros.'),
        regla('umbral-mensual-2013', 1000, 'euros al mes', '2013', 'BOE-A-2012-15764', 'Artículo 5.1, párrafo segundo',
              'las pensiones cuya cuantía no exceda de 1.000 euros mensuales o 14.000 euros en cómputo anual', 'Cuantía hasta la que se aplica el incremento mayor.'),
    ]})

# ───────────── Eurostat ─────────────
B = 'https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data'
CONSULTAS = {
    'ilc_di03': (f'{B}/ilc_di03?format=JSON&lang=EN&geo=ES&sex=T&unit=EUR&statinfo=MED_EI&age=TOTAL&age=Y_LT18&age=Y18-64&age=Y_GE65&age=Y_LT65&age=Y65-74&age=Y_GE75',
                 'Mean and median income by age and sex'),
    'ilc_li02': (f'{B}/ilc_li02?format=JSON&lang=EN&geo=ES&sex=T&unit=PC&statinfo=MED_EI&rskpovth=B_40&rskpovth=B_50&rskpovth=B_60&rskpovth=B_70&age=TOTAL&age=Y_LT18&age=Y18-64&age=Y_GE65'
                 '&age=Y65-74&age=Y_GE75', 'At-risk-of-poverty rate by poverty threshold, age and sex'),
    'ilc_li45': (f'{B}/ilc_li45?format=JSON&lang=EN&geo=ES&sex=T&unit=PC&age=TOTAL&age=Y_LT18&age=Y18-64&age=Y_GE65', 'At-risk-of-poverty rate after deducting housing costs by age and sex'),
}
EDADES = (('total', 'todas las edades', 'TOTAL'), ('menos18', 'menores de 18 años', 'Y_LT18'), ('ge65', '65 y más años', 'Y_GE65'), ('ge75', '75 y más años', 'Y_GE75'))


class Cubo:
    def __init__(self, codigo):
        self.codigo, self.url, self.titulo = codigo, *CONSULTAS[codigo]
        self.d = leer(f'{RAW}/eurostat-{codigo}.json')
        if not self.d['label'].startswith(self.titulo):
            raise SystemExit(f'{codigo}: no es la tabla esperada')

    def puntos(self, desde, **claves):
        dims, tam = self.d['id'], self.d['size']
        salida = []
        for anio, t in sorted(self.d['dimension']['time']['category']['index'].items()):
            pos = 0
            for dim, n in zip(dims, tam):
                indice = self.d['dimension'][dim]['category']['index']
                pos = pos * n + (t if dim == 'time' else indice[claves[dim]] if dim in claves else 0)
            v = self.d['value'].get(str(pos))
            if v is None or int(anio) < desde:
                continue
            p = {'period': anio, 'value': v}
            if 'b' in (self.d.get('status') or {}).get(str(pos), ''):
                p['notes'] = 'Ruptura de serie, según Eurostat (marca «b»).'
            salida.append(p)
        return salida

    def serie(self, id_, titulo, unidad, puntos, notas):
        return {'id': id_, 'title': titulo, 'unit': unidad,
                'source': {'title': f'{self.titulo} ({self.codigo})', 'publisher': 'Eurostat', 'url': f'https://ec.europa.eu/eurostat/databrowser/view/{self.codigo}/default/table?lang=en'},
                'fetchedAt': FECHA, 'confidence': 'alta', 'naturaleza': 'observado',
                'notes': f'{notas} Descargado el {FECHA} de {self.url} (copia en data-raw/mt2/eurostat-{self.codigo}.json, SHA-256 {sha(f"{RAW}/eurostat-{self.codigo}.json")}).',
                'points': puntos}


di03, li02, li45 = Cubo('ilc_di03'), Cubo('ilc_li02'), Cubo('ilc_li45')
RENTA = 'Mediana de la renta disponible equivalente (escala OCDE modificada) de las personas de esa edad. La renta es la del año anterior al de la encuesta.'
escribir('internacional/eurostat-renta-mediana-mayores.json', {
    'tipo': 'datos', 'id': 'eurostat-renta-mediana-mayores',
    'title': 'Renta mediana de las personas de 65 y más años y del conjunto de la población en España (Eurostat, EU-SILC)',
    'description': 'Mediana de la renta disponible por unidad de consumo en España (ilc_di03), en euros corrientes, desde 2005: de las personas de 65 y más años, de las de 75 y más y de todas las '
                   'edades. Generado por scripts/etl/mt2_actuarial.py.',
    'series': [di03.serie(f'renta-mediana-{c}-es', f'Renta mediana por unidad de consumo, {n}, España', 'euros al año', di03.puntos(2005, age=e), RENTA)
               for c, n, e in EDADES if c != 'menos18']})

series = [li02.serie(f'riesgo-pobreza-{u}-{c}-es', f'Tasa de riesgo de pobreza con umbral del {u} % de la mediana, {n}, España', '% de la población de esa edad',
                     li02.puntos(2025, age=e, rskpovth=f'B_{u}'), f'Personas con una renta equivalente por debajo del {u} % de la mediana nacional.')
          for u in (40, 50, 60, 70) for c, n, e in EDADES]
series += [li45.serie(f'riesgo-pobreza-tras-vivienda-{c}-es', f'Tasa de riesgo de pobreza tras restar los gastos de vivienda, {n}, España', '% de la población de esa edad',
                      li45.puntos(2025, age=e), 'Tasa calculada después de restar de la renta los gastos de vivienda.') for c, n, e in EDADES if c != 'ge75']
escribir('internacional/eurostat-pobreza-sensibilidad.json', {
    'tipo': 'datos', 'id': 'eurostat-pobreza-sensibilidad',
    'title': 'Riesgo de pobreza por edad en España según el umbral y tras restar los gastos de vivienda (Eurostat, EU-SILC), 2025',
    'description': 'Tasa de riesgo de pobreza de Eurostat en España con umbrales del 40, el 50, el 60 y el 70 % de la mediana (ilc_li02) y después de restar los gastos de vivienda (ilc_li45). '
                   'Generado por scripts/etl/mt2_actuarial.py.',
    'series': series})

# ───────────── Qué mide cada indicador de pobreza de los mayores ─────────────
GLOSARIO = 'https://ec.europa.eu/eurostat/statistics-explained/index.php?title=Glossary:'
PAGINAS = {
    'arope': ('At_risk_of_poverty_or_social_exclusion_(AROPE)', 'Glossary: At risk of poverty or social exclusion (AROPE)'),
    'riesgo-pobreza': ('At-risk-of-poverty_rate', 'Glossary: At-risk-of-poverty rate'),
    'renta-equivalente': ('Equivalised_disposable_income', 'Glossary: Equivalised disposable income'),
}
PAG = f'{REPO}/data-raw/oecd/Pensions at a Glance 2025 OCDE.pdf'


def limpio(t):
    t = re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', re.sub(r'(?s)<(script|style).*?</\1>', ' ', t))))
    return re.sub(r' ([,.;:])', r'\1', t)


def glosario(id_, valor, unidad, pagina, cita, notas):
    ruta = f'{RAW}/eurostat-glosario-{pagina}.html'
    with open(ruta, encoding='utf-8') as f:
        if cita not in limpio(f.read()):
            raise SystemExit(f'{id_}: la cita no está en {pagina}')
    enlace, titulo = PAGINAS[pagina]
    return {'id': id_, 'value': valor, 'unit': unidad, 'period': '2025', 'source': {'title': titulo, 'publisher': 'Eurostat', 'url': GLOSARIO + enlace},
            'fetchedAt': FECHA, 'confidence': 'alta', 'notes': f'{notas} Página en data-raw/mt2/{os.path.basename(ruta)} (SHA-256 {sha(ruta)}).', 'quote': cita,
            'location': 'Statistics Explained, definición'}


def ocde(id_, valor, unidad, pagina, cita, lugar, notas):
    # La cita solo se comprueba donde está instalado pdftotext.
    if shutil.which('pdftotext'):
        t = subprocess.run(['pdftotext', '-f', str(pagina), '-l', str(pagina), PAG, '-'], capture_output=True, text=True, check=True).stdout
        if cita not in re.sub(r'\s+', ' ', t):
            raise SystemExit(f'{id_}: la cita no está en la página {pagina}')
    return {'id': id_, 'value': valor, 'unit': unidad, 'period': '2022',
            'source': {'title': 'Pensions at a Glance 2025: OECD and G20 Indicators', 'publisher': 'OECD (Organización para la Cooperación y el Desarrollo Económicos)',
                       'url': 'https://doi.org/10.1787/e40274c1-en', 'docId': 'paag'},
            'fetchedAt': FECHA, 'confidence': 'alta', 'notes': f'{notas} Fichero: Pensions at a Glance 2025 OCDE.pdf; SHA-256: {sha(PAG)}.', 'quote': cita,
            'location': f'{lugar}; p. {pagina - 2} del informe (pág. {pagina} del PDF)'}


escribir('internacional/medidas-pobreza-mayores.json', {
    'tipo': 'datos', 'id': 'medidas-pobreza-mayores',
    'title': 'Qué mide cada indicador de pobreza de las personas mayores: umbral, escala y edad (Eurostat y OCDE)',
    'description': 'Definición de la tasa AROPE de Eurostat y de la tasa de pobreza de renta de la OCDE para las personas mayores: qué situaciones suma, umbral de renta, escala de equivalencia y edad. '
                   'Generado por scripts/etl/mt2_actuarial.py.',
    'data': [
        glosario('eurostat-situaciones', 'Baja renta, carencia material y social severa o baja intensidad de trabajo en el hogar', 'situaciones que suma el indicador', 'arope',
                 'corresponds to the sum of persons who are either at risk of poverty, or severely materially and socially deprived or living in a household with a very low work intensity',
                 'AROPE suma tres situaciones; cada persona cuenta una vez.'),
        glosario('eurostat-umbral', 60, '% de la renta mediana', 'riesgo-pobreza', 'which is set at 60 % of the national median equivalised disposable income after social transfers',
                 'Umbral de la parte de renta del indicador.'),
        glosario('eurostat-escala', 'OCDE modificada: el primer adulto cuenta 1; cada otra persona de 14 o más años, 0,5; cada menor de 14, 0,3', 'escala de equivalencia', 'renta-equivalente',
                 '1.0 to the first adult; 0.5 to the second and each subsequent person aged 14 and over; 0.3 to each child aged under 14', 'Escala que ajusta la renta al tamaño del hogar.'),
        ocde('ocde-situaciones', 'Baja renta', 'situaciones que suma el indicador', 101,
             'the percentage of people living in households with equivalised disposable income less than 50% of the median in the total population', 'capítulo 2, definición de la tasa de pobreza de renta de los mayores',
             'Solo mide la renta.'),
        ocde('ocde-umbral', 50, '% de la renta mediana', 101, 'Share of 66+ with income less than 50% of the median equivalised household disposable income', 'figura 2.3', 'Umbral de renta.'),
        ocde('ocde-escala', 'Raíz cuadrada del número de personas del hogar', 'escala de equivalencia', 210,
             'Incomes are measured on a household basis and equivalised with the square-root equivalence scale to adjust for differences in household size', 'capítulo 7, «Definition and measurement»',
             'Escala que ajusta la renta al tamaño del hogar.'),
        ocde('ocde-edad', 66, 'años o más', 101, 'Share of 66+ with income less than 50% of the median equivalised household disposable income', 'figura 2.3', 'Edad desde la que se mide.'),
    ]})

# ───────────── Escalas de equivalencia (microdatos) ─────────────
with open(f'{RAW}/{AGREGADO}', encoding='utf-8') as f:
    filas = {(x['escala'], x['grupo']): x for x in csv.DictReader(f)}
FUENTE_ECV = {'title': 'Encuesta de Condiciones de Vida: microdatos de 2025', 'publisher': INE, 'url': WEB_ECV}
NOTA_ECV = (f'Cálculo de la web con los microdatos de la ECV de 2025. Renta disponible total del hogar del año anterior (HY020) entre el divisor de la escala; umbral y mediana, sobre la '
            f'distribución de personas con esa misma escala; pesos RB050; edad a 31 de diciembre de 2024 (RB081). Con la escala OCDE modificada (HX240) da las tasas que publican el INE y '
            f'Eurostat. Fichero: {ZIP_2025}, descargado el {FECHA}; huella en data-raw/mt2/LEEME.txt y agregado en data-raw/mt2/{AGREGADO}.')


def punto(valor, muestra, anio='2025'):
    return [{'period': anio, 'value': round(valor, 2), 'notes': f'Muestra: {muestra} personas de esa edad.'}]


def serie_ecv(id_, titulo, unidad, puntos, notas=NOTA_ECV, fuente=None):
    return {'id': id_, 'title': titulo, 'unit': unidad, 'source': fuente or FUENTE_ECV, 'fetchedAt': FECHA, 'confidence': 'media', 'naturaleza': 'derivado', 'notes': notas, 'points': puntos}


series = []
for escala, nombre in ESCALAS:
    referencia = float(filas[(escala, 'total')]['mediana'])
    for cod, edad, _, _ in GRUPOS:
        x = filas[(escala, cod)]
        for u in UMBRALES:
            series.append(serie_ecv(f'riesgo-pobreza-{escala}-{u}-{cod}', f'Tasa de riesgo de pobreza, {nombre}, umbral del {u} % de la mediana, {edad}, España', '% de la población de esa edad',
                                    punto(100 * float(x[f'pesos_bajo_{u}']) / float(x['suma_pesos']), x['personas_muestra'])))
        if cod != 'total':
            series.append(serie_ecv(f'mediana-relativa-{escala}-{cod}', f'Renta mediana respecto a la del conjunto, {nombre}, {edad}, España', '% de la renta mediana del conjunto',
                                    punto(100 * float(x['mediana']) / referencia, x['personas_muestra'])))
escribir('demografia/ine-ecv-pobreza-escalas.json', {
    'tipo': 'datos', 'id': 'ine-ecv-pobreza-escalas',
    'title': 'Riesgo de pobreza y renta mediana por edad con tres escalas de equivalencia, 2025',
    'description': 'Tasa de riesgo de pobreza (umbrales del 50 y el 60 % de la mediana) y renta mediana respecto a la del conjunto, por grupos de edad, con la escala OCDE modificada, la raíz '
                   'cuadrada del tamaño del hogar y la renta por persona. Cálculo de la web con los microdatos de la Encuesta de Condiciones de Vida del INE. Generado por scripts/etl/mt2_actuarial.py.',
    'series': series})

# ───────────── Vivienda propia sin contar a quien vive con sus padres ─────────────
MT1 = f'{REPO}/data-raw/mt1/ine-ecv-agregado.csv'
with open(MT1, encoding='utf-8') as f:
    celdas = [{k: float(v) if k == 'suma_pesos' else int(v) for k, v in x.items()} for x in csv.DictReader(f)]
NOTA_VIVIENDA = ('Cálculo de la web con los microdatos de la ECV. Porcentaje sobre las personas de esa edad en cuyo hogar no viven ni su padre ni su madre (RB220 y RB230). Numerador: el hogar es '
                 'propietario de la vivienda (HH020 = 1 en 2005; HH021 = 1 o 2 en 2025). Edad a 31 de diciembre del año anterior a la encuesta; pesos RB050. Solo hay dos años: 2005 y 2025. Mismo '
                 f'agregado que demografia/ine-ecv-vivienda-propia-edad.json (data-raw/mt1/ine-ecv-agregado.csv, SHA-256 {sha(MT1)}), a partir de {ZIP_2005} y {ZIP_2025}.')
series = []
for cod, edad, desde, hasta in GRUPOS:
    if cod not in ('e16-29', 'e30-44', 'e45-64', 'ge65'):
        continue
    puntos = []
    for anio in (2005, 2025):
        grupo = [c for c in celdas if c['encuesta'] == anio and desde <= c['edad'] <= hasta and not c['convive_con_padres']]
        propia = sum(c['suma_pesos'] for c in grupo if c['vivienda_propia'])
        puntos += punto(100 * propia / sum(c['suma_pesos'] for c in grupo), sum(c['personas_muestra'] for c in grupo), str(anio))
    series.append(serie_ecv(f'vivienda-propia-sin-padres-{cod}', f'Residen en vivienda propia, sin contar a quien vive con sus padres, {edad}, España', '% de quienes no viven con sus padres',
                            puntos, NOTA_VIVIENDA, {**FUENTE_ECV, 'title': 'Encuesta de Condiciones de Vida: microdatos de 2005 y 2025'}))
escribir('demografia/ine-ecv-vivienda-propia-sin-padres.json', {
    'tipo': 'datos', 'id': 'ine-ecv-vivienda-propia-sin-padres',
    'title': 'Personas que residen en vivienda propia entre quienes no viven con sus padres, por edad, 2005 y 2025',
    'description': 'Porcentaje de las personas de cada grupo de edad que viven en un hogar propietario de su vivienda, contando solo a quienes no conviven con su padre ni con su madre. Cálculo de la '
                   'web con los microdatos de la Encuesta de Condiciones de Vida del INE. Generado por scripts/etl/mt2_actuarial.py.',
    'series': series})
