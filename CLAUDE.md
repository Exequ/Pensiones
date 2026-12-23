# CLAUDE.md · Reglas permanentes del proyecto

Web interactiva y didáctica, en español de España, sobre el sistema público de pensiones
español. Sitio estático en <https://exequ.github.io/Pensiones/> (ruta base `/Pensiones/`).
El autor es actuario: **el rigor técnico es prioritario**. Tono divulgativo y neutral.

Estas reglas son obligatorias en todas las fases. Si una regla y una petición chocan, pregunta
o documenta la decisión en `docs/DECISIONES.md`.

## a) Ninguna cifra escrita a mano en la interfaz

- Toda cifra que vea el usuario sale de `/data` (y se formatea con `src/engine/formato.ts`).
- Prohibido escribir números de datos en JSX, CSS o textos (cuantías, porcentajes, años de
  reformas, ratios…). Los textos de `src/modules/secciones.ts` no contienen dígitos (lo
  comprueba un test).
- **Única excepción**: el laboratorio de diseño (`src/design-lab/`, ruta `/diseno`), cuyos datos
  están en `src/design-lab/muestra.json`, marcados como **ficticios**.

## b) Ningún dato sin fuente verificable

- Cada dato procede de una fuente **descargada en la sesión de trabajo** (BOE, Seguridad Social,
  INE, AIReF, Eurostat, OCDE…). **Nunca de la memoria del modelo.**
- Cada dato lleva `source.url`, `fetchedAt` (fecha de descarga) y `confidence`.
- Si una fuente no es accesible, se anota en `docs/PENDIENTE_DATOS.md` con la **URL exacta**,
  la fecha y el motivo. No se rellena el hueco con estimaciones.
- Cada fuente nueva se añade a `docs/FUENTES.md`. Cada afirmación factual del texto, a
  `docs/claims.json`.
- `npm run validate:data` debe pasar siempre.

## c) Neutralidad

- Mostrar las definiciones alternativas con sus datos cuando el resultado depende de cómo se
  mida (p. ej., distintas definiciones de déficit o de la ratio cotizantes/pensionistas).
- Sin adjetivos valorativos ni tono panfletario. Explicar, no persuadir.
- **Voz directa** (fase RV, `docs/GUIA_DE_VOZ.md`): la web afirma lo que sus datos y sus cálculos
  muestran, en promedio y con la legislación vigente, con frases directas («En promedio, sí»). Los
  cálculos propios (modelos M1 a M7, motor) son base válida para concluir: se citan como cálculo de
  la web y se enlaza la sección. Las limitaciones se explican **una vez**, en «Metodología» y en los
  desplegables de cada sección; en el texto visible solo aparecen si cambian la conclusión, en una
  línea. Neutralidad política: no se opina sobre qué reforma hacer ni se valora a partidos; afirmar
  hechos y resultados de cálculo no es opinar. Las opiniones de terceros, con «Según X…».
- Prohibida la **relativización vacía** («no se puede concluir…», «con los datos de la web no se
  puede…», «no hay cifras oficiales…», «esta web no ha…», «no contiene ninguna cifra…») en el texto
  visible de todas las páginas y en todo «Mitos y realidades», plegado incluido; solo se admite en
  «Metodología» y en los desplegables de límites. La confianza de un dato o modelo no va en avisos ni
  cabeceras: se dice en palabras junto al contraste o la fuente, o en el desplegable. Patrones en
  `scripts/lib/relativizacion.ts`.
