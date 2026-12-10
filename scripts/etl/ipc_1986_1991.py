"""Fase RD: IPC mensual de 1986-01 a 1991-12 (índice general nacional, base 1992 enlazada a la base 2025).

Usa la misma serie del INE (IPC2401, base 1992, datos de partida en data-raw/ine/ipc-mensual/) y el mismo coeficiente de enlace
que `ipc_mensual.py` (tramo C), de modo que la serie queda continua con `data/parametros/ipc-indice-mensual.json` (1992-01 en adelante).
Escribe data/parametros/ipc-indice-mensual-1986-1991.json. No sustituye al fichero anterior: el motor de la web sigue leyendo
solo `ipc-indice-mensual.json`; este lo lee M7 (pasar a euros de 2026 las bases de 1986-1991).
Ejecutar con `python3 -I` y después `npx prettier --write` sobre el JSON generado.
"""
import json, os, sys

sys.path.insert(0, os.path.dirname(__file__))
from comun import REPO, INE
from ipc_mensual import cargar, mes_sig  # noqa: F401

SALIDA = f'{REPO}/data/parametros/ipc-indice-mensual-1986-1991.json'
FECHA = '2026-12-10'  # nueva descarga de la serie (mismo SHA-256 que la de 2026-11-13)


def coma(x):
    return str(x).replace('.', ',')


def main():
    _, i25, _ = cargar('IPC290751')
    _, vanu, _ = cargar('IPC290750')
    _, i92, url92 = cargar('IPC2401')
    tramo_b_ene = i25[(2002, 1)] / (1 + vanu[(2002, 1)] / 100)
    coef = tramo_b_ene / i92[(2001, 1)]
    fc = {'title': 'Índice de Precios de Consumo (IPC). Nacional, índice general, base 1992 (serie IPC2401)',
          'publisher': INE, 'url': url92, 'docId': 'IPC2401'}
    datos = []
    for a in range(1986, 1992):
        for m in range(1, 13):
            v = i92[(a, m)]
            datos.append({
                'id': f'{a}-{m:02d}', 'value': round(v * coef, 3), 'unit': 'índice (base 2025)', 'period': str(a),
                'source': fc, 'fetchedAt': FECHA, 'confidence': 'media',
                'notes': f'Enlazado, como el tramo C de ipc-indice-mensual: índice base 1992 por el coeficiente {coef:.8f}, redondeado a 3 decimales.',
                'quote': f'Base 1992, {a}M{m:02d}: {coma(v)}',
                'location': 'serie IPC2401 (Tempus3)',
            })
    archivo = {
        'tipo': 'datos', 'id': 'ipc-indice-mensual-1986-1991',
        'title': 'IPC: índice general nacional mensual de 1986 a 1991 (base 2025)',
        'description': ('Continuación hacia atrás de ipc-indice-mensual (que empieza en 1992-01): mismo coeficiente de enlace de la base 1992 '
                        'a la base 2025 (confianza media). Lo usa M7 para pasar a euros de 2026 las bases de cotización de 1986-1991. '
                        'Generado por scripts/etl/ipc_1986_1991.py; datos de partida en data-raw/ine/ipc-mensual/IPC2401.json.'),
        'data': datos,
    }
    with open(SALIDA, 'w', encoding='utf-8') as f:
        json.dump(archivo, f, ensure_ascii=False, indent=2)
        f.write('\n')
    print(len(datos), 'meses; coeficiente', coef)


if __name__ == '__main__':
    main()
