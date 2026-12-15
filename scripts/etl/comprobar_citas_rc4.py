"""Fase RC4: comprueba, en el texto oficial del BOE, las citas de /data a las normas que RC2 dejó pendientes.

Amplía `comprobar_citas_boe.py` (RC2, que se importa). Para cada dato de `data/**/*.json` cuya fuente es una de las
normas pedidas (por defecto, las de `data-raw/boe/LEEME-rc4.txt`) comprueba:
  1. que la cita literal («quote») consta en el texto. Si la comparación estricta de RC2 falla (separadores de
     tabla « | », puntos de relleno de las tablas antiguas, rótulos con «Art. 3:» o «ANEXO:»), se repite sin
     espacios ni signos y por trozos en orden; un trozo que consta en otra norma se señala como tal;
  2. bajo qué artículo, disposición o anexo consta (también en las filas de tabla) y si la ubicación (`location`)
     del dato coincide con ese encabezado: «exacta», «genérica» (sin número: «Artículo sobre el IPREM») o
     «discrepante»;
  3. que el valor del dato consta en la cita o en las líneas de la tabla que siguen al rótulo;
  4. que el título de la fuente coincide con los metadatos del BOE; y, con `--json`, qué dice cada norma
     sobre su entrada en vigor y sus efectos.

Uso, desde la raíz: `python3 -I scripts/etl/comprobar_citas_rc4.py [--json salida.json] [BOE-A-AAAA-N ...]`.
Solo lee. Sale con código 1 si alguna cita no consta o alguna ubicación es discrepante.
"""

import glob
import html
import importlib.util
import json
import os
import re
import sys
import unicodedata

AQUI = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(os.path.dirname(AQUI))
_spec = importlib.util.spec_from_file_location('comprobar_citas_boe', os.path.join(AQUI, 'comprobar_citas_boe.py'))
base = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(base)

GENERICA = re.compile(r'(?i)^(art[ií]culo|disposici[oó]n)(\s+(sobre|o anexo|de))\b')
_squash_cache = {}


def plano(x):
    x = unicodedata.normalize('NFKD', base.norm(x))
    return ''.join(ch for ch in x if ch.isascii() and ch.isalnum())


def squash(id_):
    """(texto sin espacios ni signos, posición original de cada carácter)."""
    if id_ not in _squash_cache:
        flujo, _ = base.texto(id_)
        s, idx = [], []
        for k, ch in enumerate(flujo):
            for c in unicodedata.normalize('NFKD', ch):
                if c.isascii() and c.isalnum():
                    s.append(c)
                    idx.append(k)
        _squash_cache[id_] = (''.join(s), idx)
    return _squash_cache[id_]


def trozos(q):
    """Trozos de una cita compuesta: separados por «||», «…» y «[...]»; se toma lo que va entre comillas angulares."""
    out = []
    for t in re.split(r'\s*\|\|\s*|\s*…\s*|\s*\[\.\.\.\]\s*', q):
        t = t.strip()
        if not t:
            continue
        dentro = re.findall(r'«([^»]+)»', t)
        for d in (dentro or [t]):
            if len(plano(d)) >= 6:
                out.append(d)
    return out


_todas = None


def todas():
    global _todas
    if _todas is None:
        _todas = sorted({os.path.basename(f)[:-4] for f in glob.glob(os.path.join(REPO, 'data-raw', 'boe', 'BOE-A-*.xml'))})
    return _todas


def cita_laxa(id_, q):
    """(consta, posición original del primer trozo, trozos que constan solo en otra norma)."""
    s, idx = squash(id_)
    pos, primero, otras = 0, None, []
    for t in trozos(q):
        p = plano(t)
        j = s.find(p, pos)
        if j < 0:
            j = s.find(p)  # fuera de orden
        if j < 0:
            donde = [o for o in todas() if o != id_ and p in squash(o)[0]]
            if donde:
                otras.append((t[:60], donde[0]))
                continue
            return False, primero, otras
        if primero is None:
            primero = idx[j]
        pos = j + len(p)
    return primero is not None or bool(otras), primero, otras


def encabezado_en(id_, pos):
    _, cabezas = base.texto(id_)
    actual = ''
    for p, h in cabezas:
        if p <= pos and h.startswith(('art', 'disp', 'anexo')):
            actual = h
    return actual


def posicion_fila(id_, q):
    """Posición de la fila de tabla que cita `q` (rótulo y luego los importes en orden)."""
    flujo, _ = base.texto(id_)
    partes = [p.strip() for p in re.split(r'…|\|', q) if p.strip()]
    rotulos = [p for p in partes if not re.fullmatch(r'[\s\d.,–\-]+', p)]
    importes = [n for p in partes if re.fullmatch(r'[\s\d.,–\-]+', p) for n in base.NUMEROS.findall(p)]
    for m in re.finditer(re.escape(base.norm(rotulos[0].strip(' .:'))), flujo):
        pos = m.end()
        for x in importes:
            j = flujo.find(x, pos)
            if j < 0 or j - pos > 400:
                break
            pos = j + len(x)
        else:
            return m.start()
    return None


