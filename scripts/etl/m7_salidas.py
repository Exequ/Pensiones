"""Fase R13. Convierte las salidas CSV de M7 («Cobrado frente a cotizado», modelos/m7/) en ficheros
JSON de data/proyecciones/ (uno por CSV), con el esquema `ArchivoSalidaM7` de
src/engine/esquema-datos.ts. Mismo patrón que scripts/etl/modelos_salidas.py (M1 a M4).

Qué hace
  - Lee modelos/m7/LEEME_ejecucion.txt: fecha de ejecución, tipos de descuento reales y tolerancia del
    contraste con el tema 9. Nada se escribe a mano.
  - Calcula el SHA-256 de cada CSV y del LEEME y guarda la ruta, el hash completo del último commit que
    modifica modelos/m7/ (el que contiene estas salidas) y el commit que el LEEME declara para la
    ejecución.
  - De m7_resultados.csv conserva solo las columnas que usa la página «Cobrado frente a cotizado»,
    con todas las filas; los demás CSV se copian enteros (salvo el contraste con el tema 9, del que se
    guardan las columnas de la TIR nominal, que deciden la confianza).
  - Comprueba que m7_resumen.csv coincide con las filas correspondientes de m7_resultados.csv.
  - No modifica los CSV ni ejecuta el modelo (modelos/ es de solo lectura).
  - Fase M7b (cohorte de 2001): m7b_resumen.csv y m7b_sensibilidad_g.csv, con el LEEME_m7b.txt como
    LEEME de su ejecución (mismo esquema; modelo `m7`).

Ejecutar desde la raíz del repositorio con `python3 -I scripts/etl/m7_salidas.py`. Después se formatea
con Prettier (el propio script lo intenta) y se comprueba con `npm run validate:data` y
`npx vitest run scripts/proyecciones-m7.test.ts`.
"""

import csv
import hashlib
import json
import os
import re
import subprocess
import sys

REPO = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
M7 = f'{REPO}/modelos/m7'
DESTINO = f'{REPO}/data/proyecciones'
PUBLICADOR = 'Elaboración propia: modelo M7'
URL_REPO = 'https://github.com/Exequ/Pensiones/blob'
NOMBRE = 'M7 · Cobrado frente a cotizado'
DESCRIPCION = 'modelos/m7/M7_descripcion.md'
SCRIPT = 'modelos/m7/m7_cobrado_cotizado.py'
CONFIANZA = 'baja'

EUR26 = 'euros de 2026'
EUR26_MES = 'euros de 2026 al mes'
FRAC = 'fracción (0,01 = 1 %)'
COC = 'cociente'
ANIOS = 'años'

# Columnas de m7_resultados.csv que usa la página, con su descripción (de M7_descripcion.md, el README y el LEEME).
C_RESULTADOS = [
    ('cohorte', 'numero', 'Año de nacimiento de la persona tipo', None),
    ('persona', 'texto', 'Persona tipo: A (base mínima de cada año), B (base media de cada año, según la edad) o C (base máxima de cada año)', None),
    ('sexo', 'texto', 'hombres o mujeres (misma carrera; cambia la mortalidad)', None),
    ('mortalidad', 'texto', 'Tabla de mortalidad: ine_cohorte (INE, de la generación), ine_periodo (INE, tabla de un año) o pensionistas (aproximación k·q a la de los pensionistas)', None),
    ('viudedad', 'texto', 'si: cuenta la pensión de viudedad que deja la persona jubilada; no: solo la jubilación', None),
    ('tipo_cotizacion', 'texto', 'Cotización que se cuenta: imputable (parte del tipo de contingencias comunes imputada a la jubilación, año a año) o total (todo el tipo de contingencias comunes, de empresa y trabajador)', None),
    ('complemento_minimos', 'texto', 'sin o con el complemento a mínimos en lo cobrado', None),
    ('edad_alta', 'numero', 'Edad de inicio de la carrera de cotización', ANIOS),
    ('edad_jubilacion', 'numero', 'Edad de jubilación', ANIOS),
    ('anios_cotizados', 'numero', 'Años cotizados', ANIOS),
    ('pension_mensual', 'numero', 'Pensión inicial de jubilación, sin el complemento a mínimos (motor de la web)', EUR26_MES),
    ('complemento_mensual', 'numero', 'Complemento a mínimos mensual (cero si no se cuenta o no corresponde)', EUR26_MES),
    ('estado_motor', 'texto', 'Tramo de la pensión inicial: minima (por debajo de la mínima), contributiva o maxima (topada en la pensión máxima)', None),
    ('cotizado_total', 'numero', 'Suma de las cotizaciones de la carrera, sin descontar', EUR26),
    ('e_r', 'numero', 'Esperanza de vida a la edad de jubilación con la mortalidad de la fila (columna e_R del CSV)', ANIOS),
    ('vp_jub_0', 'numero', 'Valor esperado de la pensión de jubilación desde la jubilación, sin descontar (condicionado a llegar a la jubilación)', EUR26),
    ('vp_viu_0', 'numero', 'Valor esperado de la pensión de viudedad que deja la persona jubilada, sin descontar', EUR26),
    ('vc_jub_0', 'numero', 'Valor de las cotizaciones a la jubilación, sin descontar', EUR26),
    ('vp_jub_1', 'numero', 'Valor actual de la pensión de jubilación a la edad de jubilación, descontada al 1 % real y ponderada por la probabilidad de seguir con vida cada año', EUR26),
    ('vp_viu_1', 'numero', 'Valor actual de la pensión de viudedad que deja la persona jubilada, descontada al 1 % real a la edad de jubilación', EUR26),
    ('vc_jub_1', 'numero', 'Valor de las cotizaciones llevado a la edad de jubilación con un interés real del 1 % (cada cotización capitalizada hasta los 65 años; sin ponderar por supervivencia)', EUR26),
    ('vp_jub_2', 'numero', 'Valor actual de la pensión de jubilación a la edad de jubilación, descontada al 2 % real y ponderada por la probabilidad de seguir con vida cada año', EUR26),
    ('vp_viu_2', 'numero', 'Valor actual de la pensión de viudedad que deja la persona jubilada, descontada al 2 % real a la edad de jubilación', EUR26),
    ('vc_jub_2', 'numero', 'Valor de las cotizaciones llevado a la edad de jubilación con un interés real del 2 % (cada cotización capitalizada hasta los 65 años; sin ponderar por supervivencia)', EUR26),
    ('mwr_jub_0', 'numero', 'Cociente cobrado/cotizado a la jubilación, descuento real del 0 %', COC),
    ('mwr_apriori_0', 'numero', 'Cociente cobrado/cotizado visto desde el inicio de la vida laboral, descuento real del 0 %', COC),
    ('mwr_jub_1', 'numero', 'Cociente cobrado/cotizado a la jubilación, descuento real del 1 %', COC),
    ('mwr_apriori_1', 'numero', 'Cociente cobrado/cotizado visto desde el inicio de la vida laboral, descuento real del 1 %', COC),
    ('mwr_jub_2', 'numero', 'Cociente cobrado/cotizado a la jubilación, descuento real del 2 %', COC),
    ('mwr_apriori_2', 'numero', 'Cociente cobrado/cotizado visto desde el inicio de la vida laboral, descuento real del 2 %', COC),
    ('tir_jub', 'numero', 'Rentabilidad implícita real (TIR) a la jubilación', FRAC),
    ('tir_apriori', 'numero', 'Rentabilidad implícita real (TIR) vista desde el inicio de la vida laboral', FRAC),
]

