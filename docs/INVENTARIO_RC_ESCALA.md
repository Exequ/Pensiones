# Inventario de la fase RC «Escala del gasto en pensiones»

Rama `fase/rc-dias-de-pensiones`, desde `main` (commit de fusión de [Exequ/Pensiones#63](https://github.com/Exequ/Pensiones/pull/63), con CI y despliegue en verde). Página nueva `src/modules/escala-del-gasto` (ruta `/escala-del-gasto`). Decisiones: `docs/DECISIONES.md` y `docs/DECISIONES_ACTUARIALES.md` («Fase RC»). Pendientes: `docs/PENDIENTE_DATOS.md`.

## Qué se hizo

| Paso del encargo              | Estado            | Dónde                                                                                                                                                 | Datos                                                                        |
| ----------------------------- | ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| 0. Comprobación de #63        | Hecho             | Playwright del CI sobre el commit de fusión en verde                                                                                                  | —                                                                            |
| 1. Motor y casos de oro       | Hecho             | `src/engine/escala-gasto.ts` y `escala-gasto.test.ts`                                                                                                 | —                                                                            |
| 2. Datos de COFOG             | Hecho (1995-2024) | `scripts/etl/rc_cofog.py`                                                                                                                             | `internacional/eurostat-cofog-espana.json` (10 series, 8 datos citados)      |
| 3. Página                     | Hecho             | `Pagina.tsx`, `Pestanas.tsx`, `CuerpoTiempo.tsx`, `datos-escala.ts`, `estado-url.ts`, `formato-tiempo.ts`, `Notas.tsx`                                | denominador de `sistema/presupuesto-ss-ejecucion` (por el cargador de R7)    |
| 4. Pestaña de recaudación     | Parcial           | `CuerpoRecaudacion.tsx`, `datos-recaudacion.ts`, `scripts/etl/rc_recaudacion.py`; solo el saldo SEC comparte criterio con los ingresos descargados    | `internacional/eurostat-recaudacion-espana.json` (4 series, 4 datos citados) |
| 5. Neutralidad y definiciones | Hecho             | `src/contenido/definiciones/{division-cofog,tiempo-equivalente-de-gasto-en-pensiones,recaudacion-por-impuestos-sec,saldo-sec-sobre-recaudacion}.json` | notas de los metadatos de Eurostat con cita y ubicación                      |
| 6. Documentación y enlace     | Hecho             | `docs/ESTADO_FASE_RC.md`, este inventario, `DECISIONES*.md`, `PENDIENTE_DATOS.md`, `claims-web.json`; menú en «Comparar y contrastar» y portada       | —                                                                            |

Pruebas: `escala-gasto.test.ts` (motor), `escala-del-gasto/escala.test.tsx` (datos, página, dirección), `scripts/escala-procedencia.test.ts` (procedencia y neutralidad) y `e2e/escala-rc.spec.ts`.

## Fuentes nuevas descargadas en la sesión (caché `RC_CACHE`, no en `data-raw/`)

- Eurostat: conjunto `gov_10a_exp` (gasto de las Administraciones Públicas por función, S13, España) y sus metadatos de referencia; glosarios de Statistics Explained de COFOG y del sector Administraciones Públicas.
- Eurostat: conjunto `gov_10a_taxag` (ingresos por impuestos y cotizaciones, S13, España) y sus metadatos de referencia.

## Qué quedó pendiente y por qué

- **Ingresos por impuestos con criterio de caja y con derechos reconocidos**: no se descargaron; sin ellos, las tres definiciones presupuestarias de saldo no se convierten.
- **Correspondencia de las categorías del SEC con IRPF, IVA, Impuesto sobre Sociedades e Impuestos Especiales**: no consta en las fuentes consultadas; la página usa los rótulos de la fuente.
- **Rótulos en español de las divisiones y las categorías**: la fuente los publica en inglés.

## Afirmaciones

Once nuevas en `docs/claims-web.json` (`web-rc-*`): siete verificadas y cuatro pendientes.
