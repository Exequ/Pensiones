# Estado de la fase RD «Descargas automáticas para M7 y R13» (10-dic-2026)

Rama: `fase/rd-descargas-m7`. Detalle de cada descarga, con URL, código de respuesta y SHA-256: `data-raw/rd/LEEME-rd.txt`.

## Hecho

- **IPC 1986-1991**: serie IPC2401 del INE (ya en `data-raw/`, desde 1954); `data/parametros/ipc-indice-mensual-1986-1991.json` (enlazado, confianza media; `scripts/etl/ipc_1986_1991.py`). M7 lo usa: la pensión no cambia; la TIR cambia como mucho 0,035 puntos (persona C, de 2,88 % a 2,84 % a la jubilación).
- **B20** (web): población de 16 a 64 años por nacionalidad (147 series por edad simple, 2002-2025) en `data/demografia/poblacion-nacionalidad-ine.json`; la página de afiliados por nacionalidad y la definición «población × tasa» usan 16 a 64 años (`scripts/etl/poblacion_16_64.py`).
- **A5**: diferencia media de edad de los contrayentes 2,47-2,61 años (2016-2025).
- **A7**: Devesa et al. (2025) y IAE (2025) leídos; definición literal, tipos de descuento (2,24 % cotizaciones, 1,22-1,23 % pensiones), resultados y correspondencia con M7 en `docs/DECISIONES_ACTUARIALES.md`; contraste no bloqueante en `docs/DISCREPANCIAS.md`. La web no cita esas publicaciones: no hay cita que corregir.
- **VVRP15-20**: no conseguidas. El artículo de acceso abierto da solo la esperanza de vida a 65 y 75 años por nivel de pensión; `m7_comparacion_le65_pensionistas.csv` contrasta k·q con ella (grupo alto, 1,1 años por encima).
- **Paso 3**: diagnóstico del tipo imputable (C y A) en `docs/DISCREPANCIAS.md` y `modelos/m7/m7_diagnostico_tipo_tema9.csv`: el tipo del tema baja la TIR 0,17-0,18 puntos (C) y 0,19-0,20 (A) frente al de M7; en C lo compensa algo de tamaño equivalente a pagar las cotizaciones a final de año; en A, la pensión inicial (+2,6 % en el tema). No hay una explicación común.
- **M7**: confianza **baja** (sin cambio: 5 de 8 comparaciones nominales dentro de ±0,05 puntos).

## Limitaciones

- La TIR real del contraste con el tema 9 de la persona C se aleja 0,04 puntos más por el IPC de 1986-1991 (de −0,02/−0,03 a −0,06/−0,07).
- Las series por edad simple no traen los provisionales de 2026: B20 llega a 2025 (los afiliados de la página también).
- Las tres pruebas de pytest que fallan en M7 son las conocidas.

## Pendiente (descargas manuales del usuario)

Ver `docs/PENDIENTE_DATOS.md`, sección «Fase RD».
