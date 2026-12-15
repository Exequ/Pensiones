"""Utilidades comunes de los scripts ETL de la Fase 1A.

Los scripts leen documentos ya descargados (XML/TXT del BOE, JSON del INE) desde el directorio
indicado en la variable de entorno DESCARGAS y escriben JSON en /data con su procedencia
(URL, fetchedAt, cita literal y localización). Ejecutar con `python3 -I`.
"""

import html
import json
import os
import re

REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
DESCARGAS = os.environ.get(
    'DESCARGAS',
    '/tmp/claude-0/-home-user-Pensiones/518cadd7-c655-5da6-9b4d-7ec373ee2d3e/scratchpad/fase1a/descargas',
)
HOY = os.environ.get('FECHA_DESCARGA', '2026-11-11')
BOE = 'Boletín Oficial del Estado (BOE)'
INE = 'Instituto Nacional de Estadística (INE)'


def texto(doc_id):
    """Texto plano del documento (celdas de tabla separadas por « | »), espacios normalizados."""
    ruta = f'{DESCARGAS}/{doc_id}.txt'
    if not os.path.exists(ruta):  # solo XML: se convierte quitando etiquetas
        with open(f'{DESCARGAS}/{doc_id}.xml', encoding='utf-8') as f:
            x = re.sub(r'</t[dh]>', ' | ', f.read())
        return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', x)))
    with open(ruta, encoding='utf-8') as f:
        return re.sub(r'\s+', ' ', f.read())


def titulo(doc_id):
    with open(f'{DESCARGAS}/{doc_id}.xml', encoding='utf-8') as f:
        m = re.search(r'<titulo>([^<]*)', f.read())
    if not m:
        raise SystemExit(f'sin título: {doc_id}')
    return re.sub(r'\s+', ' ', m.group(1)).strip()


_UBICACIONES_RC4 = None
_UBICACIONES_RC4_NOTAS = None


def ubicacion(doc_id, fichero, defecto):
    """Fase RC4: ubicación exacta de la cita (`entradas/ubicaciones_rc4.json`) o, si la norma no consta, la `defecto`."""
    global _UBICACIONES_RC4, _UBICACIONES_RC4_NOTAS
    if _UBICACIONES_RC4 is None:
        with open(os.path.join(os.path.dirname(__file__), 'entradas', 'ubicaciones_rc4.json'), encoding='utf-8') as f:
            j = json.load(f)
        _UBICACIONES_RC4, _UBICACIONES_RC4_NOTAS = j['ubicaciones'], j.get('notas', {})
    return _UBICACIONES_RC4.get(doc_id, {}).get(fichero, defecto)


def nota_rc4(fichero, id_, defecto=None):
    """Fase RC4: nota de vigencia de `entradas/ubicaciones_rc4.json` (sección «notas») o `defecto`."""
    ubicacion('', '', None)  # carga el fichero
    return (_UBICACIONES_RC4_NOTAS or {}).get(fichero, {}).get(id_, defecto)


def url_boe(doc_id):
    return f'https://www.boe.es/buscar/doc.php?id={doc_id}'


def fuente(doc_id):
    return {'title': titulo(doc_id), 'publisher': BOE, 'url': url_boe(doc_id), 'docId': doc_id}


def num(s):
    """'3.425,70' -> 3425.7"""
    return float(s.replace('.', '').replace(',', '.'))


def busca(t, patron, doc=''):
    m = re.search(patron, t)
    if not m:
        raise SystemExit(f'SIN COINCIDENCIA en {doc}: {patron}')
    return m


def dato(periodo, valor, unidad, src, quote, location, notes=None, confidence='alta', cross=None):
    d = {
        'id': str(periodo).lower(),
        'value': valor,
        'unit': unidad,
        'period': str(periodo),
        'source': src,
        'fetchedAt': HOY,
        'confidence': confidence,
    }
    if notes:
        d['notes'] = notes
    d['quote'] = quote
    d['location'] = location
    if cross:
        d['crossCheck'] = cross
    return d


def cruce(doc_id, coincide, localizacion, extra=''):
    return {
        'source': fuente(doc_id),
        'fetchedAt': HOY,
        'matches': bool(coincide),
        'notes': f'Localización: {localizacion}.{(" " + extra) if extra else ""}',
    }


def fusionar(carpeta, id_, nuevos, title=None, description=None):
    """Añade o sustituye datos (por id) en data/<carpeta>/<id_>.json, ordenados por periodo."""
    ruta = f'{REPO}/data/{carpeta}/{id_}.json'
    if os.path.exists(ruta):
        with open(ruta, encoding='utf-8') as f:
            obj = json.load(f)
    else:
        obj = {'tipo': 'datos', 'id': id_, 'title': title, 'description': description, 'data': []}
    por_id = {d['id']: d for d in obj['data']}
    for d in nuevos:
        por_id[d['id']] = d
    obj['data'] = sorted(por_id.values(), key=lambda d: d['period'])
    if title:
        obj['title'] = title
    if description:
        obj['description'] = description
    with open(ruta, 'w', encoding='utf-8') as f:
        json.dump(obj, f, ensure_ascii=False, indent=2)
        f.write('\n')
    print('escrito', f'{carpeta}/{id_}', len(obj['data']))


def escribe_tabla(carpeta, id_, title, description, columnas, filas, source, origenes, confidence='alta', notes=None):
    """Escribe el JSON hermano de una tabla CSV (tipo «tabla»). `columnas`: [(id, descripción, unidad|None)]."""
    obj = {
        'tipo': 'tabla', 'id': id_, 'title': title, 'description': description,
        'columnas': [{'id': c, 'descripcion': d, 'unidad': u} for c, d, u in columnas],
        'filas': filas, 'source': source,
    }
    if origenes:
        obj['origenes'] = origenes
    obj.update({'fetchedAt': HOY, 'confidence': confidence})
    if notes:
        obj['notes'] = notes
    with open(f'{REPO}/data/{carpeta}/{id_}.json', 'w', encoding='utf-8') as f:
        json.dump(obj, f, ensure_ascii=False, indent=2)
        f.write('\n')


def escribe_series(carpeta, id_, title, description, series):
    """Escribe un fichero de series. `series`: lista de dicts con id,title,unit,source,confidence,notes?,points."""
    out = {'tipo': 'datos', 'id': id_, 'title': title, 'description': description, 'series': []}
    for s in series:
        s = dict(s)
        s['fetchedAt'] = HOY
        out['series'].append(s)
    with open(f'{REPO}/data/{carpeta}/{id_}.json', 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, indent=2)
        f.write('\n')
    print('escrito', f'{carpeta}/{id_}', len(series), 'series')
