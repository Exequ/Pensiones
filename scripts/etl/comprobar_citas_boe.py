"""Fase RC2: comprueba las citas de /data contra el texto oficial del BOE guardado en `data-raw/`.

Para cada norma con XML en `data-raw/boe/` (o `data-raw/boe-rs2/`) comprueba:
  1. los datos de `data/**/*.json` cuya fuente es esa norma: que la cita literal («quote») consta en el texto
     (con «[...]» entre trozos; en las tablas, con «…» o « | », que el rótulo consta y los importes aparecen
     en el mismo orden tras él) y bajo qué artículo o disposición consta;
  2. las normas de `data/normativa/cronologia.json`: que el título y las fechas coinciden con los metadatos
     del BOE, que cada cita literal («evidencia») consta en el texto y que el artículo o la disposición que
     encabeza el pasaje es el que cita el campo `articulos`.

Uso, desde la raíz: `python3 -I scripts/etl/comprobar_citas_boe.py [BOE-A-AAAA-N ...]`
(sin argumentos, las normas de `data-raw/boe/LEEME-rc2.txt`). Solo lee; sale con código 1 si hay una discrepancia.
Descarga de cada XML: https://www.boe.es/diario_boe/xml.php?id=<identificador> (véase data-raw/boe/LEEME-rc2.txt).
Los encabezados de las disposiciones adicionales de las leyes de presupuestos aparecen en el XML como
«[precepto]Octogésima segunda.»: se tratan como «Disposición adicional octogésima segunda».
"""

import glob
import html
import json
import os
import re
import sys
import unicodedata

REPO = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
ENCABEZADO = re.compile(
    r'^(art[ií]culo\b|disposici[oó]n (adicional|transitoria|final|derogatoria)\b|anexo\b|cap[ií]tulo\b|t[ií]tulo\b)')
# El texto original de 1994 no contiene las redacciones posteriores que citan los datos de /data (versiones del
# texto consolidado, con sus fechas): de esa norma solo se comprueba la cronología (redacción original).
CONSOLIDADOS = {'BOE-A-1994-14960'}
NUMEROS = re.compile(r'\d[\d.]*,\d+|\d[\d.]+')


def norm(x):
    x = unicodedata.normalize('NFKC', x).lower()
    for a, b in (('«', '"'), ('»', '"'), ('“', '"'), ('”', '"'), ('’', "'"), ('‘', "'"), ('–', '-'), ('—', '-'),
                 ('\xa0', ' ')):
        x = x.replace(a, b)
    return re.sub(r'\s+', ' ', x).strip()


def ruta(id_):
    for carpeta in ('boe', 'boe-rs2'):
        p = os.path.join(REPO, 'data-raw', carpeta, id_ + '.xml')
        if os.path.exists(p):
            return p
    return None


_cache = {}


def texto(id_):
    """(texto normalizado en una línea, lista de (posición, encabezado))."""
    if id_ in _cache:
        return _cache[id_]
    with open(ruta(id_), encoding='utf-8') as f:
        s = f.read()
    i = s.find('</analisis>')  # el análisis del BOE también lleva etiquetas <texto>: se salta
    cuerpo = s[i if i >= 0 else 0:]
    cuerpo = re.sub(r'</(p|tr|h\d)>', '\n', cuerpo)
    cuerpo = re.sub(r'</t[dh]>', ' | ', cuerpo)
    cuerpo = html.unescape(re.sub(r'<[^>]+>', '', cuerpo))
    flujo, cabezas = '', []
    for linea in (norm(l) for l in cuerpo.split('\n')):
        if not linea:
            continue
        m = re.match(r'^\[precepto\]([^.]{3,60})\.', linea)
        if m and 'adicional' not in linea[:20]:
            linea = 'disposición adicional ' + linea[len('[precepto]'):]
        if ENCABEZADO.match(linea) and len(linea) < 260:
            cabezas.append((len(flujo), linea))
        flujo += linea + ' '
    _cache[id_] = (flujo, cabezas)
    return _cache[id_]


def donde(id_, fragmento):
    """Posición del fragmento y último artículo, disposición o anexo que lo precede (None si no consta)."""
    flujo, cabezas = texto(id_)
    pos = flujo.find(norm(fragmento))
    if pos < 0:
        return None, None
    actual = ''
    for p, h in cabezas:
        if p <= pos and h.startswith(('art', 'disp', 'anexo')):
            actual = h
    return pos, actual


def id_de(src):
    m = re.search(r'BOE-[A-Z]-\d{4}-\d+', (src.get('docId') or '') + ' ' + src.get('url', ''))
    return m.group(0) if m else None


