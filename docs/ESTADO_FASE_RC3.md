# Estado de la fase RC3: revalorización de 2012 (15-dic-2026)

Rama `fase/rc3-revalorizacion-2012`. Objetivo: incorporar a la serie de revalorización general el 1 % de 2012, que la fase RC2 localizó en el texto oficial del RDL 20/2011 (art. 5.1), y revisar todo lo que dependía de que faltase.

## Dato añadido

| Año  | Valor | Norma y artículo                       | Cita literal (`data-raw/boe/BOE-A-2011-20638.xml`)                                                                                                                                         |
| ---- | ----- | -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 2012 | 1 %   | Real Decreto-ley 20/2011, artículo 5.1 | «Las pensiones abonadas por el sistema de la Seguridad Social, en su modalidad contributiva, así como de Clases Pasivas del Estado, experimentarán en 2012 un incremento del 1 por ciento» |

La Ley 2/2012 (art. 42.Uno) lo mantiene; el RDL 28/2012 (art. 2.Uno) deja sin efecto para 2012 la actualización del apartado 1.2 del art. 48 de la LGSS de 1994. Con él, `revalorizacion-general` queda completa de 2000 a 2026. `fetchedAt` del dato: 2026-12-15 (descarga de la fase RC2).

## Cifras publicadas que cambian

Todas en la afirmación 11 de «Mitos y realidades» (revalorización e IPC), porque 2012 entra en la comparación con el IPC:

- **Resumen de la tarjeta**: «Desde 2011, el porcentaje general quedó por debajo de la variación media anual del IPC en **6 de los 14** años con las dos cifras (2011, 2013, 2017, 2018, 2021 y 2022) y por encima en 8» pasa a **7 de los 15** años (2011, **2012**, 2013, 2017, 2018, 2021 y 2022) y por encima en 8 (sin cambio). Motivo: en 2012 la revalorización (1 %) fue inferior al IPC medio anual (2,4 %).
- **Tabla año a año**: la fila de 2012, antes con rayas, pasa a revalorización 1,00 %, IPC medio 2,4 %, IPC de diciembre 2,9 %, diferencias −1,40 y −1,90 puntos. El gráfico de diferencias gana las dos barras de 2012. El desplegable de normas pasa de 26 a 27 datos.
- **Texto de la tarjeta**: deja de decir que la serie no tiene porcentaje general de 2012 y que no consta la norma; el único límite que declara es la paga por desviación de 2001 a 2010, por la que sigue sin publicarse un acumulado.

Ninguna otra cifra publicada cambia: «Reformas» (fichas por norma: 2013, 2019, 2025 y 2026), la cronología, «Cómo se calcula» y el simulador no mostraban ni usaban 2012.

## Motor

`revalorizacionPct(2012)` devuelve 1; antes lanzaba `DatoNoDisponible` si una pensión en curso se revalorizaba a través de 2012 (jubilación, incapacidad, pensión del causante en supervivencia). **Ningún caso de oro cambia**: ninguno revaloriza a través de 2012 (el motor de jubilación exige hecho causante desde 2013). Prueba nueva: `src/engine/jubilacion/revalorizacion-2012.test.ts`.

## Qué cambió

- Datos y ETL: `data/parametros/revalorizacion-general.json`, `scripts/etl/revalorizacion_pensiones.py`, `scripts/etl/mitos.py`, `data/mitos/afirmaciones-circulantes.json`.
- Interfaz: `src/modules/mitos-y-realidades/TarjetaIpc.tsx` (la frase de huecos solo sale si hay huecos).
- Pruebas: `scripts/coherencia-datos.test.ts` (2012 deja de ser hueco documentado), `scripts/verificacion-ajustes-3.test.ts`, `scripts/extraccion-pdf-5a4.test.ts`, `src/modules/mitos-y-realidades/mitos.test.tsx`.
- Afirmaciones: `docs/afirmaciones-web/39-revalorizacion-2012-rc3.json` (nueva), `15-mitos.json` (texto y datos de `web-mitos-ipc-sin-acumulado`); `docs/claims-web.json`, `docs/claims.json` y `docs/FUENTES.md` regenerados.
- Documentos: `PENDIENTE_DATOS.md` (cuatro filas), `DECISIONES.md`, `MOTOR_INVENTARIO.md`, `INVENTARIO_MITOS.md`.

## Descripción de M7

La rama `datos/m7b-descripcion` no existe en el remoto (comprobado el 15-12-2026, al empezar y antes de abrir el PR): no se incorpora nada. Existe `datos/m7-descripcion`, otra rama, que esta fase no toca.

## Siguientes pasos

1. Incorporar la paga por desviación de 2001 a 2010 (reales decretos de 2002 a 2010) para poder valorar un acumulado frente al IPC.
2. Añadir el RDL 20/2011 a la cronología de «Reformas» con sus cambios y la cita de entrada en vigor.
