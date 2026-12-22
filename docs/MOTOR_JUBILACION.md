# Motor de la pensión de jubilación contributiva

Fase 2-A. Librería pura en `src/engine/jubilacion/` (TypeScript estricto, sin React ni DOM) que calcula la pensión de jubilación contributiva del Régimen General (y, desde la Fase RS4, la de los autónomos) con sus reglas legales y un desglose paso a paso. **No contiene ninguna cifra legal**: todo sale de `data/parametros` (véase `MOTOR_INVENTARIO.md`). Es la base del simulador «Tu pensión» (Fase 3); en esta fase no se ha tocado la interfaz.

## Uso

```ts
import { calcularJubilacion } from '../engine/jubilacion/repositorio.ts'; // Vite / Vitest

const r = calcularJubilacion(
  [{ desde: '1987-01', hasta: '2029-12', baseMensual: 2500 }], // carrera
  '1965-01-01', // nacimiento
  '2030-01-01', // fecha de jubilación (hecho causante)
  'ordinaria', // modalidad
  { escenario: { ipc: 0.02 } }, // opciones
);
r.pensionMensual; // por paga (14 pagas), euros nominales de 2030
r.pensionAnual;
r.pasos; // desglose: id, valor, unidad, parametros de /data y artículo
```

Para scripts de Node, `calcularJubilacionConParametros(params, …)` recibe los parámetros construidos con `construirParametros(leer)` (véase `scripts/lib/motor-jubilacion.ts`). `repositorio.ts` usa `import.meta.glob` y solo funciona con Vite o Vitest.

## Funciones (archivos de `src/engine/jubilacion/`)

| Archivo              | Funciones                                                                                                                                                              | Regla                                                                                     |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `tiempo.ts`          | `parsearFecha`, `sumarMeses`, `mesesCumplidos`, `mesesHastaRedondeandoArriba`                                                                                          | Meses absolutos; «cada mes o fracción de mes»                                             |
| `parametros.ts`      | `construirParametros`, `valorEn`, `versionEn`                                                                                                                          | Lectura de `/data` con el esquema; «a partir de»: el último año de una serie se extiende  |
| `contexto.ts`        | `crearContexto` (IPC mensual, `baseMaxima`, `baseMinima`, `pensionMaxima`, `pensionMinimaAnual`, `limiteIngresosMinimos`, `importeBrechaPorHijo`, `revalorizacionPct`) | DT 38.ª y 39.ª, art. 58.2; proyecciones con el escenario                                  |
| `carrera.ts`         | `procesarCarrera`                                                                                                                                                      | Entrada por periodos con huecos; tope de la base máxima; pluriempleo                      |
| `calculo.ts`         | `calcularJubilacionConParametros`, `fechaEdadOrdinaria`                                                                                                                | Requisitos (edad, carencia, periodo previo) y pensión por modalidad                       |
| `base-reguladora.ts` | `reglaGeneral`, `reglaOpcion25`, `calcularBaseReguladora`                                                                                                              | Art. 209.1, DT 8.ª, 40.ª y 4.ª.7: ventana, mejores bases, divisor, actualización, lagunas |
| `porcentajes.ts`     | `porcentajeEscala`, `mesesPara100`, `tramoCotizacion`, `coeficienteReductor`, `coeficienteSobreLimite`                                                                 | Art. 210.1, DT 9.ª; arts. 207.2 y 208.2; DT 34.ª                                          |
| `demora.ts`          | `tiempoDemora`, `porcentajeAdicional`, `pagoUnicoPorAnio`, `repartoMixto`                                                                                              | Art. 210.2, Ley 21/2021, RD 371/2023                                                      |
| `revalorizacion.ts`  | `serieRevalorizada`, `revalorizarPension`, `aEurosConstantesMotor`                                                                                                     | Art. 58.2; euros constantes con `src/engine/euros-constantes.ts`                          |
| `autonomos.ts`       | `procesarCarreraAutonomos`, `lagunasAutonomos`, `baseMinimaAutonomos`, `baseMaximaAutonomos`                                                                           | Autónomos (`opciones.regimen = 'autonomos'`): arts. 311, 318.d, 320.2 y 322               |
| `errores.ts`         | `NoImplementada`, `DatoNoDisponible`, `LIMITACIONES`                                                                                                                   | Lo que no se calcula                                                                      |

