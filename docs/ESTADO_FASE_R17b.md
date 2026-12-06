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

## Hecho: peso de carga y Zod (rama `fase/r17b-peso-carga`)

1. **Medida corregida** (`scripts/medir-peso.ts`): recorre la página sin desplazamiento suave y no
   deja servidores vivos. Las cifras de antes se repiten con el script corregido.
2. **«Proyecciones»**: el bloque «Sistema financiero» se descarga al acercarse a él o al llegar por
   un enlace; su encabezado y su ancla están desde el principio.
3. **Zod**: piloto de esquemas de fila para tres CSV en `npm run validate:data`, sin peso en la web.

Peso de las páginas más pesadas, en kB con gzip, al cargar y tras recorrer la página entera
(escritorio, 1360 × 900, sin caché; `npx tsx scripts/medir-peso.ts`):

| Página                    | Antes, al cargar | Después, al cargar | Antes, tras recorrer | Después, tras recorrer |
| ------------------------- | ---------------: | -----------------: | -------------------: | ---------------------: |
| Mitos y realidades        |            791,2 |              791,9 |                800,5 |                  801,1 |
| Proyecciones              |            742,8 |              587,8 |                742,8 |                  744,2 |
| Cómo se calcula           |            635,3 |              636,0 |                635,3 |                  636,0 |
| Tu pensión                |            633,6 |              633,9 |                633,6 |                  633,9 |
| Otros sistemas            |            574,3 |              574,9 |                608,6 |                  609,2 |
| Cotizantes y pensionistas |            444,7 |              445,3 |                491,9 |                  492,5 |

Antes: `main` en bcc0e62. Las décimas de más en el resto son el código de accesibilidad de #71.
Qué no se difiere y por qué: `docs/DECISIONES.md` («Fase R17b, peso de carga y Zod»).

## Pendiente de revisión humana con lector de pantalla (NVDA y VoiceOver)

- «Fuentes»: que el acordeón se anuncie como «encabezado de nivel 2, botón, contraído» con su
  número de fuentes como descripción, que la navegación por encabezados encuentre los organismos y
  que la búsqueda del navegador abra el panel (`until-found`) en Safari y Firefox (en Chromium está
  probado; en los demás el panel simplemente no se abre al buscar).
- `<details>` anidados de «Reformas» y «Mitos y realidades»: anuncio de «contraído / expandido» al
  pulsar Intro o Espacio.
- Tablas anchas: que la región se anuncie con el título de la tabla y la indicación de desplazar.
- «Proyecciones»: al llegar por el índice al bloque financiero, que se lea el encabezado y no el
  aviso «Cargando el bloque financiero…».
- Foco tras un enlace con ancla (índice «En esta página», «ver la lectura y su estado»): que el
  lector lea el encabezado de destino y no vuelva al principio.
