"""Fase RBC: brecha contributiva comparada (España, Italia, Portugal, Alemania y Suecia).

Lee los documentos de data-raw/rbc/ (y el Ageing Report 2024 de data-raw/ce-ageing/), comprueba
cada cita en el texto del PDF (pdftotext, espacios normalizados), extrae las cifras de la propia cita
y escribe data/internacional/brecha-contributiva-paises.json. Las cifras de España se derivan de los
ficheros de /data que usa la tarjeta del déficit de «Mitos y realidades» (misma fórmula que
`brechaContributiva` de src/engine/financiacion-calculos.ts; la prueba
`src/modules/otros-sistemas/rbc/rbc.test.ts` comprueba que coinciden).

El informe de Itinerari Previdenziali (16 MB) no se versiona: si falta, se descarga de su URL y se
comprueba su SHA-256 (data-raw/rbc/LEEME.txt).

Ejecutar con `python3 -I scripts/etl/rbc_brecha_comparada.py` y después
`npx prettier --write data/internacional/brecha-contributiva-paises.json`.
"""
import csv
import hashlib
import json
import os
import re
import subprocess

REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
RAW = f'{REPO}/data-raw/rbc'
SALIDA = f'{REPO}/data/internacional/brecha-contributiva-paises.json'
DESCARGA = '2026-12-15'
UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36'

DOCS = {
    'itinerari': {
        'fichero': f'{RAW}/XIII-Rapporto-Il-Bilancio-del-Sistema-Previdenziale.pdf',
        'sha256': 'b9fa0fe1e238a3e239e2fbc7fe0b476a77b4c1d447d9c5fcdcb1b573d31e4c34',
        'source': {
            'title': 'Il Bilancio del Sistema Previdenziale italiano. XIII Rapporto: andamenti finanziari e demografici delle pensioni e dell’assistenza per l’anno 2024',
            'publisher': 'Centro Studi e Ricerche Itinerari Previdenziali',
            'url': 'https://itinerariprevidenziali.it/wp-content/uploads/2026/01/XIII-Rapporto-Il-Bilancio-del-Sistema-Previdenziale.pdf',
            'docId': 'itinerari-xiii-rapporto',
        },
        'descarga': 'https://www.itinerariprevidenziali.it/wp-content/uploads/2026/01/XIII-Rapporto-Il-Bilancio-del-Sistema-Previdenziale.pdf',
    },
    'cfp': {
        'fichero': f'{RAW}/cfp-rel-04-2026.pdf',
        'sha256': '4e01bf243ad45cb509f7fe83b3c6eb4748d2f15ceaa6da2a73e72cd9e7801da5',
        'source': {
            'title': 'Evolução Orçamental da Segurança Social e da CGA em 2025 (Relatório n.º 04/2026)',
            'publisher': 'Conselho das Finanças Públicas (Portugal)',
            'url': 'https://cfp.pt/uploads/publicacoes_ficheiros/cfp-rel-04-2026.pdf',
            'docId': 'cfp-rel-04-2026',
        },
    },
    'wd': {
        'fichero': f'{RAW}/WD-6-0012-0003-26_keine_leistung_rv.pdf',
        'sha256': 'fe7bc59c5710dee9b41fc00e8570d9f14fa04b6c4a51af86bee74a1ecd5c03fc',
        'source': {
            'title': 'Nicht beitragsgedeckte Leistungen in der gesetzlichen Rentenversicherung (WD 6-30000-0012-0003/26)',
            'publisher': 'Wissenschaftliche Dienste des Deutschen Bundestages',
            'url': 'https://bundestag.de/resource/blob/1201998/WD-6-0012-0003-26_keine_leistung_rv.pdf',
            'docId': 'WD-6-30000-0012-0003/26',
        },
    },
    'drv': {
        'fichero': f'{RAW}/rv-in-zeitreihen-2026.pdf',
        'sha256': '35c68f6dac4c454ea84b88253a04c28b353cccbe0679b517405aa5472578c783',
        'source': {
            'title': 'Rentenversicherung in Zeitreihen 2026 (capítulo 10, «Finanzdaten»)',
            'publisher': 'Deutsche Rentenversicherung Bund',
            'url': 'https://www.deutsche-rentenversicherung.de/SharedDocs/Downloads/DE/Statistiken-und-Berichte/statistikpublikationen/rv_in_zeitreihen.pdf?__blob=publicationFile&v=10',
            'docId': 'drv-rv-in-zeitreihen-2026',
        },
    },
    'orange': {
        'fichero': f'{RAW}/orange-rapport-2025.pdf',
        'sha256': '16d0a832594e6dcd8ca4ff35cf8ce4301658bb3c083878fb4b9f2f4db902c106',
        'source': {
            'title': 'Orange rapport 2025 (informe anual del sistema de pensiones sueco)',
            'publisher': 'Pensionsmyndigheten (Agencia sueca de pensiones)',
            'url': 'https://pensionsmyndigheten.se/statistik/publikationer/orange-rapport-2025/orange-rapport-2025.pdf',
            'docId': 'orange25',
        },
    },
    'ar': {
        'fichero': f'{REPO}/data-raw/ce-ageing/Ageing-Report-2024-IP279-volumen-2.pdf',
        'sha256': None,
        'source': {
            'title': '2024 Ageing Report. Economic and budgetary projections for the EU Member States (2022-2070), Institutional Paper 279',
            'publisher': 'Comisión Europea (DG ECFIN) y Comité de Política Económica',
            'url': 'https://economy-finance.ec.europa.eu/publications/2024-ageing-report-economic-and-budgetary-projections-eu-member-states-2022-2070_en',
            'docId': 'ip279',
        },
        'fetchedAt': '2026-11-11',
    },
    'ar-es': {
        'fichero': f'{REPO}/data-raw/ce-ageing/ficha-espana-2024.pdf',
        'sha256': '073dca6b182b575cb78abe236e77db5014e78319cd0a0563e7ddaa161a307e3d',
        'source': {
            'title': '2024 Ageing Report. Country fiche: Spain',
            'publisher': 'Comisión Europea (DG ECFIN) y Comité de Política Económica',
            'url': 'https://economy-finance.ec.europa.eu/document/download/392994f2-c025-4066-bea8-f65cf4bcd411_en?filename=2024-ageing-report-country-fiche-Spain.pdf',
            'docId': 'ar2024-ficha-espana',
        },
        'fetchedAt': '2026-11-11',
    },
}

