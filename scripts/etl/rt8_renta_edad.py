"""Fase RT8: renta y riesgo de pobreza por grupos de edad (Eurostat EU-SILC e INE ECV). Datos sin publicar.

Lee las descargas de data-raw/rt8/ (las baja si faltan; `MODO=local` solo lee) y escribe en data/sin-publicar/renta-por-edad/:
- eurostat-renta-edad.json: renta disponible equivalente (ilc_di03, media y mediana, euros y PPA) y cociente de la mediana 65+ frente a menores de 65 (ilc_pnp2).
- eurostat-pobreza-edad-detalle.json: riesgo de pobreza por edad (ilc_li02, 60 % de la mediana), tras gastos de vivienda (ilc_li45) y con umbral anclado en 2008 y en 2019 (ilc_li22b, ilc_li22).
- ine-renta-edad.json: renta media por persona y por unidad de consumo, con y sin alquiler imputado (ECV, tabla 9942).
- ine-pobreza-edad-detalle.json: riesgo de pobreza por edad (tabla 29281) y con umbral fijo de 2008 (tabla 59962), con y sin alquiler imputado.
España y UE-27 (solo Eurostat), ambos sexos. Las marcas de Eurostat (ruptura, estimado) van en las notas de cada punto.
Las citas de definiciones se comprueban en el documento descargado: si no están, el script se detiene.
Uso: python3 -I scripts/etl/rt8_renta_edad.py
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

RAW = f'{REPO}/data-raw/rt8'
# SALIDA_RT8 la usa la prueba de reproducibilidad para no tocar el repositorio.
SALIDA = os.environ.get('SALIDA_RT8', f'{REPO}/data/sin-publicar/renta-por-edad')
MODO = os.environ.get('MODO', 'descargar')
FECHA = '2026-12-22'
ESTAT = 'Eurostat'
INE = 'Instituto Nacional de Estadística (INE)'
API = 'https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/{ds}?format=JSON&lang=EN&geo=ES&geo=EU27_2020{extra}'
WEB = 'https://ec.europa.eu/eurostat/databrowser/view/{ds}/default/table?lang=en'
INE_API = 'https://servicios.ine.es/wstempus/js/ES/DATOS_TABLA/{t}?nult=40'
INE_WEB = 'https://www.ine.es/jaxiT3/Tabla.htm?t={t}'
GLOSARIO = 'https://ec.europa.eu/eurostat/statistics-explained/index.php?title=Glossary:{t}'


def edades(*cods):
    return ''.join(f'&age={c}' for c in cods)


EDADES_RENTA = ('TOTAL', 'Y_LT18', 'Y16-24', 'Y18-24', 'Y25-49', 'Y50-64', 'Y18-64', 'Y_GE65', 'Y65-74', 'Y_GE75')
EDADES_POBREZA = ('TOTAL', 'Y_LT18', 'Y16-29', 'Y18-24', 'Y25-49', 'Y50-64', 'Y18-64', 'Y_GE65', 'Y65-74', 'Y_GE75')
EDADES_CORTAS = ('TOTAL', 'Y_LT18', 'Y18-64', 'Y_GE65')

# fichero en data-raw/rt8 -> URL de descarga
DESCARGAS = {
    'eurostat-ilc_di03.json': API.format(ds='ilc_di03', extra='&sex=T&unit=EUR&unit=PPS' + edades(*EDADES_RENTA)),
    'eurostat-ilc_pnp2.json': API.format(ds='ilc_pnp2', extra='&sex=T'),
    'eurostat-ilc_li02.json': API.format(ds='ilc_li02', extra='&sex=T&unit=PC&statinfo=MED_EI&rskpovth=B_60' + edades(*EDADES_POBREZA)),
    'eurostat-ilc_li45.json': API.format(ds='ilc_li45', extra='&sex=T&unit=PC' + edades(*EDADES_CORTAS)),
    'eurostat-ilc_li22.json': API.format(ds='ilc_li22', extra='&sex=T' + edades(*EDADES_CORTAS)),
    'eurostat-ilc_li22b.json': API.format(ds='ilc_li22b', extra='&sex=T' + edades(*EDADES_CORTAS)),
    'ine-ecv-9942.json': INE_API.format(t=9942),
    'ine-ecv-29281.json': INE_API.format(t=29281),
    'ine-ecv-59962.json': INE_API.format(t=59962),
    'eurostat-glosario-renta-equivalente.html': GLOSARIO.format(t='Equivalised_disposable_income'),
    'eurostat-glosario-riesgo-pobreza.html': GLOSARIO.format(t='At-risk-of-poverty_rate'),
    'eurostat-glosario-cociente-renta-mediana.html': GLOSARIO.format(t='Relative_median_income_ratio'),
    'eurostat-ilc_sieusilc.html': 'https://ec.europa.eu/eurostat/cache/metadata/en/ilc_sieusilc.htm',
    'ine-ecv-metodologia.pdf': 'https://www.ine.es/daco/daco42/condivi/ecv_metodo.pdf',
}


def ruta(f):
    r = f'{RAW}/{f}'
    if not os.path.exists(r):
        if MODO == 'local':
            raise SystemExit(f'Falta {r} (MODO=local)')
        os.makedirs(RAW, exist_ok=True)
        subprocess.run(['curl', '-sS', '-L', '--fail', '--max-time', '300', '-o', r, DESCARGAS[f]], check=True)
    return r


def sha(f):
    with open(ruta(f), 'rb') as h:
        return hashlib.sha256(h.read()).hexdigest()


def descarga(f):
    return f'Descargado el {FECHA} de {DESCARGAS[f]} (copia en data-raw/rt8/{f}, SHA-256 {sha(f)}).'


# ───────────── Eurostat ─────────────
GEOS = (('ES', 'es', 'España'), ('EU27_2020', 'ue27', 'Unión Europea (27 países)'))
ID_EDAD = {'TOTAL': 'total', 'Y_LT18': 'menos18', 'Y16-24': 'e16-24', 'Y16-29': 'e16-29', 'Y18-24': 'e18-24', 'Y25-49': 'e25-49',
           'Y50-64': 'e50-64', 'Y18-64': 'e18-64', 'Y_GE65': 'ge65', 'Y65-74': 'e65-74', 'Y_GE75': 'ge75'}
NOM_EDAD = {'TOTAL': 'todas las edades', 'Y_LT18': 'menos de 18 años', 'Y16-24': 'de 16 a 24 años', 'Y16-29': 'de 16 a 29 años',
            'Y18-24': 'de 18 a 24 años', 'Y25-49': 'de 25 a 49 años', 'Y50-64': 'de 50 a 64 años', 'Y18-64': 'de 18 a 64 años',
            'Y_GE65': '65 años o más', 'Y65-74': 'de 65 a 74 años', 'Y_GE75': '75 años o más'}
MARCAS = {'b': 'Ruptura de la serie en este año (marca «b» de Eurostat).', 'e': 'Valor estimado (marca «e» de Eurostat).',
          'u': 'Fiabilidad baja (marca «u» de Eurostat).', 'p': 'Valor provisional (marca «p» de Eurostat).'}


def puntos(fich, sel):
    """Puntos (año, valor, nota) de un JSON-stat de Eurostat para los códigos de `sel` (resto de dimensiones con un solo valor)."""
    with open(ruta(fich), encoding='utf-8') as h:
        d = json.load(h)
    ids, size = d['id'], d['size']
    cats = {k: d['dimension'][k]['category']['index'] for k in ids}
    for k in ids:
        if k != 'time' and k not in sel and len(cats[k]) != 1:
            raise SystemExit(f'{fich}: dimensión sin fijar {k}')
    salida = []
    estados = d.get('status', {})
    for t, it in sorted(cats['time'].items()):
        pos = 0
        for k, n in zip(ids, size):
            i = it if k == 'time' else cats[k][sel[k]] if k in sel else 0
            pos = pos * n + i
        v = d['value'].get(str(pos))
        if v is None:
            continue
        marca = estados.get(str(pos), '')
        desconocidas = set(marca) - set(MARCAS)
        if desconocidas:
            raise SystemExit(f'{fich}: marca no prevista {marca!r}')
        p = {'period': t, 'value': float(v)}
        if marca:
            p['notes'] = ' '.join(MARCAS[m] for m in marca)
        salida.append(p)
    return salida


def serie(id_, titulo, unidad, fich, fuente, nota, pts, naturaleza='observado'):
    return {'id': id_, 'title': titulo, 'unit': unidad, 'source': fuente, 'fetchedAt': FECHA, 'confidence': 'alta',
            'naturaleza': naturaleza, 'notes': f'{nota} {descarga(fich)}', 'points': pts}


def estat_fuente(ds, titulo):
    return {'title': f'{titulo} ({ds})', 'publisher': ESTAT, 'url': WEB.format(ds=ds)}


def series_eurostat(ds, titulo_ds, id_, nom, unidad, fich, sel, edad, nota, series):
    for geo, idg, nomg in GEOS:
        pts = puntos(fich, {**sel, 'geo': geo, 'age': edad}) if edad else puntos(fich, {**sel, 'geo': geo})
        if not pts:
            continue
        sufijo = f'-{ID_EDAD[edad]}' if edad else ''
        et = f'; {NOM_EDAD[edad]}' if edad else ''
        series.append(serie(f'{id_}{sufijo}-{idg}', f'{nom}{et}; {nomg}', unidad, fich, estat_fuente(ds, titulo_ds), nota, pts))


RENTA_NOTA = ('Renta disponible equivalente por persona: renta monetaria del hogar después de impuestos y cotizaciones, dividida entre las unidades de consumo '
              '(escala OCDE modificada) y asignada a cada miembro; sin alquiler imputado. La renta es la del año anterior a la encuesta. Sin umbral: es una renta, no una tasa.')
POBREZA_NOTA = ('Umbral: 60 % de la mediana nacional de la renta disponible equivalente del mismo año (dataset ilc_li02, filtro «Below 60%», «Median equivalised income»). '
                'El umbral cambia cada año y es propio de cada país; no incluye alquiler imputado. La renta es la del año anterior a la encuesta.')


def eurostat():
    renta = []
    for edad in EDADES_RENTA:
        for est, ide, nom in (('MED_EI', 'mediana', 'Renta disponible equivalente mediana'), ('MEAN_EI', 'media', 'Renta disponible equivalente media')):
            for uni, idu, unidad in (('EUR', 'eur', 'euros al año'), ('PPS', 'ppa', 'PPA (estándar de poder de compra) al año')):
                series_eurostat('ilc_di03', 'Mean and median income by age and sex', f'renta-{ide}-{idu}', f'{nom} ({idu.upper()})', unidad,
                                'eurostat-ilc_di03.json', {'statinfo': est, 'unit': uni, 'sex': 'T'}, edad, RENTA_NOTA, renta)
    series_eurostat('ilc_pnp2', 'Relative median income ratio (65+)', 'cociente-renta-mediana-65-mas', 'Cociente de la renta mediana equivalente (65 o más frente a menores de 65)',
                    'razón', 'eurostat-ilc_pnp2.json', {'statinfo': 'R_MED_I', 'sex': 'T'}, None,
                    'Mediana de la renta disponible equivalente de los mayores de 65 años dividida por la de los menores de 65 (definición del glosario de Eurostat). Sin umbral.', renta)

    pobreza = []
    for edad in EDADES_POBREZA:
        series_eurostat('ilc_li02', 'At-risk-of-poverty rate by poverty threshold, age and sex', 'pobreza-60-mediana', 'Riesgo de pobreza (umbral 60 % de la mediana)',
                        '% de la población de esa edad', 'eurostat-ilc_li02.json', {'statinfo': 'MED_EI', 'rskpovth': 'B_60', 'sex': 'T', 'unit': 'PC'}, edad, POBREZA_NOTA, pobreza)
    otros = (
        ('ilc_li45', 'At-risk-of-poverty rate after deducting housing costs by age and sex', 'pobreza-tras-vivienda', 'Riesgo de pobreza tras restar los gastos de vivienda',
         {'sex': 'T', 'unit': 'PC'},
         'Umbral y renta según el nombre del dataset: riesgo de pobreza después de restar los gastos de vivienda de la renta. Los metadatos descargados no describen el cálculo del umbral: comprobarlo antes de publicar.'),
        ('ilc_li22b', 'At-risk-of-poverty rate anchored at a fixed moment in time (2008) by age and sex', 'pobreza-anclada-2008', 'Riesgo de pobreza con umbral anclado en 2008',
         {'statinfo': 'MED_EI', 'unit': 'PC', 'rskpovth': 'B_60', 'sex': 'T'},
         'Umbral: el 60 % de la mediana de 2008, fijado en ese año (nombre del dataset y filtros «Below 60%», «Median equivalised income»); se compara con la renta de cada año.'),
        ('ilc_li22', 'At-risk-of-poverty rate anchored at a fixed moment in time (2019) by age and sex', 'pobreza-anclada-2019', 'Riesgo de pobreza con umbral anclado en 2019',
         {'statinfo': 'MED_EI', 'rskpovth': 'B_60', 'sex': 'T', 'unit': 'PC'},
         'Umbral: el 60 % de la mediana de 2019, fijado en ese año (nombre del dataset y filtros «Below 60%», «Median equivalised income»); se compara con la renta de cada año.'),
    )
    for ds, titulo, id_, nom, sel, nota in otros:
        for edad in EDADES_CORTAS:
            series_eurostat(ds, titulo, id_, nom, '% de la población de esa edad', f'eurostat-{ds}.json', sel, edad, nota, pobreza)
    return renta, pobreza


# ───────────── INE ─────────────
INE_EDAD = {'Total': 'total', 'Menores de 16 años': 'menos16', 'De 16 a 29 años': 'e16-29', 'De 30 a 44 años': 'e30-44', 'De 45 a 64 años': 'e45-64',
            '65 y más años': 'ge65', 'Menos de 18 años': 'menos18', 'De 18 a 64 años': 'e18-64'}
INE_RENTA = {
    'Renta neta media por persona': ('renta-persona', 'Renta neta media por persona'),
    'Renta media por persona (con alquiler imputado)': ('renta-persona-alquiler', 'Renta media por persona, con alquiler imputado'),
    'Renta media por unidad de consumo': ('renta-uc', 'Renta media por unidad de consumo'),
    'Renta media por unidad de consumo (con alquiler imputado)': ('renta-uc-alquiler', 'Renta media por unidad de consumo, con alquiler imputado'),
}
INE_POBREZA = {
    29281: {'Tasa de riesgo de pobreza (renta del año anterior a la entrevista)': ('pobreza-60-mediana', 'Riesgo de pobreza'),
            'Tasa de riesgo de pobreza (con alquiler imputado) (renta del año anterior a la entrevista)': ('pobreza-60-mediana-alquiler', 'Riesgo de pobreza, con alquiler imputado')},
    59962: {'Tasa de riesgo de pobreza con umbral fijo año 2008 (renta del año anterior a la entrevista)': ('pobreza-anclada-2008', 'Riesgo de pobreza con umbral fijo de 2008'),
            'Tasa de riesgo de pobreza con umbral fijo año 2008 (con alquiler imputado) (renta del año anterior a la entrevista)': ('pobreza-anclada-2008-alquiler', 'Riesgo de pobreza con umbral fijo de 2008, con alquiler imputado')},
}
# En la tabla 29281, el total de ambos sexos con alquiler imputado (serie ECV4739) lleva un nombre propio (indicador ODS 1.2.1).
ALIAS_INE = {'Población en riesgo de pobreza relativa (ingresos < 60% mediana) con alquiler imputado (ODS 1.2.1)':
             'Ambos sexos. Total. Total Nacional. Tasa de riesgo de pobreza (con alquiler imputado) (renta del año anterior a la entrevista). Base 2013.'}
NOTA_UC = ('Renta media por unidad de consumo del hogar (escala OCDE modificada) asignada a cada persona; las cifras «con alquiler imputado» añaden el alquiler '
           'que se pagaría por la vivienda propia o cedida. ')
NOTA_UMBRAL = 'Umbral: 60 % de la mediana de los ingresos por unidad de consumo de las personas, calculado cada año. '
NOTA_UMBRAL_FIJO = 'Umbral: 60 % de la mediana de 2008, fijado en ese año (nombre de la tabla del INE). '


def ine_series(tabla, conceptos, titulo_tabla, unidad, nota, series):
    fich = f'ine-ecv-{tabla}.json'
    with open(ruta(fich), encoding='utf-8') as h:
        d = json.load(h)
    encontradas = 0
    for s in d:
        nombre = s['Nombre'].strip()
        partes = [p.strip() for p in ALIAS_INE.get(nombre, nombre).split('. ') if p.strip()]
        if 'Ambos sexos' not in partes:
            continue
        edad = next((p for p in partes if p in INE_EDAD), None)
        concepto = next((p for p in partes if p in conceptos), None)
        if edad is None or concepto is None:
            continue
        id_, nom = conceptos[concepto]
        pts = sorted((x['Anyo'], x['Valor']) for x in s['Data'] if x['Valor'] is not None)
        fuente = {'title': f'Encuesta de Condiciones de Vida: {titulo_tabla} (tabla {tabla})', 'publisher': INE, 'url': INE_WEB.format(t=tabla)}
        series.append(serie(f'{id_}-{INE_EDAD[edad]}', f'{nom}; {edad[0].lower() + edad[1:]}; España', unidad, fich, fuente,
                            f'{nota}Serie {s["COD"]} del INE: «{s["Nombre"].strip()}». El año es el de la encuesta; la renta, la del año anterior.',
                            [{'period': str(a), 'value': float(v)} for a, v in pts]))
        encontradas += 1
    if encontradas != len(INE_EDAD) * len(conceptos):
        raise SystemExit(f'Tabla {tabla}: {encontradas} series, se esperaban {len(INE_EDAD) * len(conceptos)}')


def ine():
    renta, pobreza = [], []
    ine_series(9942, INE_RENTA, 'renta por persona y unidad de consumo por edad y sexo', 'euros al año', NOTA_UC, renta)
    ine_series(29281, INE_POBREZA[29281], 'tasa de riesgo de pobreza por edad y sexo', '% de la población de esa edad', NOTA_UMBRAL, pobreza)
    ine_series(59962, INE_POBREZA[59962], 'tasa de riesgo de pobreza con umbral fijo de 2008 por edad y sexo', '% de la población de esa edad', NOTA_UMBRAL_FIJO, pobreza)
    return renta, pobreza


# ───────────── Definiciones (citas comprobadas en los documentos descargados) ─────────────
def norm(s):
    return re.sub(r' ([,.;:])', r'\1', re.sub(r'\s+', ' ', s.replace('\xa0', ' '))).strip()


def texto(fich):
    if fich.endswith('.pdf'):
        # El texto extraído se guarda junto al PDF para no depender de pdftotext al reproducir.
        r = f'{RAW}/{fich[:-4]}.txt'
        if not os.path.exists(r):
            subprocess.run(['pdftotext', '-layout', ruta(fich), r], check=True)
        with open(r, encoding='utf-8') as h:
            return norm(h.read())
    with open(ruta(fich), encoding='utf-8', errors='replace') as h:
        t = h.read()
    t = re.sub(r'<script.*?</script>|<style.*?</style>', '', t, flags=re.S)
    return norm(html.unescape(re.sub(r'<[^>]+>', ' ', t)))


def definicion(id_, valor, fich, titulo, organismo, cita, ubicacion, periodo='2026'):
    if norm(cita) not in texto(fich):
        raise SystemExit(f'Cita no encontrada en {fich}: {cita[:80]}…')
    return {'id': id_, 'value': valor, 'unit': 'texto', 'period': periodo, 'source': {'title': titulo, 'publisher': organismo, 'url': DESCARGAS[fich]},
            'fetchedAt': FECHA, 'confidence': 'alta', 'quote': cita, 'location': ubicacion, 'notes': descarga(fich)}


def definiciones_eurostat_renta():
    g = 'eurostat-glosario-renta-equivalente.html'
    return [
        definicion('definicion-renta-equivalente', 'Renta disponible equivalente: la del hogar tras impuestos y cotizaciones, dividida entre adultos equivalentes.', g,
                   'Statistics Explained, glosario: Equivalised disposable income', ESTAT,
                   'The equivalised disposable income is the total income of a household, after tax and other deductions, that is available for spending or saving, divided by the number of household members converted into equalised adults',
                   'Primer párrafo'),
        definicion('renta-equivalente-solo-monetaria', 'Se suman las rentas monetarias (sin alquiler imputado).', g,
                   'Statistics Explained, glosario: Equivalised disposable income', ESTAT,
                   'all monetary incomes received from any source by each member of a household are added up', 'Lista de los tres pasos del cálculo'),
        definicion('definicion-cociente-renta-mediana', 'Cociente entre la renta mediana equivalente de los mayores de 65 años y la de los menores de 65.', 'eurostat-glosario-cociente-renta-mediana.html',
                   'Statistics Explained, glosario: Relative median income ratio', ESTAT,
                   'The relative median income ratio is defined as the ratio of the median equivalised disposable income of people aged above 65 to the median equivalised disposable income of those aged below 65.',
                   'Primer párrafo'),
        definicion('comparabilidad-en-el-tiempo', 'Entre 2001 y 2005 hay discontinuidad (paso del panel de hogares europeo a EU-SILC).', 'eurostat-ilc_sieusilc.html',
                   'Income and living conditions (ilc_sieusilc): metadatos de referencia de EU-SILC', ESTAT,
                   'Due to the transition between the end of the European Community Household Panel (ECHP) and the start of the EU-SILC, there were disruptions in series between 2001 and 2005.',
                   'Apartado 15.2, «Comparability - over time»'),
    ]


def definiciones_eurostat_pobreza():
    return [definicion('definicion-riesgo-pobreza', 'Umbral: 60 % de la mediana nacional de la renta disponible equivalente tras transferencias sociales.',
                       'eurostat-glosario-riesgo-pobreza.html', 'Statistics Explained, glosario: At-risk-of-poverty rate', ESTAT,
                       'which is set at 60 % of the national median equivalised disposable income after social transfers.', 'Primer párrafo')]


def definiciones_ine():
    m = 'ine-ecv-metodologia.pdf'
    t = 'Encuesta de Condiciones de Vida: metodología (revisada en 2026)'
    return [
        definicion('definicion-unidad-consumo', 'Escala de la OCDE modificada: peso 1 el primer adulto, 0,5 los demás adultos y 0,3 los menores de 14 años.', m, t, INE,
                   'de la OCDE modificada, que concede un peso de 1 al primer adulto, un peso de 0,5 a los demás adultos y un peso de 0,3 a los menores de 14 años.',
                   'Apartado 15.1, unidades de consumo'),
        definicion('definicion-umbral-pobreza', 'Umbral: 60 % de la mediana de los ingresos por unidad de consumo de las personas, calculado con la renta del año anterior.', m, t, INE,
                   'este umbral se fija en el 60% de la mediana de los ingresos por unidad de consumo de las personas.', 'Apartado 15.2, «Riesgo de pobreza»'),
        definicion('definicion-alquiler-imputado', 'El alquiler imputado es el alquiler de mercado de una vivienda similar, menos el alquiler realmente pagado.', m, t, INE,
                   'El valor que se imputa es el equivalente al alquiler que se pagaría en el mercado por una vivienda similar a la ocupada, menos cualquier alquiler realmente abonado.',
                   'Apartado 10.4, «Alquiler imputado»'),
        definicion('ruptura-2013-reconstruida', 'La metodología de la renta cambió en 2013 y el INE reconstruyó las series desde 2008 con la nueva.', m, t, INE,
                   'Se han reconstruido los microdatos desde la encuesta de 2008 con la nueva metodología, garantizando la comparabilidad de los indicadores de renta con los datos de 2013.',
                   'Apartado sobre la recogida de la renta (ficheros administrativos)'),
    ]


def escribe(id_, titulo, descripcion, series, data):
    os.makedirs(SALIDA, exist_ok=True)
    out = {'tipo': 'datos', 'id': id_, 'title': titulo, 'description': descripcion, 'data': data, 'series': series}
    if not data:
        del out['data']
    with open(f'{SALIDA}/{id_}.json', 'w', encoding='utf-8') as h:
        json.dump(out, h, ensure_ascii=False, indent=2)
        h.write('\n')
    print('escrito', id_, len(series), 'series', len(data), 'definiciones')


SIN_PUBLICAR = 'Datos sin publicar: ninguna página los usa (docs/DATOS_RENTA_POR_EDAD.md). '


def main():
    renta, pobreza = eurostat()
    escribe('eurostat-renta-edad', 'Renta disponible equivalente por edad (Eurostat, EU-SILC)',
            SIN_PUBLICAR + 'Media y mediana de la renta disponible equivalente por grupos de edad, España y UE-27, y cociente de la mediana de 65 o más años frente a menores de 65.',
            renta, definiciones_eurostat_renta())
    escribe('eurostat-pobreza-edad-detalle', 'Riesgo de pobreza por grupos de edad (Eurostat, EU-SILC)',
            SIN_PUBLICAR + 'Tasa de riesgo de pobreza por grupos de edad, con umbral anual, tras gastos de vivienda y con umbral anclado, España y UE-27.',
            pobreza, definiciones_eurostat_pobreza())
    renta_i, pobreza_i = ine()
    escribe('ine-renta-edad', 'Renta por edad (INE, Encuesta de Condiciones de Vida)',
            SIN_PUBLICAR + 'Renta media por persona y por unidad de consumo por grupos de edad, con y sin alquiler imputado, España.', renta_i, definiciones_ine())
    escribe('ine-pobreza-edad-detalle', 'Riesgo de pobreza por grupos de edad (INE, Encuesta de Condiciones de Vida)',
            SIN_PUBLICAR + 'Tasa de riesgo de pobreza por grupos de edad, con umbral anual y con umbral fijo de 2008, con y sin alquiler imputado, España.',
            pobreza_i, definiciones_ine())


if __name__ == '__main__':
    main()
