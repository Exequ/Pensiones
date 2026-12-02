# Estado de la fase RC «Escala del gasto en pensiones»

Rama `fase/rc-dias-de-pensiones`, desde `main` en el commit de fusión de [Exequ/Pensiones#63](https://github.com/Exequ/Pensiones/pull/63) (`21b2b0f1ac77766771bb8beb7a0639ccf3593685`). El Playwright del CI sobre ese commit terminó en verde («Interfaz (Playwright)», «Lint, tipos, tests, datos y compilación», «Compilar para Pages» y «Desplegar» en verde). Inventario: `docs/INVENTARIO_RC_ESCALA.md`. Decisiones: `docs/DECISIONES.md` y `docs/DECISIONES_ACTUARIALES.md` («Fase RC»).

## Qué se hizo

- **Paso 1, motor (hecho).** `src/engine/escala-gasto.ts`: `equivalenteEnTiempo` (gasto del concepto ÷ (gasto en pensiones del año ÷ días del año), con 365 o 366 días del calendario), `descomponerMinutos` (redondeo único al minuto más próximo, mitades hacia arriba; después, descomposición exacta en días, horas y minutos) y `saldoSobreIngresos` (para la segunda pestaña). Años distintos, sin dato, gasto en pensiones no positivo o gasto no válido dan «no convertible»; un gasto cero da cero. Pruebas con casos de oro calculados a mano, año bisiesto y casos límite (`escala-gasto.test.ts`).
- **Paso 2, datos de COFOG (hecho).** `scripts/etl/rc_cofog.py` descarga Eurostat (`gov_10a_exp`, sector S13, millones de euros corrientes, España, las diez divisiones del primer nivel) con los rótulos de la fuente y las definiciones de los glosarios y de los metadatos, con cita y ubicación. Comprueba que las diez divisiones suman el total (desvío máximo de 0,1 millones de euros) y no publica el total. Cobertura 1995-2024 (2024 provisional según la fuente; no hay 2025). Fichero: `data/internacional/eurostat-cofog-espana.json`.
- **Paso 3, página (hecho).** `src/modules/escala-del-gasto/`: tabla con las diez divisiones por código, selector de año (solo años con las diez divisiones y el gasto en pensiones), selector de división (opción neutra «Todas las divisiones»), importe propio con año de referencia (sin guardar nada), nota de magnitud, nota de perímetros y criterios distintos, nota de flujos anuales, nota de perímetro en la división 10, estados «no convertible», enlaces compartibles con pestaña, año y división (`HashRouter`), accesible y responsive. Los cuerpos de las pestañas se cargan al elegirlas.
- **Paso 4, pestaña de recaudación (hecha, parcial).** `scripts/etl/rc_recaudacion.py` descarga Eurostat (`gov_10a_taxag`, S13, cuatro categorías del SEC; 1995-2025). La pestaña muestra las cuatro definiciones de saldo del módulo de R7 a la vez, con su criterio, como porcentaje de los ingresos por cada categoría. Solo la capacidad o necesidad de financiación SEC de los fondos de la Seguridad Social (2000-2025) comparte criterio con esos ingresos; los tres saldos presupuestarios (2017-2025) figuran como «No convertible». No hay datos de la Agencia Tributaria (caja) ni de derechos reconocidos del Estado (ver `docs/PENDIENTE_DATOS.md`).
- **Paso 5, neutralidad y definiciones (hecho).** Cuatro definiciones nuevas del módulo (`division-cofog`, `tiempo-equivalente-de-gasto-en-pensiones`, `recaudacion-por-impuestos-sec`, `saldo-sec-sobre-recaudacion`), sin dígitos, pintadas con `DefinitionById`; prueba de neutralidad (`scripts/escala-procedencia.test.ts`: valoraciones, veredictos, verbos de prioridad y ninguna caja «Interpretación»).
- **Paso 6, documentación (hecho).** Este fichero, el inventario, `DECISIONES*.md`, `PENDIENTE_DATOS.md`, `data/README.md`, once afirmaciones nuevas en `docs/claims-web.json` (`web-rc-*`) y enlace desde el menú («Comparar y contrastar») y la portada.

## Denominador

La serie de gasto en pensiones contributivas con complemento a mínimos de la ejecución del presupuesto de la Seguridad Social (filas «SUMA DE PENSIONES» y «COMPL. A MÍNIMOS PENSIONES CONTRIBUTIVAS», obligaciones reconocidas), la misma que usan «Financiación y déficit» y «La hucha» (definición `gasto-pensiones-contributivas-con-complemento` con `DefinitionById`). Años: 2017-2025; el selector de la tabla ofrece 2017-2024 (los años con COFOG) y el importe propio admite 2017-2025. No se une a la serie de la liquidación de 2010-2016 y no hay selector de denominador.

## Peso de la página

Medido con Playwright sobre `vite preview` (bytes sin comprimir y con gzip, peticiones; escritorio):

| Momento                                                        | Sin comprimir | Gzip    | Peticiones |
| -------------------------------------------------------------- | ------------- | ------- | ---------- |
| Portada, antes (`main`)                                        | 466.490       | 255.213 | 6          |
| Portada, después (alta de la sección en el menú y el índice)   | 469.838       | 256.322 | 6          |
| Página nueva, al cargar (primera pestaña)                      | 1.545.093     | 451.160 | 35         |
| Página nueva, tras elegir la segunda pestaña (cuerpo diferido) | 1.564.664     | 456.368 | 36         |
| «Financiación y déficit» (`main`), al cargar, como referencia  | 1.426.809     | 487.915 | 33         |

La primera pestaña reutiliza los cargadores de «Financiación y déficit» (denominador) y la segunda añade su fichero de datos y su cuerpo (unos 20 kB) solo al elegirla.

## Afirmaciones

Once nuevas (`web-rc-*`): siete verificadas y cuatro pendientes (perímetro de la división de protección social frente al denominador, perímetros y criterios distintos del numerador y el denominador, correspondencia de las categorías del SEC con los impuestos españoles y nombre «déficit contributivo»). Pendientes en `docs/claims.json`: cuarenta de cuatrocientas setenta (tope: setenta).

## Qué quedó pendiente

Ver `docs/PENDIENTE_DATOS.md` («Fase RC»): ingresos por impuestos con criterio de caja (Agencia Tributaria) y con derechos reconocidos (Estado), correspondencia de las categorías del SEC con los impuestos españoles y traducción oficial de los rótulos de COFOG.

## Batería local

`npm run lint` (incluye `validate:data`), `npx tsc -b --force`, `npm test` (3.616 pruebas, todas correctas), `npm run build` y Playwright completo tras el último cambio de código: 802 correctas y 8 fallidas, las 8 conocidas de `e2e/sitio.spec.ts` (radios de los `INPUT` de `SegmentedPills`, rutas `/cotizantes-y-pensionistas`, `/diseno`, `/financiacion-y-deficit` y `/hucha`, en escritorio y móvil), que pasan en el CI. Todas las pruebas de `e2e/escala-rc.spec.ts` y todas las rutas de la página nueva pasan. Capturas revisadas a 1360 y 390 px de las dos pestañas.