C_RESUMEN = [
    ('cohorte', 'numero', 'Año de nacimiento de la persona tipo', None),
    ('persona', 'texto', 'Persona tipo (A, B o C)', None),
    ('sexo', 'texto', 'hombres o mujeres', None),
    ('viudedad', 'texto', 'si o no', None),
    ('mortalidad', 'texto', 'ine_cohorte (INE, de la generación)', None),
    ('complemento_minimos', 'texto', 'sin', None),
    ('pension_mensual', 'numero', 'Pensión inicial de jubilación', EUR26_MES),
    ('e_r', 'numero', 'Esperanza de vida a la edad de jubilación (columna e_R del CSV)', ANIOS),
    ('mwr_jub_2_imputable', 'numero', 'Cociente a la jubilación, descuento del 2 %, tipo imputable', COC),
    ('mwr_jub_2_total', 'numero', 'Cociente a la jubilación, descuento del 2 %, tipo total', COC),
    ('mwr_apriori_2_imputable', 'numero', 'Cociente visto desde el inicio de la vida laboral, descuento del 2 %, tipo imputable', COC),
    ('mwr_apriori_2_total', 'numero', 'Cociente visto desde el inicio de la vida laboral, descuento del 2 %, tipo total', COC),
    ('tir_jub_imputable', 'numero', 'TIR real a la jubilación, tipo imputable', FRAC),
    ('tir_jub_total', 'numero', 'TIR real a la jubilación, tipo total', FRAC),
    ('tir_apriori_imputable', 'numero', 'TIR real vista desde el inicio de la vida laboral, tipo imputable', FRAC),
    ('tir_apriori_total', 'numero', 'TIR real vista desde el inicio de la vida laboral, tipo total', FRAC),
    ('mwr_jub_0_imputable', 'numero', 'Cociente a la jubilación, sin descontar, tipo imputable', COC),
    ('mwr_jub_0_total', 'numero', 'Cociente a la jubilación, sin descontar, tipo total', COC),
    ('mwr_apriori_0_imputable', 'numero', 'Cociente visto desde el inicio de la vida laboral, sin descontar, tipo imputable', COC),
    ('mwr_apriori_0_total', 'numero', 'Cociente visto desde el inicio de la vida laboral, sin descontar, tipo total', COC),
]

