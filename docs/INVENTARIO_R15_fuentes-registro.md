# Inventario de la fase R15: «Fuentes», «Registro de cambios», Reformas y afirmaciones web

## 1. «Fuentes» (`/fuentes`)

Catálogo calculado al compilar (`scripts/lib/catalogo-fuentes.ts`, `src/engine/catalogo-fuentes.ts`, módulo virtual `virtual:catalogo-fuentes`), con la tabla de organismos `src/contenido/fuentes/organismos.json`. De dónde salen las fuentes:

| Origen                        | Qué se recoge                                                                                                                                                                                                                                                                       |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `data/**.json` (178 ficheros) | Todo objeto con `url` http(s), `title` y `publisher`: `source` de cada dato o serie, `crossCheck.source`, listas de fuentes. Las citas de `src/engine/citas-normativas.ts` y de `cargarSerieConCita` / `datoDeSerieConCita` salen de estos mismos datos, así que no añaden fuentes. |
| `docs/claims-web.json`        | `fuentes` de cada afirmación, con su `fetchedAt`.                                                                                                                                                                                                                                   |

Resultado al cerrar la fase: 288 fuentes (direcciones distintas) de 20 organismos; ninguna en «Otros».

| Organismo                                                  | Fuentes | Sin página que las use | Nota                                                                                 |
| ---------------------------------------------------------- | ------: | ---------------------: | ------------------------------------------------------------------------------------ |
| Banco de España                                            |       2 |                      0 |                                                                                      |
| Banco Mundial                                              |       2 |                      0 |                                                                                      |
| Boletín Oficial del Estado (BOE)                           |     160 |                      0 |                                                                                      |
| Comisión Europea (DG ECFIN) y Comité de Política Económica |      11 |                      0 |                                                                                      |
| Congressional Research Service (Estados Unidos)            |       1 |                      0 |                                                                                      |
| CPP Investments (Canadá)                                   |       1 |                      0 |                                                                                      |
| Elaboración propia                                         |      10 |                      0 | No se listan: remite a «Metodología».                                                |
| Eurostat                                                   |      27 |                      6 |                                                                                      |
| Finnish Centre for Pensions (Finlandia)                    |       1 |                      0 |                                                                                      |
| IMSERSO                                                    |       6 |                      0 |                                                                                      |
| INE                                                        |      35 |                      7 |                                                                                      |
| INPS (Italia)                                              |       1 |                      0 |                                                                                      |
| Ministerio de Sanidad, Trabajo y Bienestar de Japón        |       1 |                      0 |                                                                                      |
| Ministerio de Trabajo y Economía Social                    |       5 |                      1 |                                                                                      |
| Office of the Chief Actuary, OSFI (Canadá)                 |       2 |                      0 |                                                                                      |
| OCDE                                                       |       4 |                      0 |                                                                                      |
| Pensionsmyndigheten (Suecia)                               |       1 |                      0 |                                                                                      |
| Seguridad Social                                           |      16 |                      0 | Incluye INSS, Intervención General de la Seguridad Social y Ministerio de Inclusión. |
| Tribunal de Cuentas                                        |       1 |                      0 |                                                                                      |
| Universidad Complutense de Madrid (ICAE)                   |       1 |                      0 |                                                                                      |

Reglas sin fuentes hoy: AIReF, IGAE y Agencia Tributaria (aparecerán cuando los datos citen alguna).

## 2. «Registro de cambios» (`/cambios`)

Fichero `src/contenido/registro-cambios/registro-cambios.json`: 38 entradas (20 de contenido, 9 de función, 6 de corrección y 3 de datos), de la primera publicación a esta fase, que citan 50 solicitudes de cambio fusionadas. Fuentes de la redacción: títulos y fechas de fusión de `git log` (UTC), `docs/ESTADO_FASE_*.md` y `docs/DECISIONES.md`. Omitidas por no cambiar nada visible: estados de CI y despliegue, descargas sin uso en la web, infraestructura de las cajas «Interpretación» sin contenido y retoques internos de las pruebas.

## 3. Reformas: normas pedidas

| Norma                           | BOE                                                    | Regula pensiones                                                          | Decisión | Cambios recogidos                                                                                                                                        |
| ------------------------------- | ------------------------------------------------------ | ------------------------------------------------------------------------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| RDL 8/2010, de 20 de mayo       | BOE-A-2010-8228 (PDF en `data-raw/boe/RDL-8-2010.pdf`) | Sí (capítulo II, artículo 4; disposición transitoria segunda)             | Añadida  | revalorización (suspensión para 2011 salvo mínimas, SOVI no concurrente y no contributivas), jubilación parcial (régimen transitorio)                    |
| RDL 29/2012, de 28 de diciembre | BOE-A-2012-15764 (`data-raw/boe/BOE-A-2012-15764.txt`) | Sí (artículo 5; disposición adicional primera; disposición final primera) | Añadida  | revalorización de 2013 por tramos, suspensión temporal de las reglas de jubilación anticipada y parcial de la Ley 27/2011, límite de edad de la orfandad |
| RDL 3/2026, de 3 de febrero     | BOE-A-2026-2548 (`data-raw/boe/BOE-A-2026-2548.txt`)   | Sí (artículos 1, 2 y 3; disposición adicional segunda)                    | Añadida  | revalorización, pensión máxima, bases de cotización, MEI, cotización de solidaridad                                                                      |

Fechas de aprobación, publicación y vigencia y estado de derogación comprobados en los metadatos públicos del BOE (`https://www.boe.es/diario_boe/xml.php?id=…`) el 2026-12-02. Ninguna norma se descartó. El RD 1794/2010 (BOE-A-2010-20149) no se pidió como ficha y no se añade.

Afirmaciones nuevas (`docs/afirmaciones-web/28-reformas-r15.json`): `web-reformas-rdl-8-2010`, `web-reformas-rdl-29-2012`, `web-reformas-rdl-3-2026` y `web-reformas-r15-vigencia`, las cuatro verificadas; dudas en `docs/DECISIONES_ACTUARIALES.md` («Fase R15»).

## 4. Generador de `docs/claims-web.json`

Fuentes en `docs/afirmaciones-web/` (cabecera y 28 ficheros), generador `scripts/generar-claims-web.ts` con `scripts/lib/claims-web.ts`, comprobación en `npm run lint` (`validate:claims-web`) y en `scripts/claims-web-generador.test.ts`. Migración: 240 afirmaciones, idénticas campo a campo y fichero idéntico byte a byte antes de añadir las cuatro nuevas. Guía: `docs/AFIRMACIONES_WEB.md`.
