# Estado de la fase RCG3: contador de gasto público (21-dic-2026)

Rama `fase/rcg3-contador`. Un PR. Decisiones en `docs/DECISIONES.md` (sección «Fase RCG3»).

## Hecho

- **Partidas**: Pensiones, Sanidad, Educación, Transporte y Defensa. Fuera I+D (y la nota de solapes) e Intereses de la deuda: contador, datos de la interfaz (`datos-contador.ts`, `ids.ts`), pruebas, afirmaciones (`40-contador-gasto-rcg.json`) y desplegable. Las series siguen en `data/internacional/eurostat-cofog-grupos-espana.json`, sin mostrarse.
- **Desplegable «Definiciones y límites»**: sin el párrafo de euros por segundo; apartados Cómo se calcula (tabla, provisional y perímetro común), Pensiones (detalle), Sanidad, Educación, Transporte y Defensa (una frase cada una; Defensa con el aviso COFOG frente a OTAN).
- **Selector de periodo** (`SegmentedPills`): «Desde el 1 de enero» (por defecto) y «Desde el 1 del mes»; parámetro `p` (`anio`/`mes`) en la dirección, se mantiene al recargar; el título cambia. Cálculo en `src/engine/contador-gasto.ts` (`gastoDesdeInicioDeAnio`, `gastoDesdeInicioDePeriodo`, `leerPeriodo`…).
- **Gráfico anual** (`GraficoAcumulado.tsx`, componente `Chart`): año completo, miles de millones de euros, Pensiones y Resto (Educación + Sanidad + Transporte + Defensa) acumulados al ritmo del contador, marcador de «hoy», valores a final de año, etiquetas directas, tabla alternativa y pie con fuente y año de cada dato. No depende del periodo.
- **Fuentes visibles** en forma corta con enlace (organismo y conjunto de datos); siglas con su nombre completo la primera vez (COFOG, IGAE, OTAN).
- **Pruebas**: unidad (`contador-gasto.test.ts`: año, inicio de año, año bisiesto, cambio de hora, periodo, acumulado del gráfico; `contador-gasto.test.tsx`: partidas, selector y dirección, gráfico y tabla, fuentes y siglas, ausencia de I+D e intereses, falla si falta Pensiones, Sanidad o Educación) y Playwright (`e2e/contador-rcg.spec.ts`, con `page.clock`: cambio de periodo cambia valor, título y dirección y se mantiene al recargar; gráfico con su tabla; vuelta a cero a las 00:00 del 1 de enero y del día 1; axe y desbordes a 1360, 768, 390 y 360 px, también con los desplegables y la tabla abiertos).
- **Afirmaciones**: seis ajustadas y una nueva (`web-rcg3-grafico-acumulado`); `docs/claims-web.json` y `docs/claims.json` regenerados.

## Tabla de partidas (misma que en la fase RCG)

| Partida    | Gasto anual (millones de euros) | Año  | Euros por segundo |
| ---------- | ------------------------------: | ---- | ----------------: |
| Pensiones  |                      218.157,37 | 2025 |             6.918 |
| Sanidad    |                      102.942,00 | 2024 |             3.255 |
| Educación  |                       65.862,00 | 2024 |             2.083 |
| Transporte |                       28.634,00 | 2024 |               905 |
| Defensa    |                       14.233,00 | 2024 |               450 |

Gráfico de 2026 al final de año: Pensiones 218,2 y Resto 211,1 miles de millones de euros.

## Pendiente

- Año 2025 de la COFOG cuando Eurostat lo publique (`docs/PENDIENTE_DATOS.md`).
