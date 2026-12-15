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


# ---------------------------------------------------------------------------------------------------------------------
# Fase RCG «Contador de gasto público»: segundo nivel de la COFOG (grupos) y definiciones de las partidas del contador.
# `python3 -I scripts/etl/rc_cofog.py grupos` escribe data/internacional/eurostat-cofog-grupos-espana.json. Los documentos de esta
# parte se guardan en data-raw/rcg/ (con LEEME-rcg.txt: URL, fecha y SHA-256); si faltan, se descargan allí. La parte del primer nivel
# (`main`) no cambia.
# ---------------------------------------------------------------------------------------------------------------------
RAW_RCG = os.path.join(REPO, 'data-raw', 'rcg')
FECHA_RCG = os.environ.get('FECHA_RCG', '2026-12-15')
# Grupos del contador: deuda (01.7), transporte (04.5) y las diez subfunciones de I+D de la COFOG.
GRUPOS_RCG = ['GF0107', 'GF0405']
GRUPOS_IDI = ['GF0104', 'GF0204', 'GF0305', 'GF0408', 'GF0505', 'GF0605', 'GF0705', 'GF0805', 'GF0907', 'GF1008']
PARAMS_RCG = '&'.join(['geo=ES', 'sector=S13', 'unit=MIO_EUR', 'na_item=TE'] + [f'cofog99={c}' for c in [*GRUPOS_RCG, *GRUPOS_IDI]] + ['format=JSON', 'lang=EN'])
URL_GLOSARIO_COFOG = 'https://ec.europa.eu/eurostat/statistics-explained/index.php?title=Glossary:Classification_of_the_functions_of_government_(COFOG)'
URL_GLOSARIO_S13 = 'https://ec.europa.eu/eurostat/statistics-explained/index.php?title=Glossary:General_government_sector'
URL_SERVICIOS_GENERALES = 'https://ec.europa.eu/eurostat/statistics-explained/index.php/Government_expenditure_on_general_public_services'
URL_OTAN = 'https://www.nato.int/content/dam/nato/webready/documents/finance/def-exp-2025-en.pdf'
# clave -> (fichero en data-raw/rcg, URL de descarga, título, URL de referencia, organismo)
DOCUMENTOS_RCG = {
    'grupos': ('eurostat-gov_10a_exp-es-grupos.json', f'https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/gov_10a_exp?{PARAMS_RCG}',
               'General government expenditure by function (COFOG) (gov_10a_exp)', URL_DATASET, ESTAT),
    'cofog': ('eurostat-glosario-cofog.html', URL_GLOSARIO_COFOG, 'Statistics Explained, glosario: Classification of the functions of government (COFOG)', URL_GLOSARIO_COFOG, ESTAT),
    'sector': ('eurostat-glosario-general-government.html', URL_GLOSARIO_S13, 'Statistics Explained, glosario: General government sector', URL_GLOSARIO_S13, ESTAT),
    'servicios': ('eurostat-gasto-servicios-generales.html', URL_SERVICIOS_GENERALES, 'Statistics Explained: Government expenditure on general public services', URL_SERVICIOS_GENERALES, ESTAT),
    'otan': ('nato-def-exp-2025-en.pdf', URL_OTAN, 'Defence Expenditure of NATO Countries (2014-2025)', URL_OTAN, 'Organización del Tratado del Atlántico Norte (OTAN)'),
}


def ruta_rcg(clave):
    return os.path.join(RAW_RCG, DOCUMENTOS_RCG[clave][0])


def asegura_rcg(clave):
    r = ruta_rcg(clave)
    if not os.path.exists(r):
        if MODO == 'local':
            raise SystemExit(f'Falta {r} (MODO=local)')
        os.makedirs(RAW_RCG, exist_ok=True)
        subprocess.run(['curl', '-sS', '-L', '--max-time', '180', '-o', r, DOCUMENTOS_RCG[clave][1]], check=True)
    return r


def fuente_rcg(clave):
    _, _, titulo, url, organismo = DOCUMENTOS_RCG[clave]
    return {'title': titulo, 'publisher': organismo, 'url': url}


def nota_rcg(clave):
    return f'Descargado en la sesión el {FECHA_RCG} de {DOCUMENTOS_RCG[clave][1]} (SHA-256 del fichero leído: {sha256(asegura_rcg(clave))}).'


