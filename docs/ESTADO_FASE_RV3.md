# Estado de la fase RV3 (21-12-2026)

Rama `fase/rv3-portada-tu-pension`, un PR. Decisiones en `docs/DECISIONES.md` («Fase RV3»).

## Hecho

1. **Portada, bloque «Tu pensión futura no está garantizada por lo que cotizas»**: titular de cada cifra = número + sujeto (`h3.esencial-titular`), resto de la frase debajo.
   - «75,0 % del gasto en prestaciones contributivas de 2025» / «lo pagan las cotizaciones. Faltan 57.506 millones de euros, el 3,40 % del Producto Interior Bruto (PIB).»
   - «7 leyes y decretos-leyes» / «han cambiado la fórmula de la pensión de jubilación o la revalorización de las pensiones desde la reforma de 2011 (Ley 27/2011).»
   - «1,32 a 1,81 euros cobrados por cada euro cotizado» / «para la jubilación de quien se jubila en 2026 con carrera completa, …»
   - «5,20 puntos del PIB más en 2050 que en 2025» / «es lo que la proyección de la web, con la ley actual, añade a la diferencia …»
2. **«Tu pensión» → «Calcula tu pensión»** (ruta sin cambios).
3. **Lecturas**: retirados selectores, estados, motivos, comparación, restablecer, lista de decididas/provisionales y el apartado «Lecturas» de Metodología. Línea «Se aplica X. Con Y, la pensión sería Z.» solo para las pendientes que cambian el importe. URL con `lec=` aceptadas.
4. **Siglas con nombre completo** en la primera mención (prueba por rutas).
5. Pruebas: unitarias nuevas y actualizadas; Playwright de portada y de «Calcula tu pensión» (axe a 1360 y 390 px); `docs/claims*.json` regenerados.

## Comprobaciones

- Casos de oro y pruebas del motor sin cambios; `src/engine/config/lecturas-por-defecto.json` sin tocar.
- Capturas de la portada a 1360 y 390 px revisadas.

## Pendiente / límites

- El contador de gasto (OTAN, COFOG) pertenece a RCG3.
- `receta.ts` sigue calculando la comparación entre lecturas en la respuesta del motor; ya no se muestra.
