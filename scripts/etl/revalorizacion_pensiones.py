"""Revalorización anual, pensión máxima, límites de ingresos y pensiones mínimas (2000-2026).

Extrae los datos de los reales decretos (y reales decretos-leyes) de revalorización descargados.
Los años que el parser no resuelve se completan, solo cuando la cita literal figura en el documento,
con los hallazgos de la recogida manual (`brutos/`); el resto queda en PENDIENTE_DATOS.md.
"""

import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import minimas  # noqa: E402
from comun import DESCARGAS, dato, fuente, fusionar, num, texto, ubicacion  # noqa: E402

BRUTOS = os.path.join(DESCARGAS, '..', 'brutos')
PAL = {'cero': 0.0, 'uno': 1.0, 'un': 1.0, 'dos': 2.0, 'tres': 3.0}
PEND = []


def valor(s):
    return PAL[s] if s in PAL else num(s) if ',' in s or '.' in s else float(s)


def brutos(archivo, serie):
    """Hallazgos de la recogida manual cuya cita literal consta en el documento citado."""
    with open(os.path.join(BRUTOS, archivo), encoding='utf-8') as f:
        hs = json.load(f)['hallazgos']
    out = {}
    for h in hs:
        if h['serie'] != serie:
            continue
        doc = h['source'].get('docId')
        ev = re.sub(r'\s+', ' ', h['evidencia'].split('||')[0]).strip(' «»…')
        frag = ev[:90]
        if doc and frag in texto(doc):
            out[int(h['period'][:4])] = h
    return out


def de_bruto(h, unidad=None):
    return dato(int(h['period'][:4]), h['value'], unidad or h['unit'], h['source'], h['evidencia'], h['localizacion'],
                (h.get('notes') or None), h['confidence'])


# ---------------- revalorización general ----------------
REV = {}
for y, docs in minimas.NORMAS.items():
    for d in docs[::-1]:
        t = texto(d)
        m = re.search(r'causadas con anterioridad al 1 de enero de %d[^.]{0,120}?se revalorizar[áa]n(?: en)?(?: un| el)? ([\w,]+) por (?:100|ciento)' % y, t)
        if m:
            REV[y] = (d, valor(m.group(1)), m.group(0), ubicacion(d, 'revalorizacion-general', 'Artículo 3.1'))  # RC4: art. 2.1 en 2004 y 2005
            break
ALT = {  # año: (doc, patrón con un grupo numérico, localización)
    2018: ('BOE-A-2017-15854', r'experimentarán en 2018 un incremento del ([\d,]+) por ciento', 'Artículo de revalorización'),
    2019: ('BOE-A-2018-17992', r'experimentarán en 2019 un incremento del ([\d,]+) por ciento', 'Artículo 1.1'),
    2020: ('BOE-A-2020-501', r'estableciendo con carácter general un incremento del ([\d,]+) por ciento', 'Exposición de motivos (artículo primero)'),
    2022: ('BOE-A-2022-1189', r'actualización general de las pensiones[^.]{0,160}?del ([\d,]+) por 100', 'Exposición de motivos'),
    2024: ('BOE-A-2023-26452', r'porcentaje general de revalorización del ([\d,]+) por ciento', 'Exposición de motivos'),
}
for y, (d, pat, loc) in ALT.items():
    m = re.search(pat, texto(d))
    if m:
        REV[y] = (d, valor(m.group(1)), m.group(0), ubicacion(d, 'revalorizacion-general', loc))
m = re.search(r'se incrementarán en el año 2013 un uno por ciento[^.]{0,80}', texto('BOE-A-2012-15764'))
for h in brutos('revalorizacion-2013-2026.json', 'revalorizacion-general').values():
    pass
rev_datos = []
bru = {}
bru.update(brutos('revalorizacion-2000-2012.json', 'revalorizacion-general'))
bru.update(brutos('revalorizacion-2013-2026.json', 'revalorizacion-general'))
Q_2012 = ('Las pensiones abonadas por el sistema de la Seguridad Social, en su modalidad contributiva, así como de Clases Pasivas del Estado, '
          'experimentarán en 2012 un incremento del 1 por ciento')
