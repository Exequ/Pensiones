"""Reglas de prestaciones (data/normativa/prestaciones.json): incorpora la recogida de jubilación y las
prestaciones añadidas en prestaciones_extra.py, inserta las fórmulas estructuradas de entradas/prestaciones_formulas.json
y verifica que cada cita literal consta en el texto descargado (si los textos están disponibles).

Entradas versionadas (fase DT; reejecutar el ETL deja data/normativa/prestaciones.json idéntico byte a byte):
- entradas/prestaciones_jubilacion.json: las siete reglas de jubilación tal como las dejó la recogida original
  (el fichero bruto de la sesión de la Fase 1A se perdió; son las del commit de la Fase 1A-bis, sin fórmulas estructuradas).
  Si existe DESCARGAS/../brutos/prestaciones.json, tiene prioridad.
- entradas/prestaciones_formulas.json: por identificador de prestación, `formulaEstructurada` y la clave de `calculo`
  tras la que se inserta (`tras`), para conservar el orden de claves del fichero de datos.

Uso: python3 -I scripts/etl/prestaciones.py [--salida ruta.json]  (por defecto, data/normativa/prestaciones.json).
Requiere `npm ci` (formatea la salida con Prettier)."""

import json
import os
import re
import subprocess
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from comun import DESCARGAS, HOY, REPO, texto  # noqa: E402

BRUTO = os.path.join(DESCARGAS, '..', 'brutos', 'prestaciones.json')
ENTRADAS = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'entradas')
BRUTO_VERSIONADO = os.path.join(ENTRADAS, 'prestaciones_jubilacion.json')
FORMULAS = os.path.join(ENTRADAS, 'prestaciones_formulas.json')


def norm(s):
    s = re.sub(r'\s*\|\s*', ' ', s)
    s = s.replace(' ', ' ')
    return re.sub(r'\s+', ' ', s).strip()


def texto_doc(doc):
    ruta = f'{DESCARGAS}/{doc}_act.txt'
    if os.path.exists(ruta):
        with open(ruta, encoding='utf-8') as f:
            return norm(f.read())
    return norm(texto(doc))


def citas(ev):
    inner = re.findall(r'«([^»]+)»', ev)
    return inner if inner else [ev]


def inserta_formula(p, formulas):
    """Inserta calculo.formulaEstructurada tras la clave indicada, conservando el orden de claves de `calculo`."""
    f = formulas.get(p['id'])
    if f is None:
        return
    calculo = {}
    puesta = False
    for k, v in p['calculo'].items():
        if k == 'formulaEstructurada':
            continue
        calculo[k] = v
        if k == f['tras']:
            calculo['formulaEstructurada'] = f['formulaEstructurada']
            puesta = True
    assert puesta, f"{p['id']}: la clave «{f['tras']}» no está en calculo"
    p['calculo'] = calculo


def verifica(p, fallos):
    docs = [p['source']['docId']] + [x['docId'] for x in p.get('fuentesAdicionales', [])]
    bases = []
    for d in docs:
        try:
            bases.append(texto_doc(d))
        except FileNotFoundError:
            pass
    if not bases:  # textos descargados no disponibles en esta máquina
        return False
    for ev in p['evidencia']:
        for c in citas(ev):
            c = norm(c).strip('….[] ')
            trozos = [t.strip(' .…,;') for t in re.split(r'\s*(?:\[…\]|\.\.\.|…|\[\.\.\.\]|[\[\]])\s*', c)]
            for t in trozos:
                if len(t) > 15 and not any(t in b for b in bases):
                    fallos.append((p['id'], t[:90]))
    return True


if __name__ == '__main__':
    fallos = []
    verificadas = 0
    salida = f'{REPO}/data/normativa/prestaciones.json'
    if '--salida' in sys.argv:
        salida = os.path.abspath(sys.argv[sys.argv.index('--salida') + 1])
    with open(BRUTO if os.path.exists(BRUTO) else BRUTO_VERSIONADO, encoding='utf-8') as f:
        pres = json.load(f)['prestaciones']
    with open(FORMULAS, encoding='utf-8') as f:
        formulas = json.load(f)
    try:
        from prestaciones_extra import PRESTACIONES_EXTRA
        pres += PRESTACIONES_EXTRA
    except ImportError:
        pass
    PERMITIDAS = {'id', 'nombre', 'familia', 'modalidad', 'aQuienCubre', 'requisitos', 'calculo', 'limites', 'duracion',
                  'extincion', 'compatibilidades', 'articulos', 'source', 'fuentesAdicionales', 'fetchedAt', 'confidence',
                  'evidencia', 'modulos', 'notas'}
    for p in pres:
        extra = {k: p.pop(k) for k in list(p) if k not in PERMITIDAS}
        if extra:  # tablas auxiliares: se conservan como texto en las notas
            p['notas'] = (p.get('notas', '') + ' ' + ' '.join(f'[{k}] {json.dumps(v, ensure_ascii=False)}' for k, v in extra.items())).strip()
        p.setdefault('modulos', ['Tipos de pensión', 'Cómo se calcula'] if p['id'] in ('jubilacion-ordinaria', 'jubilacion-anticipada-involuntaria', 'jubilacion-anticipada-voluntaria', 'jubilacion-demorada') else ['Tipos de pensión'])
        p['fetchedAt'] = HOY
        inserta_formula(p, formulas)
        verificadas += verifica(p, fallos)
    ids = [p['id'] for p in pres]
    assert len(ids) == len(set(ids))
    sin_usar = set(formulas) - set(ids)
    assert not sin_usar, f'fórmulas sin prestación: {sorted(sin_usar)}'
    obj = {'tipo': 'prestaciones', 'id': 'prestaciones-reglas', 'title': 'Reglas de las prestaciones contributivas y no contributivas',
           'description': 'A quién cubre cada prestación, requisitos, fórmula, límites, duración y compatibilidades, con el artículo del texto refundido de la Ley General de la Seguridad Social. Cada regla lleva citas literales del BOE.',
           'vigenteA': HOY, 'prestaciones': pres}
    with open(salida, 'w', encoding='utf-8') as f:
        json.dump(obj, f, ensure_ascii=False, indent=2)
        f.write('\n')
    # El fichero de datos está formateado con Prettier (npm run lint lo exige): se aplica igual que en mitos.py.
    subprocess.run([f'{REPO}/node_modules/.bin/prettier', '--write', '--config', f'{REPO}/.prettierrc.json', salida],
                   cwd=REPO, check=True, capture_output=True)
    print('prestaciones', len(pres), 'fórmulas estructuradas', sum('formulaEstructurada' in p['calculo'] for p in pres),
          'citas no encontradas', len(fallos), '(verificadas' if verificadas else '(sin verificar: textos no disponibles',
          f'{verificadas} de {len(pres)} prestaciones)')
    for x in fallos[:40]:
        print(' ', x)