EUROSTAT = {
    'IT': f'{RAW}/eurostat/nama_10_gdp_IT_B1GQ_CP_MNAC.json',
    'PT': f'{RAW}/eurostat/nama_10_gdp_PT_B1GQ_CP_MNAC.json',
    'DE': f'{RAW}/eurostat/nama_10_gdp_DE_B1GQ_CP_MNAC.json',
    'SE': f'{RAW}/eurostat/nama_10_gdp_SE_B1GQ_CP_MNAC.json',
}
FUENTE_EUROSTAT = {
    'title': 'Gross domestic product (GDP) and main components (nama_10_gdp), B1GQ, precios corrientes, moneda nacional',
    'publisher': 'Eurostat',
    'url': 'https://ec.europa.eu/eurostat/databrowser/view/nama_10_gdp/default/table?lang=en',
    'docId': 'eurostat-nama_10_gdp',
}


def sha256(ruta):
    with open(ruta, 'rb') as f:
        return hashlib.sha256(f.read()).hexdigest()


def asegura(doc):
    d = DOCS[doc]
    if not os.path.exists(d['fichero']):
        if 'descarga' not in d:
            raise SystemExit(f'Falta {d["fichero"]}')
        subprocess.run(['curl', '-sSL', '-A', UA, '-m', '600', '-o', d['fichero'], d['descarga']], check=True)
    if d['sha256'] and sha256(d['fichero']) != d['sha256']:
        raise SystemExit(f'SHA-256 distinto en {d["fichero"]}')


_PAGINAS = {}


def paginas(doc):
    """Texto de cada página del PDF, con los espacios normalizados."""
    if doc not in _PAGINAS:
        asegura(doc)
        crudo = subprocess.run(['pdftotext', '-layout', DOCS[doc]['fichero'], '-'], capture_output=True, check=True).stdout.decode('utf-8')
        _PAGINAS[doc] = [re.sub(r'\s+', ' ', p) for p in crudo.split('\f')]
    return _PAGINAS[doc]


_PLANO = {}


def paginas_planas(doc):
    """Texto de cada página sin maquetación (para párrafos que la maquetación mezcla con tablas)."""
    if doc not in _PLANO:
        asegura(doc)
        crudo = subprocess.run(['pdftotext', DOCS[doc]['fichero'], '-'], capture_output=True, check=True).stdout.decode('utf-8')
        _PLANO[doc] = [re.sub(r'\s+', ' ', p) for p in crudo.split('\f')]
    return _PLANO[doc]


def pagina_de(doc, cita):
    encontradas = [i + 1 for i, p in enumerate(paginas(doc)) if cita in p]
    encontradas += [i + 1 for i, p in enumerate(paginas_planas(doc)) if cita in p]
    if not encontradas:
        raise SystemExit(f'CITA NO ENCONTRADA en {doc}: «{cita}»')
    return min(encontradas)


def numero(literal):
    """Número escrito en formato europeo ('260.590', '30 152', '- 3.910', '13,05', '1.8' del Ageing Report con decimales=punto)."""
    limpio = literal.replace(' ', '')
    if re.fullmatch(r'-?\d+\.\d', limpio):  # Ageing Report: punto decimal con un decimal
        return float(limpio)
    return float(limpio.replace('.', '').replace(',', '.'))


