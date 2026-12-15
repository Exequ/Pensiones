"""Fase RC4: aplica a /data las ubicaciones exactas de `entradas/ubicaciones_rc4.json`.

Los ETL de revalorización, IPREM, pensiones no contributivas, cotización y mínimos leen ese mismo fichero
(`comun.ubicacion`) cuando se vuelven a ejecutar con sus descargas; este script lo aplica a los JSON de
`data/parametros/` ya generados, sin tocar valores, citas, fuentes ni fechas: solo el campo `location`
de los datos cuya fuente es una de las normas del fichero y, en la sección «notas», la nota de vigencia de un dato (idempotente). Uso, desde la raíz:
`python3 -I scripts/etl/ubicaciones_rc4.py` (con `--comprobar`, no escribe y sale con 1 si algo cambiaría).
"""

import glob
import json
import os
import re
import sys

REPO = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
with open(os.path.join(REPO, 'scripts/etl/entradas/ubicaciones_rc4.json'), encoding='utf-8') as f:
    _J = json.load(f)
UBICACIONES, NOTAS = _J['ubicaciones'], _J.get('notas', {})


def aplicar(obj, fichero):
    n = 0
    notas = NOTAS.get(fichero, {})
    pila = [obj]
    while pila:
        o = pila.pop()
        if isinstance(o, dict):
            src = o.get('source')
            if isinstance(src, dict) and 'quote' in o:
                m = re.search(r'BOE-[A-Z]-\d{4}-\d+', (src.get('docId') or '') + ' ' + src.get('url', ''))
                nueva = UBICACIONES.get(m.group(0) if m else '', {}).get(fichero)
                if nueva and o.get('location') != nueva:
                    o['location'] = nueva
                    n += 1
                if str(o.get('id')) in notas and o.get('notes') != notas[str(o['id'])]:
                    o['notes'] = notas[str(o['id'])]
                    n += 1
            pila.extend(o.values())
        elif isinstance(o, list):
            pila.extend(o)
    return n


if __name__ == '__main__':
    solo_comprobar = '--comprobar' in sys.argv
    total = 0
    for ruta in sorted(glob.glob(os.path.join(REPO, 'data', 'parametros', '*.json'))):
        fichero = os.path.basename(ruta)[:-5]
        with open(ruta, encoding='utf-8') as fh:
            texto = fh.read()
        obj = json.loads(texto)
        n = aplicar(obj, fichero)
        if n:
            total += n
            print(f'{fichero}: {n} ubicaciones')
            if not solo_comprobar:
                with open(ruta, 'w', encoding='utf-8') as fh:
                    fh.write(json.dumps(obj, ensure_ascii=False, indent=2) + ('\n' if texto.endswith('\n') else ''))
    print('Ubicaciones cambiadas:', total)
    sys.exit(1 if solo_comprobar and total else 0)
