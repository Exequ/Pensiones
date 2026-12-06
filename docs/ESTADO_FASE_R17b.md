# Estado de la fase R17b «Accesibilidad, móvil y peso de carga» (parte automática)

Rama `fase/r17b-accesibilidad-movil`, desde `main` en el commit de fusión de
[Exequ/Pensiones#70](https://github.com/Exequ/Pensiones/pull/70)
(`bcc0e621aa6e891664c5c0989cf74e2c8b9a77bc`); CI y despliegue de ese commit en verde y la URL
pública responde. Decisiones: `docs/DECISIONES.md` («Fase R17b»). Ninguna cifra, serie, fuente ni
significado de una afirmación cambia.

## Hecho: accesibilidad y móvil

1. **Auditoría de las catorce rutas** (`scripts/auditar-accesibilidad.ts`) a 1360, 768, 390 y
   360 px, en estado inicial y con todos los desplegables abiertos. Antes: cero infracciones WCAG de
   axe; avisos de buena práctica en «Tipos de pensión» y «Reformas» (`landmark-unique`, tablas con
   la misma región repetida), «Cómo se calcula» y «Mitos y realidades» (`heading-order`); objetivos
   de menos de 24 px en la portada (índice de secciones) y en todas las secciones («Volver al
   índice», dos enlaces sueltos de «Tipos de pensión» y «Cómo se calcula»); etiquetas de series que
   salían del SVG a 360 px en «Financiación y déficit» y «Cotizantes y pensionistas». Después: cero
   en todas las rutas, anchos y estados.
2. **Desplegables.** «Fuentes» pasa a acordeón WAI-ARIA (`h2` con botón `aria-expanded`, número de
   fuentes por `aria-describedby`, panel `hidden="until-found"`), con el mismo aspecto; anclas,
   índice y `?organismo=` lo siguen abriendo. Los `<details>` del resto se quedan: nombre y estado
   correctos en el árbol de accesibilidad.
3. **Encabezados** sin saltos de nivel en «Mitos y realidades» y «Cómo se calcula».
4. **Tablas anchas**: región con nombre, foco e indicación «Desplaza la tabla en horizontal…» solo
   cuando desbordan.
5. **Anclas**: el índice de una página larga deja el destino arriba aunque lo diferido alargue la
   página durante el desplazamiento suave (antes la última tarjeta de «Mitos» quedaba fuera de la
   pantalla).
6. **Objetivos táctiles** de 44 px de alto en los enlaces sueltos.
7. **Pruebas permanentes** en `e2e/accesibilidad-r17b.spec.ts`: axe en las catorce rutas en los dos
   estados (escritorio y 360 px), sin desbordes ni objetivos pequeños a 360, 390 y 768 px, tablas
   anchas con región e indicación, teclado en los desplegables (Tab, Intro, Espacio, foco visible de
   3 px y orden lógico en los anidados de «Reformas»), encabezados sin saltos y anclas que abren el
   desplegable y llevan el foco a su encabezado.

## Pendiente de revisión humana con lector de pantalla (NVDA y VoiceOver)

- «Fuentes»: que el acordeón se anuncie como «encabezado de nivel 2, botón, contraído» con su
  número de fuentes como descripción, que la navegación por encabezados encuentre los organismos y
  que la búsqueda del navegador abra el panel (`until-found`) en Safari y Firefox (en Chromium está
  probado; en los demás el panel simplemente no se abre al buscar).
- `<details>` anidados de «Reformas» y «Mitos y realidades»: anuncio de «contraído / expandido» al
  pulsar Intro o Espacio.
- Tablas anchas: que la región se anuncie con el título de la tabla y la indicación de desplazar.
- Foco tras un enlace con ancla (índice «En esta página», «ver la lectura y su estado»): que el
  lector lea el encabezado de destino y no vuelva al principio.