def dato(id_, valor, unidad, periodo, doc, cita, donde, notas, naturaleza='observado', confianza='alta'):
    pagina = pagina_de(doc, cita)
    d = DOCS[doc]
    huella = d['sha256'] or sha256(d['fichero'])
    return {
        'id': id_,
        'value': valor,
        'unit': unidad,
        'period': periodo,
        'source': d['source'],
        'fetchedAt': d.get('fetchedAt', DESCARGA),
        'confidence': confianza,
        'naturaleza': naturaleza,
        'quote': cita,
        'location': f'{donde} (página {pagina} del PDF)',
        'notes': f'{notas} Fichero: {os.path.basename(d["fichero"])}; SHA-256: {huella}.',
    }


def cifra(id_, doc, cita, literal, unidad, periodo, donde, notas, escala=1.0, signo=1.0, **k):
    """Dato numérico: la cifra es el literal indicado, que debe estar en la cita como palabra suelta."""
    if not re.search(r'(^|[ (])' + re.escape(literal) + r'($|[ )%])', cita):
        raise SystemExit(f'«{literal}» no está en la cita de {id_}: «{cita}»')
    v = round(numero(literal) * escala * signo, 3)
    if v == int(v):
        v = int(v)
    return dato(id_, v, unidad, periodo, doc, cita, donde, notas, **k)


def pib_eurostat(pais, anio):
    ruta = EUROSTAT[pais]
    d = json.load(open(ruta))
    tiempos = d['dimension']['time']['category']['index']
    valor = d['value'][str(tiempos[str(anio)])]
    estado = (d.get('status') or {}).get(str(tiempos[str(anio)]))
    moneda = 'millones de coronas suecas' if pais == 'SE' else 'millones de euros'
    nota = ' Dato provisional según Eurostat.' if estado == 'p' else ''
    return {
        'id': f'{pais.lower()}-pib-{anio}',
        'value': valor,
        'unit': moneda,
        'period': str(anio),
        'source': FUENTE_EUROSTAT,
        'fetchedAt': DESCARGA,
        'confidence': 'alta',
        'naturaleza': 'observado',
        'quote': f'geo={pais}, na_item=B1GQ, unit=CP_MNAC, time={anio}',
        'location': f'API de difusión de Eurostat, conjunto nama_10_gdp (actualizado el {d.get("updated", "")[:10]})',
        'notes': f'PIB a precios corrientes en moneda nacional.{nota} Fichero: {os.path.basename(ruta)}; SHA-256: {sha256(ruta)}.',
    }


# ---------------------------------------------------------------- España (desde /data)

def espana():
    filas = [r for r in csv.DictReader(open(f'{REPO}/data/sistema/presupuesto-ss-ejecucion.csv', encoding='utf-8')) if r['periodo'] == '2025-T4' and r['columna'] == 'principal']

    def imp(tabla, conceptos):
        conceptos = [conceptos] if isinstance(conceptos, str) else conceptos
        f = [r for r in filas if r['tabla'] == tabla and r['concepto'] in conceptos]
        if not f:
            raise SystemExit(f'Falta {conceptos} en la ejecución')
        return sum(float(r['derechos_u_obligaciones_meur'] or 0) for r in f)

    cp = {x['id']: x for x in json.load(open(f'{REPO}/data/sistema/clases-pasivas-estado.json'))['data']}
    ejec = json.load(open(f'{REPO}/data/sistema/presupuesto-ss-ejecucion.json'))
    cot = imp('ingresos', '1. COTIZACIONES SOCIALES')
    mei = imp('ingresos-cap1-cap4', 'MECANISMO DE EQUIDAD INTERGENERACIONAL')
    cese = imp('ingresos-cap1-cap4', 'CESE ACTIVIDAD TRABAJADORES AUTÓNOMOS')
    pensiones = imp('gastos-cap4', 'SUMA DE PENSIONES')
    subsidios = imp('gastos-cap4', 'SUMA DE SUBSIDIOS Y OTRAS PRESTACIONES')
    cese_g = imp('gastos-cap4', ['PRESTACIÓN + CUOTAS CESE ACTIVIDAD (*)', 'PRESTACIÓN + CUOTAS CESE ACTIVIDAD DERIVADO DANA 2024'])
    ingresos = round(cot - mei - cese + cp['cuota-derechos-pasivos-2025']['value'], 3)
    gasto = round(pensiones + subsidios - cese_g + cp['pensiones-clases-pasivas-2025']['value'], 3)
    pib_serie = [s for s in json.load(open(f'{REPO}/data/macro/pib-ine.json'))['series'] if s['id'] == 'pib-corriente'][0]
    pib = [p for p in pib_serie['points'] if p['period'] == '2025'][0]['value']
    comun = {
        'unit': 'millones de euros',
        'period': '2025',
        'source': ejec['source'],
        'fetchedAt': ejec['fetchedAt'],
        'confidence': 'alta',
        'naturaleza': 'derivado',
    }
    return [
        {
            'id': 'es-cotizaciones-2025',
            'value': ingresos,
            **comun,
            'notes': 'Cálculo de la web con el perímetro de la tarjeta del déficit de «Mitos y realidades» (fase RM2b): cotizaciones sociales de la Seguridad Social (ejecución del presupuesto, cierre de 2025) sin el Mecanismo de Equidad Intergeneracional ni la cotización por cese de actividad, más la cuota de derechos pasivos de Clases Pasivas (IGAE, diciembre de 2025, provisional). Ficheros: data/sistema/presupuesto-ss-ejecucion.csv y data/sistema/clases-pasivas-estado.json.',
        },
        {
            'id': 'es-gasto-2025',
            'value': gasto,
            **comun,
            'notes': 'Cálculo de la web con el perímetro de la tarjeta del déficit de «Mitos y realidades» (fase RM2b): pensiones contributivas de la Seguridad Social sin el complemento a mínimos, incapacidad temporal y resto de subsidios y otras prestaciones contributivas sin el cese de actividad (ejecución del presupuesto, cierre de 2025), más las pensiones de Clases Pasivas (programa 211B; IGAE, diciembre de 2025, provisional). Ficheros: data/sistema/presupuesto-ss-ejecucion.csv y data/sistema/clases-pasivas-estado.json.',
        },
        {
            'id': 'es-pib-2025',
            'value': pib,
            'unit': 'millones de euros',
            'period': '2025',
            'source': pib_serie['source'],
            'fetchedAt': pib_serie['fetchedAt'],
            'confidence': 'alta',
            'naturaleza': 'observado',
            'notes': 'PIB a precios de mercado, precios corrientes; estimación avance del INE. Es el PIB que usa la tarjeta del déficit de «Mitos y realidades». Fichero: data/macro/pib-ine.json.',
        },
    ]