### `calcularJubilacion(carrera, nacimiento, fechaJubilacion, modalidad, opciones)`

**Entradas.**

- `carrera`: lista de periodos `{ desde: 'AAAA-MM', hasta: 'AAAA-MM', baseMensual | basesPorAnio | basesPorMes }`, con huecos permitidos. Un mes sin periodo es un mes sin obligación de cotizar. Periodos solapados (pluriempleo): las bases se suman con el tope de la base máxima. Cada mes se supone cotización efectiva.
- `nacimiento`, `fechaJubilacion`: `AAAA-MM-DD`. La normativa aplicable es la del año de la fecha de jubilación (hecho causante). El «mes previo» al hecho causante no se computa.
- `modalidad`: `ordinaria`, `anticipada-voluntaria`, `anticipada-involuntaria`, `demorada`, `parcial`, `activa` o `flexible`. La activa (art. 214 TRLGSS) y la flexible (RD 416/2026) las calcula `compatibilidad.ts` (`calcularJubilacionCompatible`, a la que despacha la fachada): parten de la pensión ordinaria o demorada sin complemento a mínimos y aplican el porcentaje de la escala (`opciones.activa`) o la reducción en proporción inversa a la jornada (`opciones.flexible`). Pasos propios: `activa-demora-anios`, `activa-pension-base`, `activa-porcentaje`, `flexible-pension-base`, `flexible-reduccion`, `flexible-incremento`, `flexible-porcentaje`. Parámetros: `data/parametros/jubilacion-compatibilidad-reglas.json`.
- `opciones` (todas opcionales): `sexo`, `escenario`, `lecturas`, `usarOpcion25Anos`, `topeBases`, `actualizarBases`, `aplicarPensionMaxima`, `aplicarMinimos`, `situacionFamiliar`, `rentasAnuales`, `hijos`, `hombreCumpleArt60`, `integracionReforzadaLagunas`, `huecoBaseMinima`, `demora`, `parcial`, `mesesDemandanteEmpleo`, `ceseCausaTasada`, `mesesSubsidioDesempleo`, `calcularAunqueNoCumpla`. Detalle en `tipos.ts`.

**Salidas** (`ResultadoJubilacion`): `cumpleRequisitos` y la lista de `requisitos` (valor acreditado, exigido, parámetros y artículo); `estado` (`contributiva`, `minima`, `maxima`, `no-causa-derecho`); `pensionMensual` (por paga: pensión más complemento de brecha) y `pensionAnual` (14 pagas más la cantidad anual de demora); `pagas`; `edadMeses`, `mesesCotizados`, `baseReguladora`, `porcentaje`; `pagoUnicoDemora` y `cantidadAnualDemora`; `pasos` (cada uno con `id`, `titulo`, `valor`, `unidad`, `parametros` —referencias `parametros/fichero.json#id`— y `articulo`) y `avisos` (todo lo que se aproximó o extendió).

**Importes**: euros nominales del año de la jubilación. `aEurosConstantesMotor` los convierte a euros de otro año con el IPC medio anual de `/data` (y el del escenario donde no hay dato).

### Pasos del desglose

`meses-cotizados` → `edad-legal` → `periodo-calculo` → `base-reguladora-general` → `base-reguladora-opcion-25` → `base-reguladora` → `porcentaje` → (según la modalidad) `coeficiente-reductor` / `coeficiente-sobre-limite` / `tope-trimestres` / `demora-*` / `parcial-anticipacion` / `parcial-pension-jornada-completa` / `parcial-reduccion` → `limite-maximo` → `pension-contributiva` → `complemento-minimos` → `complemento-brecha` → `pension-final`.

## Bases del periodo de cálculo (`basesPeriodo`, solo lectura)

Fase 3-B1. `ResultadoJubilacion.basesPeriodo` expone, para la regla que da la base reguladora aplicada (general u opción de 25 años), la lista **mes a mes** de la ventana de cálculo. No cambia ninguna regla ni ningún valor: `basesDeVentana` (`src/engine/comun/base-reguladora.ts`) ya recorría esos meses y ahora los devuelve además de las sumas; los tests de las tres prestaciones que la usan siguen pasando sin tocar ninguno.