def texto_rcg(clave):
    r = asegura_rcg(clave)
    if r.endswith('.pdf'):
        txt = r[:-4] + '.txt'
        if not os.path.exists(txt):
            subprocess.run(['pdftotext', '-layout', r, txt], check=True)
        return norm(open(txt, encoding='utf-8', errors='replace').read())
    t = open(r, encoding='utf-8', errors='replace').read()
    t = re.sub(r'<script.*?</script>|<style.*?</style>', '', t, flags=re.S)
    return norm(html.unescape(re.sub(r'<[^>]+>', ' ', t)))


def suelto_rcg(id_, clave, valor, cita, ubicacion, periodo, unidad='texto', extra=''):
    return {'id': id_, 'value': valor, 'unit': unidad, 'period': periodo, 'source': fuente_rcg(clave), 'fetchedAt': FECHA_RCG, 'confidence': 'alta',
            'quote': cita, 'location': ubicacion, 'notes': f'Texto de la fuente en inglés.{extra} {nota_rcg(clave)}'}


def main_grupos():
    d = json.load(open(asegura_rcg('grupos'), encoding='utf-8'))
    dims, tam, cat = d['id'], d['size'], d['dimension']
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

    series = []
    for codigo in [*GRUPOS_RCG, *GRUPOS_IDI]:
        pts, prov = [], []
        for t in tiempos:
            v = d['value'].get(str(posicion(codigo, t)))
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
            'source': fuente_rcg('grupos'), 'fetchedAt': FECHA_RCG, 'confidence': 'alta', 'naturaleza': 'observado',
            'notes': (f'Dataset gov_10a_exp de Eurostat, filtro: periodicidad anual (A), sector S13 (General government), indicador TE (Total general government expenditure), '
                      f'unidad MIO_EUR (Million euro), cofog99 {codigo} («{rotulos[codigo]}»), geo ES. El rótulo es el de la fuente, en inglés. '
                      f'Grupo (segundo nivel) de la COFOG.{nota_prov} ' + nota_rcg('grupos')),
            'points': pts})

    t_cofog, t_sector, t_serv, t_otan = texto_rcg('cofog'), texto_rcg('sector'), texto_rcg('servicios'), texto_rcg('otan')
    q = {
        'salud': comprueba(t_cofog, 'Health Medical products, appliances and equipment; outpatient services; hospital services; public health services; R&D related to health; health n.e.c.'),
        'educ': comprueba(t_cofog, 'Education Pre-primary and primary education; secondary education; post-secondary non-tertiary education; tertiary education; education not '
                                   'definable by level; subsidiary services to education; R&D Education; education n.e.c.'),
        'defensa': comprueba(t_cofog, 'Defence Military defence; civil defence; foreign military aid, R&D related to defence; defence n.e.c.'),
        'economia': comprueba(t_cofog, 'Economic affairs General economic, commercial and labour affairs; agriculture, forestry; fishing and hunting; fuel and energy; mining, '
                                       'manufacturing and construction; transport; communication; other industries, R&D related to economic affairs; economic affairs n.e.c.'),
        'deuda': comprueba(t_serv, 'This COFOG group contains almost exclusively interest payments to service government gross debt as well as indirectly measured financial '
                                   'intermediation service charges (FISIM).'),
        'subsectores': comprueba(t_sector, 'The general government sector has four subsectors: central government state government , among the reporting EU Member States and EFTA '
                                           'countries , this is only applicable in Belgium, Germany, Spain, Austria and Switzerland local government social security funds'),
        'otan_pensiones': comprueba(t_otan, 'Personnel expenditure includes pensions paid to retirees.'),
        'otan_estimacion': comprueba(t_otan, 'Figures for 2024 and 2025 are estimates.'),
        'otan_espana': comprueba(t_otan, 'Spain (Euros) 9,508 10,000 9,014 10,528 11,172 11,281 11,240 12,546 15,610 17,451 22,693 33,123'),
    }
    # La fila de España de la tabla 1 de la OTAN va en orden 2014 a 2025: el penúltimo valor es la estimación de 2024.
    fila = q['otan_espana'].split('Spain (Euros)')[1].split()
    assert len(fila) == 12
    otan_2024 = float(fila[-2].replace(',', ''))
    data = [
        suelto_rcg('contenido-sanidad-cofog', 'cofog', 'La división de sanidad reúne productos, aparatos y equipos médicos, servicios ambulatorios, servicios hospitalarios, servicios de salud pública, I+D en salud y otros gastos de sanidad.',
                   q['salud'], 'Glosario de Statistics Explained, «COFOG», tabla «Overview of divisions and groups», fila «Health»', '1999'),
        suelto_rcg('contenido-educacion-cofog', 'cofog', 'La división de educación reúne la educación infantil y primaria, la secundaria, la postsecundaria no terciaria, la terciaria, la que no se define por nivel, los servicios auxiliares, la I+D en educación y otros gastos.',
                   q['educ'], 'Glosario de Statistics Explained, «COFOG», tabla «Overview of divisions and groups», fila «Education»', '1999'),
        suelto_rcg('contenido-defensa-cofog', 'cofog', 'La división de defensa reúne la defensa militar, la defensa civil, la ayuda militar al exterior, la I+D en defensa y otros gastos de defensa.',
                   q['defensa'], 'Glosario de Statistics Explained, «COFOG», tabla «Overview of divisions and groups», fila «Defence»', '1999'),
        suelto_rcg('contenido-asuntos-economicos-cofog', 'cofog', 'La división de asuntos económicos incluye el transporte (grupo 04.5) junto a la energía, la agricultura, la industria, las comunicaciones y la I+D en asuntos económicos.',
                   q['economia'], 'Glosario de Statistics Explained, «COFOG», tabla «Overview of divisions and groups», fila «Economic affairs»', '1999'),
        suelto_rcg('contenido-deuda-publica-cofog', 'servicios', 'El grupo de operaciones de deuda pública (01.7) contiene casi exclusivamente los intereses de la deuda bruta de las administraciones y los servicios de intermediación financiera medidos indirectamente (SIFMI).',
                   q['deuda'], 'Statistics Explained, «Government expenditure on general public services», apartado sobre el gasto del grupo «public debt transactions»', '2024'),
        suelto_rcg('subsectores-administraciones-publicas', 'sector', 'El sector de las Administraciones Públicas tiene cuatro subsectores: administración central, administración regional (aplicable en España, entre otros países), corporaciones locales y fondos de la Seguridad Social.',
                   q['subsectores'], 'Glosario de Statistics Explained, «General government sector», primer párrafo', '2010'),
        suelto_rcg('otan-defensa-espana-2024', 'otan', otan_2024, q['otan_espana'],
                   'Tabla 1 («Defence expenditure», millones de unidades monetarias nacionales, precios corrientes), fila de España, columna 2024e', '2024', unidad='millones de euros',
                   extra=' La OTAN rotula 2024 como estimación («2024e»).'),
        suelto_rcg('otan-defensa-incluye-pensiones', 'otan', 'La definición de gasto en defensa de la OTAN incluye las pensiones pagadas a los retirados en el gasto de personal.',
                   q['otan_pensiones'], 'Tabla de notas del informe, primera página', '2025'),
        suelto_rcg('otan-defensa-estimaciones', 'otan', 'Las cifras de 2024 y 2025 del informe de la OTAN son estimaciones.',
                   q['otan_estimacion'], 'Primera página del informe', '2025'),
    ]
    primero, ultimo = min(s['points'][0]['period'] for s in series), max(s['points'][-1]['period'] for s in series)
    out = {
        'tipo': 'datos', 'id': 'eurostat-cofog-grupos-espana',
        'title': f'Gasto de las Administraciones Públicas por grupos de la COFOG (deuda, transporte e I+D), España, {primero}-{ultimo}',
        'description': ('Grupos (segundo nivel) de la clasificación funcional COFOG del gasto del sector Administraciones Públicas (S13), en millones de euros corrientes: '
                        'operaciones de deuda pública (01.7), transporte (04.5) y las diez subfunciones de I+D, con los rótulos de Eurostat; más las definiciones de la propia fuente '
                        'de las partidas del contador de gasto público y la cifra de defensa de la OTAN.'),
        'data': data, 'series': series}
    with open(f'{REPO}/data/internacional/eurostat-cofog-grupos-espana.json', 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, indent=2)
        f.write('\n')
    print('escrito eurostat-cofog-grupos-espana', len(series), 'series', len(data), 'datos; años', primero, ultimo, '; defensa OTAN 2024e:', otan_2024)


if __name__ == '__main__':
    if len(sys.argv) > 1 and sys.argv[1] == 'grupos':
        main_grupos()
    else:
        main()