# ---------------------------------------------------------------- Italia

def italia():
    m = 'millones de euros'
    t62 = 'Tabla 6.2, «Gli indicatori principali del sistema previdenziale», columna 2024'
    filas_62 = [p for p in paginas('itinerari') if 'Tabella 6.2' in p]
    if not filas_62:
        raise SystemExit('Sin tabla 6.2')
    cot = re.search(r'Totale entrate contributive \(1\) 199\.842 [0-9. ]+276\.000', filas_62[0]).group(0)
    gasto = re.search(r'Costo totale delle prestazioni 220\.842 [0-9. ]+298\.000', filas_62[0]).group(0)
    return [
        cifra('it-cotizaciones-2024', 'itinerari', cot, '260.590', m, '2024', t62,
              'Entradas por cotizaciones de todas las gestiones del sistema obligatorio (INPS y cajas de profesionales), sin el contributo aggiuntivo de 10.800 millones a cargo del Estado como empleador de los funcionarios (nota a la tabla 1.a).'),
        cifra('it-gasto-publicado-2024', 'itinerari', gasto, '286.139', m, '2024', t62,
              'Gasto en pensiones de todas las gestiones previdenziales sin la parte asistencial (GIAS), con la metodología del NUVASP. Incluye las integraciones al mínimo, las maggiorazioni sociali y la GIAS de los empleados públicos.'),
        cifra('it-saldo-publicado-2024', 'itinerari', 'i saldi tra contributi e prestazioni al netto della quota GIAS hanno presentano nel 2024 un risultato negativo di 25.549 milioni', '25.549', m, '2024',
              'Capítulo 1, apartado 1.1', 'Saldo publicado: cotizaciones menos gasto en pensiones sin GIAS.', signo=-1.0),
        cifra('it-integraciones-minimo-2024', 'itinerari', 'sono comprese le integrazioni al minimo (5,938 miliardi)', '5,938', m, '2024',
              'Capítulo 6, «Il bilancio della protezione sociale e delle pensioni nel 2024»', 'Integrazioni al minimo del sector privado: suplemento hasta la pensión mínima según los ingresos, como el complemento a mínimos español.', escala=1000.0),
        cifra('it-maggiorazioni-2024', 'itinerari', 'le maggiorazioni sociali su alcune prestazioni concesse negli ultimi anni dai vari Governi (3,075 miliardi)', '3,075', m, '2024',
              'Capítulo 6, «Il bilancio della protezione sociale e delle pensioni nel 2024»', 'Incrementos sociales según los ingresos sobre algunas pensiones. La nota de la tabla 6.3 da 3,074 miles de millones; se usa la cifra del texto.', escala=1000.0),
        cifra('it-gias-funcionarios-2024', 'itinerari', 'e la GIAS dei dipendenti pubblici (19,2 miliardi)', '19,2', m, '2024',
              'Capítulo 6, «Il bilancio della protezione sociale e delle pensioni nel 2024»', 'Aportación de la GIAS a las gestiones de los empleados públicos: el informe la clasifica como asistencial, pero financia pensiones de funcionarios.', escala=1000.0),
        cifra('it-contributo-stato-2024', 'itinerari', 'Nelle entrate contributive non è ricompreso il contributo aggiuntivo di 10,8 miliardi di euro a carico dello Stato', '10,8', m, '2024',
              'Capítulo 6, «Il bilancio della protezione sociale e delle pensioni nel 2024»', 'Aportación del Estado como empleador a la caja de pensiones de los funcionarios del Estado (CTPS); no se cuenta como cotización.', escala=1000.0),
        pib_eurostat('IT', 2024),
    ]


