"""Fase RC «Escala del gasto en pensiones»: gasto de las Administraciones Públicas por función (COFOG).

Escribe data/internacional/eurostat-cofog-espana.json: las diez divisiones del primer nivel de la clasificación funcional COFOG
(Eurostat, gov_10a_exp, sector S13 «General government», indicador TE «Total general government expenditure», unidad MIO_EUR,
España), una serie por división con los rótulos de la propia fuente, más las definiciones de Eurostat (glosario de COFOG, glosario
del sector, metadatos del conjunto) como datos sueltos con cita literal y ubicación.

El total («TOTAL») se descarga solo para comprobar que las diez divisiones suman el total en cada año (tolerancia de redondeo de
la fuente); no se publica como serie. Los documentos de la sesión se guardan en RC_CACHE (data-raw no se modifica). `MODO=local`
solo lee la caché. Las citas literales se comprueban en el texto del documento: si no están, el script se detiene. Cada serie y
cada dato lleva la URL de descarga y el SHA-256 del fichero leído. Uso: RC_CACHE=/ruta python3 -I scripts/etl/rc_cofog.py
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

CACHE = os.environ.get('RC_CACHE', os.path.expanduser('~/.cache/pensiones-rc'))
MODO = os.environ.get('MODO', 'descargar')
FECHA = os.environ.get('FECHA_RC', '2026-12-02')
ESTAT = 'Eurostat'
DIVISIONES = ['GF01', 'GF02', 'GF03', 'GF04', 'GF05', 'GF06', 'GF07', 'GF08', 'GF09', 'GF10']
PARAMS = '&'.join(['geo=ES', 'sector=S13', 'unit=MIO_EUR', 'na_item=TE'] + [f'cofog99={c}' for c in ['TOTAL', *DIVISIONES]] + ['format=JSON', 'lang=EN'])
API = f'https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/gov_10a_exp?{PARAMS}'
URL_DATASET = 'https://ec.europa.eu/eurostat/databrowser/view/gov_10a_exp/default/table?lang=en'
# clave -> (fichero en la caché, URL de descarga, título, URL de referencia para source.url)
DOCUMENTOS = {
    'gov-10a-exp': ('eurostat-gov_10a_exp-es.json', API, 'General government expenditure by function (COFOG) (gov_10a_exp)', URL_DATASET),
    'cofog': ('eurostat-glosario-cofog.html',
              'https://ec.europa.eu/eurostat/statistics-explained/index.php?title=Glossary:Classification_of_the_functions_of_government_(COFOG)',
              'Statistics Explained, glosario: Classification of the functions of government (COFOG)',
              'https://ec.europa.eu/eurostat/statistics-explained/index.php?title=Glossary:Classification_of_the_functions_of_government_(COFOG)'),
    'sector': ('eurostat-glosario-general-government.html',
               'https://ec.europa.eu/eurostat/statistics-explained/index.php?title=Glossary:General_government_sector',
               'Statistics Explained, glosario: General government sector',
               'https://ec.europa.eu/eurostat/statistics-explained/index.php?title=Glossary:General_government_sector'),
    'esms': ('eurostat-gov_10a_exp_esms.html', 'https://ec.europa.eu/eurostat/cache/metadata/en/gov_10a_exp_esms.htm',
             'General government expenditure by function (COFOG) (gov_10a_exp): metadatos de referencia',
             'https://ec.europa.eu/eurostat/cache/metadata/en/gov_10a_exp_esms.htm'),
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
    _, _, titulo, url = DOCUMENTOS[clave]
    return {'title': titulo, 'publisher': ESTAT, 'url': url}


def nota_descarga(clave):
    return f'Descargado en la sesión el {FECHA} de {DOCUMENTOS[clave][1]} (SHA-256 del fichero leído: {sha256(ruta(clave))}).'


def norm(s):
    s = re.sub(r'\s+', ' ', s).replace(' ', ' ')
    return re.sub(r' ([,.;:])', r'\1', s).strip()


def texto_html(clave):
    t = open(asegura(clave), encoding='utf-8', errors='replace').read()
    t = re.sub(r'<script.*?</script>|<style.*?</style>', '', t, flags=re.S)
    return norm(html.unescape(re.sub(r'<[^>]+>', ' ', t)))


def comprueba(texto, cita):
    if norm(cita) not in texto:
        raise SystemExit(f'Cita no encontrada: {cita[:90]}…')
    return cita


def dato_suelto(id_, clave, valor, cita, ubicacion, periodo):
    return {'id': id_, 'value': valor, 'unit': 'texto', 'period': periodo, 'source': fuente(clave), 'fetchedAt': FECHA, 'confidence': 'alta',
            'quote': cita, 'location': ubicacion, 'notes': f'Texto de la fuente en inglés. {nota_descarga(clave)}'}


def main():
    d = json.load(open(asegura('gov-10a-exp'), encoding='utf-8'))
    dims, tam = d['id'], d['size']
    cat = d['dimension']
    assert cat['sector']['category']['label'] == {'S13': 'General government'}
    assert cat['unit']['category']['label'] == {'MIO_EUR': 'Million euro'}
    assert cat['na_item']['category']['label'] == {'TE': 'Total general government expenditure'}
    assert cat['geo']['category']['label'] == {'ES': 'Spain'}
    rotulos = cat['cofog99']['category']['label']
    tiempos = list(cat['time']['category']['index'])
    estado = d.get('status', {})

    def posicion(codigo, t):
        clave = {'freq': 'A', 'unit': 'MIO_EUR', 'sector': 'S13', 'na_item': 'TE', 'geo': 'ES', 'cofog99': codigo, 'time': t}
        f = 0
        for dim, n in zip(dims, tam):
            f = f * n + cat[dim]['category']['index'][clave[dim]]
        return f

    def valor(codigo, t):
        return d['value'].get(str(posicion(codigo, t)))

    # Comprobación de coherencia: las diez divisiones suman el total (tolerancia de redondeo de la fuente).
    desvio = 0.0
    for t in tiempos:
        total = valor('TOTAL', t)
        partes = [valor(c, t) for c in DIVISIONES]
        if total is None or any(p is None for p in partes):
            continue
        desvio = max(desvio, abs(sum(partes) - total))
    assert desvio <= 1.0, f'Las divisiones no suman el total (desvío máximo {desvio} M€)'

    series = []
    for codigo in DIVISIONES:
        pts, prov = [], []
        for t in tiempos:
            v = valor(codigo, t)
            if v is None:
                continue
            pts.append({'period': t, 'value': float(v)})
            if estado.get(str(posicion(codigo, t))) == 'p':
                prov.append(t)
        nota_prov = (f' Años con la marca «p» (provisional) de la fuente: {", ".join(prov)}.' if prov else ' Ningún año lleva la marca de provisional.')
        series.append({
            'id': f'gasto-{codigo.lower()}-es',
            'title': f'{rotulos[codigo]} ({codigo}), gasto de las Administraciones Públicas, España',
            'unit': 'millones de euros corrientes',
            'source': fuente('gov-10a-exp'), 'fetchedAt': FECHA, 'confidence': 'alta', 'naturaleza': 'observado',
            'notes': (f'Dataset gov_10a_exp de Eurostat, filtro: periodicidad anual (A), sector S13 (General government), indicador TE (Total general government expenditure), '
                      f'unidad MIO_EUR (Million euro), cofog99 {codigo} («{rotulos[codigo]}»), geo ES. El rótulo es el de la fuente, en inglés.{nota_prov} '
                      + nota_descarga('gov-10a-exp')),
            'points': pts})

    t_cofog, t_sector, t_esms = texto_html('cofog'), texto_html('sector'), texto_html('esms')
    q = {
        'def': comprueba(t_cofog, 'The Classification of the functions of government, abbreviated as COFOG, was developed in its current version in 1999 by the Organisation for Economic '
                                  'Co-operation and Development and published by the United Nations Statistical Division as a standard classifying the purposes of government activities.'),
        'niveles': comprueba(t_cofog, 'The classification has three levels of detail: divisions; groups; classes. Divisions describe the broad objectives of government, '
                                      'while groups and classes both define the means by which these broad objectives are achieved.'),
        'social': comprueba(t_cofog, 'Social protection Sickness and disability; old age; survivors; family and children; unemployment; housing; R&D; social protection and social exclusion n.e.c.'),
        'sector': comprueba(t_sector, 'In the European system of accounts (ESA2010) , paragraph 2.111 the general government sector (S.13) is defined as consisting "of institutional units which are '
                                       'non-market producers whose output is intended for individual and collective consumption, and are financed by compulsory payments made by units belonging '
                                       'to other sectors, and institutional units principally engaged in the redistribution of national income and wealth."'),
        'contable': comprueba(t_esms, 'Accounting conventions are those of ESA 2010 and the COFOG classification.'),
        'consolida': comprueba(t_esms, 'For sector S.13, items D.4, D.7, and D.9 are to be consolidated.'),
        'espana': comprueba(t_esms, 'Spain : The breakdown between groups 07.2 and 07.3 of P.5 is by healthcare provider.'),
        'unidad': comprueba(t_esms, 'Data are presented in millions of Euro, millions of national currency units (euro-fixed where apprpriate) and as a percentage of GDP.'),
    }
    data = [
        dato_suelto('definicion-cofog', 'cofog', 'La clasificación funcional COFOG clasifica los fines de la actividad de las administraciones; la desarrolló la OCDE en 1999 y la publica la División de Estadística de las Naciones Unidas.',
                    q['def'], 'Glosario de Statistics Explained, «COFOG», primer párrafo', '1999'),
        dato_suelto('niveles-cofog', 'cofog', 'La clasificación tiene tres niveles; las divisiones describen los grandes objetivos, y los grupos y las clases, los medios para lograrlos.',
                    q['niveles'], 'Glosario de Statistics Explained, «COFOG», primer párrafo', '1999'),
        dato_suelto('contenido-proteccion-social-cofog', 'cofog', 'Qué grupos reúne la división de protección social: enfermedad e incapacidad, vejez, supervivientes, familia e hijos, desempleo, vivienda y exclusión social.',
                    q['social'], 'Glosario de Statistics Explained, «COFOG», tabla «Overview of divisions and groups», fila «Social protection»', '1999'),
        dato_suelto('sector-administraciones-publicas', 'sector', 'Definición del sector de las Administraciones Públicas (S.13) en el SEC 2010.',
                    q['sector'], 'Glosario de Statistics Explained, «General government sector», primer párrafo', '2010'),
        dato_suelto('criterio-contable-gov-10a-exp', 'esms', 'El criterio de registro del conjunto de datos es el del SEC 2010 y la clasificación COFOG.',
                    q['contable'], 'Metadatos de gov_10a_exp, apartado 18.5, «Data compilation»', '2026'),
        dato_suelto('consolidacion-s13-gov-10a-exp', 'esms', 'En el sector S.13 se consolidan algunas partidas (D.4, D.7 y D.9) y por eso la suma de los subsectores no coincide con el sector.',
                    q['consolida'], 'Metadatos de gov_10a_exp, apartado 18.5, «Data compilation»', '2026'),
        dato_suelto('nota-espana-gov-10a-exp', 'esms', 'Nota de Eurostat sobre España: reparto de las partidas de sanidad.',
                    q['espana'], 'Metadatos de gov_10a_exp, apartado 19 (notas por país), «Spain»', '2026'),
        dato_suelto('unidad-gov-10a-exp', 'esms', 'Unidades en que se presenta el conjunto: millones de euros, millones de unidades monetarias nacionales y porcentaje del PIB.',
                    q['unidad'], 'Metadatos de gov_10a_exp, apartado 3.1, «Data description»', '2026'),
    ]
    primero, ultimo = min(s['points'][0]['period'] for s in series), max(s['points'][-1]['period'] for s in series)
    out = {
        'tipo': 'datos', 'id': 'eurostat-cofog-espana',
        'title': f'Gasto de las Administraciones Públicas por función (COFOG, primer nivel), España, {primero}-{ultimo}',
        'description': ('Las diez divisiones del primer nivel de la clasificación funcional COFOG del gasto del sector Administraciones Públicas (S13), en millones de euros '
                        'corrientes, con los rótulos de Eurostat y las definiciones de la propia fuente. Las divisiones suman el total del gasto de las Administraciones Públicas; '
                        'el total no se publica como serie.'),
        'data': data, 'series': series}
    with open(f'{REPO}/data/internacional/eurostat-cofog-espana.json', 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, indent=2)
        f.write('\n')
    print('escrito eurostat-cofog-espana', len(series), 'series', len(data), 'datos; años', primero, ultimo, '; desvío máximo respecto del total (M€):', round(desvio, 3))


if __name__ == '__main__':
    main()