C_VARIANTES = [
    ('variante', 'texto', 'Variante de la consulta actuarial (rótulo del CSV)', None),
    ('persona', 'texto', 'Persona tipo (A, B o C)', None),
    ('sexo', 'texto', 'hombres o mujeres', None),
    ('viudedad', 'texto', 'si o no', None),
    ('tipo_cotizacion', 'texto', 'imputable, total o tema9 (tipo constante del tema 9)', None),
    ('mortalidad', 'texto', 'ine_cohorte o pensionistas', None),
    ('complemento_minimos', 'texto', 'sin o con', None),
    ('pension_mensual', 'numero', 'Pensión inicial de jubilación, sin el complemento', EUR26_MES),
    ('complemento_mensual', 'numero', 'Complemento a mínimos mensual', EUR26_MES),
    ('tir_jub', 'numero', 'TIR real a la jubilación', FRAC),
    ('tir_apriori', 'numero', 'TIR real vista desde el inicio de la vida laboral', FRAC),
    ('mwr_jub_2', 'numero', 'Cociente a la jubilación, descuento del 2 %', COC),
    ('mwr_apriori_2', 'numero', 'Cociente visto desde el inicio de la vida laboral, descuento del 2 %', COC),
]

C_FDEA = [
    ('persona', 'texto', 'Persona tipo (A, B o C)', None),
    ('sexo', 'texto', 'hombres, mujeres o media de hombres y mujeres (aproximación a la tabla unisex del IAE)', None),
    ('tipo_imputable_medio_m7', 'numero', 'Tipo imputable medio de M7 ponderado por la base', FRAC),
    ('fdea_a_la_jubilacion_dos_tipos', 'numero', 'Cociente de M7 a la jubilación con los dos tipos de Devesa et al. (2025): uno para las cotizaciones y otro para las pensiones', COC),
    ('fdea_a_priori_dos_tipos', 'numero', 'Cociente de M7 visto desde el inicio de la vida laboral con los dos tipos de Devesa et al. (2025)', COC),
    ('fdea_a_la_jubilacion_2_24_en_ambos', 'numero', 'Cociente de M7 a la jubilación con el tipo de las cotizaciones de Devesa et al. (2025) en los dos lados', COC),
    ('fdea_a_priori_2_24_en_ambos', 'numero', 'Cociente de M7 visto desde el inicio de la vida laboral con el tipo de las cotizaciones de Devesa et al. (2025) en los dos lados', COC),
    ('tir_a_la_jubilacion', 'numero', 'TIR real de M7 a la jubilación', FRAC),
    ('tir_a_priori', 'numero', 'TIR real de M7 vista desde el inicio de la vida laboral', FRAC),
]

# Del contraste con el tema 9 se guardan las columnas de la TIR nominal (la prueba que decide la confianza).
C_TEMA9 = [
    ('caso', 'texto', 'Caso del tema 9 (E-1 a E-6)', None),
    ('persona', 'texto', 'Persona tipo de M7 equivalente (A, B o C)', None),
    ('sexo', 'texto', 'hombres o mujeres', None),
    ('medida', 'texto', 'a priori o a la jubilación', None),
    ('tir_nominal_tema', 'numero', 'TIR nominal publicada en el tema 9', FRAC),
    ('tir_nominal_m7', 'numero', 'TIR nominal de M7 con la configuración del tema 9', FRAC),
    ('dif_nominal_pp', 'numero', 'Diferencia M7 − tema', 'puntos porcentuales'),
    ('dentro_de_tolerancia', 'texto', 'si, no o no aplica (la base intermedia del tema no se conoce)', None),
]

LEEME_M7B = 'LEEME_m7b.txt'
SCRIPT_M7B = 'modelos/m7/m7b_cohorte2001.py'
APLICACION_M7B = (
    'La cohorte de 2001 (alta el 1-1-2026 a los 25 años, jubilación el 1-1-2066 a los 65) se proyecta con las reglas vigentes '
    'congeladas: bases mínima y media con el crecimiento real de salarios y el IPC del escenario base de M2 a M4, base máxima y pensión '
    'máxima según la DT 38.ª y la DT 39.ª tal como las lee el motor, y pensión constante en euros de 2026.'
)

_MEDIDAS_M7B = [
    ('cotizado_total', 'Suma de las cotizaciones de la carrera, sin descontar', EUR26),
    ('mwr_jub_0', 'Cociente cobrado/cotizado a la jubilación, descuento real del 0 %', COC),
    ('mwr_jub_1', 'Cociente cobrado/cotizado a la jubilación, descuento real del 1 %', COC),
    ('mwr_jub_2', 'Cociente cobrado/cotizado a la jubilación, descuento real del 2 %', COC),
    ('mwr_apriori_0', 'Cociente cobrado/cotizado visto desde el inicio de la vida laboral, descuento real del 0 %', COC),
    ('mwr_apriori_1', 'Cociente cobrado/cotizado visto desde el inicio de la vida laboral, descuento real del 1 %', COC),
    ('mwr_apriori_2', 'Cociente cobrado/cotizado visto desde el inicio de la vida laboral, descuento real del 2 %', COC),
    ('tir_jub', 'Rentabilidad implícita real (TIR) a la jubilación', FRAC),
    ('tir_apriori', 'Rentabilidad implícita real (TIR) vista desde el inicio de la vida laboral', FRAC),
    ('edad_recuperacion', 'Edad a la que la suma de las pensiones cobradas, sin descontar ni ponderar por la mortalidad, supera lo cotizado', ANIOS),
]
_CON_MEI = ('cotizado_total', 'mwr_jub_2', 'mwr_apriori_2', 'tir_jub', 'tir_apriori')

