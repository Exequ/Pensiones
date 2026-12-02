# Estado de la fase RL «Limpieza de frases de neutralidad»

Rama `fase/rl-limpieza-frases`, desde `main` en el commit de fusión de la fase RC ([Exequ/Pensiones#64](https://github.com/Exequ/Pensiones/pull/64), `7c379ab82b03841b8590a5ce3cae69d4e7135237`), con CI y despliegue en verde. Inventario: `docs/INVENTARIO_RL_frases.md`. Decisiones: `docs/DECISIONES.md` («Fase RL»).

## Qué se hizo

- **Inventario (paso 1).** Volcado con Playwright de todas las rutas (desplegables abiertos, cada pestaña y opción, cada desplegable de «Fuentes») y búsqueda equivalente en las fuentes de los textos. 111 frases inventariadas: 52 quitadas, 18 reescritas, 33 mantenidas con texto visible y 8 mantenidas por ser metadatos que no llegan a ninguna página. Además, 11 textos de `docs/claims-web.json` que reproducían frases cambiadas.
- **Aplicación (paso 3).** Se editaron las fuentes de los textos (componentes, `secciones.ts`, definiciones del módulo, textos de «Tu pensión», generador del catálogo `scripts/etl/mitos.py`). `data/mitos/afirmaciones-circulantes.json`, `docs/claims.json`, `docs/FUENTES.md` y `docs/REVISION_ACTUARIAL.md` se regeneraron con sus generadores (deterministas). Ninguna cifra, serie, fuente, estado de verificación ni significado cambia.
- **Pruebas (paso 4).** Las pruebas que exigían una frase meta (`hucha`, `mitos`, `reformas`, `metodologia`, `tipos`, `financiacion`, `r10`, `Incapacidad` y dos de Playwright) se cambiaron para comprobar el contenido. Las pruebas de valoraciones, veredictos, partidos, voz y dígitos escritos a mano no se tocaron.
- **Anti-reintroducción (paso 5).** `scripts/lib/frases-meta.ts` (patrones y excepciones, editable) aplicado a todas las rutas renderizadas (`src/app/voz-rutas.test.tsx`) y a los literales de texto de `src/`, las definiciones y el catálogo de afirmaciones (`scripts/frases-meta.test.ts`, con muestras de lo quitado y de lo conservado). Cómo ampliarlo: `docs/GUIA_DE_VOZ.md`, «Frases sobre la postura de la web (fase RL)».
- **Regla escrita (paso 6).** `CLAUDE.md` (regla c), `docs/GUIA_DE_VOZ.md` y `docs/DECISIONES.md`.
- **Nota general.** Metodología ya explicaba de dónde salen los datos y las cajas atribuidas; se añadió un único punto en «La política de neutralidad» sobre las lecturas de terceros («Según…», fuente en «Fuentes»). Se retiraron de Metodología las frases que solo declaraban postura.

## Páginas más afectadas

«Mitos y realidades» (introducción, tarjetas de fondo, solvencia, déficit y definiciones), «Otros sistemas», «Financiación y déficit», «La hucha», «Reformas», «Cómo se calcula», «Cotizantes y pensionistas», «Escala del gasto», «Tu pensión» (textos de las lecturas), definiciones del módulo y Metodología.

## Batería local

`npm run lint` (incluye `validate:data`), `npx tsc -b --force`, `npm test` (3.623 pruebas, todas correctas; 7 nuevas) y `npm run build` pasan. Playwright completo tras el último cambio de código: 802 correctas y 8 fallidas, las 8 conocidas de `e2e/sitio.spec.ts` (radios de los `INPUT` de `SegmentedPills`: `/diseno`, `/cotizantes-y-pensionistas`, `/financiacion-y-deficit` y `/hucha`, en escritorio y móvil), que pasan en el CI. Capturas revisadas a 1360 y 390 px de «Mitos y realidades» y de Metodología.

## Casos dudosos

Ver «Casos dudosos» en `docs/INVENTARIO_RL_frases.md`: avisos del tipo «la tabla no dice cuánto…» o «el gráfico no dice cómo afecta a la pensión» que se mantienen porque evitan leer un parámetro, un coeficiente o una hipótesis como un efecto o un dato observado.
