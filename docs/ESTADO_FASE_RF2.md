# Estado de la fase RF2 (21-12-2026)

Rama `fase/rf2-fuentes-titulares`, un PR. Decisiones en `docs/DECISIONES.md` («Fase RF2»). Parte de la rama de RF1 (formateador `src/engine/fuente-corta.ts` y prueba `scripts/lib/fuentes-visibles.ts`), que se fusiona primero.

## Hecho

- **Página «Fuentes»**: cada fuente muestra su texto corto; varias direcciones con el mismo texto dentro de un organismo forman una entrada con «Otros enlaces»; nombres de organismo acortados en `src/contenido/fuentes/organismos.json`. Pruebas: `scripts/fuentes-pagina.test.ts`, `src/engine/catalogo-fuentes.test.ts`, `src/app/fuentes/PaginaFuentes.test.tsx`.
- **«Metodología»**: texto del botón «Fuente» al día; tabla de organismos con nombre corto y sumados (`src/modules/metodologia/organismos.ts`).
- **«La hucha»**: columna de fuente de la tabla de transferencias y préstamos acortada; columna «Norma» con el nombre corto.
- **Revisión de «Calcula tu pensión», «Otros sistemas», «Cotizantes y pensionistas», «Tipos de pensión», «Escala del gasto» y «Cómo se calcula»**: sus desplegables de fuente pasan la prueba de fuentes visibles con el formateador de RF1; no había textos propios que cambiar.
- **Titulares de cifras**: estas páginas no tienen tarjetas con cifra grande; no se cambia nada (véase DECISIONES).

## Textos de fuente que cambian, por página (desplegables «Fuente»)

Cuenta de textos distintos que se ven en los desplegables, antes → después, y longitud máxima.

| Página                                     | Textos antes | Textos después | Cambiados | Más de 140 antes | Máximo antes → después |
| ------------------------------------------ | ------------ | -------------- | --------- | ---------------- | ---------------------- |
| La hucha                                   | 24           | 21             | 24        | 7                | 209 → 90               |
| Otros sistemas                             | 24           | 23             | 24        | 1                | 152 → 108              |
| Cotizantes y pensionistas                  | 9            | 5              | 9         | 0                | 131 → 66               |
| Tipos de pensión                           | 14           | 10             | 14        | 11               | 285 → 124              |
| Escala del gasto                           | 5            | 5              | 5         | 0                | 89 → 96                |
| Cómo se calcula                            | 17           | 13             | 17        | 15               | 285 → 111              |
| Calcula tu pensión (ejemplo de jubilación) | 2            | 2              | 2         | 0                | 93 → 94                |

Además, la página «Fuentes» pasa de 322 direcciones listadas a una entrada por texto corto y organismo; «Metodología» agrupa sus denominaciones de organismo; seis celdas de «La hucha» y la columna «Norma» (7 filas).

## Ejemplos, antes → después

1. «Orden PJC/297/2026, de 30 de marzo, por la que se desarrollan las normas legales de cotización a la Seguridad Social, desempleo, protección por cese de actividad, Fondo de Garantía Salarial y formación profesional para el ejercicio 2026.» → «Orden PJC/297/2026, normas de cotización a la Seguridad Social para 2026».
2. «Decreto 3158/1966, de 23 de diciembre, Reglamento General que determina la cuantía de las prestaciones económicas del Régimen General de la Seguridad Social (texto consolidado)» → «Decreto 3158/1966, Reglamento General de las prestaciones económicas del Régimen General de la Seguridad Social».
3. «Tribunal de Cuentas, Declaración sobre la Cuenta General del Estado: suma de las líneas de préstamos concedidos entre esos años (anexo de préstamos)» (celda de «La hucha») → «Tribunal de Cuentas, Cuenta General del Estado: suma de los préstamos concedidos entre esos años».
4. «Ley 24/1997, de 15 de julio, de Consolidación y Racionalización del Sistema de Seguridad Social.» (columna «Norma» de «La hucha») → «Ley 24/1997, de Consolidación y Racionalización del Sistema de Seguridad Social».
5. «Comisión Europea (DG ECFIN) y Comité de Política Económica (Grupo de Trabajo sobre Envejecimiento)» (organismo en «Fuentes» y «Metodología») → «Comisión Europea».

## Excepciones que quedan

Ninguna de las páginas de RF2. Las excepciones temporales «pendiente de RF2» de `scripts/lib/fuentes-visibles.ts` se retiran al actualizar con `main` (si las hay).

## Límites conocidos

- Una nota de datos de «Metodología» (límites) menciona el código de serie `gov_10a_main`: es un texto de limitación que viene de `data/sistema/deficit-sec-fondos-seguridad-social.json`, no una línea de fuente; no se toca.
- Las referencias a artículos (p. ej. «art. 209.1 TRLGSS») de «Calcula tu pensión» son el fundamento del paso de cálculo, no una fuente; se mantienen.