C_RESUMEN_M7B = [
    ('cohorte', 'numero', 'Año de nacimiento de la persona tipo (1961: cohorte de M7; 2001: quien empieza a cotizar en 2026)', None),
    ('persona', 'texto', 'Persona tipo: A (base mínima), B (base media según la edad) o C (base máxima)', None),
    ('sexo', 'texto', 'hombres o mujeres (misma carrera; cambia la mortalidad)', None),
    ('mortalidad', 'texto', 'ine_cohorte (INE, de la generación)', None),
    ('viudedad', 'texto', 'no (solo la jubilación)', None),
    ('complemento_minimos', 'texto', 'sin', None),
    ('edad_alta', 'numero', 'Edad de inicio de la carrera de cotización', ANIOS),
    ('edad_jubilacion', 'numero', 'Edad de jubilación', ANIOS),
    ('anios_cotizados', 'numero', 'Años cotizados', ANIOS),
    ('base_reguladora_mensual', 'numero', 'Base reguladora mensual (motor de la web)', EUR26_MES),
    ('pension_mensual', 'numero', 'Pensión inicial de jubilación, sin el complemento a mínimos (motor de la web)', EUR26_MES),
    ('estado_motor', 'texto', 'Tramo de la pensión inicial: minima (por debajo de la mínima), contributiva o maxima (topada en la pensión máxima)', None),
    ('e_r', 'numero', 'Esperanza de vida a la edad de jubilación con la mortalidad de la generación (columna e_R del CSV)', ANIOS),
] + [
    (f'{c}_{t}', 'numero', f'{d}; tipo {"imputable a la jubilación" if t == "imputable" else "total de contingencias comunes"}', u)
    for c, d, u in _MEDIDAS_M7B for t in ('imputable', 'total')
] + [
    (f'{c}_{t}_mei', 'numero', f'{d}; tipo {"imputable a la jubilación" if t == "imputable" else "total de contingencias comunes"}, con el MEI como cotización', u)
    for c, d, u in _MEDIDAS_M7B if c in _CON_MEI for t in ('imputable', 'total')
]

C_SENSIBILIDAD_M7B = [
    ('g', 'numero', 'Crecimiento real anual de la base media y de la base mínima en la proyección', FRAC),
    ('persona', 'texto', 'Persona tipo (A, B o C)', None),
    ('sexo', 'texto', 'hombres o mujeres', None),
    ('tipo_cotizacion', 'texto', 'imputable o total', None),
    ('pension_mensual', 'numero', 'Pensión inicial de jubilación, sin el complemento a mínimos', EUR26_MES),
    ('cotizado_total', 'numero', 'Suma de las cotizaciones de la carrera, sin descontar', EUR26),
    ('mwr_jub_0', 'numero', 'Cociente a la jubilación, descuento real del 0 %', COC),
    ('mwr_jub_1', 'numero', 'Cociente a la jubilación, descuento real del 1 %', COC),
    ('mwr_jub_2', 'numero', 'Cociente a la jubilación, descuento real del 2 %', COC),
    ('mwr_apriori_2', 'numero', 'Cociente visto desde el inicio de la vida laboral, descuento real del 2 %', COC),
    ('tir_jub', 'numero', 'TIR real a la jubilación', FRAC),
    ('tir_apriori', 'numero', 'TIR real vista desde el inicio de la vida laboral', FRAC),
]

LEEME_NC = 'LEEME_m7_no_cotizado.txt'
SCRIPT_NC = 'modelos/m7/m7_no_cotizado.py'
APLICACION_NC = (
    'Las pensiones se calculan con las reglas vigentes y se mantienen constantes en euros de 2026; la pensión no contributiva es la del '
    'importe íntegro de 2026, también constante, con el mismo factor de renta vitalicia y la misma mortalidad que la persona tipo.'
)

C_NO_COTIZADO = [
    ('cohorte', 'numero', 'Año de nacimiento de la persona tipo', None),
    ('persona', 'texto', 'Persona tipo: A (base mínima de cada año), B (base media) o C (base máxima)', None),
    ('sexo', 'texto', 'hombres o mujeres (misma carrera; cambia la mortalidad)', None),
    ('tipo_cotizacion', 'texto', 'Cotización que se cuenta: imputable (parte del tipo de contingencias comunes imputada a la jubilación) o total (todo el tipo de contingencias comunes, de empresa y trabajador)', None),
    ('descuento', 'numero', 'Tipo de descuento real, en porcentaje (0, 1 o 2)', 'por ciento'),
    ('pension_mensual', 'numero', 'Pensión inicial de jubilación, sin el complemento a mínimos (motor de la web)', EUR26_MES),
    ('estado_motor', 'texto', 'Tramo de la pensión inicial: minima (por debajo de la mínima), contributiva o maxima (topada en la pensión máxima)', None),
    ('factor_renta', 'numero', 'Valor actual a la jubilación de un euro al año, pagado por adelantado mientras se siga con vida, con la mortalidad de la generación y el descuento de la fila', 'años'),
    ('cobrado', 'numero', 'Valor actual de las pensiones de jubilación a la edad de jubilación', EUR26),
    ('cotizado', 'numero', 'Valor de las cotizaciones llevado a la edad de jubilación con el interés real de la fila', EUR26),
    ('no_cotizado', 'numero', 'Importe no cotizado: valor actual de las pensiones menos valor de lo cotizado, a la edad de jubilación (negativo si se ha cotizado más de lo que se cobra)', EUR26),
    ('cobrado_por_euro_cotizado', 'numero', 'Cociente cobrado/cotizado a la jubilación', COC),
    ('pnc_importe_anual', 'numero', 'Importe anual íntegro de la pensión no contributiva de 2026 (14 pagas)', 'euros al año'),
    ('pnc_valor_actual', 'numero', 'Valor actual a la edad de jubilación de una pensión no contributiva de ese importe, con el mismo factor de renta y la misma mortalidad', EUR26),
    ('no_cotizado_menos_pnc', 'numero', 'Importe no cotizado menos el valor actual de la pensión no contributiva', EUR26),
    ('no_cotizado_sobre_pnc', 'numero', 'Importe no cotizado dividido entre el valor actual de la pensión no contributiva', COC),
]

