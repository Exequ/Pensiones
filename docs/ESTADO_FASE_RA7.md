# Estado de la fase RA7: cuadros de la DT 34.ª en la anticipada involuntaria

Rama `fase/ra7-dt34-involuntaria` (desde `main` en `6e51ec2`). Encargo: `docs/consulta-actuarial/RESPUESTA_2026-12-22_DT34_INVOLUNTARIA.md`. Decisiones en `docs/DECISIONES.md`, apartado «Fase RA7».

## Qué se ha hecho

- **Motor**: en la anticipada involuntaria del Régimen General con la pensión por encima de la máxima, 35 años cotizados, de 1 a 24 meses de anticipación y hecho causante de 2024 a 2033, el importe es el mayor de (a) la pensión con el coeficiente del art. 207.2 y el tope del art. 210.4, y (b) la pensión máxima con el coeficiente del cuadro de la DT 34.ª.2.
- **Lectura** `jubilacion.cuadrosVoluntariaEnInvoluntaria`, provisional y con aviso. Alternativa: solo la regla de la ley.
- **Aviso** junto al resultado cuando gana (b). El desglose enseña las dos pensiones.
- **Datos**: los 35 años y los 24 meses salen del criterio de gestión 4/2024 del INSS (`data-raw/ra7/`, con URL, fecha y SHA-256).
- **Pruebas**: caso de oro 23 (`docs/CASOS_ORO_MOTOR.md`) y `src/modules/tu-pension/cuadros-involuntaria.test.tsx`.

## Comprobación

Las ocho cifras del encargo salen al céntimo. Las de la regla actual son las de una pensión igual a la máxima (o un céntimo mayor); con una pensión más alta, la regla actual da más.

## Qué importes cambian

Con menos de 38 años y 6 meses cotizados y jubilación en 2026. La mayor subida es la de quien apenas supera la máxima; se reduce al crecer la pensión y llega a cero donde gana la regla de la ley.

| Meses | Regla de la ley | Con los cuadros | Mayor subida | Cambia si la pensión sin reducir está entre |
| ----: | --------------: | --------------: | -----------: | ------------------------------------------- |
|     3 |      3.296,44 € |      3.312,23 € |      15,79 € | 3.359,60 € y 3.375,69 €                     |
|     6 |      3.233,61 € |      3.295,77 € |      62,15 € | 3.359,60 € y 3.424,17 €                     |
|    12 |      3.174,82 € |      3.257,13 € |      82,31 € | 3.359,60 € y 3.446,70 €                     |
|    18 |      3.063,96 € |      3.200,35 € |     136,40 € | 3.359,60 € y 3.509,16 €                     |
|    22 |      2.897,66 € |      3.117,71 € |     220,05 € | 3.359,60 € y 3.614,73 €                     |
|    24 |      2.855,66 € |      3.053,88 € |     198,22 € | 3.359,60 € y 3.592,80 €                     |

En la calculadora, con 36 años y 8 meses cotizados, jubilación en julio de 2026 y 3.300 € de base todos los meses: 3.281,50 € pasan a 3.295,77 € (6 meses), 3.221,83 € a 3.257,13 € (12 meses) y 2.897,95 € a 3.053,88 € (24 meses).

No cambia nada en estos casos:

- **Bases en el tope toda la carrera**: la pensión de 2026 llega a 3.782 € y gana la regla de la ley.
- **Pensión por debajo de la máxima**, menos de 35 años cotizados o más de 24 meses de anticipación.
- **Uno y dos meses de anticipación en 2026**, y **todo 2033**: el cuadro no es más bajo que el del art. 207.2. En los diez años, los cuadros mejoran 730 de los 960 coeficientes.
- Las demás modalidades, los autónomos, la incapacidad, la supervivencia y los modelos M1 a M7.

Junto al límite hay un salto: con 24 meses de anticipación en 2026, una pensión de 3.353,41 € queda en 2.850,40 € y una un céntimo mayor que la máxima, en 3.053,88 €. Lo mismo ocurre en la voluntaria: los cuadros solo rigen por encima de la máxima.

## Abierto

- Resolución de la Secretaría de Estado de 24-3-2026: no está publicada en los sitios oficiales consultados. No se cita en la web.
- Aplicación a quien se jubila voluntariamente cobrando el subsidio por desempleo (art. 208.3).

Detalle en `docs/PENDIENTE_DATOS.md`, apartado «Fase RA7».
