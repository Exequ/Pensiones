# Estado de la fase RS: «Tu pensión» con jubilación anticipada y demorada

Rama `fase/rs-anticipada-demora` (desde `main`, PR n.º 83). Decisiones en `docs/DECISIONES.md`, apartado «Fase RS».

## Inventario del motor frente a la interfaz (antes de la fase)

| Motor (`motor.jubilacion`)                                              | Interfaz antes | Interfaz ahora                                                |
| ----------------------------------------------------------------------- | -------------- | ------------------------------------------------------------- |
| `ordinaria`                                                             | Sí             | Sí (sin cambios)                                              |
| `anticipada-involuntaria` (art. 207; coeficientes, tope del art. 210.4) | No             | Sí, con meses de demandante de empleo y cese por causa tasada |
| `anticipada-voluntaria` (art. 208; coeficientes, salvaguarda DT 34.ª)   | No             | Sí                                                            |
| `demorada` (art. 210.2; porcentaje adicional)                           | No             | Sí, solo con porcentaje adicional                             |
| `demorada` con tanto alzado o mixta (`opciones.demora`)                 | No             | No ofrecida (limitación visible)                              |
| `parcial`                                                               | No             | No ofrecida (limitación visible)                              |
| Subsidio de desempleo en la voluntaria (art. 208.3)                     | No             | No pedida (limitación visible)                                |
| Jubilación flexible y activa, colectivos especiales                     | —              | Constan en `LIMITACIONES` del motor, como antes               |

Salidas del motor que se muestran: `requisitos` (con el porqué y la norma de cada uno), pasos `coeficiente-reductor`, `coeficiente-sobre-limite`, `tope-trimestres`, `salvaguarda-dt34`, `demora-*`, pensión, estado (`maxima`) y las lecturas.

## Qué se ha hecho

- Selector de modalidad, edad en años y meses con la fecha resultante y campos propios de la anticipada por causa no imputable.
- Bloque de resultado: título, frase, requisitos incumplidos a la vista, cifras que cambian con su base legal, tabla frente a la ordinaria (euros y %), efecto de la pensión máxima, lecturas A y B de la DT 34.ª y gráfico «Pensión según la edad de jubilación» con tabla alternativa. Apoyo en desplegables cerrados.
- Enlace compartible con `mod`, `edad`, `dem`, `cese`; la ordinaria no escribe nada nuevo y los enlaces antiguos siguen valiendo.
- `motor.jubilacion` y los casos de oro no cambian: solo se añade `motor.fechaEdadOrdinaria` a la fachada.

## Pruebas

- `src/engine/comparar-modalidad.test.ts`, `src/modules/tu-pension/modalidades.test.ts`, `Modalidades.test.tsx` y `neutralidad.test.ts` (textos y desplegables, valoraciones y frases sobre la postura de la web); `src/app/voz-rutas.test.tsx` recorre las tres modalidades.
- `e2e/tu-pension-modalidades.spec.ts`: cada modalidad, requisitos incumplidos, errores de edad, lectura A y B, estado en la dirección, enlaces antiguos, axe y desbordes a 1360, 768, 390 y 360 px.

## Afirmaciones

`docs/afirmaciones-web/30-tu-pension-modalidades.json`: cuatro afirmaciones verificadas (coeficientes, requisitos, tope del art. 210.4 y porcentaje adicional de la demora). Los artículos se contrastaron con `data-raw/boe/trlgss-2015-consolidado.txt`. Ninguna queda pendiente; la duda de la DT 34.ª sigue pendiente de revisión como antes.

## Fuera de la fase

Jubilación parcial, demora con tanto alzado o mixta, subsidio de desempleo en la voluntaria, jubilación flexible y activa, incapacidad y familiares: no se implementan.