# ---------------------------------------------------------------- Portugal

def portugal():
    m = 'millones de euros'
    q2 = 'Cuadro 2, «Execução orçamental da Segurança Social por Sistema», Sistema Previdencial, columna CSS/25 (M€)'
    q3 = 'Cuadro 3, «Execução orçamental da Caixa Geral de Aposentações», columna 2025 Execução (M€)'
    q4 = 'Cuadro 4, «Evolução da despesa pública total com pensões (M€)», columna 2025'
    p = next(x for x in paginas('cfp') if 'Quadro 4 – Evolução da despesa pública total com pensões' in x)
    prev = re.search(r'Previdencial 11 437 [0-9 ]+?20 122', p).group(0)
    cga = re.search(r'Contributivo 9 253 [0-9 ]+?12 085', p).group(0)
    return [
        cifra('pt-ss-cotizaciones-2025', 'cfp', 'Contribuições e quotizações 27 688 29 461 6,4 30 152 8,9 102,3', '30 152', m, '2025', q2,
              'Cotizaciones del sistema previsional (contributivo) de la Seguridad Social. Financian pensiones, desempleo, enfermedad, parentalidad y una transferencia para empleo y formación profesional.'),
        cifra('pt-cga-cotizaciones-2025', 'cfp', 'Quotas e Contribuições 4 269 4 221 4 417 196 148 3,5 1,2 - 1,1', '4 417', m, '2025', q3,
              'Cuotas de los funcionarios suscriptores y contribuciones de sus entidades empleadoras públicas a la Caixa Geral de Aposentações (régimen cerrado a nuevas altas desde 2006).'),
        cifra('pt-ss-pensiones-contributivas-2025', 'cfp', prev, '20 122', m, '2025', q4,
              'Pensiones del sistema previsional de la Seguridad Social (vejez, invalidez y supervivencia, con la parte de actualización extraordinaria). Sin las pensiones unificadas que se transfieren a la CGA.'),
        cifra('pt-cga-pensiones-contributivas-2025', 'cfp', cga, '12 085', m, '2025', q4,
              'Pensiones y otros abonos del régimen contributivo de la CGA. Sin las pensiones unificadas que se transfieren a la Seguridad Social.'),
        cifra('pt-desempleo-2025', 'cfp', 'Subsídio de desemprego 1 236 1 229 - 0,5 1 355 9,7 110,3', '1 355', m, '2025', q2, 'Subsidio de desempleo contributivo.'),
        cifra('pt-enfermedad-2025', 'cfp', 'Subsídio por doença 920 986 7,2 1 001 8,8 101,5', '1 001', m, '2025', q2, 'Subsidio por enfermedad (equivale a la incapacidad temporal española).'),
        cifra('pt-parentalidad-2025', 'cfp', 'Subsídio de parental idade 871 936 7,4 990 13,7 105,8', '990', m, '2025', q2, 'Subsidio de parentalidad.'),
        cifra('pt-formacion-2025', 'cfp', 'T ransf.ª p/ emprego, higiene e form. profissional 950 1 075 13,2 1 031 8,6 95,9', '1 031', m, '2025', q2,
              'Transferencia del sistema previsional para empleo, higiene y formación profesional: la financia la cotización única, que incluye esa parte.'),
        cifra('pt-saldo-previsional-publicado-2025', 'cfp', 'registou um excedente de 6712 M€', '6712', m, '2025', 'Apartado 1.4, «Execução por sistema e subsistema»',
              'Saldo publicado del sistema previsional (reparto y capitalización), sin fondos europeos: incluye rendimientos, transferencias del Estado y otros ingresos, y todo el gasto del sistema.'),
        cifra('pt-cga-aportacion-estado-2025', 'cfp', 'Comparticipação do OE 6 541 6 962 6 962 0 421 6,4 3,5 6,4', '6 962', m, '2025', q3,
              'Aportación del presupuesto del Estado para el equilibrio financiero de la CGA.'),
        pib_eurostat('PT', 2025),
    ]


# ---------------------------------------------------------------- Alemania

