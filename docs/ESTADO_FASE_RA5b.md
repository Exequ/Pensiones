# Estado de la fase RA5b: modelos y textos (22-12-2026)

Rama `datos/modelos-v21`, un PR. Decisiones en `docs/DECISIONES.md` («Fase RA5b»). Respuesta de modelos
en `docs/consulta-modelos/RESPUESTA_2026-12-22.md`; la actuarial la guarda la fase RA5.

## Hecho

1. **Modelos.** M4 v1.1 y M5 v2.1: cuatro columnas nuevas del saldo contributivo en
   `data/proyecciones/m4-*.json`, LEEME de `data-raw/modelos-salidas/m4` al día y `LEEME_m7b.txt`
   regenerado. Al volver a ejecutar los modelos, los CSV salen iguales y las columnas anteriores no cambian.
2. **Portada.** Cuarta cifra: 5,34 puntos del PIB (saldo contributivo). La tercera dice junto al número que
   solo cuenta la parte de la cotización que corresponde a la jubilación.
3. **Proyecciones.** «Saldo contributivo» es la primera medida, con su serie observada de 2020 a 2025.
4. **Mitos.** Ratio necesaria: 2,76 frente a 2,29, con las mismas prestaciones y la misma media anual de
   afiliados en los dos lados. «En promedio, sí» se apoya en Devesa et al. (2025) (1,44) junto a M7. «En su
   mayor parte, no» habla de las dos partidas principales que exigen rentas bajas.
5. **Cobrado frente a cotizado.** La frase del dinero no cotizado dice de qué depende.
6. **STC 134/1987.** Corregido `data-raw/tc/LEEME.txt` con el antecedente 1.
7. **Contador de gasto.** Botón para pausarlo y reanudarlo.

## Pruebas

`pytest` de `modelos/m4`, `m5` y `m7`; `npm run comprobar:pr`; y a mano, los recorridos de Playwright de
la portada, el contador, accesibilidad, Mitos, Cobrado y Proyecciones.

## Límites que quedan

En `docs/PENDIENTE_DATOS.md` («Fase RA5b»): cuota de solidaridad, incapacidad temporal, Clases Pasivas y
pensiones de accidentes de trabajo sin separar.
