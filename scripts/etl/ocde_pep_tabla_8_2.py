"""Consulta actuarial del 9-12-2026 (B13): contraste de la serie «Public expenditure on pensions» (PEP) de la base de
datos de la OCDE con la tabla 8.2 de «Pensions at a Glance 2025» en los años comunes.

La base de datos es `data/internacional/ocde-pag.csv` (medida PEP, % del PIB); la tabla se extrae con `pdftotext -layout` de
`data-raw/oecd/Pensions at a Glance 2025 OCDE.pdf` (página 225 del PDF, capítulo 8, tabla 8.2, columnas «% of GDP»: 1990, 2000,
2010, 2020 y «Latest»). El año de «Latest» es 2021, salvo * = 2022 y ** = 2023 (nota de la tabla). Solo se comparan los años
que están en las dos fuentes. Salida: `docs/CONTRASTE_OCDE_PEP.md` (determinista). Uso: python3 -I scripts/etl/ocde_pep_tabla_8_2.py
Código de salida 1 si algún valor común difiere.
"""
import csv
import os
import re
import subprocess
import sys

REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PDF = f'{REPO}/data-raw/oecd/Pensions at a Glance 2025 OCDE.pdf'
CSV = f'{REPO}/data/internacional/ocde-pag.csv'
SALIDA = f'{REPO}/docs/CONTRASTE_OCDE_PEP.md'
PAISES = {'DEU': 'Germany', 'DNK': 'Denmark', 'ESP': 'Spain', 'FRA': 'France', 'GBR': 'United Kingdom', 'ITA': 'Italy',
          'NLD': 'Netherlands', 'POL': 'Poland', 'PRT': 'Portugal', 'SWE': 'Sweden', 'USA': 'United States', 'OECD_REP': 'OECD'}
COLUMNAS = ['1990', '2000', '2010', '2020', 'latest']  # % del PIB


def tabla():
    texto = subprocess.run(['pdftotext', '-f', '225', '-l', '225', '-layout', PDF, '-'], check=True, capture_output=True, text=True).stdout
    if 'Table 8.2 Public expenditure on cash old-age and survivor benefits' not in texto:
        sys.exit('No se encuentra la tabla 8.2 en la página 225 del PDF.')
    filas = {}
    for linea in texto.splitlines():
        m = re.match(r'^\s*([A-Za-zü ]+?)(\*{0,2})\s{2,}(.*)$', linea)
        if not m or m.group(1).strip() not in PAISES.values():
            continue
        nombre, estrellas = m.group(1).strip(), m.group(2)
        # Las columnas vacías no se pueden distinguir por el texto plano: se usa la posición de cada cifra.
        celdas = [(c.start(), c.group()) for c in re.finditer(r'-?\d+\.\d', linea)]
        filas[nombre] = (estrellas, [(p, v) for p, v in celdas], linea)
    return filas


def main():
    filas = tabla()
    # Posición de las columnas, tomada de la fila de la OCDE (completa): 2 columnas de «% del gasto público» y cinco de «% del PIB».
    pos_ocde = [p for p, _ in filas['OECD'][1]]
    pos_pib = pos_ocde[2:7]
    def columna(p):
        return min(range(len(pos_pib)), key=lambda i: abs(pos_pib[i] - p))
    tabla_pib = {}
    for nombre, (estrellas, celdas, _l) in filas.items():
        d = {}
        for p, v in celdas:
            if p >= pos_ocde[2] - 4 and p <= pos_pib[-1] + 4:
                d[COLUMNAS[columna(p)]] = float(v)
        ultimo = 2021 if estrellas == '' else (2022 if estrellas == '*' else 2023)
        tabla_pib[nombre] = (d, ultimo)
    bd = {}
    for r in csv.DictReader(open(CSV, encoding='utf-8')):
        if r['medida'] == 'PEP' and r['unidad'] == 'PT_B1GQ':
            bd.setdefault(r['pais'], {})[int(r['anio'])] = float(r['valor'])
    lineas, comunes, difieren = [], 0, 0
    for cod, nombre in PAISES.items():
        d, ultimo = tabla_pib[nombre]
        for col in COLUMNAS:
            if col not in d:
                continue
            anio = ultimo if col == 'latest' else int(col)
            if anio not in bd.get(cod, {}):
                lineas.append(f'| {nombre} | {anio} | {d[col]:.1f} | sin dato | no común |')
                continue
            comunes += 1
            v = bd[cod][anio]
            ok = abs(v - d[col]) < 0.05
            difieren += 0 if ok else 1
            lineas.append(f'| {nombre} | {anio} | {d[col]:.1f} | {v:.1f} | {"coincide" if ok else "DIFIERE"} |')
    cab = ['# Contraste de la serie PEP de la base de datos de la OCDE con la tabla 8.2 de «Pensions at a Glance 2025»', '',
           'Consulta actuarial del 9-12-2026 (B13). Generado por `scripts/etl/ocde_pep_tabla_8_2.py`; no se edita a mano.', '',
           'Tabla 8.2 (% del PIB; página 225 del PDF) frente a la medida PEP de `data/internacional/ocde-pag.csv`. Solo se comparan los años presentes en las dos fuentes.', '',
           f'**Años comunes comparados: {comunes}. Valores que difieren: {difieren}.**', '',
           '| País | Año | Tabla 8.2 | Base de datos | Resultado |', '| --- | --- | --- | --- | --- |'] + lineas + ['']
    with open(SALIDA, 'w', encoding='utf-8') as f:
        f.write('\n'.join(cab))
    print(f'comunes={comunes} difieren={difieren}')
    sys.exit(1 if difieren else 0)


if __name__ == '__main__':
    main()
