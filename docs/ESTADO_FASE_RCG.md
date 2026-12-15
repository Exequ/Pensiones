# Estado de la fase RCG: contador de gasto público en la portada (15-dic-2026)

Rama `fase/rcg-contador-gasto`, un PR.

## Hecho

- **Bloque nuevo en la portada, antes de «Lo esencial»**: «Gasto público desde el 1 de [mes]». Siete partidas, cada una con su nombre, la cifra acumulada desde las 00:00 del día 1 del mes en curso (hora de Madrid), el ritmo («[X] euros por segundo, al ritmo de [año]») y su fuente. Pensiones, Sanidad y Educación, las tres obligatorias, van las primeras y a la vista en escritorio y en móvil. Desplegable cerrado «Definiciones y límites».
- **Cálculo** en `src/engine/contador-gasto.ts` (función pura, 18 pruebas: inicio de mes en invierno y verano, mes decidido con la hora de Madrid, cambios de hora de marzo y octubre, febrero bisiesto, último segundo del mes, vuelta a cero, año bisiesto).
- **Datos**: `data/internacional/eurostat-cofog-grupos-espana.json` (12 series y 9 datos con cita) generado por `scripts/etl/rc_cofog.py grupos`; documentos en `data-raw/rcg/` con `LEEME-rcg.txt` (URL, fecha y SHA-256). Pensiones, de los datos de RM2b; Sanidad, Educación y Defensa, del fichero de COFOG que ya existía.
- **Pruebas**: Vitest (`src/engine/contador-gasto.test.ts`, `src/app/contador-gasto/contador-gasto.test.tsx`, `scripts/mensaje-central-fase.test.ts`) y Playwright (`e2e/contador-rcg.spec.ts`, 11 pruebas por proyecto, con `page.clock`): orden en la portada, tres obligatorias visibles sin desplegar, crecimiento por segundo, pausa con la pestaña oculta, diez segundos con movimiento reducido, vuelta a cero al empezar el mes y axe y desbordes a 1360, 768, 390 y 360 px (también con el desplegable abierto).
- **Afirmaciones**: `docs/afirmaciones-web/40-contador-gasto-rcg.json` (siete).

## Tabla de partidas

| Partida                      | Gasto anual (millones de euros) | Año  | Euros por segundo | Fuente                                                                                                                 |
| ---------------------------- | ------------------------------: | ---- | ----------------: | ---------------------------------------------------------------------------------------------------------------------- |
| Pensiones                    |                      218.157,37 | 2025 |             6.918 | Ejecución del presupuesto de la Seguridad Social (cuarto trimestre) e IGAE (Clases Pasivas); los mismos datos que RM2b |
| Sanidad (07)                 |                      102.942,00 | 2024 |             3.255 | Eurostat, `gov_10a_exp`, S13, España (provisional)                                                                     |
| Educación (09)               |                       65.862,00 | 2024 |             2.083 | Eurostat, `gov_10a_exp`, S13, España (provisional)                                                                     |
| Defensa (02)                 |                       14.233,00 | 2024 |               450 | Eurostat, `gov_10a_exp`, S13, España (provisional)                                                                     |
| Transporte (04.5)            |                       28.634,00 | 2024 |               905 | Eurostat, `gov_10a_exp`, S13, España (provisional)                                                                     |
| I+D (diez subfunciones)      |                       21.784,00 | 2024 |               689 | Eurostat, `gov_10a_exp`, S13, España (provisional)                                                                     |
| Intereses de la deuda (01.7) |                       39.644,00 | 2024 |             1.254 | Eurostat, `gov_10a_exp`, S13, España (provisional)                                                                     |

Pensiones = 182.513,98 (contributivas de la Seguridad Social) + 8.706,91 (complemento a mínimos) + 23.383,81 (Clases Pasivas) + 3.552,67 (no contributivas) millones de euros. Sin transferencias del Estado, ni incapacidad temporal ni otras prestaciones.

## Texto visible (15-12-2026, 15:15 de Madrid; capturas en `/mnt/project-files/rcg/`)

> Gasto público desde el 1 de diciembre. Lo gastado desde la medianoche del primer día del mes, hora de Madrid, al ritmo del último año con dato de cada partida. Pensiones 8.747.670.569 € (6.918 euros por segundo, al ritmo de 2025). Sanidad 4.116.488.541 € (3.255 euros por segundo, al ritmo de 2024). Educación 2.633.717.708 € (2.083…, 2024). Defensa 569.155.266 € (450…). Transporte 1.145.028.587 € (905…). I+D 871.107.870 € (689…). Intereses de la deuda 1.585.301.157 € (1.254…). Definiciones y límites (cerrado).

## Pendiente

- IGAE: el PDF «Funcional 2020-2024» no se pudo abrir desde el entorno; Eurostat tiene el mismo año (2024). Año 2025 de la COFOG cuando se publique (`docs/PENDIENTE_DATOS.md`).
- El usuario decidirá después si el contador lleva gráfico.
- Decisiones en `docs/DECISIONES.md` (sección «Fase RCG»).
