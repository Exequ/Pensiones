"""Fase MT1: datos de las tarjetas 8 y 11 de «Mitos y realidades».

Lee data-raw/mt1/, data-raw/rt8/ y data-raw/boe/ y escribe:
- demografia/ine-ecv-pobreza-grupos-edad.json: riesgo de pobreza por grupos de edad (INE, tabla 29281), sin y con alquiler imputado.
- internacional/eurostat-pobreza-tramos-mayores.json: riesgo de pobreza en España de 65 a 74 años y de 75 o más (Eurostat, ilc_li02).
- sistema/pension-y-salario-medios.json: medias anuales de la pensión media (Banco de España, cuadro 24.21), del coste salarial por
  trabajador (INE, ETCL) y del IPC (índice mensual ya publicado en data/parametros), desde 2000 y solo con años completos.
- demografia/ine-ecv-vivienda-propia-edad.json: personas que residen en vivienda propia sin convivir con sus padres, por edad, en
  2005 y 2025 (microdatos de la ECV).
- normativa/revalorizacion-2021-compensacion.json: compensación y consolidación de la desviación del IPC de 2021 (BOE).
Las citas del BOE se comprueban en el texto descargado: si no están, el script se detiene.

Los microdatos (dos ZIP del INE) no se versionan por su tamaño. `extraer` los lee y escribe data-raw/mt1/ine-ecv-agregado.csv: una fila
por encuesta, edad, propiedad de la vivienda y convivencia con padres, con las personas de la muestra y la suma de sus pesos. El resto del
script solo usa ese agregado.
Uso: python3 -I scripts/etl/mt1_mitos.py
     python3 -I scripts/etl/mt1_mitos.py extraer ecvb04_2005.zip datos_2025.zip
"""
import csv
import hashlib
import io
import json
import os
import re
import sys
import zipfile
from collections import defaultdict

sys.path.insert(0, os.path.dirname(__file__))
from comun import BOE, INE, REPO  # noqa: E402

RAW = f'{REPO}/data-raw/mt1'
# SALIDA_MT1 la usa la prueba de reproducibilidad para no tocar el repositorio.
SALIDA = os.environ.get('SALIDA_MT1', f'{REPO}/data')
FECHA = '2026-12-23'
AGREGADO = 'ine-ecv-agregado.csv'
DESDE = 2000

URL_ECV = 'https://www.ine.es/ftp/microdatos/ecv/'
ZIPS = {
    2005: f'{URL_ECV}ecv_b2004/ecvb04_2005.zip',
    2025: f'{URL_ECV}ecv_b2013/datos_2025.zip',
}
WEB_ECV = 'https://www.ine.es/dyngs/INEbase/es/operacion.htm?c=Estadistica_C&cid=1254736176807&menu=resultados&secc=1254736195153&idp=1254735976608'
URLS = {
    'bde-be2421.csv': 'https://www.bde.es/webbe/es/estadisticas/compartido/datos/csv/be2421.csv',
    'ine-etcl14396.json': 'https://servicios.ine.es/wstempus/js/ES/DATOS_SERIE/ETCL14396?nult=200',
}


def sha(ruta):
    with open(ruta, 'rb') as f:
        return hashlib.sha256(f.read()).hexdigest()


# ───────────── Microdatos de la ECV ─────────────
def miembro(zip_, patron):
    """Contenido del único fichero del ZIP (o de un ZIP interior) cuyo nombre casa con `patron`."""
    hallados = []
    for n in zip_.namelist():
        if re.search(patron, n, re.I):
            hallados.append(zip_.read(n))
        elif n.lower().endswith('.zip'):
            with zipfile.ZipFile(io.BytesIO(zip_.read(n))) as interior:
                hallados += [interior.read(m) for m in interior.namelist() if re.search(patron, m, re.I)]
    if len(hallados) != 1:
        raise SystemExit(f'{patron}: {len(hallados)} ficheros')
    return hallados[0]


def filas_csv(contenido):
    lector = csv.reader(io.StringIO(contenido.decode('latin1')))
    cab = [c.strip() for c in next(lector)]
    for fila in lector:
        yield dict(zip(cab, (c.strip() for c in fila)))


