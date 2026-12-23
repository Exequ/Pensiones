# Estado de la fase UX9c: «Fuentes» (H7), 23-12-2026

Rama `fase/ux9c-fuentes`, un PR. Decisiones en `docs/DECISIONES.md` («Fase UX9c»).

## Hecho

- Tabla de organismos, una fila cada uno, que se abre en el sitio (`src/app/fuentes/PaginaFuentes.tsx`).
- Filtro por texto (`src/app/fuentes/filtro.ts`).
- Fuera el índice «Organismos», que repetía la tabla.

## Recuento antes y después (compilación de `main` 9b10b74 frente a la de la rama)

| Qué                                               | Antes | Después |
| ------------------------------------------------- | ----- | ------- |
| Organismos                                        | 29    | 29      |
| Fuentes que dice la página                        | 281   | 281     |
| Fuentes listadas (el resto, «Elaboración propia») | 274   | 274     |
| Enlaces a fuentes oficiales                       | 311   | 311     |
| Enlaces a páginas de la web y enlaces directos    | 1.006 | 1.006   |
| Fechas de consulta                                | 274   | 274     |
| Alto de la página a 1360 px (píxeles)             | 5.752 | 2.834   |
| Alto de la página a 390 px (píxeles)              | 6.474 | 3.667   |

Las 274 entradas coinciden una a una en organismo, enlaces, fecha y orden; las listas de enlaces son idénticas.

## Pendiente

- Nada. La columna «País o ámbito» de la maqueta queda fuera: el dato no está en el repositorio.
