"""Cotización al Régimen General 1986-1999 (Fase RA2, consulta actuarial A9): base mínima (grupos 4-7),
base máxima (grupo 1) y tipos de contingencias comunes (empresa y trabajador).

Fuente: la orden anual de cotización (BOE) o, en 1986 y 1987, el real decreto de cotización del año, que es
donde está la tabla de bases. Los documentos están en data-raw/boe/ (descargados el 2026-12-09; ver LEEME-ra2.txt).
Escribe ficheros SEPARADOS de los de 2000 en adelante (`*-1986-1999`) para no alterar lo que muestra la web.
Las cuantías legales son pesetas/mes; se convierten a euros con 166,386 pesetas por euro, el cambio implícito en
el anexo de equivalencias de la Orden de 28 de enero de 2000 (BOE-A-2000-1799: 82.470 pesetas = 495,65 euros).
Ejecutar con `python3 -I scripts/etl/cotizacion_1986_1999.py`.
"""
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import comun

comun.DESCARGAS = os.path.join(comun.REPO, 'data-raw', 'boe')
comun.HOY = '2026-12-09'
from comun import busca, dato, fuente, fusionar, num, texto

PTS_POR_EURO = 166.386
# año -> (documento de las bases, documento de los tipos). El de 1996 no fija el tipo (ver PENDIENTE_DATOS).
BASES = {
    1986: 'BOE-A-1986-8', 1987: 'BOE-A-1987-1092', 1988: 'BOE-A-1988-2409', 1989: 'BOE-A-1989-1483',
    1990: 'BOE-A-1990-5067', 1991: 'BOE-A-1991-1817', 1992: 'BOE-A-1992-1212', 1993: 'BOE-A-1993-1381',
    1994: 'BOE-A-1994-1413', 1995: 'BOE-A-1995-1739', 1996: 'BOE-A-1996-906', 1997: 'BOE-A-1997-1701',
    1998: 'BOE-A-1998-1806', 1999: 'BOE-A-1999-1132',
}
TIPOS = dict(BASES)
TIPOS[1990] = 'BOE-A-1990-5067'
NOTAS_ANIO = {
    1990: 'La orden fija las bases «a partir de 1 de febrero de 1990»; no se ha descargado la norma que rigió en enero de 1990, '
          'así que el valor del año es el vigente desde febrero.',
}


def plano(t):
    return re.sub(r'[\s|/]+', ' ', t)


def fila(t, g, anclaje):
    """(mínima, máxima, literal) de la fila del grupo `g`, buscando a partir del anclaje (primera fila de la tabla)."""
    nombres = {1: r'Ingenieros y Licenciados', 4: r'Ayudantes no titulados', 5: r'Oficiales administrativos',
               6: r'Subalternos', 7: r'Auxiliares administrativos'}
    m = re.search(rf'(?i)\b{g} {nombres[g]}.{{0,200}}?(\d{{2,3}}\.\d{{3}}) (\d{{2,3}}\.\d{{3}})\b', t[anclaje:])
    if not m:
        raise SystemExit(f'sin fila del grupo {g}')
    return num(m.group(1)), num(m.group(2)), m.group(0)


def articulo(t, pos):
    previos = [n for n in re.findall(r'(?:Artículo|ART\.) (\d+)\.', t[:pos], flags=re.I) if int(n) <= 40]
    return f'Artículo {previos[-1]}' if previos else 'sin localizar'