def extraer(rutas):
    """Agregado por edad, propiedad y convivencia con padres, y contraste con los hogares en propiedad que publica el INE."""
    celdas = defaultdict(lambda: [0, 0.0])
    for anio, ruta in rutas.items():
        yy = f'{anio % 100:02d}'
        with zipfile.ZipFile(ruta) as z:
            # Régimen de tenencia: HH020 (1 = propiedad) en 2005; HH021 (1 y 2 = propiedad sin y con hipoteca) en 2025.
            variable, propias = ('HH020', {'1'}) if anio == 2005 else ('HH021', {'1', '2'})
            propia = {h['HB030']: h[variable] in propias for h in filas_csv(miembro(z, rf'esudb{yy}h\.csv$'))}
            total = en_propiedad = 0.0
            for h in filas_csv(miembro(z, rf'esudb{yy}d\.csv$')):
                if h['DB030'] in propia:
                    total += float(h['DB090'])
                    en_propiedad += float(h['DB090']) * propia[h['DB030']]
            print(f'{anio}: SHA-256 {sha(ruta)}; hogares en propiedad, {100 * en_propiedad / total:.1f} %')
            for p in filas_csv(miembro(z, rf'esudb{yy}r\.csv$')):
                # Edad a 31 de diciembre del año anterior a la encuesta (RB081 desde la base 2013).
                edad = int(p['RB081']) if 'RB081' in p else anio - 1 - int(p['RB080'])
                # RB220 y RB230: identificador del padre y de la madre si viven en el hogar (marca 1 = informado).
                con_padres = p['RB220_F'] == '1' or p['RB230_F'] == '1'
                c = celdas[(anio, edad, int(propia[p['RB030'][:-2]]), int(con_padres))]
                c[0] += 1
                c[1] += float(p['RB050'])
    with open(f'{RAW}/{AGREGADO}', 'w', encoding='utf-8', newline='\n') as f:
        f.write('encuesta,edad,vivienda_propia,convive_con_padres,personas_muestra,suma_pesos\n')
        for (anio, edad, prop, padres), (n, w) in sorted(celdas.items()):
            f.write(f'{anio},{edad},{prop},{padres},{n},{w:.4f}\n')


if len(sys.argv) > 1:
    if sys.argv[1] != 'extraer' or len(sys.argv) != 4:
        raise SystemExit(__doc__)
    extraer({2005: sys.argv[2], 2025: sys.argv[3]})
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


def huella(f):
    return f'Descargado el {FECHA} de {URLS[f]} (copia en data-raw/mt1/{f}, SHA-256 {sha(f"{RAW}/{f}")}).'


def serie(id_, titulo, unidad, fuente, notas, puntos, naturaleza='observado', confianza='alta', fecha=FECHA):
    return {'id': id_, 'title': titulo, 'unit': unidad, 'source': fuente, 'fetchedAt': fecha, 'confidence': confianza,
            'naturaleza': naturaleza, 'notes': notas, 'points': puntos}


# ───────────── Riesgo de pobreza (descargas de la fase RT8) ─────────────
FICHEROS_RT8 = f'{REPO}/data/sin-publicar/renta-por-edad'
ine = {s['id']: s for s in leer(f'{FICHEROS_RT8}/ine-pobreza-edad-detalle.json')['series']}
EDADES = (('menos16', 'menores de 16 años'), ('e16-29', 'de 16 a 29 años'), ('e30-44', 'de 30 a 44 años'),
          ('e45-64', 'de 45 a 64 años'), ('ge65', '65 y más años'), ('total', 'todas las edades'))
series = []
for medida, id_, nombre in (('', 'sin-alquiler', ''), ('alquiler-', 'con-alquiler', ', con alquiler imputado')):
    for cod, edad in EDADES:
        s = dict(ine[f'pobreza-60-mediana-{medida}{cod}'])
        s.update(id=f'riesgo-pobreza-{cod}-{id_}', title=f'Tasa de riesgo de pobreza{nombre}, {edad}, España')
        series.append(s)
escribir('demografia/ine-ecv-pobreza-grupos-edad.json', {
    'tipo': 'datos', 'id': 'ine-ecv-pobreza-grupos-edad',
    'title': 'Tasa de riesgo de pobreza por grupos de edad (INE, Encuesta de Condiciones de Vida), 2008-2025',
    'description': 'Tasa de riesgo de pobreza de la Encuesta de Condiciones de Vida del INE (tabla 29281) para los cinco grupos de edad que cubren toda la '
                   'población y para el total, sin y con alquiler imputado. La renta es la del año anterior a la entrevista. Generado por scripts/etl/mt1_mitos.py.',
    'series': series})