_parrafos = {}


def parrafos(id_):
    """Posición inicial y texto de cada párrafo del flujo de `base.texto` (mismo procedimiento que RC2)."""
    if id_ not in _parrafos:
        with open(base.ruta(id_), encoding='utf-8') as f:
            s = f.read()
        i = s.find('</analisis>')
        cuerpo = s[i if i >= 0 else 0:]
        cuerpo = re.sub(r'</(p|tr|h\d)>', '\n', cuerpo)
        cuerpo = re.sub(r'</t[dh]>', ' | ', cuerpo)
        cuerpo = html.unescape(re.sub(r'<[^>]+>', '', cuerpo))
        out, n = [], 0
        for linea in (base.norm(l) for l in cuerpo.split('\n')):
            if not linea:
                continue
            m = re.match(r'^\[precepto\]([^.]{3,60})\.', linea)
            if m and 'adicional' not in linea[:20]:
                linea = 'disposición adicional ' + linea[len('[precepto]'):]
            out.append((n, linea))
            n += len(linea) + 1
        assert n == len(base.texto(id_)[0]), id_
        _parrafos[id_] = out
    return _parrafos[id_]


def apartado_en(id_, pos):
    """(número de apartado, letra) del último párrafo numerado o con letra anterior a `pos`, dentro del artículo."""
    num = let = None
    for p, linea in parrafos(id_):
        if p > pos:
            break
        if base.ENCABEZADO.match(linea) and len(linea) < 260:
            num = let = None
            continue
        m = re.match(r'^(\d+)[.\-]\s', linea) or re.match(r'^(\d+)\.\s*[a-záéíóú]', linea)
        if m:
            num, let = m.group(1), None
            continue
        m = re.match(r'^([a-z])\)\s', linea)
        if m:
            let = m.group(1)
    return num, let


def clasifica_apartado(loc, id_, pos):
    """None si la ubicación no nombra apartado; True/False según coincida con el del texto."""
    m = re.match(r'(?i)art[ií]culo\s+(?:\d+|único)\.(\d+|[a-z]\))', loc.strip())
    if not m or pos is None:
        return None
    num, let = apartado_en(id_, pos)
    esperado = m.group(1)
    return (let + ')' == esperado) if esperado.endswith(')') and let else (num == esperado)


def clasifica(loc, h):
    """exacta | generica | discrepante | sin-encabezado."""
    if not h:
        return 'sin-encabezado'
    if GENERICA.match(loc.strip()) and not re.search(r'\d', loc):
        return 'generica'
    h0 = h.lower()
    ok = bool(re.search(r'(?i)exposici[oó]n de motivos|pre[aá]mbulo', loc))
    for a in re.findall(r'(?i)art[ií]culo\s+(?:\d+|único|primero|segundo|tercero)|disposici[oó]n\s+\w+\s+[\wáéíóú]+|anexo(?:\s+[ivx]+)?', loc):
        al = a.lower()
        if al.startswith('art'):
            n = al.split()[1]
            ok = ok or bool(re.match(r'art[ií]culo\s+%s\b' % re.escape(n), h0))
        elif al.startswith('anexo'):
            ok = ok or bool(re.match(r'anexo(?![\s]*[ivx])', h0) if al == 'anexo' else re.match(re.escape(al) + r'(?![ivx])', h0))
        else:
            ok = ok or h0.startswith(al)
    return 'exacta' if ok else 'discrepante'


def ubicacion_propuesta(loc, h, i, pos):
    """Ubicación exacta que corresponde a la cita, según el encabezado donde consta (y el apartado, si lo hay)."""
    if not h:
        return loc
    m = re.match(r'(art[ií]culo)\s+(\d+(?:\s+(?:bis|ter))?|único)\.', h)
    if m:
        a = 'Artículo ' + m.group(2)
        # el apartado solo se añade si el propio párrafo de la cita empieza con su número
        parrafo = [linea for p, linea in parrafos(i) if p <= pos][-1]
        n = re.match(r'^(\d+)\.\s', parrafo)
        return f'{a}.{n.group(1)}' if n else a
    m = re.match(r'(disposici[oó]n (?:adicional|transitoria|final|derogatoria) [^.]+?)\.', h)
    if m:
        return m.group(1)[0].upper() + m.group(1)[1:]
    m = re.match(r'anexo(?: ([ivx]+))?\b', h)
    if m:
        etiqueta = 'Anexo' + (' ' + m.group(1).upper() if m.group(1) else '')
        return re.sub(r'^Anexo(?: [IVX]+)?', etiqueta, loc) if loc.startswith('Anexo') else etiqueta
    return loc


