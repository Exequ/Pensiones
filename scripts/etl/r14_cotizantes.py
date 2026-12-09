"""Fase R14 «Cotizantes»: ratio histórico largo, afiliados por nacionalidad y población por nacionalidad.

Escribe:
- data/sistema/mites-series-afiliados-pensiones.json: afiliados a último día de diciembre (1982 en adelante) y pensiones
  contributivas en vigor del mes de enero (1982 en adelante) de las «Principales Series» del Ministerio de Trabajo
  (estadísticas AFI y PEN). Cada punto anual es el valor publicado de un mes concreto (no una media).
- data/sistema/afiliados-nacionalidad-pxweb.json: afiliados medios anuales (media de los doce meses, derivada) del total y de
  los de nacionalidad española, tabla 2m de PXWeb de la Seguridad Social (fichero manual de data-raw, solo lectura).
- data/demografia/poblacion-nacionalidad-ine.json: población residente a 1 de julio por nacionalidad (española, extranjera y
  total), tabla 59585 de la Estadística Continua de Población del INE.

Los documentos de la sesión se guardan en R14_CACHE (data-raw no se modifica). Modos: `descargar` (por defecto; baja lo que
falte en la caché) y `local` (MODO=local: solo lee la caché y data-raw). Cada nota lleva la URL exacta y la huella SHA-256 del
fichero leído. Las citas literales se comprueban en el texto del documento: si no están, el script se detiene.
Uso: R14_CACHE=/ruta python3 -I scripts/etl/r14_cotizantes.py
"""
import csv
import hashlib
import html
import json
import os
import re
import subprocess
import sys

sys.path.insert(0, os.path.dirname(__file__))
from comun import REPO  # noqa: E402

CACHE = os.environ.get('R14_CACHE', os.path.expanduser('~/.cache/pensiones-r14'))
MODO = os.environ.get('MODO', 'descargar')
FECHA = os.environ.get('FECHA_R14', '2026-12-02')
MITES = 'Ministerio de Trabajo y Economía Social, Subdirección General de Estadística'
SS = 'Seguridad Social (Ministerio de Inclusión, Seguridad Social y Migraciones)'
INE = 'Instituto Nacional de Estadística (INE)'
BASE_SERIES = 'https://expinterweb.mites.gob.es'
MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']


def _consulta(pad, prn, est, grupos, ana, cla, res1, res2, anios):
    p = (f'/ibi_apps/WFServlet?IBIF_ex=SEFCNT01&OPC_PAD={pad}&OPC_PRN={prn}&VTIP_LLA=R&VINC_INF=&RND=r14&INFORME=NO'
         f'&LGRUPOS={grupos}&sel_10=0&TIENEGEO=N&ESTADISTICA={est}&URL_INTERNET=&SELANA={ana}&SELCLA={cla}&SEL1RES={res1}')
    if res2:
        p += f'&SEL2RES={res2}'
    p += ''.join(f'&ANYO={a}' for a in anios) + ''.join(f'&VAL_PER_INF={m}' for m in range(1, 13))
    return BASE_SERIES + p + '&TIP_FOR=HTM&INFORME1=SI'


