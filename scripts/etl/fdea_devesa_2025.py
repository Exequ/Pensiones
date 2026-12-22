"""Fase R13. Cifras publicadas por Devesa, Domínguez, Encinas y Meneu (2025), «Una visión actuarial del
sistema de pensiones de jubilación español», Fedea, Estudios sobre la Economía Española 2025/20, que la
página «Cobrado frente a cotizado» muestra como referencia atribuida.

Qué hace
  - Extrae el texto del PDF descargado en la fase RD (data-raw/rd/fedea-eee2025-20-devesa-et-al.pdf,
    SHA-256 en data-raw/rd/LEEME-rd.txt) con `pdftotext -layout`, página a página, sin escribir en data-raw/.
  - Normaliza el texto (la extracción convierte la ligadura «ti» en «J» entre minúsculas y une palabras
    partidas por espacios) y comprueba que cada cita está en la página indicada y que la cifra del dato
    está dentro de la cita. Si una comprobación falla, se detiene sin escribir nada.
  - Escribe data/sistema/fdea-devesa-2025.json (esquema `ArchivoDatos`) y lo formatea con Prettier.

Ejecutar desde la raíz del repositorio con `python3 -I scripts/etl/fdea_devesa_2025.py` (necesita
`pdftotext`, de poppler). No escribe marcas de tiempo: dos ejecuciones dan la misma salida.
"""

import hashlib
import json
import os
import re
import subprocess
import sys

REPO = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
PDF = f'{REPO}/data-raw/rd/fedea-eee2025-20-devesa-et-al.pdf'
SHA_ESPERADO = '561b1379e4d05efbaceba54c65ceae74be63bc3b1722375f241197914ddfaf9f'
DESTINO = f'{REPO}/data/sistema/fdea-devesa-2025.json'
DESCARGA = '2026-12-10'  # data-raw/rd/LEEME-rd.txt: descarga con HTTP 200 el 2026-12-10

FUENTE = {
    'title': 'Una visión actuarial del sistema de pensiones de jubilación español (Estudios sobre la Economía Española 2025/20)',
    'publisher': 'Fedea (José Enrique Devesa Carpio, Inmaculada Domínguez Fabián, Borja Encinas Goenechea y Robert Meneu Gaya)',
    'url': 'https://documentos.fedea.net/pubs/eee/2025/eee2025-20.pdf',
    'docId': 'eee2025-20',
}

NOTA_ALTAS = (
    'Calculado por los autores con las 10.498 altas de jubilación de 2023 de la Muestra Continua de Vidas Laborales (MCVL2023), '
    'agregando los flujos de cotizaciones y pensiones de todos los individuos.'
)
NOTA_FDEA = (
    NOTA_ALTAS + ' El FdEA es el cociente entre el valor actual actuarial de las pensiones (ponderadas por la supervivencia desde la '
    'jubilación) y el valor actual de las cotizaciones (sin ponderar): es una medida condicionada a llegar a la jubilación.'
)

# (id, valor, unidad, página del PDF, ubicación, cita normalizada, cifra tal como figura en la cita, nota)
DATOS = [
    ('fdea-altas-2023', 1.72, 'cociente', 13, 'Apartado 3.3 y tabla 4 (p. 12-13 del documento; p. 13-14 del PDF)',
     'Como se puede observar en la tabla 4, el resultado obtenido es un FdEA de 1,72', '1,72',
     NOTA_FDEA + ' Con los complementos a mínimos y de brecha de género. Cotizaciones descontadas al 2,24 % real y pensiones al 1,23 % real (tabla 4).'),
    ('fdea-contributivo-altas-2023', 1.61, 'cociente', 14, 'Apartado 3.3 y tabla 4 (p. 13 del documento; p. 14 del PDF)',
     'los valores bajan a 1,61 con menor crecimiento económico futuro', '1,61',
     NOTA_FDEA + ' FdEA contributivo: sin los complementos a mínimos y de brecha de género. Cotizaciones al 2,24 % y pensiones al 1,23 % (tabla 4).'),
    ('fdea-altas-2023-mismo-tipo', 1.54, 'cociente', 14, 'Apartado 3.3 y tabla 4 (p. 13 del documento; p. 14 del PDF)',
     'el FdEA bajaría al 1,54', '1,54',
     NOTA_FDEA + ' Con los complementos. Cotizaciones y pensiones descontadas al 2,24 % real.'),
    ('fdea-contributivo-altas-2023-mismo-tipo', 1.44, 'cociente', 14, 'Apartado 3.3 y tabla 4 (p. 13 del documento; p. 14 del PDF)',
     'y a 1,44 si se mantiene en el futuro el crecimiento económico de los últimos 40 años', '1,44',
     NOTA_FDEA + ' FdEA contributivo. Cotizaciones y pensiones descontadas al 2,24 % real.'),
    ('tir-real-altas-2023', 3.63, '%', 9, 'Apartado 3.1, tabla 2 (p. 8 del documento; p. 9 del PDF)',
     'El TIR real del conjunto de individuos analizados es de 3,63%', '3,63',
     NOTA_ALTAS + ' Con los complementos a mínimos y de brecha de género.'),
    ('tir-real-contributivo-altas-2023', 3.43, '%', 10, 'Apartado 3.1 (p. 9 del documento; p. 10 del PDF) y tabla 2',
     'ya que el TIR contributivo se sitúa en un 3,43%', '3,43',
     NOTA_ALTAS + ' TIR contributivo: sin los complementos a mínimos y de brecha de género.'),
    ('tipo-descuento-cotizaciones', 2.24, '%', 13, 'Apartado 3.3 (p. 12 del documento; p. 13 del PDF)',
     'utilizando como tipo de interés real el mismo que en IAE (2025), 2,24% para las cotizaciones y 1,22% para las pensiones', '2,24',
     'Tipo de interés real con el que los autores descuentan las cotizaciones: el crecimiento real medio del PIB de 1984-2024.'),
    ('tipo-descuento-pensiones', 1.22, '%', 13, 'Apartado 3.3 (p. 12 del documento; p. 13 del PDF)',
     'utilizando como tipo de interés real el mismo que en IAE (2025), 2,24% para las cotizaciones y 1,22% para las pensiones', '1,22',
     'Tipo de interés real con el que los autores descuentan las pensiones: el crecimiento real medio previsto en 2024-2070 en el Ageing Report de 2024. El texto dice 1,22 % y la tabla 4, 1,23 %.'),
    ('tipo-descuento-pensiones-tabla-4', 1.23, '%', 14, 'Tabla 4 (p. 13 del documento; p. 14 del PDF)',
     'Pensiones: 1,23%', '1,23',
     'Tipo de interés real de las pensiones que la tabla 4 da para el FdEA de 1,72 y el contributivo de 1,61, con las cotizaciones al 2,24 %. El texto del apartado 3.3 dice 1,22 %.'),
    ('altas-jubilacion-2023-muestra', 10498, 'pensionistas', 9, 'Apartado 3.1 (p. 8 del documento; p. 9 del PDF)',
     'sobre la base de datos depurada de 10.498 pensionistas procedentes de la MCVL2023', '10.498',
     'Altas de jubilación de 2023 de la Muestra Continua de Vidas Laborales que usan los autores, tras la depuración.'),
]


