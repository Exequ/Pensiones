# Estado de la fase RA6: autónomos y nombre de las cotizaciones

Rama `fase/ra6-autonomos` (desde `main` en `6e51ec2`). Aplica `docs/consulta-actuarial/RESPUESTA_2026-12-22_SEGUNDA.md`. Decisiones en `docs/DECISIONES.md`, apartado «Fase RA6».

## Qué cambia

| Punto                                           | Antes                                   | Ahora                                                                   |
| ----------------------------------------------- | --------------------------------------- | ----------------------------------------------------------------------- |
| Meses exentos en el porcentaje y en los 15 años | contaban                                | no cuentan (`mesesExentosPorcentaje`, provisional, confianza media)     |
| Meses exentos en la demora                      | contaban, sin aviso                     | cuentan, con aviso (`mesesExentosDemora`, pendiente, confianza baja)    |
| Dos años dentro de los últimos 15               | desde la jubilación                     | en autónomos en alta y exentos, desde que cesó la obligación de cotizar |
| Cese de actividad anterior a 2023               | base mínima del régimen, confianza baja | igual, confianza media, sin aviso                                       |
| Nombre de las cotizaciones                      | «que dan derecho a prestaciones»        | «sin MEI ni cese de actividad»                                          |
| Mito «En promedio, sí»                          | 1,44 y 1,54                             | se añade 1,61 con dos tipos de descuento, en el desplegable             |

Lecturas: 35 en total, 19 decididas, 15 provisionales y 1 pendiente.

## Importes de la calculadora que cambian

Autónomo nacido el 1-7-1957, base de 1.500 €, en alta hasta la jubilación el 1-1-2026 (26 meses exentos). Euros al mes por paga.

| Años cotizados al llegar a la edad ordinaria (aprox.) | Ordinaria                   | Demorada            |
| ----------------------------------------------------- | --------------------------- | ------------------- |
| 20                                                    | 936,20 (mínima), sin cambio | 1.036,34 → 968,03   |
| 25                                                    | 1.289,42 → 1.208,11         | 1.421,09 → 1.339,78 |
| 30                                                    | 1.477,05 → 1.395,75         | 1.608,73 → 1.527,42 |
| 35                                                    | 1.645,93 → 1.583,38         | 1.777,60 → 1.715,06 |
| 36 y medio                                            | 1.645,93 → 1.639,67         | 1.777,60 → 1.771,35 |

- Con la demora en un pago único y unos 30 años: 15.270,39 → 14.755,26 €, y pensión de 1.477,05 → 1.395,75 €.
- Con menos de 15 años sin contar los exentos: de 936,20 € (la mínima) a no tener derecho.
- No cambia nada con la carrera completa antes de la edad ordinaria, con la pensión máxima, en la anticipada ni en el Régimen General.
- Caso de oro 21: 1.039,90 €, con 962,87 € en el aviso.

## Abierto

- Criterio oficial sobre los meses exentos en la demora.
- Seis meses del art. 322 en cada periodo posterior a un cese de actividad: hoy solo se rellena el que sigue al fin de la prestación.
- `modelos/m4/m4_financiero.py` y el LEEME de `data-raw/` siguen diciendo «con derecho a prestación»: son de solo lectura.

Detalle en `docs/PENDIENTE_DATOS.md`, apartado «Fase RS4».