def cita_consta(id_, q):
    flujo, _ = texto(id_)
    if '…' in q or ' | ' in q:  # fila de tabla: rótulo e importes en orden
        partes = [p.strip() for p in re.split(r'…|\|', q) if p.strip()]
        rotulos = [p for p in partes if not re.fullmatch(r'[\s\d.,–\-]+', p)]
        importes = [n for p in partes if re.fullmatch(r'[\s\d.,–\-]+', p) for n in NUMEROS.findall(p)]
        for m in re.finditer(re.escape(norm(rotulos[0].strip(' .:'))), flujo):
            pos = m.end()
            for x in importes:
                j = flujo.find(x, pos)
                if j < 0 or j - pos > 400:
                    break
                pos = j + len(x)
            else:
                return True
        return False
    return all(donde(id_, t)[0] is not None for t in re.split(r'\s*\[\.\.\.\]\s*', q) if t.strip())


def datos(ids):
    fallos = 0
    for f in sorted(glob.glob(os.path.join(REPO, 'data', '**', '*.json'), recursive=True)):
        try:
            with open(f, encoding='utf-8') as fh:
                d = json.load(fh)
        except ValueError:
            continue
        pila = [d]
        while pila:
            o = pila.pop()
            if isinstance(o, dict):
                src = o.get('source')
                if isinstance(src, dict) and 'quote' in o and id_de(src) in ids and id_de(src) not in CONSOLIDADOS:
                    i = id_de(src)
                    ok = cita_consta(i, o['quote'])
                    h = donde(i, o['quote'].split('[...]')[0])[1] if ok and '…' not in o['quote'] else ''
                    if not ok:
                        fallos += 1
                        print(f'  XX {i} {os.path.relpath(f, REPO)}#{o.get("id")}: la cita no consta')
                    elif os.environ.get('VERBOSO'):
                        print(f'  OK {i} {os.path.basename(f)}#{o.get("id")} | {o.get("location")} | {h[:70]}')
                pila.extend(o.values())
            elif isinstance(o, list):
                pila.extend(o)
    return fallos


def cronologia(ids):
    fallos = 0
    with open(os.path.join(REPO, 'data/normativa/cronologia.json'), encoding='utf-8') as f:
        normas = json.load(f)['normas']
    for n in normas:
        i = n['boeId']
        if i not in ids or not ruta(i):
            continue
        with open(ruta(i), encoding='utf-8') as f:
            xml = f.read()
        g = lambda t: (re.search(r'<%s[^>]*>([^<]*)<' % t, xml) or [None, ''])[1]
        fmt = lambda x: f'{x[:4]}-{x[4:6]}-{x[6:]}' if x else None
        for campo, real, dato in (('título', norm(g('titulo')), norm(n['titulo'])),
                                  ('fecha', fmt(g('fecha_disposicion')), n['fecha']),
                                  ('publicación', fmt(g('fecha_publicacion')), n['fechaPublicacion'])):
            if real != dato:
                fallos += 1
                print(f'  XX {n["id"]}: {campo} del BOE «{real}» frente a «{dato}»')
        for c in n['cambios']:
            primero = c['articulos'].split(' (')[0].split(';')[0]
            for trozo in (t.strip() for t in re.split(r'…|\.\.\.|\[\.\.\.\]', c['evidencia']) if t.strip()):
                pos, h = donde(i, trozo)
                if pos is None:
                    fallos += 1
                    print(f'  XX {n["id"]}: la evidencia no consta ({c["articulos"][:50]}): {trozo[:70]}')
                    continue
                m = re.match(r'(?i)art[ií]culos?\s+(\d+)', primero)
                if m and h:
                    hn = re.match(r'(?i)art[ií]culo\s+(\d+)', h)
                    if not (hn and hn.group(1) in re.findall(r'\d+', primero)):
                        print(f'  ?? {n["id"]}: «{primero}» frente a «{h[:50]}» (revisar: preámbulo o lista de artículos)')
    return fallos


if __name__ == '__main__':
    with open(os.path.join(REPO, 'data-raw/boe/LEEME-rc2.txt'), encoding='utf-8') as f:
        de_la_fase = set(re.findall(r'^(BOE-A-[\d-]+)\.xml$', f.read(), re.M))
    ids = {i for i in (set(sys.argv[1:]) or de_la_fase) if ruta(i)}  # los que no tienen XML se saltan
    print(f'{len(ids)} normas con XML')
    n = datos(ids) + cronologia(ids)
    print('Discrepancias:', n)
    sys.exit(1 if n else 0)