def texto_pagina(pagina):
    salida = subprocess.run(
        ['pdftotext', '-layout', '-f', str(pagina), '-l', str(pagina), PDF, '-'],
        capture_output=True, text=True, check=True,
    ).stdout
    # La extracción convierte la ligadura «ti» en «J» (y alguna «ti» de tabla en «f»): se restituye entre minúsculas.
    salida = re.sub(r'(?<=[a-záéíóúñ])J(?=[a-záéíóúñ])', 'ti', salida)
    salida = salida.replace('Cofzaciones', 'Cotizaciones')
    salida = re.sub(r'\bJpo', 'tipo', salida)
    return re.sub(r'\s+', ' ', salida)


def main():
    huella = hashlib.sha256(open(PDF, 'rb').read()).hexdigest()
    if huella != SHA_ESPERADO:
        sys.exit(f'El PDF no es el descargado en la fase RD (SHA-256 {huella})')
    datos = []
    for ident, valor, unidad, pagina, ubicacion, cita, cifra, nota in DATOS:
        texto = texto_pagina(pagina)
        if cita not in texto:
            sys.exit(f'{ident}: la cita no está en la página {pagina} del PDF: «{cita}»')
        if cifra not in cita:
            sys.exit(f'{ident}: la cifra {cifra} no está en la cita')
        leida = float(cifra.replace('.', '').replace(',', '.'))
        if abs(leida - valor) > 1e-12:
            sys.exit(f'{ident}: la cifra de la cita ({leida}) no es el valor ({valor})')
        datos.append({
            'id': ident,
            'value': valor,
            'unit': unidad,
            'period': '2023',
            'source': FUENTE,
            'fetchedAt': DESCARGA,
            'confidence': 'alta',
            'notes': nota,
            'quote': cita,
            'location': ubicacion,
        })
    # La tabla 4 da 1,23 % para las pensiones: se comprueba que figura, para que la nota sea cierta.
    if '1,23%' not in texto_pagina(14):
        sys.exit('La tabla 4 no recoge el 1,23 % de las pensiones')
    obj = {
        'tipo': 'datos',
        'id': 'fdea-devesa-2025',
        'title': 'Factor de equidad actuarial y TIR de las altas de jubilación de 2023 (Devesa et al., 2025)',
        'description': (
            'Cifras publicadas por Devesa, Domínguez, Encinas y Meneu (2025) con las altas de jubilación de 2023 de la Muestra Continua de '
            'Vidas Laborales: factor de equidad actuarial (FdEA) con y sin complementos con dos hipótesis de tipo de interés real, TIR real '
            'con y sin complementos y los tipos de descuento que usan. Son resultados de los autores, no datos de la Seguridad Social.'
        ),
        'data': datos,
    }
    with open(DESTINO, 'w', encoding='utf-8') as fh:
        json.dump(obj, fh, ensure_ascii=False, indent=2)
        fh.write('\n')
    print('escrito', os.path.relpath(DESTINO, REPO), len(datos), 'datos')
    try:
        subprocess.run(['npx', 'prettier', '--write', DESTINO], cwd=REPO, check=True, capture_output=True)
    except (OSError, subprocess.CalledProcessError):
        print('Aviso: no se pudo ejecutar Prettier sobre', DESTINO)


if __name__ == '__main__':
    main()
