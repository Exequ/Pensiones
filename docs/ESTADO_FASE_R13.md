# Estado de la fase R13: página «Cobrado frente a cotizado»

Rama `fase/r13-cobrado-cotizado`, desde `main` (b1b5cd5, PR 81). Ruta: `#/cobrado-frente-a-cotizado`,
en el grupo «Cómo funciona» del menú.

## Hecho

- **Datos**: `scripts/etl/m7_salidas.py` copia las salidas de M7 a `data/proyecciones/m7-*.json`
  (resultados, resumen, variantes, contraste con el FdEA publicado y contraste con el tema 9), con
  esquema propio `ArchivoSalidaM7`, commit del modelo y de la ejecución, huella del CSV y
  `confidence: baja`. `scripts/etl/fdea_devesa_2025.py` extrae y comprueba las cifras y citas de
  Devesa et al. (2025) en `data/sistema/fdea-devesa-2025.json`. La prueba
  `scripts/proyecciones-m7.test.ts` compara cada celda con su CSV.
- **Página**: aviso de confianza baja siempre visible; dos ejemplos (base media, hombre y mujer)
  con dos barras cada uno y «por cada euro cotizado…» con la TIR; selectores de persona, sexo,
  viudedad, tipo, mortalidad y descuento con estado en la dirección; gráfico de las seis personas
  tipo; «Según Devesa et al. (2025)…» con tabla y diferencias de método plegadas; apoyo plegado
  (cómo leerlo, qué no se puede concluir, limitaciones, personas tipo y supuestos, contraste con el
  tema 9, definiciones).
- **Definiciones** nuevas: `cobrado-frente-a-cotizado`, `rentabilidad-implicita-tir`,
  `cociente-cobrado-cotizado`, `tipo-imputable-a-jubilacion`.
- **Enlaces**: tarjeta de «Mitos» `jubilados-cobran-mas-de-lo-cotizado` y «Tu pensión»
  (limitaciones). M7 en «Metodología» (tarjeta del modelo) y Fedea en «Fuentes».
- **Afirmaciones**: `docs/afirmaciones-web/29-cobrado-cotizado.json` (cinco; tres verificadas y dos
  pendientes: la referencia pública del tema 9 y la norma de la financiación del complemento).
- **Pruebas**: `src/modules/cobrado-frente-a-cotizado/cobrado.test.tsx`,
  `scripts/cobrado-procedencia.test.ts`, `scripts/proyecciones-m7.test.ts`,
  `e2e/cobrado-r13.spec.ts` (axe a 1360, 768, 390 y 360 px con los desplegables abiertos). Las
  pruebas de voz, frases meta, gráficos y plegables recorren la ruta nueva por `SECCIONES`.

## Contradicciones con `modelos/m7/M7_descripcion.md` (no se ha tocado)

1. Llama **FdEA** a las dos medidas del cociente; según A7 solo la «a la jubilación» corresponde al
   FdEA publicado, y la web no da ese nombre a la vista desde el inicio de la vida laboral.
2. Habla de una **segunda generación** de prueba (la que empieza a cotizar en 2026) que las salidas
   no tienen.
3. La sección 6 dice que los valores de las personas tipo están **pendientes**, aunque la ejecución
   del 10-dic-2026 los da.
4. La mortalidad de pensionistas se describe como calibrada con el tema 4; el LEEME calibra k con la
   media de las tablas INE de periodo 2015-2019 (el objetivo sigue siendo la ä65 del tema 4).
5. Ofrece edad de inicio, jubilación, lagunas y base modificables, y la mortalidad INE de un año; la
   ejecución tiene carreras fijas, y la página no ofrece la mortalidad INE de periodo.

La pensión actuarialmente equivalente y la edad de recuperación sí están en `m7_resultados.csv`;
la página no las muestra (no se pidieron).

## Pendiente

- Referencia pública de las TIR del tema 9 y norma de la financiación de los complementos a mínimos
  (`docs/PENDIENTE_DATOS.md`, «Fase R13»).
