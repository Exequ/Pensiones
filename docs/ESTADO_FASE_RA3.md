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