# clave -> (fichero en la caché, URL de descarga, título, organismo, página de referencia para source.url)
DOCUMENTOS = {
    'pen': ('mites-series-80-pensiones-total.html', _consulta(24, 3, 80, 2, '0000000000040', '0000000000146', 417, 451, range(1981, 2027)),
            'Principales Series: Pensiones Contributivas del sistema de la Seguridad Social (PEN). Pensiones; clase de pensión: TOTAL; regímenes: TOTAL; meses de 1981 a 2026',
            MITES, f'{BASE_SERIES}/series/'),
    'afi': ('mites-series-60-afiliados-total.html', _consulta(10, 1, 60, 1, '0000000000001', '0000000000001', 933, None, range(1982, 2027)),
            'Principales Series: Afiliación de Trabajadores al Sistema de la Seguridad Social (AFI). Trabajadores afiliados; regímenes: TOTAL; meses de 1982 a 2026',
            MITES, f'{BASE_SERIES}/series/'),
    'fyn-pen': ('mites-series-80-FyN.pdf', f'{BASE_SERIES}/series/pdf/80-FyN.pdf',
                'Pensiones Contributivas del Sistema de la Seguridad Social (PEN). Fuentes y notas explicativas', MITES, f'{BASE_SERIES}/series/pdf/80-FyN.pdf'),
    'fyn-afi': ('mites-series-60-FyN.pdf', f'{BASE_SERIES}/series/pdf/60-FyN.pdf',
                'Afiliación de Trabajadores al Sistema de la Seguridad Social (AFI). Fuentes y notas explicativas', MITES, f'{BASE_SERIES}/series/pdf/60-FyN.pdf'),
    'notas-px': ('ss-notas-explicativas-px-web-afiliados-20260203.pdf',
                 'https://www.seg-social.es/wps/wcm/connect/wss/3827e6b3-7a01-4258-94e7-c0a4d553e434/20260203+Notas+explicativas+PX+WEB.pdf?MOD=AJPERES',
                 'Notas explicativas referentes a los PX-Web de afiliados en alta laboral (3 de febrero de 2026)', SS,
                 'https://www.seg-social.es/wps/wcm/connect/wss/3827e6b3-7a01-4258-94e7-c0a4d553e434/20260203+Notas+explicativas+PX+WEB.pdf?MOD=AJPERES'),
    'px-2m': ('ss-pxweb-tabla-2m-seleccion.html',
              'https://w6.seg-social.es/PXWeb/pxweb/es/Afiliados%20en%20alta%20laboral/Afiliados%20en%20alta%20laboral__Afiliados%20Medios%20Extranjeros/2m.%20Afiliados%20Total%20Sistema%20por%20sexo,%20pais%20y%20regimen.px/',
              'PX-Web Afiliados en alta laboral, tabla 2m «Afiliados Total Sistema por sexo, pais y regimen»: página de selección de variables', SS,
              'https://w6.seg-social.es/PXWeb/pxweb/es/Afiliados%20en%20alta%20laboral/Afiliados%20en%20alta%20laboral__Afiliados%20Medios%20Extranjeros/2m.%20Afiliados%20Total%20Sistema%20por%20sexo,%20pais%20y%20regimen.px/'),
    'nota-bases': ('ss-nota-metodologica-bases.pdf',
                   'https://www.seg-social.es/wps/wcm/connect/wss/b90009a0-41cb-41ba-93fa-bbd0d357407d/Nota%2Bmetodologica%2BBases.pdf?MOD=AJPERES',
                   'Nota metodológica de bases de cotización', SS,
                   'https://www.seg-social.es/wps/wcm/connect/wss/b90009a0-41cb-41ba-93fa-bbd0d357407d/Nota%2Bmetodologica%2BBases.pdf?MOD=AJPERES'),
    'ine-59585': ('ine-59585.json', 'https://servicios.ine.es/wstempus/js/ES/DATOS_TABLA/59585?tip=AM',
                  'Estadística Continua de Población: población residente por fecha, sexo, grupo de edad y nacionalidad (española/extranjera), tabla 59585',
                  INE, 'https://www.ine.es/jaxiT3/Tabla.htm?t=59585'),
}
PXWEB_CSV = f'{REPO}/data-raw/seg-social/AFI/afiliados-medios-total-espana-2012-2026.csv'
PXWEB_URL = ('https://w6.seg-social.es/PXWeb/pxweb/es/Afiliados%20en%20alta%20laboral/Afiliados%20en%20alta%20laboral__Afiliados%20Medios%20Extranjeros/'
             '2m.%20Afiliados%20Total%20Sistema%20por%20sexo,%20pais%20y%20regimen.px/')


def sha256(ruta):
    with open(ruta, 'rb') as f:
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
    _, url, *_ = DOCUMENTOS[clave]
    return f'Descargado en la sesión el {FECHA} de {url} (SHA-256 del fichero leído: {sha256(ruta(clave))}).'


def texto_pdf(clave):
    r = asegura(clave)
    t = subprocess.run(['pdftotext', '-layout', r, '-'], check=True, capture_output=True, text=True).stdout
    return t


def comprueba(texto, cita):
    norm = lambda s: re.sub(r'\s+', ' ', s).strip()  # noqa: E731
    if norm(cita) not in norm(texto):
        raise SystemExit(f'Cita no encontrada: {cita[:80]}…')
    return cita


