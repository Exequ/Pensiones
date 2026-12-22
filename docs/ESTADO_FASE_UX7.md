# Estado de la fase UX7: parte común de las páginas largas (22-12-2026)

Rama `fase/ux7-comun`, un PR. Decisiones en `docs/DECISIONES.md` («Fase UX7»). Fase 5 del plan de
`docs/propuestas-interfaz/LEEME.md`: B1, B3, F3, F4, J1 y el componente de pestañas de B2, con «Cómo se
calcula» como muestra.

## Hecho

1. **Índice en línea (B1) y barra fija (B1, J1)**: `OnThisPage`, en todas las páginas con índice.
2. **Pestañas (B2)**: `Tabs`, `TabPanel` y `usePestanaEnUrl`. En «Cómo se calcula»; «Escala del gasto», que ya
   las tenía, usa el mismo componente.
3. **Final de página (B3)**: `NextPages`, en `Layout`, y `src/modules/relacionadas.ts`.
4. **Desplegables con nombre propio (F3) y «Abrir todos los desplegables» (F4)**, en todas las páginas.
5. **Proyecciones**: primero, pensión media en euros constantes y gasto y saldos en % del PIB.
6. **Rótulos de los gráficos**: ninguno tapa una línea a 390 ni a 360 px.

## Pruebas nuevas

`Tabs.test.tsx`, `relacionadas.test.ts`, `rotulos-reglas.test.ts`, `e2e/paginas-largas.spec.ts` (teclado, enlaces
antiguos, búsqueda en lo oculto, barra, «Abrir todos») y `e2e/rotulos-graficos.spec.ts`.

## Guía para los hilos de página

### Qué viene hecho y no hay que tocar

El índice, la barra, «Abrir todos», el final de página, el aspecto de los desplegables y los rótulos de los
gráficos ya funcionan en todas las páginas.

### Cómo partir una página en pestañas

1. En `apartados.ts` de la página: `PESTANAS` (valor y etiqueta), `VALORES_PESTANAS` (la primera es la de
   entrada), un índice por pestaña (`INDICE_DE`) y lo que queda fuera de ella (`OTRAS_DE`). Modelo:
   `src/modules/como-se-calcula/apartados.ts`.
2. En `Pagina.tsx`, dentro de `.articulo` y en este orden: `PageHeader`, lo común a todas, `<Tabs>`,
   `<OnThisPage entradas parte otras>` y un `<TabPanel>` por pestaña. **Pinta todos los paneles**, no solo
   el elegido: así siguen funcionando la búsqueda y los enlaces. `usePestanaEnUrl` da la pestaña, `elegir`
   (para `Tabs`) y `mostrar` (para `onMostrar` del panel, con una función estable). Modelo:
   `src/modules/como-se-calcula/Pagina.tsx`.
3. **No cambies ningún `id` de encabezado.** Los enlaces de otras páginas van por `id` y abren solos la
   pestaña que lo contiene. Si un apartado se carga al bajar, su encabezado con `id` debe estar desde el
   principio.
4. No escribas títulos de pestaña distintos de los que ya tiene la página.
5. Un desplegable nuevo lleva `titulo` propio y `tipo` (`TIPOS_PLEGABLE`).
6. Pruebas: en Vitest, lo que está en una pestaña cerrada se busca con `hidden: true`; en Playwright, abre
   la pestaña antes (`e2e/paginas-largas.spec.ts` tiene ejemplos) y usa `abrirIndice` para el índice en móvil.

### Archivos de cada hilo

Cada hilo toca solo su fila. `src/modules/<página>/` incluye sus `.css` y sus pruebas.

| Hilo                                  | Código                            | Playwright                                                                                          |
| ------------------------------------- | --------------------------------- | --------------------------------------------------------------------------------------------------- |
| Mitos (H1)                            | `src/modules/mitos-y-realidades/` | `mitos`, `no-cotizado-rn`, `portada-rm`                                                             |
| Reformas (H2)                         | `src/modules/reformas/`           | `reformas`                                                                                          |
| Cómo se calcula (H3)                  | `src/modules/como-se-calcula/`    | `como-se-calcula`, `como-r6`                                                                        |
| Proyecciones (H9 y pestañas)          | `src/modules/proyecciones/`       | `proyecciones`, `proyecciones-escenarios`, `proyecciones-financiero`, `proyecciones-sensibilidades` |
| Otra página que se quiera partir (B2) | `src/modules/<página>/`           | Las que llevan su nombre                                                                            |

Lo que usan otras páginas y no puede cambiar de nombre ni de `id`:

- `mitos-y-realidades/`: `datos-mitos` y `datos-brecha` (los usan Financiación, Otros sistemas y Proyecciones).
- `proyecciones/`: `apartados` y `EnlaceFinanciero` (los usan Financiación y La «hucha»).
- `como-se-calcula/`: `anclas-modalidades` (lo usa Tipos de pensión).
- `hucha/apartados` y `cobrado-frente-a-cotizado/apartados` (los usa Mitos).

**No los toca ningún hilo de página**: `src/components/`, `src/app/`, `src/styles/`, `src/engine/`,
`src/modules/historico/` (gráficos comunes), `secciones.ts`, `navegacion.ts`, `relacionadas.ts`,
`e2e/utilidades.ts`, `e2e/paginas-largas.spec.ts`, `e2e/rotulos-graficos.spec.ts` y `CLAUDE.md`. Si falta algo
en ellos, el hilo lo dice en su informe o lo hace en un PR aparte, que se fusiona antes.

**Los tocan todos y se resuelven al fusionar**: `docs/DECISIONES.md` (cada uno añade su apartado al final),
`docs/ESTADO_FASE_<fase>.md` (uno por hilo) y `docs/claims-web.json` (nunca a mano: `npm run generar:claims-web`
tras actualizar con `main`).

## Pendiente

- «Cotizaciones, MEI y gasto» y los gráficos del Fondo siguen en euros corrientes.
- El subtítulo «Más detalle» dentro de «Definiciones y límites» de Mitos se deja para su hilo.