estat = {s['id']: s for s in leer(f'{FICHEROS_RT8}/eurostat-pobreza-edad-detalle.json')['series']}
series = []
for cod, edad in (('e65-74', 'de 65 a 74 años'), ('ge75', '75 y más años'), ('total', 'todas las edades')):
    s = dict(estat[f'pobreza-60-mediana-{cod}-es'])
    s.update(id=f'riesgo-pobreza-{cod}-es', title=f'Tasa de riesgo de pobreza, {edad}, España')
    series.append(s)
escribir('internacional/eurostat-pobreza-tramos-mayores.json', {
    'tipo': 'datos', 'id': 'eurostat-pobreza-tramos-mayores',
    'title': 'Tasa de riesgo de pobreza de 65 a 74 años y de 75 y más años en España (Eurostat, EU-SILC)',
    'description': 'Tasa de riesgo de pobreza de Eurostat (ilc_li02, umbral del 60 % de la mediana) en España para los dos tramos de edad en que divide a las '
                   'personas de 65 o más años, y para todas las edades. Generado por scripts/etl/mt1_mitos.py.',
    'series': series})

# ───────────── Pensión media, salario medio e IPC ─────────────
MESES = ('ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC')
with open(f'{RAW}/bde-be2421.csv', encoding='latin1', newline='') as f:
    filas = list(csv.reader(f))
cabecera = {fila[0]: fila for fila in filas if fila[0].isupper() and ' DE ' in fila[0]}
CUADRO = (('pension-media-en-vigor', 'D_1JCDI000', 'Cuantía media. Total', 'Pensión media en vigor'),
          ('pension-media-altas', 'D_1JCDI0A0', 'Cuantía media. Altas iniciales', 'Pensión media de las altas iniciales'),
          ('pension-media-bajas', 'D_1JCDI0B0', 'Cuantía media. Bajas', 'Pensión media de las bajas'))
FUENTE_BDE = {'title': 'Boletín Estadístico, cuadro 24.21: cuantía media de las pensiones en vigor', 'publisher': 'Banco de España', 'url': URLS['bde-be2421.csv']}


def medias(valores, por_anio):
    """Media simple de cada año completo desde 2000 (12 meses o 4 trimestres)."""
    return [{'period': str(a), 'value': round(sum(v) / len(v), 4)} for a, v in sorted(valores.items()) if a >= DESDE and len(v) == por_anio]


series = []
for id_, codigo, descripcion, titulo in CUADRO:
    col = cabecera['CÓDIGO DE LA SERIE'].index(codigo)
    if not cabecera['DESCRIPCIÓN DE LA SERIE'][col].endswith(descripcion) or cabecera['DESCRIPCIÓN DE LAS UNIDADES'][col] != 'Euros por mes':
        raise SystemExit(f'be2421: la serie {codigo} no es la esperada')
    por_anio = defaultdict(list)
    for fila in filas:
        m = re.fullmatch(rf'({"|".join(MESES)}) (\d{{4}})', fila[0])
        if m and fila[col] != '_':
            por_anio[int(m[2])].append(float(fila[col]))
    series.append(serie(id_, f'{titulo}, media de los doce meses', 'euros al mes', FUENTE_BDE,
                        f'Serie {codigo}, «{cabecera["DESCRIPCIÓN DE LA SERIE"][col]}» (euros por mes; el Banco de España la toma del INSS). Media simple de los doce meses; '
                        f'solo años completos. La pensión se paga en 14 pagas. {huella("bde-be2421.csv")}', medias(por_anio, 12), 'derivado'))

etcl = leer(f'{RAW}/ine-etcl14396.json')
if 'Coste salarial total por trabajador. Euros. Total Nacional' not in etcl['Nombre']:
    raise SystemExit('ETCL14396: la serie no es la esperada')
por_anio = defaultdict(list)
for x in etcl['Data']:
    por_anio[x['Anyo']].append(x['Valor'])
series.append(serie('salario-medio', 'Coste salarial total por trabajador y mes, media de los cuatro trimestres', 'euros al mes',
                    {'title': 'Encuesta Trimestral de Coste Laboral: coste salarial total por trabajador (serie ETCL14396)', 'publisher': INE,
                     'url': 'https://www.ine.es/jaxiT3/Tabla.htm?t=59391'},
                    f'Serie ETCL14396: «{etcl["Nombre"].strip()}» Incluye pagas extraordinarias y atrasos, antes de impuestos y de la cotización del trabajador. '
                    f'Media simple de los cuatro trimestres; solo años completos. {huella("ine-etcl14396.json")}', medias(por_anio, 4), 'derivado'))

