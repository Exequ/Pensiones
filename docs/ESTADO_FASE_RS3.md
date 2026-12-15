# Estado de la fase RS3: jubilación activa y flexible en «Tu pensión»

Rama `fase/rs3-activa-flexible` (desde `main` en `e29d0dc`). Decisiones en `docs/DECISIONES.md`, apartado «Fase RS3».

## Hallazgo normativo

La tarea cita el RD 1132/2002 para la jubilación flexible. Ese real decreto **está derogado** desde el 28-8-2026 por el **RD 416/2026**, de 27 de mayo (BOE-A-2026-11474), que lo sustituye en su totalidad. La web calcula con el RD 416/2026 (arts. 3 y 4) y con el art. 214 TRLGSS vigente (redacción del RDL 11/2024, en vigor desde el 1-4-2025). Textos, URL, fecha y SHA-256 en `data-raw/boe-rs3/LEEME-rs3.txt`.

## Qué se ha hecho

| Motor (`motor.jubilacion`)                          | Interfaz antes | Interfaz ahora                                                                    |
| --------------------------------------------------- | -------------- | --------------------------------------------------------------------------------- |
| `activa` (art. 214 TRLGSS)                          | No             | Sí: años de demora, meses en activa, cuenta propia con trabajador y requisitos    |
| `flexible` por cuenta ajena (arts. 3 y 4 RD 416/26) | No             | Sí: jornada, meses hasta el inicio, reducción en proporción inversa e incrementos |
| `flexible` por cuenta propia (art. 4.3)             | No             | Sí: 25 % de la pensión y requisito de no haber estado de alta como autónomo       |
| Fórmula estructurada de ambas                       | Solo texto     | Sí, con cifras desde `data/parametros` (también en «Cómo se calcula»)             |

- Motor: `compatibilidad.ts` (`calcularJubilacionCompatible`), 23 parámetros con cita literal en `jubilacion-compatibilidad-reglas.json`, una lectura pendiente (`jubilacion.baseActiva`) y limitaciones actualizadas. Resultados anteriores sin cambio.
- Comparador: `compararSinCurva` (la parcial, la activa y la flexible comparan solo dos puntos con la ordinaria).
- Interfaz: selector, formulario, requisitos que fallan con su norma, resultado y estado en la dirección (`mod=act` con `mea`, `aut`; `mod=flx` con `fcp`, `jor`, `fmi`, `fal`). Se quita el rótulo «Próximamente: jubilación parcial.», que ya no era cierto desde RS2.

## Casos de oro nuevos (`docs/CASOS_ORO_MOTOR.md`, 14 a 17)

| Caso | Situación                                                       | Resultado del motor (igual al cálculo a mano)            |
| ---- | --------------------------------------------------------------- | -------------------------------------------------------- |
| 14   | Activa, dos años de demora (55 %)                               | 1.272,86 € al mes (lectura alternativa: 1.178,57 €)      |
| 14   | Activa, 24 meses en activa (65 %); cuenta propia con trabajador | 1.504,29 €; 1.735,71 €                                   |
| 15   | Activa, el año de demora (45 %)                                 | 1.002,85 €; con 11 meses no cumple                       |
| 16   | Flexible por cuenta ajena, jornada del 50 %                     | 1.071,42 € (con inicio a los 6 meses, +15 %: 1.392,84 €) |
| 17   | Flexible por cuenta propia (25 %); vigencia                     | 535,71 €; antes del 28-8-2026, no se calcula             |

**Los casos 1 a 13 no cambian** (la suite del motor sigue en verde sin tocar ninguna cifra esperada).

## Lectura pendiente

`jubilacion.baseActiva` (pendiente, por defecto `con-complemento-demora`): el art. 214.2 aplica la escala al «importe resultante en el reconocimiento inicial en los términos establecidos en el artículo 210» y no dice si el porcentaje adicional del complemento por demora forma parte de ese importe. Efecto con dos años de demora: −7,41 % con la alternativa (`docs/INFORME_VERIFICACION.md`, fila «(f)»). La flexible no abre ninguna lectura: «en proporción inversa a la reducción de jornada» y los incrementos del 25 % y el 15 % son texto literal.

## Pruebas

- Unidad: `casos-oro-motor.test.ts` (14 a 17), `comparar-modalidad.test.ts`, `src/modules/tu-pension/modalidades-rs3.test.ts`, `scripts/formulas-datos.test.ts`, `r6.test.tsx` y las de lecturas y configuración.
- Playwright: `e2e/tu-pension-rs3.spec.ts` (activa y flexible, requisitos que fallan, estado en la dirección, axe y desbordes a 1360 y 390 px).
- Una prueba falla también en `main` con el historial superficial del clon local (`scripts/registro-cambios.test.ts`); con `git fetch --unshallow origin main` pasa.

## Afirmaciones

`docs/afirmaciones-web/37-tu-pension-rs3.json`: ocho afirmaciones verificadas contra el texto descargado (art. 214.1, 214.2 y 214.3 TRLGSS; arts. 3 y 4, disposiciones transitoria, derogatoria y final cuarta del RD 416/2026). `docs/claims-web.json` regenerado.

## Fuera de la fase

Evolución posterior de la compatibilidad (revalorización, cambios de jornada, cese y recálculo del art. 7.4), jubilación flexible tras una anticipada, redacciones anteriores del art. 214 y del RD 1132/2002, contrato del trabajador del autónomo y exclusión del sector público (`docs/PENDIENTE_DATOS.md`).
