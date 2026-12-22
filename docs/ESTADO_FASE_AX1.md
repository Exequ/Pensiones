# Estado de la fase AX1: lectores de pantalla y móvil (22-12-2026)

Rama `fase/ax1-accesibilidad`, un PR. Decisiones en `docs/DECISIONES.md` («Fase AX1»).

## Qué se auditó

Todas las rutas, a 1360 y a 390 px: axe (ya en `e2e/accesibilidad-r17b.spec.ts`), orden de
encabezados, nombres accesibles, gráficos y sus tablas, recorrido completo con el tabulador, foco
visible, diálogos de fuentes y de gráfico ampliado, formulario de «Calcula tu pensión», contador de
gasto, y reflujo a 320 px, en apaisado y con más separación de texto.

Sin fallos: encabezados (un h1 por página y sin saltos), nombres vacíos, gráficos sin tabla, foco,
diálogos y reflujo.

## Corregido

1. **Errores de los grupos de opciones** (sexo, grado, origen, alta, situación, vínculo y sexo de la
   persona viuda, preguntas de sí o no): el foco se quedaba en «Calcular mi pensión». Ahora va a la
   primera opción del grupo, que lee el error. Si un error no es de un control, el foco va al resumen.
2. **Errores de los tramos**: los controles marcados como no válidos leen ahora el mensaje.
3. **Contador de gasto**: la cifra se ocultaba al lector de pantalla y no había otra. Ahora lee la que
   había al abrir la página, en un texto que no se ve y no cambia. Sigue sin anunciarse nada solo, y
   con movimiento reducido cambia cada diez segundos sin animación (ya era así).
4. **Desplegables de los gráficos** con nombres repetidos: «Ver los datos del gráfico en una tabla»,
   «Cómo leerlo», «Notas sobre los datos» y «Ver la tabla de diferencias por año» añaden al nombre
   accesible el título del gráfico o el asunto. El texto visible no cambia.
5. **Zonas de toque**: los enlaces del índice y de «Lo esencial» responden ahora en 44 px de alto sin
   cambiar el dibujo. El desplegable de provincias de «Tipos de pensión» pasa de 32 a 44 px o más.

Pruebas nuevas: `e2e/accesibilidad-ax1.spec.ts`.

## Pendiente de decisión

- **Botón para pausar el contador.** La pauta WCAG 2.2.2 (nivel A) pide poder pausar o esconder lo
  que se actualiza solo durante más de cinco segundos. Hoy solo se frena con la preferencia de
  movimiento reducido. Haría falta un botón visible junto al contador («Pausar»). No se ha añadido.
  **Resuelto en la fase RA5b (22-12-2026)**: el contador lleva el botón.

## Lo que queda como está

- En «Reformas», «Cómo se calcula», «Proyecciones» y otras hay muchos desplegables «Más detalle» con
  el mismo nombre. Se entienden leyendo en orden, pero no en la lista de controles.
- El botón «cotización» de «Mitos y realidades» va dentro de una frase y mide menos de 44 px.
- «Importe de la pensión no contributiva» titula dos tablas, una en cada ficha.

## Para comprobar con un lector de pantalla real

Con VoiceOver en el iPhone o con NVDA en Windows:

1. **Portada**: quédate medio minuto en «Gasto público». No debe oírse nada solo. Al leer Pensiones
   debe oírse «Al abrir la página: … euros» y el ritmo, no dígitos sueltos.
2. **Calcula tu pensión**: pulsa «Calcular mi pensión» sin elegir el sexo. Debe oírse «Hombre» y el
   error. Complétalo y calcula: debe leerse el título del resultado.
3. **Un gráfico**: abre «Ver los datos del gráfico en una tabla» y recorre la tabla. Deben oírse las
   cabeceras de fila y de columna.
4. **Ampliar gráfico**: ábrelo y ciérralo. Debe oírse el título y el foco debe volver al botón «+».
5. **Cambiar de página** desde «Menú»: comprueba que se entiende que la página ha cambiado.
6. **Cómo se calcula**: escucha una fórmula. Debe leerse con palabras.