def pagina_de(clave, cita):
    t = texto_pdf(clave)
    paginas = t.split('\f')
    norm = lambda s: re.sub(r'\s+', ' ', s)  # noqa: E731
    for i, p in enumerate(paginas, 1):
        if norm(cita) in norm(p):
            return i
    raise SystemExit(f'Cita no encontrada en {clave}: {cita[:80]}…')


def serie_mensual(clave):
    """Lee el informe HTML de Principales Series: filas año | mes | valor (punto de miles)."""
    t = open(asegura(clave), encoding='latin-1').read()
    t = re.sub(r'<script.*?</script>', '', t, flags=re.S)
    t = t[t.find('informecuerpo'):]
    t = re.sub(r'</t[dh]>', '|', t)
    t = html.unescape(re.sub(r'<[^>]+>', '', t))
    celdas = [c.strip() for c in t.split('|')]
    valores = {}
    for i in range(len(celdas) - 2):
        a, m, v = celdas[i], celdas[i + 1], celdas[i + 2]
        if re.fullmatch(r'\d{4}', a) and m in MESES and re.fullmatch(r'[\d.]+', v):
            valores[f'{a}-{MESES.index(m) + 1:02d}'] = int(v.replace('.', ''))
    if not valores:
        raise SystemExit(f'Sin datos en {clave}')
    return valores


def escribe(carpeta, id_, titulo, descripcion, series=None, data=None):
    out = {'tipo': 'datos', 'id': id_, 'title': titulo, 'description': descripcion}
    if data:
        out['data'] = data
    if series:
        out['series'] = series
    with open(f'{REPO}/data/{carpeta}/{id_}.json', 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, indent=2)
        f.write('\n')
    print('escrito', f'{carpeta}/{id_}', len(series or []), 'series', len(data or []), 'datos')