def alemania():
    m = 'millones de euros'
    p = paginas('drv')
    ing = re.search(r'2025 422\.588 321\.552 65\.737 32\.104 1\.511 1\.381 303 - 3\.910', ' '.join(p)).group(0)
    gas = re.search(r'2025 426\.498 379\.437 8\.665 3 97 5\.647 32\.203 x 447 - 3\.910', ' '.join(p)).group(0)
    bm = re.search(r'2025 93\.177 61\.073 15\.718 16\.386 19\.200 x 6\.121 94 4\.664 123\.256', ' '.join(p)).group(0)
    ein = 'Tabla «Einnahmen RV», bloque «Insgesamt», fila 2025'
    aus = 'Tabla «Ausgaben RV», bloque «Insgesamt», fila 2025'
    bun = 'Tabla «Ausgewählte Bundesmittel an die gesetzliche Rentenversicherung», fila 2025'
    tab1 = 'Apartado 4.3, tabla 1 («Abschätzung der NBL für die Jahre 2024 und 2025»), fila 2025'
    wd = '2025 363.303 21,0 % 76.293 38,2 % 138.782 93.177 16.884 -45.605'
    return [
        cifra('de-cotizaciones-2025', 'drv', ing, '321.552', m, '2025', ein,
              'Cotizaciones del seguro público de pensiones (general y de la minería): de trabajadores y empleadores, de otras instituciones y del Estado federal por los periodos de crianza de hijos.'),
        cifra('de-subvencion-federal-2025', 'drv', ing, '65.737', m, '2025', ein, 'Subvención federal general y a la minería (Bundeszuschuss).'),
        cifra('de-subvencion-federal-adicional-2025', 'drv', ing, '32.104', m, '2025', ein, 'Subvenciones federales adicionales.'),
        cifra('de-gasto-total-2025', 'drv', gas, '426.498', m, '2025', aus, 'Gasto total del seguro público de pensiones.'),
        cifra('de-gasto-pensiones-2025', 'drv', gas, '379.437', m, '2025', aus, 'Gasto en pensiones (Rentenausgaben).'),
        cifra('de-gasto-administracion-2025', 'drv', gas, '5.647', m, '2025', aus, 'Gastos de administración y de procedimiento: se quitan del gasto, como en el perímetro español.'),
        cifra('de-gasto-sanidad-pensionistas-2025', 'drv', gas, '32.203', m, '2025', aus,
              'Parte de las cotizaciones de seguro de enfermedad y de dependencia de los pensionistas que paga el seguro de pensiones (KVdR, con PVdR).'),
        cifra('de-cotizacion-federal-crianza-2025', 'drv', bm, '19.200', m, '2025', bun,
              'Cotizaciones que paga el Estado federal por los periodos de crianza de hijos: están dentro de las cotizaciones.'),
        cifra('de-wd-subvenciones-2025', 'wd', wd, '93.177', m, '2025', tab1,
              'Subvenciones federales al seguro general de pensiones según el informe (con datos de la DRV).'),
        cifra('de-wd-nbl-estricta-2025', 'wd', wd, '76.293', m, '2025', tab1,
              'Prestaciones sin cotización detrás, delimitación estricta: estimación del informe que aplica a 2025 la proporción de 2023 de la DRV sobre el gasto en pensiones.', naturaleza='derivado'),
        cifra('de-wd-nbl-amplia-2025', 'wd', wd, '138.782', m, '2025', tab1,
              'Prestaciones sin cotización detrás, delimitación amplia: misma estimación con la proporción amplia de 2023.', naturaleza='derivado'),
        pib_eurostat('DE', 2025),
    ]


# ---------------------------------------------------------------- Suecia

def suecia():
    m = 'millones de coronas suecas'
    return [
        cifra('se-cotizaciones-2025', 'orange', 'Pensionsavgifter 1 356 736 366 783 10 047', '366 783', m, '2025',
              'Tabla 2.1, «Resultaträkning» de la pensión por ingresos (inkomstpension), columna 2025',
              'Cotizaciones que van a la pensión por ingresos (cuentas nocionales, reparto): de empleadores, de autónomos, la cotización general de los trabajadores y las que paga el Estado por prestaciones y periodos sin salario. No incluye la pensión de prima (capitalización).'),
        cifra('se-gasto-2025', 'orange', 'Summa Pensionsutbetalningar 363 691 383 837', '383 837', m, '2025',
              'Nota 2, tabla 6.3 («Pensionsutbetalningar»), columna 2025',
              'Pagos de pensión por ingresos y de la pensión complementaria antigua (tilläggspension). Sin gastos de administración ni la pensión de garantía.'),
        cifra('se-cotizacion-estatal-2025', 'orange', 'Statlig ålderspensionsavgift 26 688 4 273 0 30 960 31 397', '26 688', m, '2025',
              'Nota 1, tabla 6.1 («Pensionsavgifter fördelat efter avgiftsslag»), columna «Inkomstpension»',
              'Cotizaciones que paga el Estado desde su presupuesto por prestaciones (enfermedad, desempleo, parentalidad…) y por años de crianza, estudios y servicio militar.'),
        dato('se-cotizacion-general-compensada', 'La cotización general de los trabajadores se compensa con una deducción en el impuesto: en la práctica la financia el Estado.', 'texto', '2025', 'orange',
             'I samband med taxeringen görs ett avdrag på skatten som motsvarar den allmänna pensionsavgiften. Det innebär i praktiken att staten finansierar avgiften.',
             'Nota 1, comentario a la tabla 6.2 A', 'Texto de la Agencia sueca de pensiones.'),
        dato('se-fondos-ap', 'Los excedentes y déficits entre cotizaciones y pagos los absorben los fondos de reserva AP del propio sistema.', 'texto', '2025', 'orange',
             'De över- eller underskott som uppstår när pensionsavgifterna är större eller mindre än pensionsutbetalningarna hanteras av Första–Fjärde samt Sjätte AP-fonderna, som tillsammans utgör systemets buffertfond.',
             'Capítulo 1, «Inkomstpension»', 'Texto de la Agencia sueca de pensiones.'),
        dato('se-garantia-fuera', 'La pensión de garantía y el suplemento de la pensión por ingresos se pagan con el presupuesto del Estado y no están en estas cuentas.', 'texto', '2025', 'orange',
             'Garantipensionen och inkomstpensionstillägget, som är en del av den allmänna pensionen, är inte inkomstgrundad utan belastar statens budget.',
             'Capítulo 1, nota 1', 'Texto de la Agencia sueca de pensiones.'),
        pib_eurostat('SE', 2025),
    ]