- No usar símbolos institucionales (escudos, colores oficiales): no es una web del Gobierno.
- **Neutral por el contenido, no declarándolo.** Prohibido escribir frases sobre la propia postura
  de la web («esta web no adopta ni discute», «no se elige ninguno como el correcto», «sin
  veredicto», «es solo la lectura de…», «la web no valora», «sin elegir una»…): no aportan nada al
  lector. Las lecturas de terceros se atribuyen una vez con «Según X, …». Los avisos solo se
  escriben cuando evitan una mala lectura de un dato concreto (perímetro distinto, ruptura de
  serie, años que no coinciden, hipótesis o legislación congelada, magnitud que no es lo que
  parece) y la etiqueta «pendiente de revisión» se mantiene. Si no se va a concluir, no se concluye.
  La lista de patrones, editable, y cómo añadir excepciones justificadas están en
  `scripts/lib/frases-meta.ts`; la vigilan `scripts/frases-meta.test.ts` y
  `src/app/voz-rutas.test.tsx`.

## d) Idioma y formato

- Español de España en textos, código (nombres de variables y funciones) y commits. Los nombres
  de componentes del sistema de diseño están en inglés por especificación.
- Formato es-ES con `src/engine/formato.ts`: punto de miles (también en cuatro cifras: `1.680 €`),
  coma decimal, espacio de no separación antes de `€` y `%`, fechas de fuente `AAAA-MM-DD`.
- Comillas angulares («»).

## e) Sistema de diseño «Generaciones» (obligatorio)

**Identidad** (fase UX3, dirección A2 de `docs/propuestas-interfaz/`): cercana, clara y con color, de
periodismo de datos. Ni plantilla, ni aspecto de web generada por IA, ni aspecto de web oficial. Sin
colores ni composiciones que recuerden a un partido.

**Tokens** (`src/styles/tokens.css`, único sitio con literales de color):

| Token                   | Valor     | Uso                                                             |
| ----------------------- | --------- | --------------------------------------------------------------- |
| `--color-principal`     | `#1F3A5F` | Titulares, botones, barras oscuras, filetes fuertes             |
| `--color-verde-azulado` | `#1F6F6B` | Enlaces (`--color-enlace`), franjas                             |
| `--color-ocre`          | `#D6A144` | **Solo relleno**, con texto oscuro encima; nunca texto en claro |
| `--color-ocre-claro`    | `#F7EBD2` | Franja de «El sistema por dentro», con el título en principal   |
| `--color-ocre-suave`    | `#EBCB95` | Solo en los dibujos de personas de la portada                   |
| `--color-vino`          | `#8E3B54` | Acento (`--color-acento`): kicker, foco, errores, resaltado     |
| `--color-fondo-suave`   | `#E8EEF2` | Fondos de apoyo                                                 |
| `--color-papel`         | `#FFFFFF` | Fondo de página y texto sobre barras oscuras                    |
| `--color-tinta`         | `#1D2B3C` | Texto, ejes                                                     |
| `--color-tinta-2`       | `#3B4958` | Texto secundario                                                |
| `--color-apagado`       | `#55626F` | Metadatos, fuentes                                              |
| `--color-filete`        | `#C2CDD6` | Filetes suaves, «resto» en gráficos                             |
| `--color-enlace-oscuro` | `#174F4C` | Enlaces al pasar el ratón                                       |

- Categórica (en este orden): `--color-cat-1` principal `#1F3A5F`, `-2` ocre `#BA8C3B`, `-3` verde
  azulado `#217570`, `-4` vino `#8E3B54`, `-5` gris `#877D6B`. El ocre y el verde azulado están
  ajustados respecto a la identidad para llegar a 3:1 sobre blanco y para distinguirse por
  luminosidad y con daltonismo: en un gráfico usa siempre los `cat-`. Para **texto** en color de
  categoría usa `--color-cat-ocre-texto` y `--color-cat-gris-texto`.
- Secuencial: `--color-sec-1` … `--color-sec-5` (del fondo suave al principal).
- **Un color por concepto** (fase UX5, `src/components/coloresConcepto.ts`), el mismo en todos los
  gráficos: cotizaciones y afiliados, verde azulado (`--color-cotizaciones`); pensiones, gasto y
  pensionistas, vino (`--color-pensiones`); aportaciones del Estado, ocre (`--color-estado`); Fondo de
  Reserva, principal (`--color-fondo-reserva`); deuda con el Estado, gris cálido (`--color-deuda`). Las
  partes de un concepto (clases, regímenes, sexos) usan sus tonos `-oscuro` y `-medio`; lo demás, tinta,
  apagado y `neutro-medio`. Las áreas, los tonos `-claro`.
