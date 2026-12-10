# Estado de la fase R13b: valor actual en «Cobrado frente a cotizado»

Rama `fase/r13b-valor-actual`, desde `main` (45d1ec4, PR 82).

## Hecho

- Los dos ejemplos muestran el valor actual de lo cotizado (`vc_jub_2`) y de las pensiones esperadas (`vp_jub_2`, más `vp_viu_2` si hay viudedad) en la fecha de jubilación, con un interés real del 2 %; el cociente (`mwr_jub_2`), la TIR y la esperanza de vida a los 65 años (`e_R`) salen de los datos.
- `scripts/etl/m7_salidas.py` incorpora al JSON las columnas `vp_jub_1/2`, `vp_viu_1/2` y `vc_jub_1/2` del CSV de M7 (M7 y sus salidas, sin cambios).
- Selector de descuento: 2 % por defecto (no se escribe en la dirección), 1 % y «0 % (sin descontar, solo actualizado con el IPC)»; los enlaces antiguos siguen valiendo.
- «Cómo leerlo»: capitalización y descuento, por qué lo cotizado no se pondera y la renta vitalicia frente a la esperanza de vida.
- Gráfico de los ejemplos: etiquetas en su propia banda, sin cruzar la barra, también en la vista ampliada.
- Afirmación `web-cobrado-ejemplos-base-media` actualizada y `docs/claims-web.json` regenerado.
- Pruebas: unidad (ejemplos = `vc_jub_2`, `vp_jub_2`, `mwr_jub_2` del JSON; vp/vc = cociente; valor por defecto 2; orden del selector; enlaces antiguos) y Playwright (etiquetas fuera de las barras y dentro del lienzo a 1360, 768, 390 y 360 px, en ejemplos y vista ampliada; axe; estado de la dirección).

## Pendiente

Nada nuevo. Las pendientes de R13 (referencia pública del tema 9, norma de la financiación de los complementos) siguen en `docs/PENDIENTE_DATOS.md`.
