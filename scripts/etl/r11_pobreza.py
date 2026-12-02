"""Fase R11 «Mitos y realidades»: tasa de riesgo de pobreza por edad, una fuente por fichero.

Escribe:
- data/internacional/eurostat-pobreza-edad.json: tasa de riesgo de pobreza de Eurostat (ilc_li02, umbral por debajo del 60 %
  de la mediana de la renta equivalente), 65 o más años y total de edades, España y UE-27, más las definiciones de la propia fuente
  (glosario de Statistics Explained y metadatos de EU-SILC) como datos sueltos con cita y ubicación.
- data/demografia/ine-ecv-pobreza-edad.json: tasa de riesgo de pobreza de la Encuesta de Condiciones de Vida del INE (tabla 29281),
  65 y más años y total, con y sin alquiler imputado, más las definiciones de la metodología del INE.

Los documentos de la sesión se guardan en R11_CACHE (data-raw no se modifica). `MODO=local` solo lee la caché. Las citas literales se
comprueban en el texto del documento: si no están, el script se detiene. Cada serie y cada dato lleva la URL exacta de descarga y el
SHA-256 del fichero leído. Uso: R11_CACHE=/ruta python3 -I scripts/etl/r11_pobreza.py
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

CACHE = os.environ.get('R11_CACHE', os.path.expanduser('~/.cache/pensiones-r11'))
MODO = os.environ.get('MODO', 'descargar')
FECHA = os.environ.get('FECHA_R11', '2026-12-02')
ESTAT = 'Eurostat'
INE = 'Instituto Nacional de Estadística (INE)'
API_ESTAT = ('https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/ilc_li02?geo=ES&geo=EU27_2020&age=Y_GE65&age=TOTAL&sex=T&unit=PC'
             '&format=JSON&lang=EN')
# clave -> (fichero en la caché, URL de descarga, título, organismo, URL de referencia para source.url)
DOCUMENTOS = {
    'ilc-li02': ('eurostat-ilc_li02.json', API_ESTAT,
                 'At-risk-of-poverty rate by poverty threshold, age and sex - EU-SILC and ECHP surveys (ilc_li02)', ESTAT,
                 'https://ec.europa.eu/eurostat/databrowser/view/ilc_li02/default/table?lang=en'),
    'glosario-pobreza': ('eurostat-glosario-at-risk-of-poverty-rate.html',
                         'https://ec.europa.eu/eurostat/statistics-explained/index.php?title=Glossary:At-risk-of-poverty_rate',
                         'Statistics Explained, glosario: At-risk-of-poverty rate', ESTAT,
                         'https://ec.europa.eu/eurostat/statistics-explained/index.php?title=Glossary:At-risk-of-poverty_rate'),
    'glosario-renta': ('eurostat-glosario-equivalised-disposable-income.html',
                       'https://ec.europa.eu/eurostat/statistics-explained/index.php?title=Glossary:Equivalised_disposable_income',
                       'Statistics Explained, glosario: Equivalised disposable income', ESTAT,
                       'https://ec.europa.eu/eurostat/statistics-explained/index.php?title=Glossary:Equivalised_disposable_income'),
    'esms': ('eurostat-ilc_sieusilc.html', 'https://ec.europa.eu/eurostat/cache/metadata/en/ilc_sieusilc.htm',
             'Income and living conditions (ilc_sieusilc): metadatos de referencia de EU-SILC', ESTAT,
             'https://ec.europa.eu/eurostat/cache/metadata/en/ilc_sieusilc.htm'),
    'ine-29281': ('ine-ecv-29281.json', 'https://servicios.ine.es/wstempus/js/ES/DATOS_TABLA/29281?nult=40',
                  'Encuesta de Condiciones de Vida: tasa de riesgo de pobreza por edad y sexo (tabla 29281)', INE,
                  'https://www.ine.es/jaxiT3/Tabla.htm?t=29281'),
    'ine-metodo': ('ine-ecv-metodologia.pdf', 'https://www.ine.es/daco/daco42/condivi/ecv_metodo.pdf',
                   'Encuesta de Condiciones de Vida: metodología (revisada en 2026)', INE, 'https://www.ine.es/daco/daco42/condivi/ecv_metodo.pdf'),
}


def sha256(r):
    with open(r, 'rb') as f:
        return hashlib.sha256(f.read()).hexdigest()


def ruta(clave):
    return os.path.join(CACHE, DOCUMENTOS[clave][0])


def asegura(clave):
    r = ruta(clave)
    if not os.path.exists(r):
        if MODO == 'local':
            raise SystemExit(f'Falta {r} (MODO=local)')
        os.makedirs(CACHE, exist_ok=True)
        subprocess.run(['curl', '-sS', '-L', '--max-time', '180', '-o', r, DOCUMENTOS[clave][1]], check=True)
    return r


def fuente(clave):
    _, _, titulo, organismo, url = DOCUMENTOS[clave]
    return {'title': titulo, 'publisher': organismo, 'url': url}


def nota_descarga(clave):
    return f'Descargado en la sesión el {FECHA} de {DOCUMENTOS[clave][1]} (SHA-256 del fichero leído: {sha256(ruta(clave))}).'


def norm(s):
    s = re.sub(r'\s+', ' ', s).replace(' ', ' ')
    return re.sub(r' ([,.;:])', r'\1', s).strip()


def texto_html(clave):
    t = open(asegura(clave), encoding='utf-8', errors='replace').read()
    t = re.sub(r'<script.*?</script>|<style.*?</style>', '', t, flags=re.S)
    return norm(html.unescape(re.sub(r'<[^>]+>', ' ', t)))


def paginas_pdf(clave):
    t = subprocess.run(['pdftotext', '-layout', asegura(clave), '-'], check=True, capture_output=True, text=True).stdout
    return [norm(p) for p in t.split('\f')]


def comprueba(texto, cita):
    if norm(cita) not in texto:
        raise SystemExit(f'Cita no encontrada: {cita[:90]}…')
    return cita


def pagina(clave, cita):
    for i, p in enumerate(paginas_pdf(clave), 1):
        if norm(cita) in p:
            return i
    raise SystemExit(f'Cita no encontrada en {clave}: {cita[:90]}…')


def dato_suelto(id_, clave, valor, cita, ubicacion, notas, periodo):
    return {'id': id_, 'value': valor, 'unit': 'texto', 'period': periodo, 'source': fuente(clave), 'fetchedAt': FECHA, 'confidence': 'alta',
            'quote': cita, 'location': ubicacion, 'notes': f'{notas} {nota_descarga(clave)}'}


def escribe(carpeta, id_, titulo, descripcion, series, data):
    out = {'tipo': 'datos', 'id': id_, 'title': titulo, 'description': descripcion, 'data': data, 'series': series}
    with open(f'{REPO}/data/{carpeta}/{id_}.json', 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, indent=2)
        f.write('\n')
    print('escrito', f'{carpeta}/{id_}', len(series), 'series', len(data), 'datos')


# ─────────────────────────── Eurostat ───────────────────────────
def eurostat():
    d = json.load(open(asegura('ilc-li02'), encoding='utf-8'))
    dims, sz = d['id'], d['size']

    def valor(geo, age, t):
        pos = []
        clave = {'freq': 'A', 'statinfo': 'MED_EI', 'unit': 'PC', 'rskpovth': 'B_60', 'sex': 'T', 'age': age, 'geo': geo, 'time': t}
        for dim in dims:
            pos.append(d['dimension'][dim]['category']['index'][clave[dim]])
        f = 0
        for p, n in zip(pos, sz):
            f = f * n + p
        return d['value'].get(str(f))

    cat = d['dimension']
    assert cat['rskpovth']['category']['label']['B_60'] == 'Below 60%' and cat['statinfo']['category']['label']['MED_EI'] == 'Median equivalised income'
    # Eurostat: desde 2005 la comparabilidad en el tiempo la asegura EU-SILC (hay discontinuidad entre 2001 y 2005): solo se publican esos años.
    tiempos = [t for t in cat['time']['category']['index'] if int(t) >= 2005]
    series = []
    for geo, nom_geo, id_geo in (('ES', 'España', 'es'), ('EU27_2020', 'Unión Europea (27 países)', 'ue27')):
        for age, nom_edad, id_edad in (('Y_GE65', '65 años o más', 'ge65'), ('TOTAL', 'todas las edades', 'total')):
            pts = [{'period': t, 'value': float(valor(geo, age, t))} for t in tiempos if valor(geo, age, t) is not None]
            series.append({
                'id': f'riesgo-pobreza-{id_edad}-{id_geo}',
                'title': f'Tasa de riesgo de pobreza (umbral «Below 60%» de la «Median equivalised income»; {nom_edad}; {nom_geo})',
                'unit': '% de la población de esa edad', 'source': fuente('ilc-li02'), 'fetchedAt': FECHA, 'confidence': 'alta', 'naturaleza': 'observado',
                'notes': ('Dataset ilc_li02 de Eurostat, filtro: periodicidad anual (A), estadístico «MED_EI» (Median equivalised income), umbral «B_60» (Below 60%), '
                          f'sexo T (total), unidad PC (Percentage), edad {age}, geo {geo}. Las demás cifras del dataset (otros umbrales y la media en lugar de la mediana) '
                          'no se descargan, para no mezclar umbrales. ' + nota_descarga('ilc-li02')),
                'points': pts})
    t_pobreza = texto_html('glosario-pobreza')
    t_renta = texto_html('glosario-renta')
    t_esms = texto_html('esms')
    q1 = comprueba(t_pobreza, 'The at-risk-of-poverty rate is the share of people with an equivalised disposable income (after social transfer) below the at-risk-of-poverty threshold, '
                              'which is set at 60 % of the national median equivalised disposable income after social transfers.')
    q2 = comprueba(t_pobreza, 'This indicator does not measure wealth or poverty, but low income in comparison to other residents in that country, which does not necessarily imply a low standard of living.')
    q3 = comprueba(t_renta, 'The income reference period is a fixed 12-month period (such as the previous calendar or tax year) for all countries except UK for which the income reference '
                            'period is the current year and Ireland (IE) for which the survey is continuous and income is collected for the last twelve months.')
    q4 = comprueba(t_esms, 'For all countries, the reference period for income variables in EU-SILC is the previous calendar year.')
    q5 = comprueba(t_renta, 'using the so-called modified OECD equivalence scale')
    q6 = comprueba(t_esms, 'Since 2005, comparability over time has been ensured by a common data source, EU-SILC. Due to the transition between the end of the European Community Household '
                           'Panel (ECHP) and the start of the EU-SILC, there were disruptions in series between 2001 and 2005.')
    data = [
        dato_suelto('definicion-tasa-riesgo-pobreza', 'glosario-pobreza', 'Definición de la tasa de riesgo de pobreza de Eurostat: parte de las personas cuya renta disponible equivalente queda por debajo del umbral de riesgo de pobreza, fijado como un porcentaje de la mediana nacional.',
                    q1, 'Glosario de Statistics Explained, «At-risk-of-poverty rate», primer párrafo', 'Texto de la fuente en inglés.', '2025'),
        dato_suelto('limite-indicador-pobreza', 'glosario-pobreza', 'Lo que no mide el indicador, según Eurostat.', q2,
                    'Glosario de Statistics Explained, «At-risk-of-poverty rate», primer párrafo', 'Texto de la fuente en inglés.', '2025'),
        dato_suelto('periodo-referencia-ingresos-glosario', 'glosario-renta', 'Periodo de referencia de los ingresos: un periodo fijo de doce meses, con excepciones.',
                    q3, 'Glosario de Statistics Explained, «Equivalised disposable income», último párrafo', 'Texto de la fuente en inglés.', '2021'),
        dato_suelto('periodo-referencia-ingresos-eu-silc', 'esms', 'Periodo de referencia de los ingresos de EU-SILC: el año natural anterior.', q4,
                    'Metadatos de referencia de EU-SILC (ilc_sieusilc), apartado 5, «Reference Period»', 'Texto de la fuente en inglés.', '2026'),
        dato_suelto('comparabilidad-en-el-tiempo', 'esms', 'Desde 2005 la comparabilidad en el tiempo la asegura una fuente común, EU-SILC; entre 2001 y 2005 hay discontinuidad en las series.', q6,
                    'Metadatos de referencia de EU-SILC (ilc_sieusilc), apartado 15.2, «Comparability - over time»', 'Texto de la fuente en inglés. Por eso solo se publican los años desde 2005.', '2026'),
        dato_suelto('escala-equivalencia', 'glosario-renta', 'Escala de equivalencia que usa Eurostat: la escala modificada de la OCDE.', q5,
                    'Glosario de Statistics Explained, «Equivalised disposable income»', 'Texto de la fuente en inglés.', '2021'),
    ]
    escribe('internacional', 'eurostat-pobreza-edad',
            f'Tasa de riesgo de pobreza por edad (Eurostat, EU-SILC), {tiempos[0]}-{tiempos[-1]}',
            'Tasa de riesgo de pobreza de Eurostat (ilc_li02, umbral por debajo del 60 % de la mediana de la renta equivalente) para las personas de 65 años o más y para todas las edades, '
            'en España y en la Unión Europea (27 países), con las definiciones de la propia fuente. Cada país usa su propio umbral nacional.', series, data)


# ─────────────────────────── INE ───────────────────────────
def ine():
    d = json.load(open(asegura('ine-29281'), encoding='utf-8'))
    por = {s['COD']: s for s in d}
    buscadas = (('ECV4736', 'riesgo-pobreza-ge65-sin-alquiler', '65 y más años, sin alquiler imputado', 'Ambos sexos. 65 y más años. Total Nacional. Tasa de riesgo de pobreza (renta del año anterior a la entrevista). Base 2013.'),
                ('ECV4740', 'riesgo-pobreza-total-sin-alquiler', 'todas las edades, sin alquiler imputado', 'Ambos sexos. Total. Total Nacional. Tasa de riesgo de pobreza (renta del año anterior a la entrevista). Base 2013.'),
                ('ECV4735', 'riesgo-pobreza-ge65-con-alquiler', '65 y más años, con alquiler imputado', 'Ambos sexos. 65 y más años. Total Nacional. Tasa de riesgo de pobreza (con alquiler imputado) (renta del año anterior a la entrevista). Base 2013.'))
    series = []
    for cod, id_, nom, nombre_ine in buscadas:
        s = por[cod]
        assert s['Nombre'].strip() == nombre_ine, (cod, s['Nombre'])
        pts = sorted((x['Anyo'], x['Valor']) for x in s['Data'] if x['Valor'] is not None)
        series.append({'id': id_, 'title': f'Tasa de riesgo de pobreza ({nom}; ambos sexos; total nacional)', 'unit': '% de la población de esa edad',
                       'source': fuente('ine-29281'), 'fetchedAt': FECHA, 'confidence': 'alta', 'naturaleza': 'observado',
                       'notes': (f'Serie {cod} de la tabla 29281 del INE: «{nombre_ine}». El año es el de la entrevista; la renta es la del año anterior. '
                                 + nota_descarga('ine-29281')),
                       'points': [{'period': str(a), 'value': float(v)} for a, v in pts]})
    pags = paginas_pdf('ine-metodo')
    t = ' '.join(pags)
    qs = {
        'umbral': comprueba(t, 'Siguiendo los criterios recomendados por Eurostat, este umbral se fija en el 60% de la mediana de los ingresos por unidad de consumo de las personas.'),
        'anterior': comprueba(t, 'El umbral de riesgo de pobreza se calcula cada año a partir de la distribución de los ingresos del año anterior.'),
        'tasa': comprueba(t, 'La tasa de riesgo de pobreza es el porcentaje de personas que está por debajo del umbral de pobreza.'),
        'relativo': comprueba(t, 'El riesgo de pobreza es un indicador relativo que mide desigualdad. No mide pobreza absoluta, sino cuántas personas tienen ingresos bajos en relación al conjunto de la población.'),
        'alquiler': comprueba(t, 'El valor que se imputa es el equivalente al alquiler que se pagaría en el mercado por una vivienda similar a la ocupada, menos cualquier alquiler realmente abonado.'),
        'tablas': comprueba(t, 'En las tablas de INEbase, los distintos indicadores basados en la renta del hogar se calculan también considerando el alquiler imputado.'),
    }
    pg = {k: pagina('ine-metodo', v) for k, v in qs.items()}
    ubic = lambda k, ap: f'Metodología de la ECV, apartado {ap}, página {pg[k]} del documento'  # noqa: E731
    nota = 'Texto de la fuente en español.'
    data = [
        dato_suelto('definicion-tasa-riesgo-pobreza-ine', 'ine-metodo', 'Definición de la tasa de riesgo de pobreza del INE: porcentaje de personas por debajo del umbral, fijado como un porcentaje de la mediana de los ingresos por unidad de consumo.',
                    f'{qs["umbral"]} {qs["tasa"]}', ubic('umbral', '15.2, «Riesgo de pobreza»'), nota, '2026'),
        dato_suelto('referencia-ingresos-ine', 'ine-metodo', 'El umbral se calcula con la distribución de los ingresos del año anterior.', qs['anterior'],
                    ubic('anterior', '15.2, «Riesgo de pobreza»'), nota, '2026'),
        dato_suelto('limite-indicador-ine', 'ine-metodo', 'El indicador es relativo: no mide pobreza absoluta.', qs['relativo'],
                    ubic('relativo', '15.2, «Riesgo de pobreza»'), nota, '2026'),
        dato_suelto('alquiler-imputado-ine', 'ine-metodo', 'Qué es el alquiler imputado y que las tablas lo calculan también con él.',
                    f'{qs["alquiler"]} {qs["tablas"]}', ubic('alquiler', '10.4, «Alquiler imputado»'), nota, '2026'),
    ]
    escribe('demografia', 'ine-ecv-pobreza-edad',
            f'Tasa de riesgo de pobreza por edad (INE, Encuesta de Condiciones de Vida), {series[0]["points"][0]["period"]}-{series[0]["points"][-1]["period"]}',
            'Tasa de riesgo de pobreza de la Encuesta de Condiciones de Vida del INE (tabla 29281) para las personas de 65 y más años y para todas las edades, con y sin alquiler imputado, '
            'con las definiciones de la metodología del INE. La renta es la del año anterior a la entrevista.', series, data)


if __name__ == '__main__':
    eurostat()
    ine()