NOTA_2012 = ('Incremento general de las pensiones contributivas del sistema de la Seguridad Social en 2012: 1 %. Lo fija el art. 5.1 del Real Decreto-ley 20/2011, '
             'que prorroga la Ley 39/2010 de PGE hasta la aprobación de los presupuestos de 2012 y exceptúa del incremento (art. 5.4.a) las pensiones que superan el límite '
             'de percepción del anexo I; la Ley 2/2012 de PGE para 2012 (art. 42.Uno) mantiene el 1 % «establecido en el artículo 5» del Real Decreto-ley. '
             'El Real Decreto-ley 28/2012 (art. 2.Uno) dejó sin efecto para 2012 la actualización de las pensiones prevista en el apartado 1.2 del art. 48 de la Ley General de la Seguridad Social. '
             'Comprobado en el texto oficial el 2026-12-15 (fase RC3).')
Q_2026 = 'se revalorizarán en 2026 con carácter general el 2,7 por ciento respecto del importe que tuvieran a 31 de diciembre de 2025'
for y in range(2000, 2027):
    if y == 2026 and Q_2026 in re.sub(r'\s+', ' ', texto('BOE-A-2026-2548')):
        # Consulta actuarial del 9-12-2026 (B41): el valor de 2026 lo fija con rango de ley el art. 2.1 del RDL 3/2026; el RD 241/2026 lo aplica.
        rev_datos.append(dato(2026, 2.7, '%', fuente('BOE-A-2026-2548'), Q_2026, 'Artículo 2.1',
                              'Incremento general de las pensiones contributivas del sistema de la Seguridad Social. El valor lo fija con rango de ley el art. 2.1 del Real Decreto-ley 3/2026; el Real Decreto 241/2026 (BOE-A-2026-6977, art. 3.1) lo aplica. Consulta actuarial del 9-12-2026 (B41).'))
    elif y == 2012 and Q_2012 in texto('BOE-A-2011-20638'):
        # Fase RC3: el texto del RDL 20/2011 (descargado en la fase RC2, data-raw/boe/LEEME-rc2.txt) enuncia el 1 % de 2012.
        d2012 = dato(2012, 1, '%', fuente('BOE-A-2011-20638'), Q_2012, 'Artículo 5.1', NOTA_2012)
        d2012['fetchedAt'] = '2026-12-15'
        rev_datos.append(d2012)
    elif y in REV:
        d, v, q, loc = REV[y]
        extra = ''
        if y == 2019:
            extra = ''
        rev_datos.append(dato(y, v, '%', fuente(d), q, loc, 'Incremento general de las pensiones contributivas del sistema de la Seguridad Social causadas antes del 1 de enero.'))
    elif y in bru:
        rev_datos.append(de_bruto(bru[y], '%'))
    elif y == 2011:
        # Consulta actuarial del 9-12-2026 (B40): la suspensión del RDL 8/2010 (art. 4.Uno) es un resultado legal, 0 %.
        rev_datos.append(dato(2011, 0.0, '%', {'title': 'Real Decreto-ley 8/2010, de 20 de mayo, por el que se adoptan medidas extraordinarias para la reducción del déficit público.',
                                               'publisher': 'Boletín Oficial del Estado (BOE)', 'url': 'https://www.boe.es/buscar/doc.php?id=BOE-A-2010-8228', 'docId': 'BOE-A-2010-8228'},
                              'Se suspende para el ejercicio de 2011 la aplicación de lo previsto en el apartado 1.1 del artículo 48 de la ley General de la Seguridad Social, excepto para las pensiones mínimas del Sistema de la Seguridad Social, las pensiones del extinguido SOVI no concurrentes y las pensiones no contributivas.', 'Artículo 4.Uno, primer párrafo', 'Revalorización general de 2011: 0 %. Resultado legal de la suspensión del art. 48.1.1 de la Ley General de la Seguridad Social por el art. 4 del Real Decreto-ley 8/2010; el RD 1794/2010 lo recoge (el resto de pensiones mantienen la cuantía reconocida a 31 de diciembre de 2010, art. 2.3). Excepciones, que se revalorizan con otro porcentaje (data/normativa/revalorizacion-2011-regla.json): las pensiones mínimas del Sistema, las del extinguido SOVI no concurrentes y las no contributivas. Consulta actuarial del 9-12-2026 (B40).'))
    else:
        PEND.append(('Revalorización general %d' % y, 'BOE', 'No se localizó el porcentaje en las normas descargadas.'))