def formatos(v):
    out = set()
    if isinstance(v, (int, float)) and not isinstance(v, bool):
        f = float(v)
        for fmt in ('{:,.2f}', '{:,.3f}', '{:,.1f}', '{:,.0f}'):
            s = fmt.format(f).replace(',', '#').replace('.', ',').replace('#', '.')
            out.add(plano(s))
            out.add(plano(s.rstrip('0').rstrip(',')))
    return {o for o in out if o}


def valor_consta(id_, d, pos):
    """El valor consta en la cita o en las 500 posiciones de texto que siguen a la cita."""
    cands = formatos(d.get('value'))
    if not cands:
        return None
    flujo, _ = base.texto(id_)
    ventana = plano(d.get('quote', '')) + plano(flujo[pos:pos + 500] if pos is not None else '')
    return any(c in ventana for c in cands)


def vigor(id_):
    """Frases del texto que fijan la entrada en vigor o los efectos."""
    flujo, _ = base.texto(id_)
    out = []
    for m in re.finditer(r'[^.]{0,160}(?:entrar[aá]n? en vigor|producir[aá]n? efectos|surtir[aá]n? efectos|tendr[aá]n? efectos)[^.]{0,200}\.', flujo):
        out.append(m.group(0).strip())
    return out[:4]


def titulo_boe(id_):
    with open(base.ruta(id_), encoding='utf-8') as f:
        xml = f.read()
    g = lambda t: (re.search(r'<%s[^>]*>([^<]*)<' % t, xml) or [None, ''])[1]
    return ' '.join(g('titulo').split()), g('fecha_disposicion'), g('fecha_publicacion')


def datos(ids):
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
                if isinstance(src, dict) and 'quote' in o and base.id_de(src) in ids and base.id_de(src) not in base.CONSOLIDADOS:
                    yield os.path.relpath(f, REPO), o
                pila.extend(o.values())
            elif isinstance(o, list):
                pila.extend(o)


def analiza(ids):
    filas = []
    for f, o in datos(ids):
        i = base.id_de(o['source'])
        q, loc = o['quote'], o.get('location', '')
        fila = {'norma': i, 'fichero': f, 'id': o.get('id'), 'ubicacion': loc, 'valor': o.get('value'), 'periodo': o.get('period')}
        estricta = base.cita_consta(i, q)
        pos, otras = None, []
        if estricta:
            pos = posicion_fila(i, q) if ('…' in q or ' | ' in q) else base.donde(i, q.split('[...]')[0])[0]
        if pos is None:
            ok, pos, otras = cita_laxa(i, q)
        else:
            ok = True
        fila['consta'] = bool(ok)
        fila['laxa'] = bool(ok) and not estricta
        fila['otra_norma'] = otras
        h = encabezado_en(i, pos) if pos is not None else ''
        fila['encabezado'] = h
        fila['clase'] = clasifica(loc, h) if ok else 'no-consta'
        fila['valor_consta'] = valor_consta(i, o, pos)
        fila['propuesta'] = ubicacion_propuesta(loc, h, i, pos) if pos is not None else loc
        fila['apartado_ok'] = clasifica_apartado(loc, i, pos)
        fila['titulo_ok'] = base.norm(o['source'].get('title', '')) == base.norm(titulo_boe(i)[0])
        filas.append(fila)
    return filas


if __name__ == '__main__':
    args = sys.argv[1:]
    salida = None
    if '--json' in args:
        k = args.index('--json')
        salida = args[k + 1]
        del args[k:k + 2]
    if args:
        ids = set(args)
    else:
        with open(os.path.join(REPO, 'data-raw/boe/LEEME-rc4.txt'), encoding='utf-8') as f:
            ids = set(re.findall(r'^(BOE-A-[\d-]+)\.xml$', f.read(), re.M))
    ids = {i for i in ids if base.ruta(i)}
    filas = analiza(ids)
    cuenta = {}
    for r in filas:
        cuenta[r['clase']] = cuenta.get(r['clase'], 0) + 1
    print(f'{len(ids)} normas, {len(filas)} citas de datos; ubicación: {cuenta}')
    print('Citas que constan solo tras comparar sin signos:', sum(1 for r in filas if r['laxa']))
    print('Valor que no consta en la cita ni en el texto que la sigue:', sum(1 for r in filas if r['valor_consta'] is False))
    print('Apartado que no coincide:', sum(1 for r in filas if r['apartado_ok'] is False))
    print('Título de la fuente distinto del del BOE:', sum(1 for r in filas if not r['titulo_ok']))
    if salida:
        with open(salida, 'w', encoding='utf-8') as fh:
            json.dump({'filas': filas, 'vigor': {i: vigor(i) for i in sorted(ids)},
                       'normas': {i: titulo_boe(i) for i in sorted(ids)}}, fh, ensure_ascii=False, indent=1)
    mal = [r for r in filas if r['clase'] in ('no-consta', 'discrepante') or r['apartado_ok'] is False]
    for r in mal:
        print('  XX', r['norma'], r['fichero'], r['id'], r['clase'], '|', r['ubicacion'], '|', r['encabezado'][:60])
    sys.exit(1 if mal else 0)