```ts
r.basesPeriodo.regla; // 'general' | 'opcion-25-anos'
r.basesPeriodo.ventana; // meses de la ventana (== meses.length)
r.basesPeriodo.nBases; // bases de mayor importe que se suman
r.basesPeriodo.divisor;
r.basesPeriodo.mesesNominales; // meses recientes que van por su valor nominal
r.basesPeriodo.sumaBases; // suma de las bases usadas; sumaBases / divisor === baseReguladora
r.basesPeriodo.meses; // del más antiguo al más reciente
```

Cada elemento de `meses` (`MesVentana`):

| Campo                   | Significado                                                                                                                                                      |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `mes`, `orden`          | `AAAA-MM` y posición hacia atrás desde el mes previo al hecho causante (1 = el más próximo).                                                                     |
| `tipo`                  | `cotizado` (mes con base), `laguna-integrada` (sin base, integrada con un porcentaje de la base mínima) o `previo-al-alta-ignorado` (lectura `ignorar`, vale 0). |
| `baseNominal`           | Base del mes antes de actualizar; en una laguna, el porcentaje de integración por la base mínima de referencia.                                                  |
| `factor`                | Factor de actualización con el IPC (1 en los meses nominales y con `actualizarBases: false`; respeta el suelo de la lectura `actualizacionFactorMinimo`).        |
| `baseActualizada`       | `baseNominal × factor`.                                                                                                                                          |
| `porcentajeIntegracion` | Solo en las lagunas integradas.                                                                                                                                  |
| `usado`                 | Si el mes está entre las `nBases` de mayor importe (si no, se descarta). A igualdad de importe se prefiere el más próximo al hecho causante.                     |

Pruebas: `scripts/bases-periodo.test.ts` comprueba, en los ocho casos de jubilación de Sergio, que la ventana está completa y que la suma de las bases usadas coincide con la del motor y con `baseReguladora × divisor`; `src/engine/jubilacion/bases-periodo.test.ts` cubre lagunas integradas, descartadas, meses anteriores al alta y la opción de 25 años.

## Escenario económico y datos que faltan

El motor nunca inventa un dato de `/data`. Donde `/data` termina (IPC en 2025, bases y pensiones en 2026, calendario legal en 2027 y 2037) aplica la regla legal con el `escenario` que se le dé, y lo anota en `avisos`:

- **IPC**: desde la Fase 2-D, el índice mensual del INE de `data/parametros/ipc-indice-mensual.json` (1992-01 a 2026-10; lectura `mensual-ine`, por defecto). Después del último mes publicado, la tasa anual del escenario repartida en tasas mensuales iguales; antes de 1992-01, interpolación de las medias anuales con aviso. La media anual de `/data` (2002-2025, `ipc-indice-medio-anual`) sigue para la conversión a euros constantes y para las alternativas `interpolada` (interpolación en logaritmos entre medias anuales situadas a mitad de año) y `escalon-anual`. Detalle y decisiones: `docs/MOTOR.md` y `docs/DECISIONES.md`.
- **Base máxima** (DT 38.ª): +revalorización +1,2 puntos hasta 2050; después, solo la revalorización.
- **Pensión máxima** (DT 39.ª): +revalorización +0,115 puntos hasta 2050; tabla de la DT 39.ª.4 de 2051 a 2065 (lectura abierta); después, solo la revalorización.
- **Base mínima**: con el IPC del escenario más allá de 2026. `/data` tiene la base mínima de 2020 (dato publicado) y de 2021 (deducida: 1 de enero a 31 de agosto; el fichero guarda un valor por año, así que septiembre-diciembre de 2021 usan ese mismo valor). Si una laguna cae en un año intermedio sin dato (hoy no hay ninguno), el motor falla salvo `huecoBaseMinima: 'anterior'`.
- **Mínimas, límite de ingresos y complemento de brecha**: con la revalorización del escenario más allá de 2026.
- **Calendario legal** («a partir de 2027», «a partir de 2037», «desde 2044 sin opción de 25 años»): se extiende el último valor.

## Lecturas abiertas (opciones explícitas)

`LECTURAS_POR_DEFECTO` coincide con lo que ya reflejan los ficheros de `/data`. Cada una tiene un test que demuestra que cambiarla modifica el resultado en el sentido esperado (`lecturas-abiertas.test.ts`) y una fila en `docs/INFORME_VERIFICACION.md` con el efecto sobre un caso típico.

