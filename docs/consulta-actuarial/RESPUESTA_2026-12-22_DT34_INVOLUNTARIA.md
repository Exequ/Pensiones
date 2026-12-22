# Encargo del 22-12-2026: DT 34.ª en la jubilación anticipada involuntaria (fase RA7)

Texto del encargo, tal como se recibió. Qué se ha hecho con él: `docs/ESTADO_FASE_RA7.md`.

Reglas: probar todo y comprobar que funciona, y encargaros del trabajo de GitHub (rama, PR, CI y merge squash). PR de uno en uno, actualizando con main antes. No cites en la web ninguna sentencia, criterio ni resolución sin haberlo descargado y leído.

HILO · RA7 · DT 34.ª en la jubilación anticipada involuntaria. Rama: `fase/ra7-dt34-involuntaria`.

**Contexto**: la ley (DT 34.ª.2 y art. 210.3, párrafo 2.º, TRLGSS) solo prevé los cuadros para la anticipada voluntaria, pero el criterio de gestión 4/2024 del INSS, de 4-3-2024, los extiende a la involuntaria cuando dan más pensión.

**Qué programar**, en la anticipada involuntaria del Régimen General, cuando se cumplan las tres condiciones: la pensión por la regla general supera la máxima, hay al menos 35 años cotizados y el anticipo es de 1 a 24 meses, con hecho causante de 2024 a 2033:

- El resultado es el mayor de: (a) pensión × (1 − coeficiente del art. 207.2), con el tope del art. 210.4; y (b) pensión máxima × (1 − coeficiente del cuadro de la DT 34.ª.2 del año).
- Lectura provisional. Cuando gane (b), línea de aviso: «La Seguridad Social aplica aquí los coeficientes de la jubilación voluntaria porque dan una pensión mayor. Es un criterio suyo, no una regla de la ley».
- No se aplica a autónomos ni a quien se jubila voluntariamente cobrando el subsidio por desempleo (art. 208.3): anotar esto último en `docs/PENDIENTE_DATOS.md`.

**Comprobaciones** (máxima de 2026: 3.359,60 €; menos de 38 años y 6 meses cotizados; importe por paga, regla actual frente a la nueva):

| Meses de anticipación | Regla actual | Regla nueva |
| --------------------: | -----------: | ----------: |
|                     6 |   3.233,61 € |  3.295,77 € |
|                    12 |   3.174,82 € |  3.257,13 € |
|                    22 |   2.897,66 € |  3.117,71 € |
|                    24 |   2.855,66 € |  3.053,88 € |

Si alguna no sale, decir por qué antes de cambiar nada. Añadir casos de oro.

Intentar descargar el criterio 4/2024 y la resolución de la Secretaría de Estado de 24-3-2026. Si se consiguen, comprobar el texto y añadir la referencia; si no, aplicar igualmente la lectura, sin citarlos, y anotarlo.

En el informe, decir qué importes de la calculadora cambian, de cuánto a cuánto.
