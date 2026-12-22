# Estado de la fase RS4: autónomos en «Calcula tu pensión»

Rama `fase/rs4-autonomos` (desde `main` en `6758aa3`). Decisiones en `docs/DECISIONES.md`, apartado «Fase RS4».

## Qué se ha hecho

- **Interfaz**: selector «Régimen» (Régimen General, por defecto, o Autónomos). Con Autónomos: ordinaria, anticipada voluntaria y demorada; bases mínima y máxima del régimen en cada mes; fin de una prestación por cese de actividad (opcional). El enlace lleva `reg=a` y `fca=AAAA-MM`.
- **Motor**: `src/engine/jubilacion/autonomos.ts` y las reglas en `data/parametros/reta-*.json`, leídas del BOE (`data-raw/boe-rs4/LEEME-rs4.txt`, con URL, fecha y SHA-256).
- **Régimen General**: sin cambios de resultado, de enlace ni de casos de oro (1 a 17).

## Reglas propias aplicadas (TRLGSS, texto consolidado)

| Regla                                                                                   | Norma                     |
| --------------------------------------------------------------------------------------- | ------------------------- |
| Los meses sin cotizar no se integran: entran con base cero                              | art. 318.d                |
| Salvo los seis siguientes al cese de actividad: base mínima de la tabla general         | art. 322, párrafo segundo |
| No hay anticipada por causa no imputable (no se remite al art. 207)                     | art. 318.d                |
| Sin cuota por contingencias comunes desde la edad ordinaria; base de esos meses por IPC | arts. 311 y 320.2         |
| Base mínima y máxima de cada año, 2000 a 2026                                           | normas de cotización      |

## Casos de oro nuevos (`docs/CASOS_ORO_MOTOR.md`, 18 a 22)

| Caso | Situación                                                | Resultado del motor (igual al cálculo a mano) |
| ---- | -------------------------------------------------------- | --------------------------------------------- |
| 18   | Ocho meses sin cotizar                                   | 1.260,18 € al mes                             |
| 19   | Bases fuera de los límites de cada mes                   | Base reguladora de 1.608,67 €                 |
| 20   | Anticipada voluntaria, 12 meses                          | 1.628,59 €                                    |
| 21   | Demora de dos años con meses exentos                     | 1.039,90 €                                    |
| 22   | Meses sin cotizar tras un cese de actividad (2024; 2014) | 1.272,12 €; 1.270,84 €                        |

## Lecturas provisionales, para revisión actuarial

| Lectura                                 | Se aplica                                                                                       | Alternativa                       | Diferencia                                                |
| --------------------------------------- | ----------------------------------------------------------------------------------------------- | --------------------------------- | --------------------------------------------------------- |
| `jubilacion.mesesExentosAutonomos`      | Los meses exentos desde la edad ordinaria cuentan como cotizados para el porcentaje y la demora | Solo entran en la base reguladora | Caso 21: 1.039,90 € → 962,87 € (−77,03 € por paga)        |
| `jubilacion.lagunasCeseSinTablaGeneral` | Cese anterior a 2023, sin tabla general: los seis meses entran con la base mínima del régimen   | Entran con base cero              | Caso 22, cese en 2014: 1.270,84 € → 1.255,92 € (−14,91 €) |

La primera se apoya en que el art. 152.4 dice expresamente que esos periodos cuentan en el Régimen General y el art. 311 no lo dice para los autónomos.

## Pruebas

- Unidad: casos 18 a 22 en `casos-oro-motor.test.ts`, `src/modules/tu-pension/autonomos-rs4.test.ts` y las de lecturas, datos y configuración.
- Playwright: `e2e/tu-pension-rs4.spec.ts` (selector, resultado, cese de actividad, enlace, axe y desbordes a 1360 y 390 px).

## Afirmaciones

`docs/afirmaciones-web/42-tu-pension-rs4.json`; `docs/claims-web.json`, `docs/claims.json` y `docs/FUENTES.md` regenerados.

## Fuera de la fase

Carreras en dos regímenes, incapacidad, supervivencia y proyecciones de autónomos; jubilación activa, flexible y parcial; jubilaciones anteriores a 2022; bases mínimas de colectivos concretos (`docs/PENDIENTE_DATOS.md`).