| Opción                            | Por defecto            | Alternativa                    | Origen                                                        |
| --------------------------------- | ---------------------- | ------------------------------ | ------------------------------------------------------------- |
| `baseMaxima`                      | `compuesto`            | `sobre-cifra-inicial`          | (a) DT 38.ª, «acumulativos»                                   |
| `pensionMaxima`                   | `compuesto`            | `incremento-creciente`         | (a) DT 39.ª, «acumulativos»                                   |
| `referenciaBaseMinimaLagunas`     | `mes-de-la-laguna`     | `hecho-causante`               | (b) art. 209.1.b desde 2026                                   |
| `opcion25EnUltimoDia2040`         | `incluida`             | `excluida`                     | (c) DT 4.ª.7                                                  |
| `lagunasAnterioresAlPrimerAlta`   | `integrar`             | `ignorar`                      | (d) lagunas de la ventana previas a la primera alta           |
| `interpolacionIPC`                | `mensual-ine`          | `interpolada`, `escalon-anual` | (d) actualización de bases con el IPC mensual                 |
| `actualizacionFactorMinimo`       | `sin-suelo`            | `suelo-1`                      | (d) suelo del factor de actualización                         |
| `fraccionDemora`                  | `desde-segundo-anio`   | `desde-primer-anio`            | (d) «a partir del segundo año completo»                       |
| `maximaDesde2051`                 | `incremento-acumulado` | `incremento-anual-literal`     | (d) tabla de la DT 39.ª.4                                     |
| `salvaguardaDT34`                 | `B`                    | `A`                            | (a) DT 34.ª.1, salvaguarda en la voluntaria topada            |
| `cuadrosVoluntariaEnInvoluntaria` | `mas-favorable`        | `solo-art-207`                 | (a) DT 34.ª.2, cuadros en la involuntaria                     |
| `mesesExentosPorcentaje`          | `no-cuentan`           | `cotizados`                    | (g) arts. 322 y 320.2, autónomos: porcentaje y periodo mínimo |
| `mesesExentosDemora`              | `cotizados`            | `no-cuentan`                   | (g) arts. 210.2 y 311, autónomos: complemento por demora      |
| `lagunasCeseSinTablaGeneral`      | `minima-del-regimen`   | `sin-integrar`                 | (h) art. 322, autónomos                                       |

## Autónomos (Fase RS4)

Con `opciones.regimen = 'autonomos'` (por defecto, `general`, que no cambia) el art. 318.d TRLGSS remite a las mismas reglas de edad, carencia, ventana, divisor, porcentaje, anticipada voluntaria y demora. Las diferencias, con sus datos en `data/parametros/reta-*.json` (ETL `scripts/etl/reta_reglas.py`, textos en `data-raw/boe-rs4/`):

| Regla                                        | Régimen General                               | Autónomos                                                                                                                                       |
| -------------------------------------------- | --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Bases                                        | Tope de la máxima; bajo la mínima no se tocan | Entre la mínima y la máxima del régimen de cada mes                                                                                             |
| Meses sin cotizar                            | Base mínima al 100 % y al 50 % (art. 209.1.b) | Base cero (el art. 318.d excluye el art. 209.1.b)                                                                                               |
| Tras un cese de actividad                    | No existe                                     | Seis meses con la base mínima de la tabla general (art. 322, párrafo 2.º, desde 2026)                                                           |
| Integración reforzada (DT 41.ª)              | Trabajadoras por cuenta ajena                 | No se aplica                                                                                                                                    |
| Desde la edad ordinaria, en alta             | Base escrita                                  | Exentos (art. 311): promedio del año natural anterior más la variación media del IPC, con el suelo del tramo 1 de la tabla general (art. 320.2) |
| Esos meses en el porcentaje y en los 15 años | Cuentan (art. 152.4)                          | No cuentan (arts. 322 y 320.2; lectura `mesesExentosPorcentaje`, Fase RA6)                                                                      |
| Esos meses en la demora                      | Cuentan (art. 152.4)                          | Cuentan, con aviso (lectura `mesesExentosDemora`, Fase RA6). Con `no-cuentan` queda la pensión ordinaria, sin complemento                       |
| Dos años dentro de los últimos 15            | Desde el hecho causante (art. 205.1.b)        | Si se jubila en alta y exento, desde que cesó la obligación de cotizar (art. 205.1.b, párrafo 2.º; `mesFinObligacion`, Fase RA6)                |
| Anticipada involuntaria                      | Art. 207                                      | No existe (el art. 318.d no remite al art. 207)                                                                                                 |
| Parcial, activa y flexible                   | Se calculan                                   | `NoImplementada`                                                                                                                                |