- Resaltado: **un único** elemento en `--color-resaltado` (vino); el resto en `--color-resto`
  (filete).
- Franja de cabecera: el color del grupo del menú (`PageHeader`): «Calcula tu pensión» en principal,
  «Cómo funciona» en verde azulado, «El sistema por dentro» en ocre muy claro con el título en principal, «Comparar y
  contrastar» en vino; la portada y «Sobre la web», en fondo suave.
- Si añades un par de colores nuevo, añádelo a `PARES` en `scripts/lib/paleta.ts`.

**Tipografía**: Bitter (`--fuente-titulares`: titulares, títulos de gráfico y cifras destacadas) y
Atkinson Hyperlegible Next (`--fuente-texto`: todo lo demás), instaladas en local con
`@fontsource-variable` (licencia OFL). Cifras con `font-variant-numeric: tabular-nums`. Escala en
tokens (`--texto-h1` hasta 60 px, `--texto-h2` hasta 46, `--texto-h3` hasta 27, `--texto-destacado`
hasta 21, `--texto-lead` hasta 22, `--texto-cuerpo` hasta 19; etiquetas 12–15; kicker en mayúsculas
con tracking 0,08em en acento), con `clamp()` para móvil.

**Símbolo y logotipo**: tres figuras (`BrandSymbol`, logotipo 1). Originales en `docs/identidad/`;
sobre fondo oscuro, la versión ocre, blanco y filete. El icono de pestaña es la versión simplificada
(`public/favicon.svg`). `npm run generar:identidad` rehace los ficheros de `public/` y
`docs/identidad/`; `scripts/identidad.test.ts` vigila que sigan la paleta.

**Maquetación**: contenedor máx. 1232 px con margen lateral de 64 px (24 px en móvil); columna de
texto máx. 760 px; notas al margen de 280 px a la derecha (en línea en móvil, < 960 px). Cabecera en
una sola banda: marca, grupos del menú con panel a todo el ancho (icono y descripción de cada
página), la lupa del buscador y el botón fijo «Calcula tu pensión»; por debajo de 1200 px, todo tras el
botón «Menú», menos la lupa. Separaciones generosas; filetes de 1 px entre partes. Responsive de 360 a
1920 px.

**Todo el ancho** (fase UX10): en ordenador, gráficos, tablas, fichas, botones y desplegables llegan al borde
derecho del contenedor; solo los párrafos y las listas de texto se quedan en el ancho de lectura (760 px).
No pongas `max-width` a un bloque que no sea de texto. Lo comprueba `e2e/interfaz-ux10.spec.ts`.

**En el móvil** (fase UX10), la franja de `PageHeader` muestra icono y título en una fila, la frase corta
(`fraseIndice`) y «Qué hay en esta página», que abre la entradilla. Una tabla que no cabe pasa a una ficha por
fila (`DataTable` lo hace solo; las tablas de los gráficos se desplazan de lado, con la primera columna fija).

**Buscador** (fase UX10): sin servicios externos, con un índice generado de páginas, apartados, gráficos,
tarjetas y definiciones (`src/contenido/buscador/indice.json`, se descarga al abrirlo). Si cambia un título,
`src/app/buscador-indice.test.tsx` falla: se rehace con
`npx vitest run src/app/buscador-indice.test.tsx -u`.

**Al refrescar** (fase UX10, `src/components/posicion.ts`) la página vuelve al mismo punto, con la pestaña y los
desplegables abiertos. No afecta a la navegación ni a los enlaces a apartados.