FICHEROS = [
    {
        'csv': 'm7_resultados.csv', 'id': 'm7-resultados', 'columnas': C_RESULTADOS, 'subconjunto': True,
        'title': 'M7 · Cobrado frente a cotizado: personas tipo de la cohorte de 1961, todas las opciones',
        'description': (
            'Para tres personas tipo nacidas en 1961 (base mínima, media y máxima de cada año, la misma carrera), como hombre y como mujer: '
            'pensión inicial, lo cotizado, la esperanza de vida al jubilarse, el valor esperado de lo cobrado, el cociente cobrado/cotizado '
            'con tres tipos de descuento reales y la rentabilidad implícita (TIR), a la jubilación y vistos desde el inicio de la vida laboral, '
            'con cada combinación de mortalidad, viudedad, tipo de cotización y complemento a mínimos. Es un cálculo de modelo con la '
            'legislación actual congelada, no un dato observado.'
        ),
        'notes': (
            'Importes en euros constantes de 2026 (IPC medio anual del INE). Las medidas «a la jubilación» están condicionadas a llegar a la '
            'jubilación; las «a priori» se ven desde el inicio de la vida laboral y cuentan la mortalidad antes de jubilarse. La viudedad causada '
            'antes de la jubilación queda fuera. El reparto del tipo de cotización entre contingencias es un cálculo propio de M7: ninguna norma '
            'lo fija. La mortalidad «pensionistas» es una aproximación (k·q). Confianza baja: el contraste con un cálculo publicado (tema 9) no '
            'cuadra del todo (véase m7-contraste-tema9).'
        ),
    },
    {
        'csv': 'm7_resumen.csv', 'id': 'm7-resumen', 'columnas': C_RESUMEN,
        'title': 'M7 · Resumen: personas tipo de la cohorte de 1961 con mortalidad INE de la generación y sin complemento a mínimos',
        'description': (
            'Doce filas (persona, sexo y viudedad) con la medida principal de M7: mortalidad INE de la generación, sin complemento a mínimos, '
            'y el rango de tipo de cotización (imputable y total). Repite filas de m7-resultados en formato ancho.'
        ),
    },
    {
        'csv': 'm7_variantes.csv', 'id': 'm7-variantes', 'columnas': C_VARIANTES,
        'title': 'M7 · Variantes de la consulta actuarial (complemento a mínimos, viudedad del 60 %, mortalidad de pensionistas, tipo del tema 9)',
        'description': (
            'Variantes de M7 pedidas en la consulta actuarial del 9 de diciembre de 2026: complemento a mínimos de la persona de base mínima, '
            'viudedad del 60 % desde que el cónyuge cumple 65 años, calibraciones de la aproximación a la mortalidad de los pensionistas y el '
            'tipo constante del tema 9.'
        ),
    },
    {
        'csv': 'm7_contraste_fdea_publicado.csv', 'id': 'm7-contraste-fdea', 'columnas': C_FDEA,
        'title': 'M7 · Contraste con el factor de equidad actuarial publicado (Devesa et al., 2025; IAE, 2025)',
        'description': (
            'Cociente cobrado/cotizado de M7 calculado con los tipos de descuento de Devesa et al. (2025) y del IAE (2025): uno para las '
            'cotizaciones y otro para las pensiones, y el de las cotizaciones en los dos lados. Contraste no bloqueante: las diferencias de '
            'método están en docs/DECISIONES_ACTUARIALES.md.'
        ),
    },
    {
        'csv': 'm7_contraste_tema9_nominal.csv', 'id': 'm7-contraste-tema9', 'columnas': C_TEMA9, 'subconjunto': True, 'tema9': True,
        'title': 'M7 · Prueba de la TIR nominal con la configuración del tema 9',
        'description': (
            'TIR nominal de M7 con la configuración del tema 9 (alta en 1986 a los 30 años, jubilación en 2023, tabla INE 2020 de periodo, '
            'cotizaciones nominales) frente a la TIR nominal del tema, con la tolerancia fijada antes de calcular. Decide la confianza de M7.'
        ),
    },
    {
        'csv': 'm7b_resumen.csv', 'id': 'm7b-resumen', 'columnas': C_RESUMEN_M7B, 'm7b': True,
        'title': 'M7b · Quien empieza a cotizar hoy (nacido en 2001) frente a la cohorte de 1961: personas tipo con mortalidad INE de la generación',
        'description': (
            'Doce filas (persona, sexo y cohorte): para las tres personas tipo nacidas en 1961 (jubilación en 2026) y en 2001 (alta en 2026 '
            'a los 25 años, jubilación en 2066 a los 65), pensión inicial, lo cotizado, el cociente cobrado/cotizado con tres tipos de descuento '
            'reales y la rentabilidad implícita (TIR), a la jubilación y vistos desde el inicio de la vida laboral, con el rango de tipo de '
            'cotización y, como variante, con el MEI. Cálculo de modelo con la legislación actual congelada y un escenario de salarios y precios, '
            'no un dato observado.'
        ),
        'notes': (
            'Importes en euros constantes de 2026. La cohorte de 2001 usa el escenario base de M2 a M4 (crecimiento real de la base media y de '
            'la base mínima y IPC constantes, mantenidos más allá de 2050), la base máxima y la pensión máxima de la DT 38.ª y la DT 39.ª tal como '
            'las lee el motor de la web, y el tipo imputable del último año con dato constante. Sin complemento a mínimos ni viudedad. Confianza baja.'
        ),
    },
    {
        'csv': 'm7_no_cotizado.csv', 'id': 'm7-no-cotizado', 'columnas': C_NO_COTIZADO, 'nocot': True,
        'title': 'M7 · Dinero no cotizado de las personas tipo de la cohorte de 1961 frente a una pensión no contributiva',
        'description': (
            'Para las tres personas tipo nacidas en 1961 (base mínima, media y máxima de cada año), como hombre y como mujer, con la parte '
            'de la cotización imputable a la jubilación y con todo el tipo de contingencias comunes y con tres tipos de descuento reales: el '
            'importe no cotizado (valor actual de las pensiones de jubilación menos valor actual de lo cotizado, a la jubilación) y, para '
            'compararlo, el valor actual a la misma edad de una pensión no contributiva del importe íntegro de 2026, con el mismo factor de '
            'renta vitalicia y la misma mortalidad. Cálculo de modelo con la legislación actual congelada, no un dato observado.'
        ),
        'notes': (
            'Importes en euros constantes de 2026. Persona tipo con carrera completa y regular, no la población de pensionistas. Mortalidad INE de '
            'la generación, sin viudedad ni complemento a mínimos. El reparto del tipo de cotización entre contingencias es un cálculo propio de '
            'M7: ninguna norma lo fija. La pensión no contributiva se toma por su importe íntegro, sin requisitos de rentas ni de residencia. '
            'Confianza baja: hereda la de M7.'
        ),
    },
    {
        'csv': 'm7b_sensibilidad_g.csv', 'id': 'm7b-sensibilidad-g', 'columnas': C_SENSIBILIDAD_M7B, 'm7b': True,
        'title': 'M7b · Sensibilidad de la cohorte de 2001 al crecimiento real de los salarios (0 %, 1 % y 2 %)',
        'description': (
            'Medida principal de M7b (mortalidad INE de la generación, sin viudedad ni complemento a mínimos, sin MEI) para las tres personas '
            'tipo nacidas en 2001, con el crecimiento real de la base media y de la base mínima de los tres escenarios de M4. Cada fila tiene '
            'su propia carrera y su propia pensión inicial del motor.'
        ),
    },
]


