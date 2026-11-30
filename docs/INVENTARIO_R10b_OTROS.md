# Inventario de la fase R10b «Otros sistemas» ampliado

Rama `fase/r10b-otros-sistemas`, desde `main` con el PR de datos [Exequ/Pensiones#60](https://github.com/Exequ/Pensiones/pull/60) fusionado. Página `src/modules/otros-sistemas`; datos nuevos en `data/internacional/`; ETL en `scripts/etl/r10b.py` y `scripts/etl/r10b_comun.py`.

## Qué se hizo

| Paso del encargo           | Estado  | Dónde                                                                                                 | Datos (`data/internacional/`)                                                                       | Fuentes principales                                                                                                                                                               |
| -------------------------- | ------- | ----------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0. Merge previo de datos   | Hecho   | PR #60                                                                                                | —                                                                                                   | `data-raw/LEEME-sesion-descargas-2026-11-30.txt`                                                                                                                                  |
| 1. Glosario                | Hecho   | Definiciones `reparto`, `capitalizacion`, `cuentas-nocionales` y apartado «Cómo se organizan»         | `glosario-conceptos.json` (9 datos)                                                                 | Glosario del Orange rapport 2025 (alta), Ageing Report 2024, «Pensions at a Glance 2025», Holzmann y Palmer (2006), Holzmann (2019) (media)                                       |
| 2. Perímetro del gasto     | Hecho   | Apartado «Qué incluye cada medida del gasto» (`CuerpoPerimetro.tsx`)                                  | `perimetro-gasto.json` (27 datos y 4 series de la Tabla 9)                                          | Manual ESSPROS 2026, Ageing Report 2024 (IP279 y ficha de España), «Pensions at a Glance 2025»                                                                                    |
| 3. Fichas de cuatro países | Parcial | Apartado «Fichas…» (`CuerpoFichas.tsx`)                                                               | `fichas-paises.json` (55 datos)                                                                     | Suecia: ficha del Ageing Report y Orange rapport 2025. Italia: INPS y OCDE. EE. UU.: CRS y OCDE (sin Trustees Report). Canadá: informes actuariales 32.º y 33.º y CPP Investments |
| 4. Cinco preguntas         | Hecho   | Apartado «Cinco preguntas de diseño» (`CuerpoPrincipios.tsx`)                                         | `principios-diseno.json` (17 datos; los de España copiados de `data/parametros` y `data/normativa`) | Orange rapport 2025, ficha de Suecia, OCDE, CRS, BOE (datos de España)                                                                                                            |
| 5. Ajuste automático       | Hecho   | Apartado «Países con mecanismo de ajuste automático» (`CuerpoAjuste.tsx`)                             | `ajuste-automatico.json` (22 datos)                                                                 | Orange rapport 2025, fichas y tablas del Ageing Report 2024, Centro Finlandés de Pensiones, libro blanco japonés (2021), informe actuarial 32.º del CPP                           |
| 6. Fondos colchón          | Hecho   | Apartado «Fondos colchón» (`CuerpoFondos.tsx`)                                                        | `fondos-reserva.json` (14 datos)                                                                    | Orange rapport 2025, informe anual de CPP Investments (ejercicio 2026), CRS                                                                                                       |
| 7. Documentación           | Hecho   | `docs/ESTADO_FASE_R10b.md`, este inventario, `DECISIONES.md`, `PENDIENTE_DATOS.md`, `claims-web.json` | —                                                                                                   | —                                                                                                                                                                                 |

## Qué quedó pendiente y por qué

- **Trustees Report de la SSA** (fichas y fondos de EE. UU.): acceso denegado desde el entorno; se usa el resumen del CRS con confianza media.
- **«Pensions at a Glance 2021» sobre ajuste automático y «Country Profiles» de 2025**: la OCDE devuelve 403.
- **Ficha de Italia del Ageing Report**: error 429 repetido; la ficha de Italia usa INPS y la OCDE. Sin fondo de reserva de Italia en las fuentes consultadas.
- **Marco de las cinco preguntas**: no se localizó la publicación original; no se atribuye.
- **Preguntas de EE. UU. sin respuesta en las fuentes**: esperanza de vida al jubilarse (queda «no se indica»).
- **Reino Unido**: sin cambios (no se amplía su ficha).

## Peso de la página

Medido con Playwright sobre `vite preview` (respuestas sin compresión y con gzip): antes 1.969.993 B (558.858 B con gzip, 33 peticiones); después, al cargar, 1.986.156 B (564.332 B, 33 peticiones); tras recorrer los cinco apartados nuevos, 2.129.968 B (598.702 B, 39 peticiones).

## Pruebas

`src/modules/otros-sistemas/r10b/r10b.test.tsx` (procedencia de cada dato, citas fuera del cuerpo, forma de cada tabla, sin veredictos, solo los módulos `datos-*.ts` importan `/data`); `e2e/otros-sistemas-r10b.spec.ts` (carga diferida, tablas, «Fuentes», axe, 1360 y 390 px). Actualizadas: `otros-sistemas.test.tsx` y `r10.test.tsx` (las notas del gasto remiten al apartado del perímetro).