**Páginas largas** (fase UX7; cómo aplicarlo, en `docs/ESTADO_FASE_UX7.md`): bajo la cabecera, el índice en
línea (`OnThisPage`), que al bajar deja una barra fija (arriba en ordenador, abajo en móvil), con el botón
«Abrir todos los desplegables» (`OpenAll`); si la página trata varias cosas independientes, una pestaña para
cada una (`Tabs`, `TabPanel`, `usePestanaEnUrl`). El contenido de las pestañas que no se ven sigue en la
página: lo encuentran la búsqueda del navegador y los enlaces. Al final, `NextPages` (lo pone `Layout`): anterior,
siguiente y tres relacionadas (`src/modules/relacionadas.ts`).

**Portada** (fase UX4): apertura con dibujo y botón, «Lo esencial» (cuatro bloques de color con el número
en grande), «¿Por dónde empezar?» (tres puertas), contador en barras e índice con icono y frase corta
(`fraseIndice` en `secciones.ts`: diez palabras como máximo). Los **dibujos de personas**
(`src/app/portada/Personas.tsx`) son propios, sin rasgos, con los tokens y solo van en la portada; nada de
fotos. Las demás páginas llevan su icono.

**Prohibido**: sombras, degradados, glassmorphism/desenfoques, radios > 2 px (usa
`var(--radio)` = 0), tarjetas con borde izquierdo de color, hero centrado gigante con eslogan,
iconos decorativos (los únicos iconos son los de página, `PageIcon`, siempre junto al nombre de su
página, y la lupa del buscador; los únicos dibujos, los de la portada, además de las figuras de
`PeopleRatio` y la «hucha» de su página), emojis, animaciones y transiciones salvo las de abajo, estilos en
línea (`style=`), colores o fuentes fuera de los tokens, recursos de dominios externos. Prohibidas también las librerías Tailwind, shadcn/ui,
Material, Chakra, Radix, Recharts o cualquier librería de componentes con estilo propio (ESLint
bloquea sus importaciones).

**Animaciones** (fase UX10): solo las que ayudan a leer un dato, con la API de animaciones web, nunca con CSS.
Son tres: la línea de un gráfico, que se dibuja la primera vez que se ve (`dibujarLinea.ts`: 0,7 s, una vez,
ya con sus ejes y rótulos); el nivel de la «hucha» (0,4 s) y los rodillos del contador de la portada. Cortas, sin
bucles y sin retrasar la lectura. Con `prefers-reduced-motion`, ninguna se mueve: el dato aparece entero.

**Accesibilidad**: foco visible de 3 px en acento (en ocre sobre barras oscuras); objetivos táctiles
≥ 44 px; contraste AA; HTML semántico (`button`, `a`, `label`, `table` con `th scope`); las tablas
son siempre `<table>`; cada gráfico es un `<figure>` con `<figcaption>` y su tabla de datos
alternativa (el componente `Chart` lo hace por ti). Los iconos y el símbolo van con `aria-hidden`.

**Componentes** (`src/components`; úsalos en vez de crear variantes): `Header`, `Footer` (el aviso de
desarrollo va en el pie; bandera `MOSTRAR_AVISO_DESARROLLO` en `src/config.ts`), `PageHeader` (franja
con título, entradilla e icono; toda página la usa), `PageIcon`, `BrandSymbol`, `Kicker`, `Lead`,
`InteractiveSentence` + `SentenceSelect` + `SentenceInput` + `SentenceValue`, `SegmentedPills`, `Chart`
(Observable Plot con estilo de la casa: ejes en tinta de 1 px, rejilla tenue o ninguna,
etiquetas directas en vez de leyendas, colores con `token()`; ver «Gráficos»), `DataTypeTags` (las
etiquetas de qué es cada cifra), `PeopleRatio` (afiliados por pensionista, en figuras),
`SourceLine` (recibe `Dato`s y genera el botón «Fuente» o «Fuentes»),
`Definition`, `DataTable` (con `barras`, una barra junto a cada cifra comparable), `RowComparison` (una
comparativa con mucho texto: se elige la fila y la tabla queda plegada), `FigureList` (cifras de un párrafo,
en lista), `MarginNote`, `UnderConstruction`, `Collapsible`, `CollapsibleSection` (un apartado entero, plegado
con su encabezado), `OnThisPage`, `Tabs`, `OpenAll`, `NextPages`, `SearchBox`. D3 solo si
un gráfico concreto lo exige, y siempre dentro de `Chart`.