fusionar('parametros', 'revalorizacion-general', rev_datos, 'Revalorización general anual de las pensiones contributivas',
         'Porcentaje de incremento de las pensiones contributivas del sistema de la Seguridad Social fijado cada año. Años 2000-2004 y 2013 recogidos con cita literal verificada contra el documento. El de 2011 es 0 % por la suspensión de la revalorización del Real Decreto-ley 8/2010, con sus excepciones. El de 2012 es el 1 % del artículo 5.1 del Real Decreto-ley 20/2011.')

# ---------------- pensión máxima ----------------
PM = {}
PAT = [r'limitado a la cantidad de ([\d.]+,\d\d) euros', r'[Ll]ímite máximo (?:establecido )?(?:para la percepción|de percepción)[^.]{0,140}?(?:será de|en \d{4} en|:) ?([\d.]+,\d\d) euros',
       r'estarán limitadas[^.]{0,80}? a la cantidad de ([\d.]+,\d\d) euros mensuales']
for y, docs in minimas.NORMAS.items():
    for d in docs[::-1]:
        t = texto(d)
        for p in PAT:
            m = re.search(p, t)
            if m and num(m.group(1)) < 10000 and y not in (2011,):
                PM[y] = (d, num(m.group(1)), m.group(0)); break
        if y in PM:
            break
pmb = {}
pmb.update(brutos('revalorizacion-2000-2012.json', 'pension-maxima'))
pmb.update(brutos('revalorizacion-2013-2026.json', 'pension-maxima'))
# Fase RC2: ubicación exacta (comprobada en el texto oficial del BOE el 2026-12-15) de la norma que fija el límite;
# las demás conservan la ubicación genérica.
UBICACION_PM = {'BOE-A-2011-20638': 'Anexo I', 'BOE-A-2018-17992': 'Artículo 1.1', 'BOE-A-2021-1135': 'Artículo 3.2',
                'BOE-A-2026-2548': 'Artículo 1'}
pm_datos = []
for y in range(2000, 2027):
    if y in PM:
        d, v, q = PM[y]
        pm_datos.append(dato(y, v, 'euros/mes', fuente(d), q,
                             ubicacion(d, 'pension-maxima', UBICACION_PM.get(d, 'Artículo sobre el importe de la revalorización (límite máximo de percepción)')),
                             'Importe de una mensualidad ordinaria (14 pagas anuales).'))
    elif y in pmb:
        pm_datos.append(de_bruto(pmb[y], 'euros/mes'))
    else:
        PEND.append(('Pensión máxima %d' % y, 'BOE', 'No se localizó el límite máximo mensual en las normas descargadas.'))
fusionar('parametros', 'pension-maxima', pm_datos, 'Pensión máxima (límite máximo de percepción de pensiones públicas)',
         'Importe mensual (14 pagas) fijado cada año en la norma de revalorización.')

# ---------------- límites de ingresos para los complementos por mínimos ----------------
L1, L2 = [], []
for y, docs in minimas.NORMAS.items():
    for d in docs[::-1]:
        t = texto(d)
        a = re.search(r'inferior a la suma de ([\d.]+,\d\d) euros', t)
        s = re.search(r'Sin cónyuge a cargo:? ?(?:–|-)? ?([\d.]+,\d\d) euros/año', t)
        c = re.search(r'Con cónyuge a cargo:? ?(?:–|-)? ?([\d.]+,\d\d) euros/año', t)
        if a and not c or s or c:
            src = fuente(d)
            if a and not s:
                L1.append(dato(y, num(a.group(1)), 'euros/año', src, a.group(0), ubicacion(d, 'limite-ingresos-complementos-minimos', 'Artículo sobre el límite de ingresos de los complementos por mínimos'),
                               'Límite único (sin distinción por cónyuge a cargo) hasta 2017.'))
            if s:
                L1.append(dato(y, num(s.group(1)), 'euros/año', src, s.group(0), ubicacion(d, 'limite-ingresos-complementos-minimos', 'Anexo I, límite de ingresos para el reconocimiento de complementos por mínimos'), 'Sin cónyuge a cargo.'))
            if c:
                L2.append(dato(y, num(c.group(1)), 'euros/año', src, c.group(0), 'Anexo I, límite de ingresos para el reconocimiento de complementos por mínimos', 'Con cónyuge a cargo.'))
            break