# ---------------------------------------------------------------- Ageing Report 2024

FILAS_AR = {'ES': 'Spain', 'IT': 'Italy', 'PT': 'Portugal', 'DE': 'Germany', 'SE': 'Sweden'}


def ageing():
    salida = []
    p = paginas('ar')
    for iso, nombre in FILAS_AR.items():
        pag = next(x for x in p if f'{nombre} Pension expenditure projections Baseline as % of GDP' in x)
        gasto = re.search(r'Public pensions, gross -?\d+\.\d (\d+\.\d) (\d+\.\d) (\d+\.\d) (\d+\.\d)', pag).group(0)
        saldo = re.search(r'Balance of the pension system \(contributions - gross expenditure\) -?\d+\.\d -?\d+\.\d -?\d+\.\d -?\d+\.\d -?\d+\.\d', pag).group(0)
        donde = f'Parte III, anexo estadístico, tabla de {nombre}, «Pension expenditure projections», escenario base'
        for anio, pos in (('2022', 1), ('2050', 4)):
            v = float(gasto.replace('Public pensions, gross ', '').split()[pos])
            salida.append(dato(f'ar-gasto-{iso.lower()}-{anio}', v, '% del PIB', anio, 'ar', gasto, donde,
                               'Gasto público bruto en pensiones (todas las prestaciones del sistema público, contributivas y no contributivas). 2050: proyección con la legislación de 2023.',
                               naturaleza='observado' if anio == '2022' else 'proyeccion-publicada'))
        for anio, pos in (('2022', 1), ('2050', 4)):
            v = float(saldo.replace('Balance of the pension system (contributions - gross expenditure) ', '').split()[pos])
            salida.append(dato(f'ar-saldo-{iso.lower()}-{anio}', v, '% del PIB', anio, 'ar', saldo, donde,
                               'Saldo del sistema: cotizaciones menos gasto bruto en pensiones; las cotizaciones son las que declara cada país, con las aportaciones del Estado que la ley asigna al sistema.',
                               naturaleza='observado' if anio == '2022' else 'proyeccion-publicada'))
    salida.append(cifra('ar-es-aportacion-estado-2022', 'ar-es', 'State contribution* 1.8 2.0 1.9 1.7 1.3 1.0 -0.8', '1.8', '% del PIB', '2022',
                        'Tabla 19, «Revenue from contributions and number of contributors in the public scheme», columna 2022',
                        'Aportación del Estado que el Ageing Report cuenta como ingreso del sistema público español; incluye las transferencias para financiar Clases Pasivas.'))
    return salida


# ---------------------------------------------------------------- Mecanismos de ajuste

