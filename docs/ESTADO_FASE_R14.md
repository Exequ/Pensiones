# Estado de la fase R14 «Cotizantes»

Rama `fase/r14-cotizantes`, desde `main` tras comprobar que el CI y el despliegue del commit de fusión de [Exequ/Pensiones#61](https://github.com/Exequ/Pensiones/pull/61) terminaron en verde. Inventario: `docs/INVENTARIO_R14_COTIZANTES.md`.

## Qué se hizo

- **B (hecho)**: cociente de afiliados a último día de diciembre entre pensiones a 1 de enero siguiente con las Principales Series del Ministerio de Trabajo, desde 1982, en un gráfico propio con la regla del cambio de 1996 en orfandad, el gráfico de las dos series, el contraste con la Seguridad Social calculado en la web y su definición.
- **C (hecho, 2016-2025)**: pensión media de las altas entre la de las bajas por clase (BEL, PEN-10 y PEN-11), con su definición.
- **A (hecho)**: afiliados medios por nacionalidad (tabla 2m de PXWeb; TOTAL = todas las nacionalidades y 724 = nacionalidad española, confirmado con las notas explicativas de los PX-Web y con el contraste del total), aportación a la variación anual y descomposición «población × tasa» con la población del INE.
- **Paso 4 (pendiente)**: no se encontró fuente oficial que afirme la influencia de contrato y jornada; no se escribe el párrafo.
- **Paso 5 (hecho)**: documentación, afirmaciones y dudas actuariales.

## Batería local, CI y despliegue

Constan en el informe final de la sesión y en el PR.
