# Estado de la fase RA3 «Segunda ronda de la consulta actuarial» (10-dic-2026)

Rama de trabajo: `fase/ra3-segunda-ronda`. Dos PR: (1) M7 y A10; (2) textos de la web.

## PR 1 · M7 y A10

Hecho:

- Respuesta registrada en `docs/consulta-actuarial/RESPUESTA_2026-12-10.md` y en `docs/DECISIONES_ACTUARIALES.md`.
- Prueba de la TIR nominal con la configuración del tema 9, con la tolerancia (±0,05 puntos) escrita antes de calcular: **5 de las 8 comparaciones de base mínima y máxima dentro y 3 fuera** (persona A, de +0,052 a +0,060 puntos). **M7 sigue en confianza baja.** Salida: `modelos/m7/m7_contraste_tema9_nominal.csv`.
- Deflactor implícito: tema 2,19-2,21 %; M7 2,48-2,54 % con la pensión en euros de 2023 (el contraste de RA2) y 2,20-2,25 % con la pensión en euros de 2026. El hueco de la TIR real venía de comparar la pensión de 2023 en euros de 2023 con cotizaciones en euros de 2026.
- Persona A: la Ts del tema implica 725,12 €/mes frente a 706,43 de M7. Descartados: complemento a mínimos, base mínima de referencia y lagunas. Lectura que más se acerca, sin confirmar: actualización anual con el IPC medio de 2021 (724,51 €). `modelos/m7/m7_diagnostico_persona_a.csv`.
- Variante de pagos mensuales fuera del contraste; LEEME y README de M7 actualizados.

Pendiente: la hoja de cálculo del autor con los flujos año a año (`docs/PENDIENTE_DATOS.md`, A10).

## PR 2 · Textos de la web

Hecho (cada artículo se comprobó en `data-raw/boe/trlgss-2015-consolidado.txt` antes de redactar):

- **B1**: leyenda de la fórmula de la jubilación con las cifras de un mismo año (periodo, bases que cuentan y divisor; los de 2037; la opción de la DT 4.ª.7 hasta 2043), todo desde `data/`; índice «el primero se cuenta hacia atrás» (art. 209.1); integración de lagunas (art. 209.1.b) en la nota.
- **B3**: demora con el texto del art. 210.2.a; gran incapacidad con la base «correspondiente a la contingencia de la que derive…» y el mínimo del 45 % (art. 196.4), dato `gran-incapacidad-complemento-minimo-pct`.
- **B6**: motivo nuevo del complemento a mínimos; en `gasto-frente-a-financiacion`, «salvo las aportaciones que la ley de presupuestos asigna a un fin concreto» (art. 12 de la Ley 31/2022, la última de Presupuestos publicada; `data-raw/boe/LPGE-2023-art12.txt`).
- **B9**: `deuda-mas-transferencias-acumuladas` se mantiene, con el aviso visible junto al gráfico.
- **B43**: motivo de `jubilacion.maximaDesde2051` reformulado.
- **Confianza en palabras**: `src/engine/confianza-palabras.ts` (alta ≥ 85 %, media ≥ 65 %, baja por debajo, por el límite inferior del porcentaje); los datos de origen no cambian.
- **B20**: línea visible «Población de quince a sesenta y cuatro años…». El INE no respondió (503), así que no se ha podido buscar la edad simple por nacionalidad (`docs/PENDIENTE_DATOS.md`).
- **B28 d**: la cita se comprueba en el PDF de `data-raw/oecd` (página 204 del PDF); la afirmación `web-def-edad-jubilacion-ocde-literal` pasa a verificada. La descarga directa sigue dando 403.
- **Cierres de afirmaciones** con fuente y respuesta «OK»: `web-tu-pension-base-sugerida`, `web-sis-perimetro-gasto`, `web-rc-gf10-incluye-pensiones-denominador`, `web-rc-numerador-denominador-perimetros`, `web-rc-deficit-contributivo-definicion`.

No aplicado: la cita «art. 59 TRLGSS» dentro del texto de la definición del complemento (la prueba de definiciones prohíbe citas de artículos en ellas); B11 (las doce definiciones siguen sin texto aportado); `web-fin-complementos-hipotesis` (depende de B45).
