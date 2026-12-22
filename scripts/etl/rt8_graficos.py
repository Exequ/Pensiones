"""Fase RT8: tres gráficos de borrador (SVG) para docs/DATOS_RENTA_POR_EDAD.md. No son páginas de la web.

Uso: python3 -I scripts/etl/rt8_graficos.py
"""
import json
import os

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
DATOS = f'{RAIZ}/data/sin-publicar/renta-por-edad'
SALIDA = f'{RAIZ}/docs/rt8'
TINTA, PAPEL, FILETE, APAGADO = '#1B1A17', '#F6F1E7', '#CFC7B6', '#6B6458'
CAT = ['#8C2F1B', '#173658', '#B4811E', '#4F6D3C']
TRAZOS = ['', '7 4', '2 3', '10 3 2 3']


def series(f):
    with open(f'{DATOS}/{f}.json', encoding='utf-8') as h:
        return {s['id']: s for s in json.load(h)['series']}


def puntos(s):
    return {int(p['period']): p['value'] for p in s['points']}


def num(v, dec=0):
    return f'{v:,.{dec}f}'.replace(',', 'X').replace('.', ',').replace('X', '.')


def panel(x0, y0, an, al, titulo, lineas, anios, ymin, ymax, paso, dec, rupturas=(), etiquetas=True):
    X = lambda a: x0 + (a - anios[0]) / (anios[1] - anios[0]) * an  # noqa: E731
    Y = lambda v: y0 + al - (v - ymin) / (ymax - ymin) * al  # noqa: E731
    o = [f'<text x="{x0}" y="{y0 - 14}" font-size="14" font-weight="600">{titulo}</text>']
    v = ymin
    while v <= ymax + 1e-9:
        o.append(f'<line x1="{x0}" x2="{x0 + an}" y1="{Y(v):.1f}" y2="{Y(v):.1f}" stroke="{FILETE}"/>'
                 f'<text x="{x0 - 6}" y="{Y(v) + 4:.1f}" font-size="12" text-anchor="end" fill="{APAGADO}">{num(v, 0 if paso >= 1 else dec)}</text>')
        v += paso
    for a in range(anios[0], anios[1] + 1):
        if a % 5 == 0:
            o.append(f'<text x="{X(a):.1f}" y="{y0 + al + 18}" font-size="12" text-anchor="middle" fill="{APAGADO}">{a}</text>')
    o.append(f'<line x1="{x0}" x2="{x0 + an}" y1="{y0 + al}" y2="{y0 + al}" stroke="{TINTA}"/>')
    for r in rupturas:
        o.append(f'<line x1="{X(r):.1f}" x2="{X(r):.1f}" y1="{y0}" y2="{y0 + al}" stroke="{APAGADO}" stroke-dasharray="1 4"/>'
                 f'<text x="{X(r) + 3:.1f}" y="{y0 + 11}" font-size="11" fill="{APAGADO}">ruptura</text>')
    finales = []
    for i, (nombre, datos) in enumerate(lineas):
        visibles = [(a, v) for a, v in sorted(datos.items()) if anios[0] <= a <= anios[1]]
        pts = [(X(a), Y(v)) for a, v in visibles]
        # Un año sin dato corta la línea.
        d = ' '.join(f'{"L" if k and a == visibles[k - 1][0] + 1 else "M"}{X(a):.1f},{Y(v):.1f}' for k, (a, v) in enumerate(visibles))
        o.append(f'<path d="{d}" fill="none" stroke="{CAT[i]}" stroke-width="2" stroke-dasharray="{TRAZOS[i]}"/>')
        finales.append([pts[-1][1], nombre, i, datos[max(datos)]])
    if etiquetas:
        finales.sort()
        for k in range(1, len(finales)):
            finales[k][0] = max(finales[k][0], finales[k - 1][0] + 15)
        for y, nombre, i, v in finales:
            o.append(f'<text x="{x0 + an + 8}" y="{y + 4:.1f}" font-size="12" fill="{CAT[i] if i != 2 else "#7A5610"}">{nombre}: {num(v, dec if dec else 0)}</text>')
    return ''.join(o)