# ─────────────────────────── 1. Ratio histórico largo (Principales Series) ───────────────────────────
def mites_series():
    pen, afi = serie_mensual('pen'), serie_mensual('afi')
    t_afi, t_pen = texto_pdf('fyn-afi'), texto_pdf('fyn-pen')
    cita_ultimo = comprueba(t_afi, 'Las series de trabajadores afiliados a los distintos Regímenes de la Seguridad Social se obtienen con los datos mensuales que figuran en el fichero de afiliados el último día del mes.')
    cita_situaciones = comprueba(t_afi, 'el número de afiliados no se corresponde necesariamente con el de trabajadores, sino con el de situaciones que generan obligación de cotizar')
    cita_orfandad = comprueba(t_pen, 'En octubre de 1996 se ha implantado un nuevo método de contabilización de las pensiones de Orfandad y Favor Familiar consistente en considerar como pensionistas a los beneficiarios de la misma en vez de a los perceptores')
    cita_pensiones = comprueba(t_pen, 'En el Sistema de la Seguridad Social se denominan pensiones a las prestaciones periódicas vitalicias o de duración indeterminada.')
    cita_altas = comprueba(t_pen, 'Las altas de pensiones recogen solamente las pensiones a las que se reconoce el derecho por primera vez.')
    cita_bajas = comprueba(t_pen, 'Las bajas de pensiones son todas ellas definitivas e incluyen las bajas por fallecimiento, y las bajas causadas por pérdida del derecho y por incomparecencia al cobro durante cuatro meses consecutivos')
    cita_importe = comprueba(t_pen, 'En los importes de las pensiones medias está incluido el complemento al mínimo; no están incluidos los importes debido a los primeros pagos que incorporan atrasos ni las pagas extraordinarias.')
    anios_afi = sorted({int(k[:4]) for k in afi if k.endswith('-12')})
    pts_afi = [{'period': str(a), 'value': afi[f'{a}-12']} for a in anios_afi]
    pts_pen = [{'period': str(a), 'value': pen[f'{a}-01']} for a in sorted({int(k[:4]) for k in pen if k.endswith('-01')}) if a >= anios_afi[0]]
    # Contraste con las series de la Seguridad Social del repositorio (afiliados a último día de diciembre y pensiones a 1 de enero)
    alt = json.load(open(f'{REPO}/data/sistema/relacion-afiliados-pensiones-alternativa-1.json'))
    ss = {s['id']: {p['period']: p['value'] for p in s['points']} for s in alt['series']}
    dif_afi = {a: afi[f'{a}-12'] - v for a, v in ((int(k), v) for k, v in ss['afiliados-ultimo-dia-diciembre'].items())}
    dif_pen = {a: pen[f'{int(a) + 1}-01'] - v for a, v in ss['pensiones-vigor-1-enero-siguiente'].items()}
    assert all(abs(d) / ss['pensiones-vigor-1-enero-siguiente'][a] < 1e-4 for a, d in dif_pen.items()), dif_pen
    distintos_pen = {int(a) + 1: int(d) for a, d in dif_pen.items() if d != 0}
    iguales_afi = sorted(a for a, d in dif_afi.items() if d == 0)
    distintos_afi = {a: d for a, d in dif_afi.items() if d != 0}
    contraste_afi = (f'Contraste con la serie «Afiliados último día» de la Seguridad Social (data/sistema/relacion-afiliados-pensiones-alternativa-1): '
                     f'mismo valor de diciembre en {len(iguales_afi)} de {len(dif_afi)} años comunes'
                     + ('.' if not distintos_afi else '; diferencias (Principales Series menos Seguridad Social) en ' + ', '.join(f'{a}: {d}' for a, d in sorted(distintos_afi.items())) + '.'))
    contraste_pen = (f'Contraste con las pensiones en vigor a 1 de enero de la Seguridad Social (data/sistema/relacion-afiliados-pensiones-alternativa-1): '
                     f'mismo valor de enero en {len(dif_pen) - len(distintos_pen)} de {len(dif_pen)} años comunes'
                     + ('' if not distintos_pen else '; diferencias menores de una diezmilésima (Principales Series menos Seguridad Social) en ' + ', '.join(f'{a}: {d}' for a, d in sorted(distintos_pen.items())))
                     + '. Por esa coincidencia, el dato de cada mes se lee como las pensiones en vigor el día 1 de ese mes; la nota de la fuente no indica el día de referencia.')
    series = [
        {'id': 'afiliados-ultimo-dia-diciembre', 'title': 'Trabajadores afiliados a último día de diciembre, total de regímenes (Principales Series, AFI)',
         'unit': 'afiliados', 'source': fuente('afi'), 'fetchedAt': FECHA, 'confidence': 'alta', 'naturaleza': 'observado',
         'notes': (f'Valor publicado del mes de diciembre de cada año. Fuentes y notas: «{cita_ultimo}» y «{cita_situaciones}» '
                   f'(Fuentes y notas explicativas de AFI, {DOCUMENTOS["fyn-afi"][1]}, página {pagina_de("fyn-afi", cita_situaciones)}). {contraste_afi} {nota_descarga("afi")}'),
         'points': pts_afi},
        {'id': 'pensiones-vigor-enero', 'title': 'Pensiones contributivas en vigor del mes de enero, todas las clases y regímenes (Principales Series, PEN)',
         'unit': 'pensiones', 'source': fuente('pen'), 'fetchedAt': FECHA, 'confidence': 'alta', 'naturaleza': 'observado',
         'notes': (f'Valor publicado del mes de enero de cada año. {contraste_pen} Fuentes y notas: «{cita_pensiones}». Cambio de definición: «{cita_orfandad}» '
                   f'(Fuentes y notas explicativas de PEN, {DOCUMENTOS["fyn-pen"][1]}, página {pagina_de("fyn-pen", cita_orfandad)}); la nota estima su efecto en el total de pensiones. '
                   f'{nota_descarga("pen")}'),
         'points': pts_pen},
    ]
    data = [
        {'id': 'nota-afiliados-ultimo-dia', 'value': 'último día del mes', 'unit': 'texto', 'period': '2026', 'source': fuente('fyn-afi'), 'fetchedAt': FECHA,
         'confidence': 'alta', 'quote': cita_ultimo, 'location': f'Fuentes y notas explicativas de AFI, página {pagina_de("fyn-afi", cita_ultimo)}', 'notes': nota_descarga('fyn-afi')},
        {'id': 'nota-afiliados-situaciones', 'value': 'situaciones que generan obligación de cotizar', 'unit': 'texto', 'period': '2026', 'source': fuente('fyn-afi'),
         'fetchedAt': FECHA, 'confidence': 'alta', 'quote': cita_situaciones, 'location': f'Fuentes y notas explicativas de AFI, página {pagina_de("fyn-afi", cita_situaciones)}',
         'notes': nota_descarga('fyn-afi')},
        {'id': 'nota-pensiones-orfandad-1996', 'value': 'cambio de contabilización de orfandad y favor familiar', 'unit': 'texto', 'period': '1996', 'source': fuente('fyn-pen'),
         'fetchedAt': FECHA, 'confidence': 'alta', 'quote': cita_orfandad, 'location': f'Fuentes y notas explicativas de PEN, página {pagina_de("fyn-pen", cita_orfandad)}',
         'notes': nota_descarga('fyn-pen')},
        {'id': 'nota-pensiones-definicion', 'value': 'pensiones contributivas', 'unit': 'texto', 'period': '2026', 'source': fuente('fyn-pen'),
         'fetchedAt': FECHA, 'confidence': 'alta', 'quote': cita_pensiones, 'location': f'Fuentes y notas explicativas de PEN, página {pagina_de("fyn-pen", cita_pensiones)}',
         'notes': nota_descarga('fyn-pen')},
    ]
    for id_, cita, valor in (('nota-pensiones-altas', cita_altas, 'altas: pensiones reconocidas por primera vez'),
                             ('nota-pensiones-bajas', cita_bajas, 'bajas definitivas'),
                             ('nota-pensiones-importe-medio', cita_importe, 'importe medio con complemento a mínimos, sin pagas extraordinarias')):
        data.append({'id': id_, 'value': valor, 'unit': 'texto', 'period': '2026', 'source': fuente('fyn-pen'), 'fetchedAt': FECHA, 'confidence': 'alta',
                     'quote': cita, 'location': f'Fuentes y notas explicativas de PEN, página {pagina_de("fyn-pen", cita)}',
                     'notes': 'Notas de la estadística de pensiones contributivas (PEN) del Ministerio de Trabajo, la misma de la que forman parte las tablas PEN-10 y PEN-11 del Boletín de Estadísticas Laborales. ' + nota_descarga('fyn-pen')})
    escribe('sistema', 'mites-series-afiliados-pensiones',
            f'Afiliados a último día de diciembre y pensiones en vigor en enero: Principales Series del Ministerio de Trabajo ({pts_afi[0]["period"]}-{pts_pen[-1]["period"]})',
            'Dos series de una misma fuente para el cociente de afiliados por pensión de serie larga: trabajadores afiliados a último día de diciembre '
            '(total de regímenes) y pensiones contributivas en vigor del mes de enero (todas las clases y regímenes). El cociente se calcula en la web '
            '(afiliados de diciembre del año t entre pensiones de enero del año t+1), con la misma definición que la «Alternativa 1» de '
            'relacion-afiliados-pensiones-alternativa-1.',
            series=series, data=data)