fusionar('parametros', 'limite-ingresos-complementos-minimos', L1, 'Límite de ingresos para los complementos por mínimos (sin cónyuge a cargo o límite único)',
         'Suma de rendimientos por encima de la cual no se reconoce complemento por mínimos. Un único límite hasta 2017; desde 2018 la norma distingue además un límite con cónyuge a cargo, que no se recoge (ver PENDIENTE_DATOS.md).')

# ---------------- cuadro de cuantías mínimas ----------------
FAM = {'jubilacion': ('jub65', 'jub-menor65', 'jub65-gran-invalidez'),
       'incapacidad': ('ip-gran-invalidez', 'ip-absoluta', 'ip-total-65', 'ip-total-60-64', 'ip-total-enf-comun-menor60', 'ip-parcial-at-65'),
       'viudedad': ('viud-cargas-familiares', 'viud-65-o-discapacidad65', 'viud-60-64', 'viud-menor60', 'viud-menor60-cargas'),
       'orfandad-familiares': ('orf', 'orf-discapacidad65', 'prest-orf-1', 'prest-orf-varios', 'fam', 'fam1-65', 'fam1-menor65')}
SALIDA = {k: [] for k in FAM}
CAMPOS = {'conyuge-cargo': 'con cónyuge a cargo', 'unipersonal': 'sin cónyuge (unidad económica unipersonal)',
          'conyuge-no-cargo': 'con cónyuge no a cargo', 'unico': 'importe único'}
for y, docs in sorted(minimas.NORMAS.items()):
    cand = [(d, minimas.extrae(d)) for d in docs]
    cand = [(d, r) for d, r in cand if r]
    if not cand:
        PEND.append(('Cuadro de pensiones mínimas %d' % y, ', '.join(docs), 'Cuadro no disponible en texto en los documentos descargados.'))
        continue
    d, r = cand[-1]
    otras = cand[:-1]
    visto = set()
    for clave, cols, lab, _ in r:
        for col, v in cols.items():
            if (clave, col) in visto:
                continue
            visto.add((clave, col))
            fam = next((k for k, cl in FAM.items() if clave in cl), None)
            if fam is None:
                continue
            cr = None
            for d2, r2 in otras:
                d2v = {}
                for c2, vv, _, _ in r2:
                    for k2, v2 in vv.items():
                        d2v.setdefault((c2, k2), v2)
                if (clave, col) in d2v:
                    cr = {'source': fuente(d2), 'fetchedAt': dato(y, 0, '', {}, '', '')['fetchedAt'], 'matches': d2v[(clave, col)] == v,
                          'notes': 'Misma cuantía en otra norma del mismo año.' if d2v[(clave, col)] == v else 'Importe distinto en otra norma del mismo año; se toma la norma posterior (en el orden de NORMAS), que prevalece.'}
                    break
            x = dato(f'{y}-{clave}-{col}', v, 'euros/año', fuente(d), f'{lab.strip()} … {", ".join(str(n) for n in _)}',
                     ubicacion(d, f'pension-minima-{fam}', 'Anexo I (cuadro de cuantías mínimas de las pensiones contributivas)'),
                     f'Cuantía mínima anual ({CAMPOS[col]}).', cross=cr)
            x['period'] = str(y)
            SALIDA[fam].append(x)
TIT = {'jubilacion': 'Pensiones mínimas de jubilación', 'incapacidad': 'Pensiones mínimas de incapacidad permanente',
       'viudedad': 'Pensiones mínimas de viudedad', 'orfandad-familiares': 'Pensiones mínimas de orfandad y en favor de familiares'}
for fam, datos in SALIDA.items():
    ids = {x['id'] for x in datos}
    assert len(ids) == len(datos), fam
    fusionar('parametros', f'pension-minima-{fam}', datos, TIT[fam],
             'Cuantías mínimas anuales del Anexo I de la norma de revalorización de cada año (modalidad contributiva), por clase de pensión y situación familiar. Identificador: año-clase-situación.')

print('PENDIENTES', len(PEND))
for p in PEND:
    print(' ', p)