mensual = leer(f'{REPO}/data/parametros/ipc-indice-mensual.json')['data']
por_anio = defaultdict(list)
for x in mensual:
    por_anio[int(x['id'][:4])].append(x['value'])
ultimo = mensual[-1]
series.append(serie('ipc-medio', 'IPC general, media de los doce meses', 'índice (base 2025)', ultimo['source'],
                    'Media simple de los doce índices mensuales de data/parametros/ipc-indice-mensual.json (serie IPC290751 del INE desde 2002; 2000 y 2001, enlazados con las '
                    'variaciones que publica el INE, y por eso la confianza de la serie es media).', medias(por_anio, 12), 'derivado', 'media', ultimo['fetchedAt']))
escribir('sistema/pension-y-salario-medios.json', {
    'tipo': 'datos', 'id': 'pension-y-salario-medios',
    'title': 'Pensión media, salario medio e IPC: medias anuales desde 2000',
    'description': 'Medias anuales, en euros corrientes, de la pensión media en vigor, de las altas iniciales y de las bajas (Banco de España, cuadro 24.21) y del coste '
                   'salarial total por trabajador (INE, Encuesta Trimestral de Coste Laboral), con el IPC medio para pasarlas a euros constantes. Generado por '
                   'scripts/etl/mt1_mitos.py.',
    'series': series})

# ───────────── Vivienda propia sin convivir con los padres ─────────────
with open(f'{RAW}/{AGREGADO}', encoding='utf-8') as f:
    celdas = [{k: float(v) if k == 'suma_pesos' else int(v) for k, v in fila.items()} for fila in csv.DictReader(f)]
GRUPOS = (('e16-29', 'de 16 a 29 años', 16, 29), ('e30-44', 'de 30 a 44 años', 30, 44), ('e45-64', 'de 45 a 64 años', 45, 64), ('ge65', '65 y más años', 65, 999))
MEDIDAS = (('vivienda-propia', 'Residen en vivienda propia sin convivir con sus padres', lambda c: c['vivienda_propia'] and not c['convive_con_padres']),
           ('conviven-con-padres', 'Conviven con su padre o con su madre', lambda c: c['convive_con_padres']))
NOTAS_VIVIENDA = (
    'Cálculo de la web con los microdatos de la ECV. Porcentaje sobre TODAS las personas de esa edad, también las que viven con sus padres. Numerador: el hogar es propietario de la '
    'vivienda (HH020 = 1 en 2005; HH021 = 1 o 2 en 2025) y en él no viven ni el padre ni la madre de la persona (RB220 y RB230). Edad a 31 de diciembre del año anterior a la encuesta; '
    'pesos transversales RB050. La propiedad es del hogar, no de la persona. En 2005 los pesos son los de la base 2004 y en 2025, los de la base 2013. Ficheros: '
    f'{ZIPS[2005]} y {ZIPS[2025]}, descargados el {FECHA}; huellas en data-raw/mt1/LEEME.txt y agregado en data-raw/mt1/{AGREGADO}.')
series = []
for id_, titulo, cumple in MEDIDAS:
    for cod, edad, desde, hasta in GRUPOS:
        puntos = []
        for anio in ZIPS:
            grupo = [c for c in celdas if c['encuesta'] == anio and desde <= c['edad'] <= hasta]
            total = sum(c['suma_pesos'] for c in grupo)
            puntos.append({'period': str(anio), 'value': round(100 * sum(c['suma_pesos'] for c in grupo if cumple(c)) / total, 2),
                           'notes': f'Muestra: {sum(c["personas_muestra"] for c in grupo)} personas de esa edad.'})
        series.append(serie(f'{id_}-{cod}', f'{titulo}, {edad}, España', '% de la población de esa edad',
                            {'title': 'Encuesta de Condiciones de Vida: microdatos de 2005 y 2025', 'publisher': INE, 'url': WEB_ECV},
                            NOTAS_VIVIENDA, puntos, 'derivado', 'media'))
escribir('demografia/ine-ecv-vivienda-propia-edad.json', {
    'tipo': 'datos', 'id': 'ine-ecv-vivienda-propia-edad',
    'title': 'Personas que residen en vivienda propia sin convivir con sus padres, por edad, 2005 y 2025',
    'description': 'Porcentaje de las personas de cada grupo de edad que viven en un hogar propietario de su vivienda en el que no están ni su padre ni su madre, y porcentaje de las que '
                   'conviven con alguno de los dos. Cálculo de la web con los microdatos de la Encuesta de Condiciones de Vida del INE. Generado por scripts/etl/mt1_mitos.py.',
    'series': series})

