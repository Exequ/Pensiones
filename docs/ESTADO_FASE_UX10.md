# Estado de la fase UX10: parte común de la interfaz y correcciones (23-12-2026)

Rama `fase/ux10-comun`, un PR. Decisiones en `docs/DECISIONES.md` («Fase UX10»).

## Hecho

| Encargo                         | Dónde                                                                       |
| ------------------------------- | --------------------------------------------------------------------------- |
| Buscador (B4)                   | `SearchBox`, `src/engine/buscador.ts`, `src/contenido/buscador/indice.json` |
| Descarga de gráficos (E10)      | `ChartDownload`, `src/components/descargaGrafico.ts`                        |
| Tablas (F1, J3)                 | `DataTable`, `barrasDeTabla.ts`, `useAnchoDeTabla.ts`                       |
| Unos meses antes o después (F2) | `src/modules/como-se-calcula/`, `efecto-meses.ts`                           |
| Comparativas (F5)               | `RowComparison`                                                             |
| Selector de países (H5)         | `src/modules/otros-sistemas/`                                               |
| Cabecera en el móvil (J2)       | `PageHeader`                                                                |
| Cifras en lista (D5)            | `FigureList`, tarjeta 1 de «Mitos y realidades»                             |
| Línea que se dibuja (K7)        | `src/components/dibujarLinea.ts`                                            |
| Posición al refrescar           | `src/components/posicion.ts`                                                |
| Todo el ancho                   | Hojas de estilo de componentes y páginas                                    |
| «Hucha» y proyección nueva      | `src/modules/hucha/`, `coberturaDelFondo` en `src/engine/fondo-reserva.ts`  |

## Pruebas

`e2e/interfaz-ux10.spec.ts` (refresco, ancho, buscador, descarga, fichas, cabecera del móvil y línea) y pruebas de
unidad junto a cada fichero nuevo.

## Para quien venga detrás

- Un título nuevo o cambiado obliga a rehacer el índice del buscador:
  `npx vitest run src/app/buscador-indice.test.tsx -u`.
- En Playwright, `abrirApartados(page)` abre los apartados plegados de la «hucha», y
  `cargarBloqueFinanciero(page, 'gasto' | 'saldos')`, cada pestaña del modelo financiero.
- Una tabla nueva no necesita nada para el móvil; `barras` se activa columna a columna.

## Sin hacer

- En «Otros sistemas», la brecha y las fichas de país no siguen al selector: solo hay datos de sus países.
- D3, J4, las monedas y el resto de K7, por encargo.
