# Estado de la fase MT2: revalorización consolidada y tarjetas 8, 11 y 13 (23-12-2026)

Rama `fase/mt2-actuarial`, un PR. Decisiones en `docs/DECISIONES.md` («Fase MT2»); texto del revisor en `docs/consulta-actuarial/RESPUESTA_2026-12-23.md`.

## Hecho

- **Motor.** Serie `parametros/revalorizacion-consolidada` y su uso en supervivencia (`causante.ts`). «Reformas» y «Cómo se calcula» distinguen la subida inicial de la que queda en la pensión.
- **Tarjeta 11** (`TarjetaIpc.tsx`): serie consolidada, año de partida, pensiones de hasta 1.000 euros en 2013 y desviaciones de 2018 y 2021.
- **Tarjeta 8** (`TarjetaMayores.tsx`, `CuerpoEscalas.tsx`): renta mediana, umbrales, gastos de vivienda, alquiler imputado, escalas de equivalencia, medidas de Eurostat y de la OCDE y vivienda sin quienes viven con sus padres.
- **Tarjeta 13** (`TarjetaSolvencia.tsx`, `CuerpoSolvencia.tsx`): cuatro años, descuento, sensibilidad a la revalorización y afiliados por pensionista.
- Ninguna tarjeta queda pendiente de revisión.
- Datos: `scripts/etl/mt2_actuarial.py` y `scripts/etl/r11_garvey.py`, a partir de `data-raw/mt2/`. `scripts/mt2-actuarial.test.ts` comprueba que se reproducen byte a byte.

## Cambios en la calculadora

Solo la viudedad, la orfandad y el favor de familiares de quien fallece siendo ya pensionista. La base reguladora sube un 3,06 % si su pensión es de 2017 o anterior y un 1,59 % si es de 2018, 2019 o 2020. No cambia desde 2021. Los casos de oro y los enlaces ya compartidos dan lo mismo.

## Para actualizar

- Cada año: añadir la revalorización a `revalorizacion-general` y volver a ejecutar `mt2_actuarial.py`; si hay una desviación compensada, añadirla a `CONSOLIDADAS`.
- Eurostat e INE: descargar de nuevo los ficheros de `data-raw/mt2/LEEME.txt`; los microdatos de la ECV se resumen con el modo `extraer`.

## Pendiente

- Texto completo de Garvey et al. (2023) y la subida del 2 % de 2013 en el motor (`docs/PENDIENTE_DATOS.md`, «Fase MT2»).