`opciones.finesCeseActividad` recibe el último mes de cada prestación por cese de actividad (`AAAA-MM`). Hechos causantes anteriores a 2022: `NoImplementada`.

## Salvaguarda de la DT 34.ª.1 (lectura `salvaguardaDT34`)

Añadida en la Revisión 3 del motor (respuesta A-41 de la revisión actuarial del 16-11-2026). Solo actúa en la jubilación anticipada voluntaria (con los coeficientes del art. 208.2) cuando la pensión calculada supera el límite del art. 57, con hecho causante de 2024 a 2033 (los años del cuadro de la DT 34.ª.2).

- **Texto de la norma** (`data-raw/boe/trlgss-2015-versiones.txt`, DT 34.ª.1): la aplicación sobre el límite solo rige «en la medida en que la evolución de la pensión máxima del sistema absorba completamente el efecto del aumento de coeficientes respecto a los vigentes en 2021 para aquellos trabajadores con base reguladora superior a la pensión máxima, de manera que la pensión reconocida no resulte en ningún caso inferior a la que habría correspondido con la aplicación de las normas vigentes en 2021».
- **Dos lecturas**: en las dos, la pensión es la mayor de dos: (1) la del cuadro de la DT 34.ª.2 sobre la pensión máxima del año; (2) la que habría correspondido con las normas de 2021, que es la menor de: la pensión sin tope con el coeficiente del art. 208.2 de entonces (2 %, 1,875 %, 1,75 % o 1,625 % por trimestre según el periodo cotizado) y la pensión máxima reducida un 0,50 % por trimestre o fracción (art. 210.3, párrafo 2.º, de entonces). Los coeficientes y el 0,50 % de 2021 y el año de esas normas están en `data/parametros/jubilacion-anticipada-reglas.json` (`salvaguarda-dt34-*`), con su cita.
- **Lectura B (por defecto desde la fase RA5, provisional)**: la segunda cantidad usa la pensión máxima de 2021. Con los datos de hoy el suelo no actúa en ninguno de los 960 coeficientes; actuaría si la pensión máxima no creciera lo suficiente.
- **Lectura A**: la segunda cantidad usa la pensión máxima del año actualizada solo con el art. 58.2 (`pensionMaximaSoloIPC`, sin el incremento adicional de la DT 39.ª).
- **Por qué B por defecto**: con A el suelo gana en los 960 coeficientes de 2024 a 2033 (con un IPC del 0, 1, 2, 3 y 5 %), de modo que los cuadros de la DT 34.ª.2 no se aplicarían nunca (`src/engine/jubilacion/salvaguarda-dt34.test.ts`). Con B rigen los cuadros y la frase «en ningún caso inferior» queda como garantía. Confianza media (respuesta actuarial del 22-12-2026).
- **Fuera de alcance**: hechos causantes de 2022 y 2023 (rige la redacción original del art. 210.3; `NoImplementada`) y desde 2034 (la DT 34.ª ya no rige).

## Cuadros de la DT 34.ª.2 en la involuntaria (lectura `cuadrosVoluntariaEnInvoluntaria`)

Añadida en la fase RA7. La ley solo prevé los cuadros para la voluntaria; el criterio de gestión 4/2024 del INSS (punto 3, en `data-raw/ra7/`) los aplica también a la involuntaria si dan más pensión.

- **Condiciones**: Régimen General, modalidad `anticipada-involuntaria`, pensión sin reducir mayor que la máxima, 420 meses cotizados, de 1 a 24 meses de anticipación y hecho causante de 2024 a 2033. Los dos umbrales están en `data/parametros/jubilacion-anticipada-reglas.json` (`involuntaria-cuadros-voluntaria-*`).
- **Resultado**: el mayor de (a) `pensión × (1 − coeficiente del art. 207.2)`, con el tope del art. 210.4, y (b) `pensión máxima × (1 − coeficiente del cuadro)`. Con empate rige (a).
- **Pasos**: solo si gana (b) aparecen `involuntaria-regla-ley` (la cantidad de (a)), `coeficiente-sobre-limite` y `cuadros-voluntaria-en-involuntaria`. Si gana (a), el desglose es el de siempre.
- **Efecto**: los cuadros son más bajos que el art. 207.2 en 730 de los 960 coeficientes y en ninguno de 2033. Solo cambia el importe si la pensión supera la máxima por poco (`docs/ESTADO_FASE_RA7.md`).
- **Fuera**: autónomos (no tienen esta modalidad) y voluntaria cobrando el subsidio por desempleo (art. 208.3).

