# Fase RP · pruebas locales rápidas

Estado: terminada (rama `fase/rp-pruebas-rapidas`). Decisiones en `docs/DECISIONES.md` («Fase RP»).

## Qué se hizo

1. **Los 8 fallos locales de `sitio.spec.ts`** (`INPUT border-radius 50%`): causa y arreglo en `docs/DECISIONES.md`. El Chromium local (157) es más nuevo que el del CI (153) y da `border-radius: 50%` a los radios nativos con `appearance: auto`; `SegmentedPills.css` fija `appearance: none` y el radio de los tokens. Pasan en local y en el CI sin tocar la prueba.
2. **Scripts** (`package.json`): `npm run test:cambiados`, `npm run test:e2e:cambiados` y `npm run comprobar:pr`. Tabla de correspondencias: `scripts/lib/correspondencias-pruebas.ts`; lógica pura probada en `scripts/pruebas-cambiados.test.ts`.
3. **CLAUDE.md**: regla nueva en «Flujo de trabajo» y en «Comandos».

## Mediciones (máquina local: 4 núcleos, Chromium 157, Playwright con 2 procesos)

| Qué                                                                                            |             Tiempo |
| ---------------------------------------------------------------------------------------------- | -----------------: |
| Suite completa de Playwright en local (línea base, una vez; 979 pasan, 15 omitidas, 0 fallos)  | 17,7 min (1.064 s) |
| `comprobar:pr` con un cambio en una página (`hucha`): 286 pruebas de interfaz                  |    6,2 min (374 s) |
| — de ello: lint 83 s · tipos 16 s · Vitest relacionado 39 s · build 2 s · Playwright 233 s     |                    |
| `comprobar:pr` con un cambio compartido (un componente): conjunto de humo (17 pruebas)         |    1,9 min (115 s) |
| — de ello: lint 82 s · tipos 16 s · Vitest 0 s (CSS sin pruebas) · build 2 s · Playwright 15 s |                    |
| CI completo (`e426bce` en `main`: Vitest en 3 fragmentos y Playwright en 6, en paralelo)       |     4,7 min (4:42) |

Notas: «Vitest relacionado» da 0 s cuando solo cambia CSS (ninguna prueba lo importa); si cambia el motor o `/data`, se ejecuta Vitest completo (el CI lo reparte en tres fragmentos de 1:23 a 2:45 cada uno). El humo y la selección por página solo reducen lo que ya cubre el CI, que sigue ejecutando todo.

## Limitaciones conocidas

- La selección por página depende de que las especificaciones nombren la ruta con un literal; las nuevas rutas se detectan solas, pero un fichero nuevo sin regla se trata como compartido (humo).
- `comprobar:pr` no sustituye al CI: el CI decide el merge.