EXTRAS = {}
MIN, MAX, EMP, TRA = [], [], [], []
PEND = []
for anio, doc in BASES.items():
    t = plano(texto(doc))
    anc = re.search(r'(?i)\b1 Ingenieros y Licenciados', t).start()
    f1 = fila(t, 1, anc)
    f4 = [fila(t, g, anc) for g in (4, 5, 6, 7)]
    assert len({a for a, _, _ in f4}) == 1, (anio, f4)
    minima, maxima = f4[0][0], f1[1]
    loc = articulo(t, anc)
    src = fuente(doc)
    nota = (f'Valor legal: {minima:,.0f} pesetas/mes; '.replace(',', '.') + 'convertido a euros con 166,386 pesetas por euro. '
            + 'Grupos de cotización 4 a 7 (los grupos 8 a 11 se expresan por día). ' + NOTAS_ANIO.get(anio, ''))
    MIN.append(dato(anio, round(minima / PTS_POR_EURO, 2), 'euros/mes', src, f4[0][2], loc, nota.strip()))
    nota = (f'Valor legal: {maxima:,.0f} pesetas/mes; '.replace(',', '.') + 'convertido a euros con 166,386 pesetas por euro. '
            + 'Base máxima del grupo 1 (tope máximo del Régimen General; los grupos 4 a 7 tienen una máxima menor). '
            + NOTAS_ANIO.get(anio, ''))
    MAX.append(dato(anio, round(maxima / PTS_POR_EURO, 2), 'euros/mes', src, f1[2], loc, nota.strip()))
    dt = plano(texto(TIPOS[anio]))
    m = re.search(r'(?i)contingencias comunes,? (?:el )?([\d,]+) por 100[,;]? del que el ([\d,]+) por 100 .{0,40}?'
                  r'cargo de la empresa,? y (?:el )?([\d,]+) por 100,? (?:será |sera )?a cargo del trabajador', dt)
    if not m:
        PEND.append(anio)
        continue
    tot, emp, tra = (float(x.replace(',', '.')) for x in m.groups())
    assert abs(tot - emp - tra) < 1e-9, (anio, tot, emp, tra)
    loct = articulo(dt, m.start())
    nt = f'Tipo por contingencias comunes del Régimen General; tipo total {m.group(1)} % (empresa {m.group(2)} + trabajador {m.group(3)}).'
    EMP.append(dato(anio, emp, '%', fuente(TIPOS[anio]), m.group(0), loct, nt))
    TRA.append(dato(anio, tra, '%', fuente(TIPOS[anio]), m.group(0), loct, nt))
    print(anio, doc, minima, maxima, tot, emp, tra, loc, loct)

print('años sin tipo en su orden:', PEND)
# 1996: la orden de 11-1-1996 no repite los tipos; prorroga la orden de 1995 «en lo que no se oponga» a sus artículos (que no tocan los tipos).
assert PEND == [1996], PEND
t96 = plano(texto('BOE-A-1996-906'))
q96 = busca(t96, r'Se prorroga, durante 1996, la vigencia de la Orden del Ministerio de Trabajo y Seguridad Social, de 18 de enero de 1995.{0,260}?artículos siguientes', 'BOE-A-1996-906').group(0).replace('Ley 41 1994', 'Ley 41/1994')
n96 = ('Tipo por contingencias comunes del Régimen General; tipo total 28,3 % (empresa 23,6 + trabajador 4,7). La orden de 1996 no enumera los tipos: '
       'prorroga durante 1996 la orden de 1995 en lo que no se oponga a sus artículos, y estos no tratan los tipos; se arrastra el tipo de 1995.')
for lista, d95 in ((EMP, [d for d in EMP if d['id'] == '1995'][0]), (TRA, [d for d in TRA if d['id'] == '1995'][0])):
    lista.append(dato(1996, d95['value'], '%', fuente('BOE-A-1996-906'), q96, 'Artículo 1', n96, confidence='media'))

D = ' Años 1986-1999 (Fase RA2); los de 2000 en adelante están en el fichero sin sufijo.'
fusionar('parametros', 'base-minima-rg-1986-1999', MIN, 'Base mínima de cotización del Régimen General, 1986-1999 (grupos 4 a 7)',
         'Base mínima mensual de los grupos de cotización 4 a 7 del Régimen General, en euros (cuantía legal en pesetas dividida entre 166,386).' + D)
fusionar('parametros', 'base-maxima-rg-1986-1999', MAX, 'Base máxima de cotización del Régimen General, 1986-1999 (grupo 1)',
         'Tope máximo mensual de la base de cotización al Régimen General (base máxima del grupo 1), en euros (cuantía legal en pesetas dividida entre 166,386).' + D)
fusionar('parametros', 'tipo-cc-empresa-1986-1999', EMP, 'Tipo de cotización por contingencias comunes, 1986-1999: empresa',
         'Tipo a cargo de la empresa por contingencias comunes en el Régimen General.' + D)
fusionar('parametros', 'tipo-cc-trabajador-1986-1999', TRA, 'Tipo de cotización por contingencias comunes, 1986-1999: trabajador',
         'Tipo a cargo de la persona trabajadora por contingencias comunes en el Régimen General.' + D)
