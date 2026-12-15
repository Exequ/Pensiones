"""Fase R15: añade a data/normativa/cronologia.json las normas de scripts/etl/cronologia_r15.json.

Comprueba que cada cita literal («evidencia») y la cita de la entrada en vigor constan en el texto de la
norma guardado en data-raw/boe/ (solo lectura: los PDF se leen con pdftotext, sin escribir en data-raw)
y que el título consta en él. Las demás normas de la cronología no se tocan; las de este fichero se
sustituyen si ya estaban (idempotente) y la lista se ordena por fecha de aprobación, como la generó
scripts/etl/cronologia.py. Ejecutar desde la raíz con `python3 -I scripts/etl/cronologia_r15.py`.
"""

import json
import os
import re
import subprocess
import sys

REPO = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
ORIGEN = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'cronologia_r15.json')
DESTINO = os.path.join(REPO, 'data', 'normativa', 'cronologia.json')
FECHA_CONSULTA = '2026-12-02'
BOE = 'Boletín Oficial del Estado (BOE)'
# Remisión a la regla general de revalorización (art. 58 TRLGSS) que exige `aplicaReglaVigente`.
REMISION_REGLA = 'conforme a lo previsto en los artículos 58 y 27'


def norm(s):
    s = s.replace('­', '')
    s = re.sub(r'-\s*\n\s*', '', s)
    return re.sub(r'\s+', ' ', s).strip(' «»…."').lower()


def texto(ruta):
    absoluta = os.path.join(REPO, ruta)
    if ruta.endswith('.pdf'):
        salida = subprocess.run(['pdftotext', '-layout', absoluta, '-'], check=True, capture_output=True,
                                text=True).stdout
        # Quita las cabeceras y pies de página del BOE que cortan los párrafos.
        salida = re.sub(r'(?m)^.*(BOLETÍN OFICIAL DEL ESTADO|Núm\. \d+|cve: BOE-|Sec\. I\. Pág\.).*$', '', salida)
        return norm(salida)
    with open(absoluta, encoding='utf-8') as f:
        return norm(f.read())


def prepara(n, fallos):
    doc = texto(n['texto'])
    if norm(n['titulo']).split(',')[0] not in doc:
        fallos.append((n['id'], 'título'))
    for c in n['cambios']:
        if norm(c['evidencia']) not in doc:
            fallos.append((n['id'], c['parametro']))
        # Fase RM: una revalorización que «aplica la regla vigente» debe decirlo en el texto de la norma.
        if c.get('aplicaReglaVigente') and norm(REMISION_REGLA) not in doc:
            fallos.append((n['id'], 'aplica la regla vigente'))
    cita = n['entradaEnVigor']['cita']
    if n['entradaEnVigor']['base'] == 'disposicion-final' and norm(cita) not in doc:
        fallos.append((n['id'], 'entrada en vigor'))
    salida = {
        'id': n['id'], 'titulo': n['titulo'], 'rango': n['rango'], 'fecha': n['fecha'],
        'fechaPublicacion': n['fechaPublicacion'], 'boeId': n['boeId'], 'fetchedAt': FECHA_CONSULTA,
        'confidence': 'alta', 'resumen': n['resumen'], 'entradaEnVigor': n['entradaEnVigor'],
        'cambios': n['cambios'], 'modulos': n['modulos'], 'estado': n['estado'],
        'source': {'title': n['titulo'], 'publisher': BOE,
                   'url': f"https://www.boe.es/buscar/doc.php?id={n['boeId']}", 'docId': n['boeId']},
    }
    # Solo los textos planos cuentan como texto completo en el repositorio: las pruebas leen sus citas
    # directamente. Del PDF se comprueban aquí las citas, pero la ficha lo trata como norma sin texto.
    if not n['texto'].endswith('.pdf'):
        orden = list(salida)
        salida['textoDescargado'] = n['texto']
        salida = {k: salida[k] for k in orden[:orden.index('entradaEnVigor') + 1] + ['textoDescargado'] + orden[orden.index('entradaEnVigor') + 1:]}
    if 'notas' in n:
        salida['notas'] = n['notas']
    return salida


def main():
    nuevas = json.load(open(ORIGEN, encoding='utf-8'))['normas']
    fallos = []
    preparadas = [prepara(n, fallos) for n in nuevas]
    if fallos:
        sys.exit(f'Citas que no constan en el texto: {fallos}')
    crono = json.load(open(DESTINO, encoding='utf-8'))
    ids = {n['id'] for n in preparadas}
    normas = [n for n in crono['normas'] if n['id'] not in ids] + preparadas
    normas.sort(key=lambda n: n['fecha'])
    crono['normas'] = normas
    with open(DESTINO, 'w', encoding='utf-8') as f:
        json.dump(crono, f, ensure_ascii=False, indent=2)
        f.write('\n')
    subprocess.run([f'{REPO}/node_modules/.bin/prettier', '--write', '--config', f'{REPO}/.prettierrc.json', DESTINO],
                   check=True, stdout=subprocess.DEVNULL)
    print('cronologia', len(normas), 'nuevas', len(preparadas))


if __name__ == '__main__':
    main()
