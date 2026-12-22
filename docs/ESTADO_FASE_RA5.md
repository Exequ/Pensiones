# Estado de la fase RA5: lecturas del cálculo

Rama `fase/ra5-lecturas` (desde `main` en `6b44130`). Aplica los puntos 1, 2 y 7 de `docs/consulta-actuarial/RESPUESTA_2026-12-22.md`. Decisiones en `docs/DECISIONES.md`, apartado «Fase RA5».

## Qué cambia

| Punto                                              | Antes                                        | Ahora                                                          |
| -------------------------------------------------- | -------------------------------------------- | -------------------------------------------------------------- |
| Suelo de la DT 34.ª                                | pensión máxima actualizada (A), pendiente    | pensión máxima de 2021 (B), provisional, con aviso             |
| Pensión máxima en la jubilación parcial            | antes de reducir, pendiente                  | igual, provisional, con aviso                                  |
| Pensión mínima en la jubilación parcial            | según la edad, pendiente                     | la de mayores de 65 años, decidida, sin aviso                  |
| Base de la jubilación activa                       | con la demora, pendiente                     | igual, provisional, sin aviso                                  |
| Lagunas anteriores al primer alta                  | integrar, provisional                        | igual, con aviso                                               |
| Familiares, accidente no laboral                   | exigir quinientos días                       | exenta con el causante en alta o asimilada (art. 165.4 TRLGSS) |
| Incapacidad y supervivencia sin periodo suficiente | sin aviso                                    | aviso de las pagas extraordinarias                             |
| No contributiva con tercera persona                | art. 363.1.d                                 | art. 363.2                                                     |
| SMI de 2004                                        | 460,50 €/mes y 15,35 €/día (primer semestre) | 490,80 €/mes y 16,36 €/día, con nota del primer semestre       |
| IPREM de 2004                                      | con la nota de que rige desde el 1 de julio  | sin cambios (la nota ya estaba, de RC4)                        |

Lecturas: 34 en total, 19 decididas, 15 provisionales y 0 pendientes.

## Comprobación de la DT 34.ª

Con la lectura A el suelo gana en los 960 coeficientes de 2024 a 2033 (IPC del 0, 1, 2, 3 y 5 %): los cuadros no se aplicarían nunca. Con B no gana en ninguno. En 2026, con 24 meses de anticipación y menos de 38 años y 6 meses cotizados: B da 3.053,88 € al mes y A, 3.217,98 €. Prueba: `src/engine/jubilacion/salvaguarda-dt34.test.ts`.

## Efecto en los autónomos (RS4)

Calculado con el motor para jubilaciones en enero de 2026, 42 años cotizados y bases topadas o de 2.000 €.

| Cambio                            | Efecto en los autónomos                                                                                                                                                                  |
| --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| DT 34.ª                           | Sí, en la anticipada voluntaria por encima de la máxima: con 24 meses, 3.094,19 € en lugar de 3.176,65 €; con 12 meses, 3.262,17 € en lugar de 3.285,03 €. Con bases de 2.000 €, ninguno |
| Parcial y activa                  | Ninguno: la web no las calcula para autónomos                                                                                                                                            |
| Lagunas anteriores al primer alta | Ninguno: sus lagunas no se integran (art. 318.d TRLGSS), y el aviso no aparece                                                                                                           |
| Incapacidad y supervivencia       | Ninguno: fuera del alcance de RS4                                                                                                                                                        |
| No contributivas                  | Ninguno: no dependen del régimen                                                                                                                                                         |
| SMI de 2004                       | Ninguno: los autónomos usan sus bases mínimas propias (`reta-base-minima`)                                                                                                               |

Los casos de oro 18 a 22 no cambian.

## Abierto

- Criterio oficial sobre el suelo de la DT 34.ª y sobre su aplicación a la anticipada por causa no imputable.
- Días por año de las pagas extraordinarias y sentencias que los reconocen (descarga con error 403).
- Cantidad anual por el exceso sobre la máxima en la jubilación activa.

Detalle en `docs/PENDIENTE_DATOS.md`, apartado «Fase RA5».