**Gráficos** (fase UX5). Todo gráfico pasa por `Chart`, que pone siempre lo mismo y en el mismo orden:

- **Etiquetas de tipo de dato** (`tipos`): «Dato observado», «Fijado por ley» (series de una norma con
  valores para años futuros), «Cálculo de la web» y «Proyección», las mismas en toda la web, también en
  tablas y cifras (`src/components/tiposDato.ts`). No se escriben
  otras («cálculo propio», «dato derivado», «observado»…). Un gráfico con observado y proyección lleva
  las dos y separa los tramos en el dibujo.
- **Titular** (`titular`), con el resultado, y debajo el título técnico (`titulo`). Sale de una función de
  `src/engine/titulares.ts` con los mismos datos del gráfico: ninguna cifra ni verbo a mano. Si la frase
  deja de cumplirse o no hay una conclusión clara, la función devuelve `undefined` y queda el título.
  Con importes en euros de varios años o de años futuros, dice si son euros corrientes o constantes.
  Tono sobrio, con periodo, sin preguntas, adjetivos ni opiniones; si hay proyección, se dice («según la
  proyección del modelo M4»). Con selectores, el titular cambia con la opción.
  `src/app/titulares-rutas.test.tsx` comprueba que cada cifra está en la tabla del gráfico, con cualquier
  opción, y tiene la lista de los gráficos sin titular con su motivo.
- **Nombre y último valor** al final de cada serie (`etiquetasAlLado`), sin leyenda aparte.
- **Ningún rótulo tapa una línea**, a ningún ancho (fase UX7): los de «Proyección →», las rupturas de serie
  y los hitos se colocan con `src/modules/historico/rotulos-reglas.ts`. Lo comprueba
  `e2e/rotulos-graficos.spec.ts` a 390 y 360 px, en todas las rutas y con todas las opciones.
- **Lectura punto a punto** (`lectura`, `ChartReader`): ratón, dedo y flechas; el lector de pantalla
  anuncia el año y sus valores.
- **Fila de botones** Tabla | Cómo leerlo | Fuente | Descargar | Ampliar, que abre una cosa cada vez.
- **Descargar** (`descargaGrafico.ts`): imagen (PNG con titular, título, etiqueta de tipo de dato, fuente y
  dirección de la web, sin los datos de la calculadora) y datos (CSV de la tabla), hechos en el navegador.
- **Notas sobre el dibujo** (`hitos`): solo momentos que el texto de la página ya explica.
- Las edades se escriben «65 años»; los valores que cambian de golpe (edades, tipos), en escalones.
- Un gráfico principal ocupa todo el ancho; los pequeños van de dos en dos (`.paneles-graficos`).
- Las figuras de `PeopleRatio` son un gráfico, no un dibujo: van donde la página da esa relación, con la
  cifra de la propia página.

**Calculadora** (fase UX6, `src/modules/tu-pension/`): los datos se piden en una frase (`Frase.tsx`, letra
`--texto-frase`) y «Ver como formulario» tiene los mismos campos; viudedad y orfandad, solo formulario. Un
campo nuevo va en los dos sitios (`PartesFormulario.tsx`). Lo que falta por elegir en un desplegable («mes»,
«Elige un mes») es un marcador (`OpcionMarcador`), nunca una opción de la lista. El resultado se actualiza solo y va siempre a la
vista (`ResultadoALaVista`); los requisitos, en barras; los ejemplos salen de los casos de oro, sin nombres de
personas. `enlaces-antiguos.test.ts` fija las cifras de enlaces ya compartidos: si falla, el cálculo ha cambiado.