# ─────────────────────────── 2. Afiliados por nacionalidad (PXWeb, tabla 2m) ───────────────────────────
def pxweb_nacionalidad():
    t_px = texto_pdf('notas-px')
    cita_nac = comprueba(t_px, 'En los PX-Web referentes a afiliados extranjeros, la información se refiere a país de nacionalidad o, en su caso, territorio.')
    cita_total = comprueba(t_px, 'El Total incluye los valores de “No consta” en todos los PX-Web en los que aparece la variable Sexo')
    pag = html.unescape(re.sub(r'<[^>]+>', ' ', open(asegura('px-2m'), encoding='utf-8', errors='replace').read()))
    for valor in ('952. APATRIDAS', '953. NO CONSTA', '724. España'):
        comprueba(pag, valor)
    t_bases = texto_pdf('nota-bases')
    cita_cotizante = comprueba(t_bases, 'El total de cotizantes se calcula como un conteo de las personas físicas que han cotizado al menos un día de alta en el periodo de referencia (el mes).')
    cita_contrato = comprueba(t_bases, 'Tipo de Contrato: Indica el contrato dominante del cotizante, clasificándose en jornada completa y jornada parcial con subdivisiones por tipo de contrato indefinido, temporal, fijo discontinuo y sin tipo de contrato.')
    with open(PXWEB_CSV, encoding='latin-1') as f:
        lineas = f.read().splitlines()
    cabecera = lineas[0].strip('"')
    assert cabecera == 'Afiliados medios por Período, País, Régimen y Sexo', cabecera
    assert lineas[2] == '"Período";"País";"TOTAL REGIMEN TOTAL SEXO"', lineas[2]
    por = {'TOTAL': {}, '724. España': {}}
    for fila in csv.reader(lineas[3:], delimiter=';'):
        if len(fila) != 3:
            continue
        per, pais, v = fila
        por[pais][f'{per[:4]}-{per[4:]}'] = float(v)
    # Contraste del TOTAL con los afiliados medios mensuales del total sistema de la Seguridad Social (data/sistema)
    ss = {}
    with open(f'{REPO}/data/sistema/afiliacion-media-mensual-regimen.csv', encoding='utf-8') as f:
        for r in csv.DictReader(f):
            if r['regimen'] == 'total-sistema':
                ss[r['mes']] = float(r['afiliados_medios'])
    comunes = sorted(set(ss) & set(por['TOTAL']))
    maxdif = max(abs(por['TOTAL'][m] - ss[m]) for m in comunes)
    assert maxdif < 1, maxdif
    contraste = (f'Contraste: el TOTAL de la tabla coincide (diferencia máxima {maxdif:.2f} afiliados, por redondeo) en los {len(comunes)} meses comunes con los afiliados '
                 'medios del total sistema de la serie de la Seguridad Social del repositorio (data/sistema/afiliacion-media-mensual-regimen), de modo que TOTAL es el total de '
                 'afiliados de todas las nacionalidades.')
    sha = sha256(PXWEB_CSV)
    origen = (f'Fichero de descarga manual data-raw/seg-social/AFI/afiliados-medios-total-espana-2012-2026.csv (sesión del 2026-11-30, SHA-256 {sha}); '
              'tabla 2m «Afiliados Total Sistema por sexo, pais y regimen» de la carpeta «Afiliados Medios Extranjeros», selección País = TOTAL y 724. España, '
              'régimen y sexo totales. Media anual derivada: media aritmética de los doce meses publicados; solo años completos.')
    fte = {'title': 'PX-Web Afiliados en alta laboral, tabla 2m «Afiliados Total Sistema por sexo, pais y regimen» (afiliados medios)', 'publisher': SS, 'url': PXWEB_URL}

    def anual(serie):
        anios = sorted({m[:4] for m in serie})
        return [{'period': a, 'value': round(sum(serie[f'{a}-{k:02d}'] for k in range(1, 13)) / 12, 1)}
                for a in anios if all(f'{a}-{k:02d}' in serie for k in range(1, 13))]
    series = [
        {'id': 'afiliados-medios-total', 'title': 'Afiliados medios anuales, todas las nacionalidades (País = TOTAL)', 'unit': 'afiliados', 'source': fte,
         'fetchedAt': '2026-11-30', 'confidence': 'alta', 'naturaleza': 'derivado', 'notes': f'{origen} {contraste} «{cita_total}…» (notas generales).', 'points': anual(por['TOTAL'])},
        {'id': 'afiliados-medios-espanola', 'title': 'Afiliados medios anuales de nacionalidad española (País = 724. España)', 'unit': 'afiliados', 'source': fte,
         'fetchedAt': '2026-11-30', 'confidence': 'alta', 'naturaleza': 'derivado',
         'notes': f'{origen} Según las notas explicativas de los PX-Web, la variable País de las tablas de afiliados extranjeros es el país de nacionalidad: «{cita_nac}»',
         'points': anual(por['724. España'])},
    ]
    data = [
        {'id': 'nota-pais-nacionalidad', 'value': 'país de nacionalidad', 'unit': 'texto', 'period': '2026', 'source': fuente('notas-px'), 'fetchedAt': FECHA,
         'confidence': 'alta', 'quote': cita_nac, 'location': f'Notas explicativas generales de los PX-Web, página {pagina_de("notas-px", cita_nac)}', 'notes': nota_descarga('notas-px')},
        {'id': 'nota-total-no-consta', 'value': 'el total incluye «No consta»', 'unit': 'texto', 'period': '2026', 'source': fuente('notas-px'), 'fetchedAt': FECHA,
         'confidence': 'alta', 'quote': cita_total, 'location': f'Notas explicativas generales de los PX-Web, página {pagina_de("notas-px", cita_total)}', 'notes': nota_descarga('notas-px')},
        {'id': 'nota-pais-apatridas-no-consta', 'value': 'la variable País incluye «952. APATRIDAS» y «953. NO CONSTA»', 'unit': 'texto', 'period': '2026', 'source': fuente('px-2m'),
         'fetchedAt': FECHA, 'confidence': 'alta', 'quote': '952. APATRIDAS; 953. NO CONSTA', 'location': 'Página de selección de la tabla 2m, lista de valores de la variable País',
         'notes': 'Los dos valores figuran en la lista de la variable País junto a TOTAL y 724. España; el resto que calcula la web (total menos nacionalidad española) los incluye. ' + nota_descarga('px-2m')},
        {'id': 'nota-cotizantes-personas', 'value': 'cotizantes: personas físicas', 'unit': 'texto', 'period': '2026', 'source': fuente('nota-bases'), 'fetchedAt': FECHA,
         'confidence': 'alta', 'quote': cita_cotizante, 'location': f'Nota metodológica de bases de cotización, Régimen General, «Unidades de medida», página {pagina_de("nota-bases", cita_cotizante)}',
         'notes': nota_descarga('nota-bases')},
        {'id': 'nota-bases-contrato-jornada', 'value': 'clasificación por tipo de contrato y jornada', 'unit': 'texto', 'period': '2026', 'source': fuente('nota-bases'),
         'fetchedAt': FECHA, 'confidence': 'alta', 'quote': cita_contrato,
         'location': f'Nota metodológica de bases de cotización, Régimen General, «Variables de clasificación», página {pagina_de("nota-bases", cita_contrato)}',
         'notes': nota_descarga('nota-bases')},
    ]
    escribe('sistema', 'afiliados-nacionalidad-pxweb',
            f'Afiliados medios anuales por nacionalidad: total y nacionalidad española ({series[0]["points"][0]["period"]}-{series[0]["points"][-1]["period"]})',
            'Afiliados medios en alta laboral (situaciones de alta, no personas ni cotizantes efectivos), media de los doce meses de cada año, del total de '
            'nacionalidades y de los de nacionalidad española, de la tabla 2m de PX-Web de la Seguridad Social. El resto (total menos nacionalidad española: '
            'otras nacionalidades, apátridas y nacionalidad que no consta) se calcula en la web.',
            series=series, data=data)