def mecanismos():
    t = 'texto'
    tabla11 = 'Capítulo I.1, tabla I.1.1, «Main type of public pension scheme»'
    tabla12 = 'Capítulo I.1, texto y tabla I.1.2, «Automatic adjustment mechanisms»'
    mei = {x['id']: x for x in json.load(open(f'{REPO}/data/parametros/mei-reglas.json'))['data']}['da2-rdl-2023-aumento-mei-decimas-del-exceso']
    clausula = {
        'id': 'mec-es-clausula',
        'value': 'Si el gasto medio en pensiones previsto por la Comisión Europea hasta 2050 supera el límite legal y no entra en vigor una ley que lo corrija, sube la cotización del MEI.',
        'unit': t,
        'period': mei['period'],
        'source': mei['source'],
        'fetchedAt': mei['fetchedAt'],
        'confidence': 'alta',
        'naturaleza': 'observado',
        'quote': mei['quote'],
        'location': mei.get('location', ''),
        'notes': 'Misma cita que el dato «da2-rdl-2023-aumento-mei-decimas-del-exceso» de data/parametros/mei-reglas.json (apartado 3); el límite del gasto medio de 2022 a 2050 es el del apartado 1 (dato «da2-rdl-2023-tope-gasto-pct-pib»). Comprobado en el texto del BOE (data-raw/boe/rdl-2-2023.txt). La comprueba la AIReF cada tres años y no ajusta las pensiones.',
    }
    return [
        dato('mec-es-tipo', 'Prestación definida, con las pensiones revalorizadas cada año según el IPC.', t, '2024', 'ar-es',
             'Specifically, pension benefits are annually revalued according to the average growth rate of the Consumer Price Index in the twelve months before December of the previous year.',
             'Apartado 1.1.4, «Indexation rules»', 'La tabla I.1.1 del Ageing Report 2024 clasifica a España como prestación definida («ES DB»).'),
        clausula,
        dato('mec-it-tipo', 'Cuentas nocionales: la pensión depende de lo cotizado y de la esperanza de vida al jubilarse.', t, '2024', 'ar',
             'IT NDC FI DB', tabla11, 'NDC: cuentas nocionales («notional defined contribution»); en ellas la pensión se liga a la esperanza de vida mediante el factor de conversión (nota 5 de la tabla I.1.2).'),
        dato('mec-it-edad', 'La edad de jubilación se liga a la esperanza de vida.', t, '2024', 'itinerari',
             'la Legge n.122/2010, con l’aggancio dell’età di pensione agli aumenti delle aspettative di vita', 'Capítulo 1, nota 13',
             'La tabla I.1.2 del Ageing Report 2024 marca también a Italia con la edad ligada a la esperanza de vida.'),
        dato('mec-pt-revalorizacion', 'Prestación definida con revalorización según los precios sin vivienda y el crecimiento real del PIB, por tramos de pensión.', t, '2025', 'cfp',
             'a regra de atualização automática das pensões é efetuada com base no IPC sem habitação e no crescimento real do PIB, diferenciada por três escalões indexados ao IAS',
             'Capítulo 3, «Evolução da despesa total com pensões entre 2015 e 2025»', 'El mismo párrafo dice que entre 2008 y 2025 la fórmula solo se aplicó en diez de diecisiete años.'),
        dato('mec-pt-factor', 'Factor de sostenibilidad: la pensión inicial depende de la esperanza de vida.', t, '2024', 'ar',
             'found in eight countries (FR, FI, IT, LV, PL, PT, SE and NO) is a sustainability factor, which determines the initial pension benefit in function of life expectancy', tabla12,
             'Texto de la Comisión Europea.'),
        dato('mec-pt-edad', 'La edad legal se liga a dos tercios del aumento de la esperanza de vida.', t, '2024', 'ar',
             'linked to two thirds of the increase in life expectancy', tabla12,
             'Nota 4 de la tabla I.1.2, que se aplica a Portugal, Países Bajos y Suecia.'),
        dato('mec-de-equilibrio', 'Mecanismo automático de equilibrio: la revalorización se frena si el sistema entra en déficit.', t, '2024', 'ar',
             'four countries (DE, LT, LU and SE) have automatic balancing mechanisms, which would reduce pension indexation if the pension system were to incur a deficit', tabla12,
             'La tabla I.1.1 clasifica a Alemania como sistema de puntos («DE PS»).'),
        dato('mec-de-tipo', 'El tipo de cotización se ajusta para que la reserva de sostenibilidad quede entre un mínimo y un máximo del gasto mensual.', t, '2024', 'ar',
             'In Germany, the contribution rate is adjusted to ensure that the ‘sustainability fund’ holds an amount between 20% and 150% of the monthly pension expenditure.',
             'Capítulo I.1, comentario a la tabla I.1.9', 'Texto de la Comisión Europea.'),
        dato('mec-se-equilibrio', 'Cuentas nocionales con freno automático: si los activos del sistema no cubren su deuda por pensiones, pensiones y saldos se revalorizan menos.', t, '2025', 'orange',
             'ett regelverk som minskar systemets pensionsåtaganden träder in när skulderna överstiger tillgångarna, det vill säga när systemet har ett underskott',
             'Capítulo 1, «Pensionssystemets finansiella ställning»', 'Texto de la Agencia sueca de pensiones.'),
        dato('mec-se-edad', 'La edad legal se liga a dos tercios del aumento de la esperanza de vida.', t, '2024', 'ar',
             'linked to two thirds of the increase in life expectancy', tabla12, 'Nota 4 de la tabla I.1.2, que se aplica a Suecia.'),
    ]


def main():
    datos = espana() + italia() + portugal() + alemania() + suecia() + ageing() + mecanismos()
    ids = [d['id'] for d in datos]
    if len(ids) != len(set(ids)):
        raise SystemExit('ids repetidos')
    salida = {
        'tipo': 'datos',
        'id': 'brecha-contributiva-paises',
        'title': 'Cotizaciones frente al gasto contributivo en España, Italia, Portugal, Alemania y Suecia (fase RBC)',
        'description': 'Cotizaciones y gasto en prestaciones contributivas del último año publicado de cada país, con las partidas que delimitan el perímetro, el PIB de Eurostat, las cifras publicadas por cada fuente, el gasto en pensiones de 2022 y 2050 del Ageing Report 2024 y el mecanismo de ajuste de cada sistema. Script: scripts/etl/rbc_brecha_comparada.py.',
        'data': datos,
    }
    with open(SALIDA, 'w', encoding='utf-8') as f:
        json.dump(salida, f, ensure_ascii=False, indent=2)
        f.write('\n')
    print(f'{len(datos)} datos escritos en {SALIDA}')


if __name__ == '__main__':
    main()