# ───────────── Desviación del IPC de 2021 (BOE) ─────────────
NORMAS = {
    'BOE-A-2020-17339': 'Ley 11/2020, de 30 de diciembre, de Presupuestos Generales del Estado para el año 2021.',
    'BOE-A-2022-1189': 'Real Decreto 65/2022, de 25 de enero, sobre actualización de las pensiones del sistema de la Seguridad Social, de las pensiones de Clases Pasivas y de otras '
                       'prestaciones sociales públicas para el ejercicio 2022.',
}


def regla(id_, valor, unidad, periodo, norma, lugar, cita, notas):
    ruta = f'{REPO}/data-raw/boe/{norma}.txt'
    with open(ruta, encoding='utf-8') as f:
        if cita not in re.sub(r'\s+', ' ', f.read()):
            raise SystemExit(f'{id_}: la cita no está en {norma}')
    return {'id': id_, 'value': valor, 'unit': unidad, 'period': periodo,
            'source': {'title': NORMAS[norma], 'publisher': BOE, 'url': f'https://www.boe.es/buscar/doc.php?id={norma}', 'docId': norma},
            'fetchedAt': '2026-11-11', 'confidence': 'alta', 'notes': f'{notas} Texto en data-raw/boe/{norma}.txt (SHA-256 {sha(ruta)}).', 'quote': cita, 'location': lugar}


escribir('normativa/revalorizacion-2021-compensacion.json', {
    'tipo': 'datos', 'id': 'revalorizacion-2021-compensacion',
    'title': 'Desviación del IPC de 2021: pago único y consolidación en la pensión de 2022',
    'description': 'Cómo se compensó a los pensionistas la diferencia entre la revalorización de 2021 y el IPC medio de diciembre de 2020 a noviembre de 2021 (pago único antes de abril de '
                   '2022) y cómo se incorporó a la pensión antes de aplicar la actualización de 2022. Generado por scripts/etl/mt1_mitos.py.',
    'data': [
        regla('garantia-ley-2021', 1, 'indicador (1 = compensación prevista)', '2021', 'BOE-A-2020-17339', 'Disposición adicional cuadragésima sexta, apartado Uno',
              'recibirán, antes del 1 de abril del 2022 y en un único pago, una cantidad equivalente a la diferencia entre la pensión percibida en 2021 y la que hubiere correspondido de haber '
              'aplicado al importe de la pensión vigente a 31 de diciembre de 2020 un incremento porcentual igual al valor medio de los incrementos porcentuales interanuales del Índice de '
              'Precios al Consumo (IPC) de los meses de diciembre de 2020 a noviembre de 2021, siempre que el valor medio resultante sea superior al 0,9 por ciento',
              'La ley de presupuestos de 2021 ya prevé la compensación si el IPC medio supera la revalorización inicial.'),
        regla('ipc-medio-compensado-2021', 2.5, '%', '2021', 'BOE-A-2022-1189', 'Disposición adicional primera, letra a)',
              'recibirán, antes del 1 de abril del año 2022 y en un único pago, una cantidad equivalente a la diferencia entre la pensión percibida en 2021 y la que hubiera correspondido de '
              'haber aplicado al importe de la pensión vigente a 31 de diciembre de 2020 el incremento porcentual igual al valor medio de los incrementos porcentuales del Índice de Precios al '
              'Consumo de los meses de diciembre de 2020 a noviembre de 2021, y que ha sido del 2,5 por 100',
              'Con el pago único, la pensión de 2021 queda como si se hubiera revalorizado con este porcentaje.'),
        regla('diferencia-2021', 1.6, 'puntos porcentuales', '2021', 'BOE-A-2022-1189', 'Disposición adicional segunda, letra a)',
              'se actualizarán con el porcentaje del 1,6 por 100 correspondiente a la diferencia entre el 0,9 por 100 de revalorización percibido y el 2,5 por 100',
              'La cifra figura en el texto para las pensiones de Clases Pasivas; en las de la Seguridad Social la diferencia es la misma.'),
        regla('consolidacion-2022', 1, 'indicador (1 = la desviación se incorpora a la pensión)', '2022', 'BOE-A-2022-1189', 'Artículo 4, primer párrafo',
              'La actualización se aplicará al importe mensual que tuviese la pensión de que se trate el 31 de diciembre de 2021, una vez aplicada la desviación del Índice de Precios al Consumo',
              'La actualización de 2022 se calcula sobre la pensión de 2021 ya corregida: la desviación queda consolidada.'),
    ]})