# ─────────────────────────── 3. Población por nacionalidad (INE, ECP) ───────────────────────────
def ine_poblacion():
    d = json.load(open(asegura('ine-59585'), encoding='utf-8'))
    buscadas = {'Total Nacional. Total. Todas las edades. Total. Población. Número.': 'total',
                'Total Nacional. Española. Todas las edades. Total. Población. Número.': 'espanola',
                'Total Nacional. Extranjera. Todas las edades. Total. Población. Número.': 'extranjera'}
    por = {}
    for s in d:
        nombre = s['Nombre'].strip()
        if nombre in buscadas:
            por[buscadas[nombre]] = (s['COD'], {p['Anyo']: p['Valor'] for p in s['Data'] if p['T3_Periodo'].strip() == '1 de julio de' and p['Valor'] is not None},
                                     {p['Anyo']: p['T3_TipoDato'] for p in s['Data'] if p['T3_Periodo'].strip() == '1 de julio de'})
    assert set(por) == {'total', 'espanola', 'extranjera'}, por.keys()
    anios = sorted(set(por['total'][1]) & set(por['espanola'][1]) & set(por['extranjera'][1]))
    for a in anios:
        assert abs(por['espanola'][1][a] + por['extranjera'][1][a] - por['total'][1][a]) <= 1, a
    titulos = {'total': 'Población residente a 1 de julio, total de nacionalidades', 'espanola': 'Población residente a 1 de julio de nacionalidad española',
               'extranjera': 'Población residente a 1 de julio de nacionalidad extranjera'}
    series = []
    for k in ('total', 'espanola', 'extranjera'):
        cod, val, tipo = por[k]
        provisionales = [str(a) for a in anios if 'rovisional' in (tipo.get(a) or '')]
        series.append({'id': f'poblacion-1-julio-{k}', 'title': titulos[k], 'unit': 'personas', 'source': fuente('ine-59585'), 'fetchedAt': FECHA,
                       'confidence': 'alta', 'naturaleza': 'observado',
                       'notes': (f'Serie {cod} de la tabla 59585 (todas las edades, ambos sexos, Total Nacional), dato a 1 de julio de cada año. '
                                 + (f'Datos provisionales según el INE: {", ".join(provisionales)}. ' if provisionales else '')
                                 + 'La suma de española y extranjera coincide con el total en todos los años (con una diferencia máxima de una persona, por redondeo). ' + nota_descarga('ine-59585')),
                       'points': [{'period': str(a), 'value': val[a]} for a in anios]})
    # Población en edad de trabajar (consulta actuarial del 9-12-2026, B20): la tabla 59585 solo publica grupos quinquenales,
    # así que el rango disponible más próximo a 16-64 años es de 15 a 64 (grupos de 15-19 a 60-64).
    grupos = [f'De {a} a {a + 4} años' for a in range(15, 65, 5)]
    nac = {'total': 'Total', 'espanola': 'Española', 'extranjera': 'Extranjera'}
    por_edad = {}
    for k, n in nac.items():
        suma, codigos, tipos = {}, [], {}
        for g in grupos:
            nombre = f'Total Nacional. {n}. {g}. Total. Población. Número.'
            fila = [s for s in d if s['Nombre'].strip() == nombre]
            assert len(fila) == 1, nombre
            codigos.append(fila[0]['COD'])
            for p in fila[0]['Data']:
                if p['T3_Periodo'].strip() == '1 de julio de' and p['Valor'] is not None:
                    suma.setdefault(p['Anyo'], []).append(p['Valor'])
                    tipos.setdefault(p['Anyo'], set()).add(p['T3_TipoDato'])
        por_edad[k] = ({a: sum(v) for a, v in suma.items() if len(v) == len(grupos)}, codigos, tipos)
    anios2 = sorted(set(por_edad['total'][0]) & set(por_edad['espanola'][0]) & set(por_edad['extranjera'][0]))
    for a in anios2:
        assert abs(por_edad['espanola'][0][a] + por_edad['extranjera'][0][a] - por_edad['total'][0][a]) <= 10, a
    for k in ('total', 'espanola', 'extranjera'):
        val, codigos, tipos = por_edad[k]
        provisionales = [str(a) for a in anios2 if any('rovisional' in (t or '') for t in tipos[a])]
        series.append({'id': f'poblacion-1-julio-15-64-{k}', 'title': titulos[k].replace('residente a 1 de julio', 'residente de 15 a 64 años a 1 de julio'),
                       'unit': 'personas', 'source': fuente('ine-59585'), 'fetchedAt': FECHA, 'confidence': 'alta', 'naturaleza': 'derivado',
                       'notes': (f'Suma de las series {", ".join(codigos)} de la tabla 59585 (grupos quinquenales de 15-19 a 60-64 años, ambos sexos, Total Nacional), '
                                 'dato a 1 de julio de cada año. La tabla solo publica grupos quinquenales, por lo que no se puede aislar el rango de 16 a 64 años. '
                                 + (f'Datos provisionales según el INE: {", ".join(provisionales)}. ' if provisionales else '')
                                 + nota_descarga('ine-59585')),
                       'points': [{'period': str(a), 'value': val[a]} for a in anios2]})
    escribe('demografia', 'poblacion-nacionalidad-ine',
            f'Población residente a 1 de julio por nacionalidad (española y extranjera), {anios[0]}-{anios[-1]}',
            'Población residente en España a 1 de julio de cada año, por nacionalidad española o extranjera, de la Estadística Continua de '
            'Población del INE (tabla 59585): todas las edades y de 15 a 64 años. La de 15 a 64 años es el denominador de la tasa de afiliación de la '
            'descomposición «población × tasa».',
            series=series)


if __name__ == '__main__':
    mites_series()
    pxweb_nacionalidad()
    ine_poblacion()
