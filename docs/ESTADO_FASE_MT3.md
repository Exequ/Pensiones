# Estado de la fase MT3: tarjeta 13 con el artículo de 2023 (23-12-2026)

Rama `fase/mt3-garvey`, un PR. Decisiones en `docs/DECISIONES.md` («Fase MT3»).

## Hecho

- Artículo de Garvey et al. (2023) leído entero y contrastado con la tarjeta 13. Ninguna cifra cambia.
- `data/sistema/garvey-balance-actuarial.json`: el artículo es la fuente de las cifras de los cuatro años, del descuento y del crecimiento; el documento de 2021, solo del criterio de solvencia y de la sensibilidad a la revalorización.
- Tarjeta: la respuesta cita el artículo con su año y el cuerpo dice qué no figura en él.

## Para actualizar

- `python3 -I scripts/etl/r11_garvey.py` rehace los datos; con `comprobar` y el PDF, comprueba lo transcrito. El PDF no está en el repositorio (`data-raw/mt3/LEEME.txt`).

## Pendiente

- Nada.
