# Estado de la fase RS2: jubilación parcial y demora con pago único en «Tu pensión»

Rama `fase/rs2-parcial-demora` (desde `main` en `391fb40`). Decisiones en `docs/DECISIONES.md`, apartado «Fase RS2».

## Qué se ha hecho

| Motor (`motor.jubilacion`)                              | Interfaz antes | Interfaz ahora                                                                        |
| ------------------------------------------------------- | -------------- | ------------------------------------------------------------------------------------- |
| `parcial` sin relevo (art. 215.1)                       | No             | Sí: reducción de jornada, pensión parcial y comparación con la ordinaria              |
| `parcial` con relevo (art. 215.2)                       | No             | Sí: antigüedad, discapacidad, adelanto, margen del primer año y requisitos que fallan |
| `demorada` con porcentaje adicional                     | Sí             | Sí (sin cambios)                                                                      |
| `demorada` con tanto alzado (art. 210.2.b)              | No             | Sí, con el pago único                                                                 |
| `demorada` combinada (art. 210.2.c, RD 371/2023 art. 3) | No             | Sí, con el pago único y la lectura rotulada                                           |

- Motor: reducción del primer año (tres parámetros nuevos), pasos `parcial-pension-jornada-completa` y `parcial-anticipacion`, dos lecturas pendientes (`maximaEnParcial`, `minimaParcial`), dos limitaciones nuevas. Resultados anteriores sin cambio.
- Comparador (`src/engine/comparar-modalidad.ts`): `compararParcial` y `compararOpcionesDemora`; `compararModalidad` no cambia.
- Interfaz: selector, formulario, tabla de las tres formas de la demora, requisitos que fallan con su norma, lecturas de la parcial en su desplegable y estado en la dirección (`dop`, `red`, `rel`, `ant`, `dis`).

## Casos de oro nuevos (`docs/CASOS_ORO_MOTOR.md`, 8 a 13)

| Caso | Situación                                            | Resultado del motor (igual al cálculo a mano)                |
| ---- | ---------------------------------------------------- | ------------------------------------------------------------ |
| 8    | Parcial sin relevo, 50 % (75 %)                      | 1.071,42 € al mes (1.607,13 €)                               |
| 9    | Parcial con relevo, 24 meses de adelanto, 50 %       | 975,42 € al mes (a jornada completa, 1.950,84 €)             |
| 10   | Parcial con relevo, 36 meses de adelanto, primer año | 30 % da 585,25 €; el 50 % no cumple el margen del 20 al 33 % |
| 11   | Tanto alzado de 880 euros con semestre               | Pago único 26.308,14 €; pensión 2.142,86 € al mes            |
| 12   | Combinada, tramo de dos años                         | Pensión 2.228,57 € al mes; pago único 9.796,72 €             |
| 13   | Combinada, tramo de nueve años o más                 | Pensión 1.951,70 € al mes; pago único 45.199,42 €            |

## Pruebas

- Unidad: `casos-oro-motor.test.ts`, `modalidades.test.ts` (motor), `comparar-modalidad.test.ts`, `src/modules/tu-pension/modalidades-rs2.test.ts`, `Modalidades.test.tsx`, `presentador.test.ts` y las de lecturas y configuración.
- Playwright: `e2e/tu-pension-rs2.spec.ts` (parcial sin y con relevo, requisitos que fallan, tres formas de la demora, estado en la dirección, axe y desbordes a 1360, 768, 390 y 360 px).
- Una prueba falla también en `main` por el historial superficial del clon local, no por esta fase: `scripts/registro-cambios.test.ts` («la fecha de cada entrada coincide con la de la fusión»); en el CI, con el historial completo, pasa.

## Afirmaciones

`docs/afirmaciones-web/33-tu-pension-rs2.json`: siete afirmaciones verificadas contra el texto descargado (art. 215.1, 215.2 y su primer año, art. 12.1 del RD 1131/2002, tanto alzado, combinada y elección única del art. 210.2). `docs/claims-web.json` regenerado.

## Fuera de la fase

Régimen transitorio de la industria manufacturera, verificación del contrato de relevo, jubilación flexible y activa, incapacidad y familiares (`docs/PENDIENTE_DATOS.md`).
