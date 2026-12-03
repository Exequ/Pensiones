# Estado de la fase RT «Texto mínimo y lectura fácil»

Rama `fase/rt-texto-minimo`, desde `main` en el commit de fusión de R17a
(`fa0fbfd134825f88ab119b3e4b007412dd4ee3f1`, [Exequ/Pensiones#67](https://github.com/Exequ/Pensiones/pull/67));
CI y despliegue de ese commit en verde y la URL pública responde. Criterio y casos dudosos:
`docs/DECISIONES.md` («Fase RT»). Medidas e inventario: `docs/INVENTARIO_RT_textos.md`. Regla
permanente: `CLAUDE.md` (regla e, «Texto mínimo y lectura fácil»). Ninguna cifra, serie, fuente ni
estado de verificación cambia.

## Hecho (primera tanda)

1. **Neutralidad ampliada.** Las pruebas de valoraciones, veredictos, voz y frases meta esperan a los
   apartados diferidos y recorren lo plegado; excepciones justificadas para usos factuales
   (`EXCEPCIONES_VALORACIONES`) y un patrón meta nuevo («esta web no ha comprobado / verificado»).
2. **Registro de cambios** sin enlaces (ruta y fichero intactos); retirada la regla de `CLAUDE.md`.
3. **Componentes comunes** (afectan a todas las páginas): `Collapsible`; «Cómo leerlo» plegado;
   definiciones sueltas plegadas; notas y pies largos con la primera frase a la vista;
   `BloqueDefiniciones`; «Qué cubre esta página» con la lista plegada; enlaces con ancla que abren el
   desplegable del destino.
4. **Páginas editadas una a una:** Mitos y realidades (las trece tarjetas), Financiación y déficit,
   La hucha, Cotizantes y pensionistas.

## Hecho (segunda tanda, rama `fase/rt-texto-minimo-2`)

Segunda pasada sobre Mitos, Financiación, La hucha y Cotizantes (con medida separada de lectura,
tablas y etiquetas) y revisión bloque a bloque de Otros sistemas, Cómo se calcula, Tipos de
pensión, Reformas, Proyecciones, Escala del gasto, Tu pensión (solo textos de apoyo), Metodología
y Fuentes. «Histórico» no es una ruta: sus componentes compartidos ya estaban tratados.
Componentes comunes nuevos: `TextoDividido`, `textoPlanoDeNota`, `dividirParrafo`,
`frasesVisiblesNota`. Medidas y tabla por página en `docs/INVENTARIO_RT_textos.md`; decisiones y
casos dudosos en `docs/DECISIONES.md` («Fase RT, segunda tanda»).

## Hecho (tercera tanda, rama `fase/rt-texto-minimo-3`)

«Fuentes» agrupa el catálogo en un desplegable cerrado por organismo (nombre y número de fuentes en
el título; anclas y enlaces compartibles abren el suyo); «Reformas» comprobada (las tablas siguen,
plegadas y accesibles); «Cómo se calcula» y «Proyecciones» con pocos pliegues más, porque dominan
tablas, gráficos y controles necesarios. Medidas en `docs/INVENTARIO_RT_textos.md` («Tercera
tanda») y decisiones en `docs/DECISIONES.md`.

## Batería local (segunda tanda)

`npm run lint` (incluye `validate:data` y `validate:claims-web`), `npx tsc -b --force`, `npm test`
(3.684 pruebas, todas correctas), `npm run build` y Playwright completo: tras corregir diez pruebas de siete especificaciones que esperaban visible lo que ahora va plegado, 154
pruebas de esas especificaciones correctas; las 8 fallidas de `e2e/sitio.spec.ts` (radios de los `INPUT` de `SegmentedPills`) son las
conocidas y pasan en el CI. Sin desbordes a 360 px con todos los desplegables abiertos en las 14
rutas.

## Pendiente

- Nada de la lista de páginas queda sin revisar. Se puede seguir reduciendo en «Mitos y realidades»
  (resumen de cada tarjeta) y en «Otros sistemas» (tablas), pero son contenido, no texto de apoyo.
- En «Cómo se calcula» los motivos de las lecturas abiertas (provisionales y pendientes) siguen
  completos y con su jerga de proceso: dependen de dudas actuariales y no se tocan sin la revisión
  actuarial.

## Para la accesibilidad y la revisión móvil finales

- «Fuentes»: probar con lector de pantalla el `<h2>` dentro del `summary` (se anuncia como botón con
  encabezado) y que el foco que `irAEncabezado` pone en el `h2` es claro; revisión visual a 360 px.

- Comprobar con lector de pantalla real (NVDA, VoiceOver) el anuncio de los `<details>` anidados en
  los apartados con definiciones dentro de «Definiciones y límites».
- Ningún enlace de la web apunta hoy dentro de un desplegable; si se añaden, probar el caso real en
  Playwright (hoy lo prueba la unidad con `InternalLink`).
- Revisar a 360 px los títulos largos de «Definición: término» (comprobado sin desborde con todo
  abierto en las 14 rutas; falta la revisión visual con lector de pantalla).
- Probar con NVDA y VoiceOver los `<details>` anidados de «Más detalle» dentro de «Cómo leerlo»,
  «Definiciones y límites» y las fichas de «Reformas», y que el foco sigue el enlace de una lectura
  plegada (la prueba de «Cómo se calcula» abre antes los desplegables).
- Comprobar con teclado que la nota de los gráficos de «Proyecciones» (dos frases visibles) se lee
  completa antes del gráfico.