def sha(ruta):
    return hashlib.sha256(open(ruta, 'rb').read()).hexdigest()


def git(*args):
    return subprocess.run(['git', '-C', REPO, *args], capture_output=True, text=True, check=True).stdout.strip()


def leer_leeme(nombre='LEEME_ejecucion.txt'):
    m7b = nombre == LEEME_M7B
    nc = nombre == LEEME_NC
    texto = open(f'{M7}/{nombre}', encoding='utf-8').read()
    fecha = re.search(r'^LEEME de la ejecución de M7(?:b| · no cotizado)? \((\d{4}-\d{2}-\d{2})\)', texto, re.M)
    commit = re.search(r'Commit del repositorio en la ejecución: ([0-9a-f]{40})', texto)
    descuento = re.search(r'^- Tipos de descuento reales: ([\d%, ]+?) \[', texto, re.M)
    tolerancia = re.search(r'Tolerancia fijada antes de calcular: ±([\d.]+) puntos\.', texto)
    if not (fecha and commit and descuento and (tolerancia or m7b or nc)):
        sys.exit(f'El LEEME {nombre} no tiene el formato esperado (fecha, commit, descuentos y tolerancia)')
    tipos = [round(float(x.strip().rstrip('%')) / 100, 10) for x in descuento.group(1).split(',')]
    tipos = [int(t) if t == int(t) else t for t in tipos]
    return {
        'parametros': parametros_leeme(texto, PARAMETROS_M7B if m7b else PARAMETROS_NC if nc else PARAMETROS),
        'fecha': fecha.group(1),
        'commitEjecucion': commit.group(1),
        'tiposDescuento': tipos,
        'tolerancia': None if tolerancia is None else float(tolerancia.group(1)),
        'literalTolerancia': None if tolerancia is None else tolerancia.group(0),
    }