**Texto mínimo y lectura fácil** (fase RT, `docs/INVENTARIO_RT_textos.md`):

- Estructura de cada página, apartado o tarjeta: título, **una** frase que dice qué muestra y el
  gráfico o la tabla. Todo lo demás va plegado o se quita.
- Regla de longitud: ningún bloque de texto explicativo visible de más de tres líneas antes del
  gráfico o la tabla que describe, y no más de un par de líneas de texto visible tras el gráfico.
- Visible solo lo imprescindible para no malinterpretar el dato, en una línea (perímetros
  distintos, ruptura de serie, proyección con legislación vigente…), la atribución «Según X…», la
  etiqueta «pendiente de revisión», el título y la fuente corta (`SourceLine`).
- Desplegables: `Collapsible` (un `<details>` nativo, cerrado por defecto, con el aspecto del botón
  «Fuentes»; el contenido sigue en el DOM y `irAEncabezado` abre el desplegable que contiene el
  destino de un enlace). Títulos fijos: «Cómo leerlo» (`HowToRead` en tablas y textos; en los gráficos,
  el botón de su fila),
  «Definiciones y límites» (uno por tarjeta de «Mitos y realidades»: qué se mide,
  definiciones, límites de los datos, qué falta), «Definiciones» (`BloqueDefiniciones`),
  «Definición: término» (toda `Definition` o `DefinitionById` suelta se pliega sola; dentro de un
  desplegable no abre otro), «Notas sobre los datos» (resto de una nota o un pie largos) y «Qué cubre
  esta página y qué queda fuera» (cierre de página). Todo lo demás lleva un **nombre propio que dice
  qué hay dentro** y su `tipo` («Explicación», «Método», «Normas»…; `TIPOS_PLEGABLE`): ningún
  desplegable se llama «Más detalle» (lo comprueba `src/app/voz-rutas.test.tsx`). `TextoDividido`
  recibe `titulo` y `tipo` siempre que se vaya a plegar.
- Notas de gráfico y pies de tabla en cadena: si pasan de `UMBRAL_PALABRAS_NOTA` palabras
  (`src/engine/notas-plegables.ts`), se ve la primera frase (escribe el aviso primero) y el resto se
  pliega.
- Se quita lo que repite el gráfico, el título o el eje, lo dicho dos veces, la jerga de proceso
  interno, las introducciones que no aportan («Cada gráfico lleva su tabla y su fuente…»).

Las comprobaciones automáticas están en `npm run lint` (`check:estilos`, `check:contraste`) y en
Playwright (colores calculados, sombras, radios, foco, 44 px, axe).

## f) Convenciones de código