def svg(nombre, an, al, titulo, subtitulo, cuerpo, pie):
    lineas = ''.join(f'<text x="20" y="{al - 14 - 16 * (len(pie) - 1 - i)}" font-size="11" fill="{APAGADO}">{t}</text>' for i, t in enumerate(pie))
    with open(f'{SALIDA}/{nombre}.svg', 'w', encoding='utf-8') as h:
        h.write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {an} {al}" width="{an}" height="{al}" font-family="Helvetica, Arial, sans-serif" fill="{TINTA}">'
                f'<rect width="{an}" height="{al}" fill="{PAPEL}"/><text x="20" y="30" font-size="19" font-weight="600">{titulo}</text>'
                f'<text x="20" y="50" font-size="13" fill="{APAGADO}">{subtitulo}</text>{cuerpo}{lineas}</svg>\n')


def main():
    os.makedirs(SALIDA, exist_ok=True)
    p = series('eurostat-pobreza-edad-detalle')
    grupos = (('16-29', 'e16-29'), ('25-49', 'e25-49'), ('50-64', 'e50-64'), ('65 o más', 'ge65'))
    lineas = [(n, puntos(p[f'pobreza-60-mediana-{g}-es'])) for n, g in grupos]
    svg('g1-riesgo-pobreza-edad', 900, 470, 'Riesgo de pobreza por edad, España', '% de cada grupo por debajo del 60 % de la mediana (umbral de cada año). Borrador.',
        panel(56, 100, 700, 290, '', lineas, (2004, 2025), 0, 35, 5, 1, rupturas=(2004, 2008)),
        ['Eurostat, ilc_li02 (EU-SILC). El año es el de la encuesta; la renta, la del año anterior.',
         'Los grupos de edad de Eurostat se solapan (16-29 y 25-49). Rupturas marcadas por Eurostat: 2004 y 2008 (y 2002, fuera del gráfico).'])

    with open(f'{RAIZ}/data/parametros/ipc-indice-medio-anual.json', encoding='utf-8') as h:
        d = json.load(h)
    ipc = {int(x['id']): x['value'] for x in d['data']}
    r = series('ine-renta-edad')
    real = lambda s: {a: v * ipc[2025] / ipc[a - 1] for a, v in puntos(s).items() if a - 1 in ipc}  # noqa: E731
    g = (('16-29', 'e16-29'), ('30-44', 'e30-44'), ('45-64', 'e45-64'), ('65 o más', 'ge65'))
    cuerpo = panel(62, 100, 270, 270, 'Sin alquiler imputado', [(n, real(r[f'renta-uc-{i}'])) for n, i in g], (2008, 2025), 12000, 32000, 4000, 0, etiquetas=True)
    cuerpo += panel(532, 100, 250, 270, 'Con alquiler imputado', [(n, real(r[f'renta-uc-alquiler-{i}'])) for n, i in g], (2008, 2025), 12000, 32000, 4000, 0, etiquetas=True)
    svg('g2-renta-real-edad', 900, 470, 'Renta media por unidad de consumo en euros de 2025, España', 'Euros al año. Cálculo de la web a partir del INE. Borrador.', cuerpo,
        ['INE, Encuesta de Condiciones de Vida (tabla 9942), deflactada con el IPC medio anual del año de la renta (año de la encuesta menos uno).',
         'El año del eje es el de la encuesta. El eje vertical no empieza en cero.'])

    e = series('eurostat-renta-edad')
    lineas = [('España', puntos(e['cociente-renta-mediana-65-mas-es'])), ('UE-27', puntos(e['cociente-renta-mediana-65-mas-ue27']))]
    svg('g3-cociente-mayores', 900, 440, 'Renta de los mayores de 65 frente a la de los menores de 65', 'Cociente de las medianas de renta equivalente (1 = iguales). Borrador.',
        panel(56, 90, 700, 260, '', lineas, (1995, 2025), 0.6, 1.2, 0.1, 2, rupturas=(2004, 2008)),
        ['Eurostat, ilc_pnp2. La serie de la UE-27 empieza más tarde que la de España. Sin alquiler imputado.',
         'El eje vertical no empieza en cero.'])


if __name__ == '__main__':
    main()
