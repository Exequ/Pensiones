# Estado de la fase AU1: auditoría final de toda la web

Fecha: 23-12-2026. Rama: `fase/au1-auditoria`.

## Qué se ha comprobado

- Las 16 páginas, con todas sus pestañas y desplegables abiertos, a 1920, 1360 y 390 px: sin errores de consola,
  sin peticiones externas, sin desbordes y sin enlaces internos o anclas rotos.
- La calculadora en 58 casos: jubilación en todas sus modalidades, autónomos, tramos, incapacidad (cada grado y
  causa), viudedad y orfandad, a 1360 y 390 px.
- Los enlaces externos de las páginas (374): uno roto, corregido. Seis no responden a una consulta automática (403 o
  sin conexión): tres de `doi.org`, uno del Congreso, uno de Itinerari Previdenziali y uno del CFP portugués.
- La descarga de imagen y datos de todos los gráficos, el refresco, el ancho y el buscador.

## Qué se ha corregido

Los cuatro errores del encargo y los encontrados después; motivos en `docs/DECISIONES.md`, «Fase AU1».

## Qué queda pendiente

- Incapacidad permanente parcial: si el mes anterior al hecho causante es un mes sin cotizar, la base es cero y el
  resultado, 0 €. El cálculo no se ha tocado.
- Los seis enlaces externos que no responden a una consulta automática hay que abrirlos a mano.
