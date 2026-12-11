# Estado de la fase RV: voz directa

## Hecho

- **Reglas**: `CLAUDE.md` (regla c, «Voz directa» y relativización vacía) y `docs/GUIA_DE_VOZ.md`
  («Voz directa», con ejemplos de antes y después). Se retiran la expresión estándar «con los datos
  consultados no se puede…», el encabezado visible «Qué no se puede concluir» y el aviso de confianza
  en cabeceras.
- **Prueba nueva**: `scripts/lib/relativizacion.ts` (diez patrones), aplicada al texto visible de todas
  las rutas salvo «Metodología» (`src/app/voz-rutas.test.tsx`) y a todo «Mitos y realidades», plegado
  incluido (`scripts/frases-meta.test.ts`, con muestras que deben marcarse y frases directas que no).
- **«Mitos y realidades»**: las trece conclusiones responden a la afirmación con datos y cálculos de la
  web; la de «cobran más de lo cotizado» da la conclusión de M7 y de Devesa et al. (2025), con enlace
  destacado a «Cobrado frente a cotizado». Inventario en `docs/INVENTARIO_RV.md`.
- **Confianza**: fuera de las cabeceras; la de M7 se dice junto al contraste y en el desplegable de la
  tarjeta. Ningún dato de confianza cambia.
- **Resto de la web**: «Cobrado frente a cotizado», «Otros sistemas», «Proyecciones», «Cotizantes»,
  «Reformas», «Cómo se calcula» y «Metodología» («Límites de la web», que reúne los límites generales).
- **Afirmaciones**: `web-mitos-rv-jubilados-conclusion` nueva; `web-mitos-jubilados-marco` conserva el
  marco revisado; la pregunta pendiente de M7 agrupa la conclusión de la tarjeta.

## Pendiente

- Respuesta actuarial a la pregunta agrupada de M7 (`web-cobrado-ejemplos-base-media`).
- El cociente del conjunto de los jubilados por cohorte necesita los historiales de cotización
  (Muestra Continua de Vidas Laborales), ya en `docs/PENDIENTE_DATOS.md`.
- Lo plegado de las páginas que no son «Mitos» conserva frases de límite («no se puede calcular con
  los datos consultados…»): la regla las admite en los desplegables.
