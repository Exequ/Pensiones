# Consulta actuarial · segunda ronda (10-dic-2026)

Respuesta del autor a la segunda ronda de la consulta (fase RA3), resumida y registrada con el mismo contenido que se
recibió. Las decisiones que se derivan están en `docs/DECISIONES_ACTUARIALES.md` («Segunda ronda 10-dic-2026») y los
resultados de M7 en `docs/DISCREPANCIAS.md`.

## A10 · Diapositivas 62-67 del tema 9 (TIR confirmadas)

Tabla del tema: TIR a priori nominal/real, TIR a la jubilación nominal/real y tasa de sustitución Ts.

| Caso                    | A priori nominal / real | A la jubilación nominal / real | Ts      |
| ----------------------- | ----------------------- | ------------------------------ | ------- |
| E-1 máxima, mujer       | 5,36 / 3,10             | 5,56 / 3,29                    | 86,22 % |
| E-2 máxima, hombre      | 4,58 / 2,34             | 5,03 / 2,76                    | 86,22 % |
| E-3 mínima, mujer       | 5,61 / 3,34             | 5,81 / 3,53                    | 72,51 % |
| E-4 mínima, hombre      | 4,83 / 2,58             | 5,28 / 3,01                    | 72,51 % |
| E-5 intermedia, mujer   | 5,52 / 3,25             | 5,73 / 3,45                    | 84,80 % |
| E-6 intermedia, hombre  | 4,75 / 2,50             | 5,20 / 2,93                    | 84,80 % |

Configuración del tema:

- Cotización anual prepagable desde 1986 a los 30 años.
- Tipo imputable año a año (peso de la jubilación sobre el total de contingencias contributivas); medias ponderadas
  1986-2022: 18,53 % (máxima), 18,61 % (mínima), 18,55 % (intermedia).
- Base reguladora de 25 años con la inflación real 1986-2022.
- Tablas INE 2020, hombres y mujeres.
- Pensión que crece con un IPC previsto del 1,54 % (media 2013-2022).
- Cotización = base mensual × 12.
- El tema no dice qué es la base intermedia, ni el deflactor anual, ni el año de los importes.

Hipótesis del autor: en las doce celdas, (1 + nominal)/(1 + real) − 1 está entre 2,19 % y 2,21 %, así que el tema deflacta
con una tasa única de ~2,2 % (deducida, no publicada). Aplicada a M7 (nominal del tema frente a la real de M7), sale entre
2,47 % y 2,52 %, también uniforme. Si los flujos nominales coinciden, el hueco se debe solo a la conversión de nominal a real.

Ts de la persona A: la Ts del tema (72,51 %) implica una pensión de base mínima de unos 725,12 €/mes frente a 706,43 de M7
(+2,6 %); la de base máxima cuadra al céntimo. Investigar la causa con los datos del repositorio sin ajustar M7.

## Instrucciones sobre M7 (paso 1)

1. Prueba decisiva con tolerancia fijada antes de calcular, ±0,05 puntos: TIR nominal de M7 con la configuración del
   tema 9 (cotizaciones nominales sin deflactar, base mensual × 12, anual prepagable desde 1986 a los 30 años; pensión
   nominal de 2023 que crece al 1,54 %; mortalidad INE 2020 de periodo) frente a la columna nominal del tema para E-1 a E-4;
   E-5 y E-6 con la persona B de M7 (la definición de la base intermedia del tema no se conoce).
2. Deflactor implícito de cada celda del tema y de M7, en un CSV de contraste.
3. Si las ocho comparaciones de base mínima y máxima cuadran: el hueco de la TIR real se debe a la conversión del tema
   (tasa única ~2,2 % deducida) y no a M7, y M7 sube a confianza media; si no, sigue en baja y hace falta la hoja de
   cálculo del autor con los flujos año a año.
4. Persona A: investigar la causa de la diferencia de pensión (complemento, base mínima de referencia, integración de
   lagunas) sin ajustar M7.
5. Quitar del contraste la variante de pagos mensuales (el tema usa pagos anuales).

## Instrucciones sobre los textos de la web (paso 2)

- **B1**, fórmula de jubilación: leyenda con todas las cifras del mismo año («Valores de [año de los datos]: periodo de N
  meses, de los que cuentan las M bases de mayor importe, y divisor D; desde 2037, 348, 324 y 378», con valores de /data);
  índice «i = 1 es el mes anterior al mes previo al del hecho causante; se cuenta hacia atrás» (art. 209.1); la nota añade
  la opción de los últimos 25 años hasta 2043 si es más favorable (DT 4.ª.7) y la integración de lagunas (art. 209.1.b).
- **B3**, demora: segunda nota según el art. 210.2.a («La pensión con el porcentaje adicional no puede superar la pensión
  máxima; si la alcanza sin aplicar todo el porcentaje, se cobra además cada año el porcentaje no utilizado sobre la
  pensión máxima, en catorce pagas, sin que el total supere la base máxima de cotización anual»). Gran incapacidad, según el
  art. 196.4: la leyenda de B_últ dice «correspondiente a la contingencia de la que derive la situación de incapacidad
  permanente» y se añade el mínimo («el complemento no puede ser inferior al 45 % de la pensión sin el complemento», con el
  dato `gran-incapacidad-complemento-minimo-pct`).
- **B6**: `gasto-pensiones-contributivas-con-complemento`, motivo nuevo «… porque el complemento lo cobra cada pensionista
  para alcanzar la cuantía mínima de su pensión (art. 59 TRLGSS)». `gasto-frente-a-financiacion`: descargar la Ley de
  Presupuestos vigente y comprobar si su art. 12 asigna aportaciones del Estado a fines concretos; si lo hace, añadir
  «salvo las aportaciones que la ley de presupuestos asigna a un fin concreto»; si no se puede comprobar, dejar la frase
  limitada a «con esta clasificación».
- **B9**: `deuda-mas-transferencias-acumuladas` se mantiene (decisión del usuario) con un aviso corto siempre visible junto
  al gráfico: «Suma un saldo de deuda y un flujo acumulado de transferencias, que no son magnitudes aditivas». El resto, OK.
- **B43**: motivo de `jubilacion.maximaDesde2051`: «con la lectura anual literal, los valores de la tabla sumarían mucho
  más que los 30 puntos del último párrafo».
- **Confianza en palabras** (decisión del usuario): en todo el texto visible donde se muestre la confianza de una afirmación
  o lectura en porcentaje, mostrarla como «alta», «media» o «baja»; el corte se define en `docs/DECISIONES.md`, coherente
  con el campo `confidence`. Los datos de origen no cambian.
- **B20**: nota «población de 15 a 64 años: la tabla del INE por nacionalidad solo da grupos de cinco años»; comprobar si el
  INE publica población por edad simple y nacionalidad (Estadística Continua de Población); si se consigue, usarla para
  16-64 y quitar la nota; si no, anotarlo.
- **B28 (d)**: intentar descargar el PDF de Pensions at a Glance 2025 y comprobar la cita de la edad normal de jubilación;
  si se confirma, la afirmación pasa a verificada.
- **B11** y el resto de OK: cerrar las afirmaciones de `docs/claims-web.json` que solo esperaban la revisión actuarial y
  tengan fuente.
