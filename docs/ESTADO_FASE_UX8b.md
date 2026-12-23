# Estado de la fase UX8b: «Reformas» como línea del tiempo (23-12-2026)

Rama `fase/ux8b-reformas`, un PR. Decisiones en `docs/DECISIONES.md` («Fase UX8b»). Propuesta H2.

## Hecho

- Línea del tiempo con las 22 normas; al elegir una se ve su ficha, con «Qué cambia» primero y «La norma» después.
- Teclado, lector de pantalla y móvil; lista por nombre; «Norma anterior» y «Norma siguiente».
- Enlaces: `?norma=<id>` y anclas antiguas `#ref-…`.

## Pruebas

`src/modules/reformas/pagina.test.tsx` y `e2e/reformas.spec.ts`.

## Limitaciones

- En navegadores sin `hidden="until-found"` se ven todas las fichas y el punto lleva a la suya.
- El eje es proporcional en los años sin norma; los años con norma ocupan el ancho mínimo de un punto.