# Parámetros del LEEME que la página nombra (id, expresión regular con el valor en el grupo 1, divisor, unidad).
PARAMETROS = [
    ('anio-euros', r'Euros constantes de (\d{4}) con el IPC medio anual', 1, 'año'),
    ('viudedad-porcentaje', r'Viudedad: (\d+)% de la base reguladora de la jubilación', 100, 'fracción de la base reguladora'),
    ('viudedad-diferencia-edad', r'cónyuge (\d+) años menor \(persona hombre\) o mayor \(persona mujer', 1, 'años'),
    ('viudedad-variante-porcentaje', r'Variante: (\d+)% desde que el cónyuge cumple \d+ años', 100, 'fracción de la base reguladora'),
    ('viudedad-variante-edad', r'Variante: \d+% desde que el cónyuge cumple (\d+) años', 1, 'años'),
]


# Parámetros del LEEME_m7b.txt que nombra la página (la cohorte de 2001 y su escenario).
PARAMETROS_M7B = [
    ('anio-euros', r'Euros constantes de (\d{4}) con el IPC medio anual', 1, 'año'),
    ('anio-nacimiento', r'Año de nacimiento: (\d{4})', 1, 'año'),
    ('edad-alta', r'Edad de alta: (\d+) años', 1, 'años'),
    ('edad-jubilacion', r'Edad de jubilación: (\d+) años', 1, 'años'),
    ('anios-cotizados', r'Años cotizados: (\d+),', 1, 'años'),
    ('crecimiento-real-g', r'\(g\): ([\d.]+) %', 100, 'fracción anual'),
    ('ipc-escenario', r'IPC del escenario: ([\d.]+) %', 100, 'fracción anual'),
    ('anio-ultimo-m2-m4', r'Más allá de (\d{4}), último año de M2 y M4', 1, 'año'),
]


# Parámetros del LEEME_m7_no_cotizado.txt que nombra la página.
PARAMETROS_NC = [
    ('anio-euros', r'constante en euros de (\d{4})', 1, 'año'),
    ('anio-nacimiento', r'Generación de (\d{4})', 1, 'año'),
    ('pnc-anio', r'importe anual íntegro de (\d{4}) \(', 1, 'año'),
    ('pnc-importe-anual', r'\(([\d.]+) euros al año, 14 pagas', 1, 'euros al año'),
]


def parametros_leeme(texto, lista=None):
    salida = []
    for ident, patron, divisor, unidad in (PARAMETROS if lista is None else lista):
        m = re.search(patron, texto)
        if not m:
            sys.exit(f'El LEEME de M7 no recoge el parámetro {ident}')
        valor = float(m.group(1)) if '.' in m.group(1) else int(m.group(1))
        salida.append({
            'id': ident,
            'valor': valor if divisor == 1 else round(valor / divisor, 10),
            'unidad': unidad,
            'literal': m.group(0),
        })
    return salida


def literal_escenario():
    """Frase de la descripción de M7 que fija la legislación (apartado 8)."""
    texto = open(f'{REPO}/{DESCRIPCION}', encoding='utf-8').read()
    m = re.search(r'Supone que la ley no cambia y que las pensiones se revalorizan con el IPC\.', texto)
    if not m:
        sys.exit('No se encuentra en M7_descripcion.md la frase de la legislación')
    return m.group(0)


def convierte(valor, tipo):
    if tipo == 'texto':
        return valor
    if valor == '':
        sys.exit('Celda numérica vacía en un CSV de M7')
    return float(valor) if ('.' in valor or 'e' in valor.lower()) else int(valor)


# Columnas del CSV cuyo id se escribe en minúsculas en el JSON (los id de columna no admiten mayúsculas).
ORIGEN_COLUMNA = {'e_r': 'e_R'}


def lee_csv(ruta, columnas, subconjunto):
    with open(ruta, encoding='utf-8', newline='') as fh:
        lector = csv.reader(fh)
        cabecera = next(lector)
        esperada = [ORIGEN_COLUMNA.get(c[0], c[0]) for c in columnas]
        if subconjunto:
            faltan = [c for c in esperada if c not in cabecera]
            if faltan:
                sys.exit(f'{ruta}: faltan columnas {faltan}')
        elif cabecera != esperada:
            sys.exit(f'{ruta}: la cabecera {cabecera} no coincide con {esperada}')
        indices = [cabecera.index(c) for c in esperada]
        filas = [[convierte(r[i], c[1]) for i, c in zip(indices, columnas)] for r in lector if r]
    return filas


