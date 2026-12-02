# Estado de la fase R15 «Fuentes, Registro de cambios, Reformas y generador de afirmaciones»

Rama `fase/r15-fuentes-registro`, desde `main` en el commit de fusión de la fase RL (`88550c2968853770a10b543ff9ca13e62f3a834d`, [Exequ/Pensiones#65](https://github.com/Exequ/Pensiones/pull/65)); CI («Lint, tipos, tests, datos y compilación», «Interfaz (Playwright)») y despliegue de ese commit en verde. Inventario: `docs/INVENTARIO_R15_fuentes-registro.md`. Decisiones: `docs/DECISIONES.md` y `docs/DECISIONES_ACTUARIALES.md` («Fase R15»).

## Qué se hizo

1. **«Fuentes» (hecho).** Página generada al compilar desde los datos y el registro de afirmaciones, agrupada por organismo con una tabla editable (editor y dominio → organismo; «Otros» vacío). Cada fuente lleva enlace, última consulta y páginas que la usan (grafo de importaciones del código). Índice de organismos, enlace directo por organismo (`?organismo=`), carga diferida, sin confianza a la vista. 288 fuentes de 20 organismos. Pruebas: unidad (`catalogo-fuentes.test.ts`), procedencia (`scripts/fuentes-pagina.test.ts`: toda fuente de /data y de las afirmaciones aparece; toda página citada existe en el enrutador; determinista) y página.
2. **«Registro de cambios» (hecho).** Fichero editable con 38 entradas, agrupadas por mes; prueba de fechas contra las fusiones de `git log` (el CI descarga el historial completo) y de redacción para el lector. Regla en `CLAUDE.md`.
3. **Reformas (hecho).** RDL 8/2010, RDL 29/2012 y RDL 3/2026, verificados en sus textos y en los metadatos del BOE; ninguno descartado. Cuatro afirmaciones nuevas, verificadas; cuatro dudas actuariales.
4. **Generador de `docs/claims-web.json` (hecho).** Fuentes en `docs/afirmaciones-web/`, reproducción byte a byte del fichero anterior, comprobación en `npm run lint` y en pruebas. `aplicar_tanda4.py` se conserva (su parte del catálogo de afirmaciones sigue vigente).
5. **Documentación (hecho).** Este fichero, inventario, decisiones, dudas, pendientes, guía `docs/AFIRMACIONES_WEB.md`. «Metodología» enlaza la página «Fuentes» (ya no dice que no la reproduce). Las dos páginas ya estaban en el menú («Sobre la web») y en el pie.

## Peso (Playwright sobre la compilación; bytes sin comprimir, gzip y peticiones; escritorio)

| Página                | Antes (sitio publicado, `main`)         | Después                |
| --------------------- | --------------------------------------- | ---------------------- |
| Portada               | 469.573 · 256.231 · 6                   | 467.904 · 255.894 · 6  |
| «Fuentes»             | 469.573 · 256.231 · 6 (en construcción) | 571.920 · 274.304 · 11 |
| «Registro de cambios» | 469.573 · 256.231 · 6 (en construcción) | 581.295 · 289.478 · 12 |

El catálogo de «Fuentes» va en su propio fragmento (unos 96 kB sin comprimir, 15 kB con gzip) y solo se descarga al visitar la página.

## Batería local

`npm run lint` (incluye `validate:data` y la comprobación del generador), `npx tsc -b --force`, `npm test` (3.653 pruebas, todas correctas), `npm run build` y Playwright completo tras el último cambio de código: 802 correctas y 8 fallidas, las 8 conocidas de `e2e/sitio.spec.ts` (radios de los `INPUT` de `SegmentedPills` en `/diseno`, `/cotizantes-y-pensionistas`, `/financiacion-y-deficit` y `/hucha`, escritorio y móvil), que pasan en el CI. Capturas revisadas a 1360 y 390 px de «Fuentes», «Registro de cambios» y las fichas nuevas de «Reformas»; sin desbordes.

## Pendiente

Ver `docs/PENDIENTE_DATOS.md` («Fase R15») y `docs/DECISIONES_ACTUARIALES.md` («Fase R15»).
