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

## Batería local (tras el último cambio de código)

`npm run lint` (incluye `validate:data`), `npx tsc -b --force`, `npm test` (3.684 pruebas, todas
correctas), `npm run build` y Playwright completo: 806 correctas y 8 fallidas, las 8 conocidas de
`e2e/sitio.spec.ts` (radios de los `INPUT` de `SegmentedPills`), que pasan en el CI.

## Pendiente (siguiente tanda), en este orden

Otros sistemas, Cómo se calcula, Tipos de pensión, Reformas, Proyecciones, Escala del gasto, Tu
pensión (solo textos de apoyo), Histórico, Metodología y Fuentes. Ya se benefician de los cambios
comunes (véase la tabla del inventario), pero falta la revisión bloque a bloque: párrafos de
apertura de más de tres líneas, notas al margen e introducciones que repiten («Cada gráfico lleva
su tabla…»), y explicaciones tras los gráficos. En «Cómo se calcula», los motivos de las lecturas
abiertas llevan jerga de proceso y dependen de dudas actuariales: no se tocan sin la revisión
actuarial.

## Para la accesibilidad y la revisión móvil finales

- Comprobar con lector de pantalla real (NVDA, VoiceOver) el anuncio de los `<details>` anidados en
  los apartados con definiciones dentro de «Definiciones y límites».
- Ningún enlace de la web apunta hoy dentro de un desplegable; si se añaden, probar el caso real en
  Playwright (hoy lo prueba la unidad con `InternalLink`).
- Revisar a 360 px los títulos largos de «Definición: término».