def comprueba_resumen(resultados, resumen):
    """Cada fila del resumen coincide con las de m7_resultados (mortalidad INE de cohorte, sin complemento)."""
    ids_r = [c[0] for c in C_RESULTADOS]
    ids_s = [c[0] for c in C_RESUMEN]
    indice = {}
    for f in resultados:
        d = dict(zip(ids_r, f))
        indice[(d['persona'], d['sexo'], d['viudedad'], d['mortalidad'], d['complemento_minimos'], d['tipo_cotizacion'])] = d
    for f in resumen:
        s = dict(zip(ids_s, f))
        for tipo in ('imputable', 'total'):
            r = indice[(s['persona'], s['sexo'], s['viudedad'], s['mortalidad'], s['complemento_minimos'], tipo)]
            pares = [('mwr_jub_2', 'mwr_jub_2'), ('mwr_apriori_2', 'mwr_apriori_2'), ('tir_jub', 'tir_jub'),
                     ('tir_apriori', 'tir_apriori'), ('mwr_jub_0', 'mwr_jub_0'), ('mwr_apriori_0', 'mwr_apriori_0')]
            for col_r, col_s in pares:
                if abs(r[col_r] - s[f'{col_s}_{tipo}']) > 1e-12:
                    sys.exit(f'm7_resumen no coincide con m7_resultados en {col_s}_{tipo} ({s["persona"]}, {s["sexo"]}, {s["viudedad"]})')
            if abs(r['pension_mensual'] - s['pension_mensual']) > 1e-9 or abs(r['e_r'] - s['e_r']) > 1e-9:
                sys.exit('m7_resumen no coincide con m7_resultados en la pensión o la esperanza de vida')


def main():
    leeme_v1 = leer_leeme()
    leeme_b = leer_leeme(LEEME_M7B)
    leeme_nc = leer_leeme(LEEME_NC)
    commit = git('log', '-1', '--format=%H', '--', 'modelos/m7')
    if not re.fullmatch(r'[0-9a-f]{40}', commit):
        sys.exit('No se encuentra en git el último commit que modifica modelos/m7/')
    escenario = {
        'legislacion': 'congelada',
        'literal': literal_escenario(),
        'aplicacion': (
            'Las pensiones futuras se calculan con las reglas vigentes y se mantienen constantes en euros de 2026; la carrera de '
            'cotización es la histórica (bases y tipos de cada año desde el inicio de la carrera).'
        ),
    }
    escenario_b = {**escenario, 'aplicacion': APLICACION_M7B}
    escenario_nc = {**escenario, 'aplicacion': APLICACION_NC}
    # `--solo id [id…]`: escribe solo esos ficheros (para añadir una salida sin reescribir las demás).
    solo = sys.argv[sys.argv.index('--solo') + 1:] if '--solo' in sys.argv else None
    escritos = []
    leidas = {}
    for f in FICHEROS:
        b = f.get('m7b', False)
        nc = f.get('nocot', False)
        leeme, nombre_leeme = (leeme_b, LEEME_M7B) if b else (leeme_nc, LEEME_NC) if nc else (leeme_v1, 'LEEME_ejecucion.txt')
        ruta = f'{M7}/{f["csv"]}'
        filas = lee_csv(ruta, f['columnas'], f.get('subconjunto', False))
        leidas[f['id']] = filas
        if solo is not None and f['id'] not in solo:
            continue
        obj = {
            'tipo': 'proyeccion',
            'id': f['id'],
            'title': f['title'],
            'description': f['description'],
            'naturaleza': 'proyeccion-de-modelo',
            'modelo': {'id': 'm7', 'nombre': NOMBRE, 'descripcion': DESCRIPCION},
            'escenario': escenario_b if b else escenario_nc if nc else escenario,
            'source': {
                'title': f'{NOMBRE}: código del modelo y salidas de su ejecución',
                'publisher': PUBLICADOR,
                'url': f'{URL_REPO}/{commit}/{SCRIPT_M7B if b else SCRIPT_NC if nc else SCRIPT}',
            },
            'fetchedAt': leeme['fecha'],
            'confidence': CONFIANZA,
            'origen': {
                'csv': f'modelos/m7/{f["csv"]}',
                'sha256': sha(ruta),
                'commitModelos': commit,
                'leeme': f'modelos/m7/{nombre_leeme}',
                'leemeSha256': sha(f'{M7}/{nombre_leeme}'),
                'ejecutadoEl': leeme['fecha'],
            },
            'commitEjecucion': leeme['commitEjecucion'],
            'tiposDescuento': leeme['tiposDescuento'],
            'parametros': leeme['parametros'],
        }
        if f.get('tema9'):
            obj['contraste'] = {'toleranciaPuntos': leeme['tolerancia'], 'literal': leeme['literalTolerancia']}
        obj['columnas'] = [{'id': c[0], 'descripcion': c[2], 'tipo': c[1], 'unidad': c[3]} for c in f['columnas']]
        obj['filas'] = filas
        if f.get('notes'):
            obj['notes'] = f['notes']
        destino = f'{DESTINO}/{f["id"]}.json'
        with open(destino, 'w', encoding='utf-8') as fh:
            json.dump(obj, fh, ensure_ascii=False, indent=2)
            fh.write('\n')
        escritos.append(destino)
        print('escrito', os.path.relpath(destino, REPO), len(filas), 'filas')
    comprueba_resumen(leidas['m7-resultados'], leidas['m7-resumen'])
    try:
        subprocess.run(['npx', 'prettier', '--write', *escritos], cwd=REPO, check=True, capture_output=True)
    except (OSError, subprocess.CalledProcessError):
        print('Aviso: no se pudo ejecutar Prettier; ejecútalo a mano sobre data/proyecciones/')


if __name__ == '__main__':
    main()