## Decisiones de modelado

Recogidas en `docs/DECISIONES.md`. Las principales: los meses cotizados se cuentan completos y con cotización efectiva; en las anticipadas la edad legal es la que correspondería «de haber seguido cotizando» (proyección hasta los 65) con el calendario del año del hecho causante; la integración reforzada de la DT 41.ª se aplica a la regla general y no a la opción de 25 años; las mínimas de 2027 en adelante solo se revalorizan.

## Limitaciones

Véase `MOTOR_INVENTARIO.md` («Reglas no implementadas») y `LIMITACIONES` en `errores.ts`. Rango de fechas: hecho causante desde 2013 (ordinaria) y desde 2022 (anticipadas, demora y parcial). Datos pendientes: `docs/PENDIENTE_DATOS.md`.

## Pruebas

| Prueba                                        | Qué comprueba                                                                                                                                                                                                                                                                                                                                                    |
| --------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/engine/jubilacion/*.test.ts` (121 tests) | Funciones por separado y casos límite: carencia justo cumplida e incumplida, periodo previo, edad según carrera, transición entre años y mismo día del cambio de normativa, pensión topada y mínima, lagunas al inicio, en medio y al final, DT 41.ª, actualización con el IPC, anticipadas, demora, parcial, brecha de género, revalorización, euros constantes |
| `casos-oro-motor.test.ts`                     | Seis casos de oro con cuentas a mano (`CASOS_ORO_MOTOR.md`)                                                                                                                                                                                                                                                                                                      |
| `lecturas-abiertas.test.ts`                   | Las lecturas abiertas                                                                                                                                                                                                                                                                                                                                            |
| `scripts/contraste-m5.test.ts`                | 51 casos de M5 v2 con diferencia ≤ 1e-6 (`CONTRASTE_M5.md`)                                                                                                                                                                                                                                                                                                      |
| `scripts/verificacion-motor.test.ts`          | 30 combinaciones año 2026-2050 × perfil: sin NaN, entre mínimo y máximo, monótona en años cotizados y en la base (`npx tsx scripts/verificacion-motor.ts [--completa]`)                                                                                                                                                                                          |
| `scripts/casos-sergio.test.ts`                | Casos de Sergio: `it.todo` mientras no exista `data-raw/casos-oro/casos-sergio.md`                                                                                                                                                                                                                                                                               |
| `scripts/coherencia-datos.test.ts`            | Los nuevos ficheros de `/data` cumplen las reglas generales de series                                                                                                                                                                                                                                                                                            |

## Ajustes actuariales 4 (2026-11-20)

- **Opción de la DT 4.ª.7**: `opcion25.ts` resume desde `/data` el periodo y el divisor de la opción, los años de transición (2041 a 2043), el último año con opción y el primero sin ella (2044). La opción usa un periodo más corto o igual que el de la regla general en todos los años con opción y computa todas las bases de la ventana (test `opcion25.test.ts`, de 2040 a 2044). No es un «periodo más largo».
- **Salvaguarda de la DT 34.ª**: el paso `salvaguarda-dt34` solo aparece si el suelo actúa. `salvaguarda-dt34.ts`, que calculaba las dos lecturas a la vez para la interfaz, se retiró en la fase RA5.
- **Opción mixta de la demora**: el paso `demora-mixta` rotula como lectura propia que la pensión inicial anual del pago único incluye el porcentaje adicional de la parte mixta, limitada a la máxima (el art. 2.1.b del RD 371/2023 solo dice que, si la pensión supera la máxima, se toma la máxima). El cálculo no cambia.
- **IPC de 2001**: se mantiene el enlace con las variaciones anuales de 2002 (IPC290750); la serie de base 1992 (IPC2401) no reproduce las variaciones de los informes del autocálculo (`scripts/ipc-2001-informes.test.ts`).
