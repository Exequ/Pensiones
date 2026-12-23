# Respuesta de la consulta actuarial (23-dic-2026)

Texto del revisor para la fase MT2 (revalorización consolidada y tarjetas 8, 11 y 13 de «Mitos y realidades»). Lo aplicado, lo que se comprobó en las fuentes y lo que no se pudo leer están en `docs/DECISIONES.md` («Fase MT2»).

## 1. Motor: revalorización consolidada

Crear una serie consolidada de revalorización (2018: 1,7 %, Ley 6/2018 DA 51.ª y RDL 28/2018 art. 1.1; 2021: 2,5 %, RD 65/2022 art. 4). Usarla donde se acumulan revalorizaciones (`supervivencia/causante.ts` y cualquier otro uso). Revisar «Reformas» y «Cómo se calcula»: distinguir la subida inicial de la consolidada. Añadir pruebas, incluida una viudedad desde 2022 con pensión del causante de 2017 o anterior.

## 2. Tarjeta 11 (revalorización e IPC)

Usar la serie consolidada. Respuesta: «No siempre. Desde 2011 la revalorización general supera al IPC medio en 8 de 15 años, pero en el conjunto queda un X % por debajo de los precios. Si se cuenta que la subida llega con un año de retraso, la diferencia es del Y %. Casi toda viene de 2011, cuando se suspendió la revalorización. Las pensiones de hasta 1.000 euros subieron más en 2013 y perdieron menos.» X e Y calculados (se esperan 3,2 y 0,6). Mostrar la variante de 2013 (2 %) y el efecto del año de partida (desde 2012 y desde 2014).

## 3. Tarjeta 8 (personas mayores)

Respuesta: «No, por renta y por vivienda. En 2025 la tasa de riesgo de pobreza de las personas de 65 y más años es del 16,4 %, por debajo de la general (19,5 %) y de la de los menores de 18 (28,4 %). Su renta mediana supera ligeramente a la del conjunto. El 87,6 % vive en vivienda propia, frente al 44,9 % de 30 a 44 años. Desde los 75 años, la tasa de pobreza es casi la general.»

- Medida principal de renta: mediana de mayores frente al total (ilc_di03, 80 % en 2005 y 105 % en 2025). Pensión frente a salario queda como dato secundario, también en 12 pagas.
- Añadir la sensibilidad al umbral (40, 50, 60 y 70 %), alquiler imputado y gastos de vivienda, y la diferencia entre AROPE y OCDE (umbral, escala y edad). No comparar AROPE entre edades.
- Vivienda: añadir la cifra sin quienes viven con sus padres y que son solo dos años.
- Calcular con los microdatos de la ECV 2025 las tasas por grupo de edad con escala OCDE modificada, raíz cuadrada y por persona, al 50 y 60 %.
- Quitar «pendiente de revisión» solo si las otras escalas mantienen el «no».

## 4. Tarjeta 13 (cotizantes y solvencia)

Fuente principal, Garvey et al. (2023), Public Money & Management 43(8), 783-792, doi 10.1080/09540962.2022.2144362; el documento de 2021 solo para la sensibilidad y sin citar la frase que no está en el artículo. Contrastar con afiliados por pensionista, no por pensión. Mostrar 2014, 2015, 2017 y 2018. Decir el descuento (4,14 % nominal, 2,10 % real) y que la revalorización no consta en el artículo; con el 2 % de la tabla de sensibilidad el indicador sería 0,6628. Añadir: «No significa que tener más cotizantes empeore la solvencia: los compromisos crecieron más que los activos». Quitar «pendiente de revisión».
