# Estado de la fase UX3: identidad «Generaciones» (22-12-2026)

Rama `fase/ux3-identidad`, un PR. Decisiones en `docs/DECISIONES.md` («Fase UX3»). Fase 1 del plan de
`docs/propuestas-interfaz/LEEME.md`: A2 con K1 a K5, B5, B7 y D1.

## Hecho

1. **Reglas**: apartado e) de `CLAUDE.md` reescrito para el sistema «Generaciones».
2. **Tokens**: paleta, letras y escala nuevas en `src/styles/tokens.css`. Cada par de colores está en
   `PARES` (`scripts/lib/paleta.ts`) y lo comprueba `npm run check:contraste`, con daltonismo.
3. **Letras**: Bitter y Atkinson Hyperlegible Next, en local.
4. **Símbolo, logotipo e icono de pestaña**: `docs/identidad/`, `public/` y `BrandSymbol`. Se rehacen con
   `npm run generar:identidad`; `scripts/identidad.test.ts` vigila que sigan la paleta.
5. **Imagen para redes** (`public/imagen-redes.png`) y sus metadatos en `index.html`.
6. **Cabecera, menú y pie** nuevos, e iconos de página (`PageIcon`).
7. **Cabecera de página** común (`PageHeader`) con el color del grupo del menú.
8. **Arreglo**: en móvil, pasar de un grupo abierto del menú a otro funciona a la primera.

## Cómo se ha probado

Vitest completo, `npm run comprobar:pr`, pruebas de interfaz de menú, rutas, accesibilidad, portada,
gráficos y desplegables, y revisión a la vista de todas las rutas a 1360 y 390 px. Los rótulos de los
gráficos no se pisan en ningún sitio donde antes no lo hicieran.

## Fuera de esta fase

La portada nueva (C1 a C6, K6) y las fases 2 a 6 del plan.