- TypeScript estricto (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`).
- `src/engine/`: lógica pura, sin React ni DOM, con tests unitarios. Los cálculos van aquí.
- `src/components/`: sistema de diseño; un `.tsx` y un `.css` por componente, clases en español.
- `src/modules/<slug>/`: una carpeta por sección. `src/app/`: estructura y páginas generales.
- `scripts/`: validación y utilidades (se ejecutan con `tsx`).
- Prettier (comillas simples, 100 columnas). ESLint con reglas de tipos estrictas y jsx-a11y.

**Añadir un dato**

1. Descarga la fuente en la sesión y anota la URL exacta y la fecha.
2. Añade el dato o la serie a un JSON de `/data/<carpeta>/` con el formato de `data/README.md`.
3. Registra la fuente en `docs/FUENTES.md` (y la afirmación en `docs/claims.json` si procede).
4. `npm run validate:data`.
5. En la interfaz, importa el JSON, valídalo con el esquema y muestra la cifra con
   `formato.ts` y su `SourceLine`.

**Añadir un módulo (sección)**

1. Añade la sección a `src/modules/secciones.ts` (sin cifras en los textos).
2. Crea `src/modules/<slug>/Pagina.tsx` y regístrala en `src/modules/paginas.ts`.
3. Si tiene cálculos, ponlos en `src/engine/` con tests.
4. La ruta se crea sola; Playwright la recorrerá al añadirla a `SECCIONES`.

## g) Flujo de trabajo

- Una rama y un PR por fase (`feat/fase-N-nombre`), commits pequeños con mensajes claros.
- El PR describe qué se hizo, cómo se probó y las limitaciones conocidas.
- CI en cada PR: lint, typecheck, tests, validate:data, build y Playwright, en trabajos paralelos
  (pruebas de unidad en tres fragmentos y Playwright en seis, con `--shard`); los trabajos de
  síntesis «Lint, tipos, tests, datos y compilación» e «Interfaz (Playwright)» solo pasan si pasan
  todos sus fragmentos (fase R17a, `docs/RENDIMIENTO_R17a.md`). El peso de cada ruta se mide con
  `npx tsx scripts/medir-peso.ts salida.json` (tras `npm run build`) y la composición de los
  fragmentos de `dist/`, con `npx tsx scripts/analizar-chunks.ts salida.json`.
- **Pruebas en local (fase RP)**: antes de un PR, `npm run comprobar:pr` (lint, `tsc -b --force`,
  `test:cambiados`, build y `test:e2e:cambiados`, parando en el primer fallo). Elige las pruebas por los
  ficheros cambiados respecto a `origin/main`; la tabla de correspondencias (rutas, carpetas de datos,
  motor, componentes) está en `scripts/lib/correspondencias-pruebas.ts` y se mantiene ahí. Un cambio
  compartido (Layout, estilos, componentes, `playwright.config.ts`, motor) o desconocido pasa a un conjunto
  de humo (una prueba por ruta, solo escritorio) y lo dice; un cambio en el motor o en `/data` ejecuta
  Vitest completo. **La suite completa de Vitest y de Playwright solo se ejecuta en el CI**, que decide el
  merge (no se quita ninguna prueba del CI). No lances `npm run test:e2e` completo en local salvo para
  medir una línea base (`docs/ESTADO_FASE_RP.md`). Si añades un código nuevo que ninguna regla reconoce,
  añade la regla.
- Con el CI en verde y todos los criterios de aceptación cumplidos: merge (squash) a `main` y
  borrado de la rama. El push a `main` despliega en GitHub Pages; hay que comprobar que el
  despliegue termina y que la URL responde.
- Decisiones ante ambigüedades: la opción más sencilla, documentada en `docs/DECISIONES.md`.

## h) Definición de «hecho»

Una fase está hecha solo si:

1. `npm run lint`, `npm run typecheck`, `npm test`, `npm run validate:data` y `npm run build`
   pasan en local y en CI.
2. `npm run test:e2e` pasa (cero errores de consola, cero peticiones externas, sin desbordes,
   axe sin infracciones WCAG AA, todas las rutas recargan bajo `/Pensiones/`).
3. Se han revisado capturas a 1360 px y 390 px de las páginas nuevas o cambiadas.
4. Todo dato nuevo tiene fuente verificable descargada en la sesión, y los huecos están en
   `docs/PENDIENTE_DATOS.md`.
5. Las decisiones están en `docs/DECISIONES.md`.
6. El PR está fusionado, el despliegue ha terminado y la URL pública responde.

## Comandos

```bash
npm run dev            # servidor de desarrollo
npm run lint           # ESLint + Prettier + auditoría de estilos + contraste
npm run typecheck      # tsc -b
npm test               # Vitest
npm run validate:data  # valida /data y docs/claims.json
npm run build          # compilación de producción en dist/
npm run test:e2e       # Playwright, suite completa (compila y sirve dist/ en :4173): la usa el CI
npm run generar:identidad # icono de pestaña, imagen para redes y logotipos, a partir de los tokens
npm run comprobar:pr   # comprobación local antes de un PR (solo lo afectado; ver g)
npm run test:cambiados # Vitest solo sobre lo afectado (vitest related)
npm run test:e2e:cambiados # Playwright solo sobre las especificaciones afectadas (o humo)
```
