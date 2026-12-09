# Estado de la fase M7 «Cobrado frente a cotizado» (MWR o FdEA, y TIR)

Rama `fase/m7-cobrado-cotizado`, desde `main` tras fusionar
[Exequ/Pensiones#73](https://github.com/Exequ/Pensiones/pull/73) (rama `datos/m7-especificacion`:
especificación, descripción, tolerancias, casos de oro, tabla del Excel y script de referencia).
Decisiones: `docs/DECISIONES.md` («Fase M7»). Dudas actuariales: `docs/DECISIONES_ACTUARIALES.md`
(«M7 (consulta)»). Huecos de datos: `docs/PENDIENTE_DATOS.md`. Diferencias: `docs/DISCREPANCIAS.md`.

## Hecho

1. **Error del Excel del tema 4 confirmado** con openpyxl (solo lectura): hoja del caso de 70 años,
   fila 39 (edad 50), el producto termina en AA57 y no en AA58; es la única fila irregular. M7 y el
   script de referencia reproducen el Excel con y sin el error.
2. **`modelos/m7/m7_cobrado_cotizado.py`**: carrera de las personas A, B y C (cohorte de 1961),
   pensión inicial del motor de la web (`scripts/m7-pension-inicial-motor.ts`), recalculada en
   Python; cotizaciones reales; VC_J, VC_A, VP, VPV, MWR, TIR, pensiones equivalentes, e_R, ä_R(2 %)
   y edad de recuperación; tres mortalidades (INE de cohorte, INE de periodo de 2024, pensionistas
   con k·q); recorrido completo del paso 7 (144 combinaciones); contraste con el tema 9.
3. **M1**: `exportar_qx_proyectadas`, sin cambiar ningún resultado (tests y CSV idénticos).
4. **Pruebas** `modelos/m7/test_m7.py`: 400 (396 pasan, 3 fallan, 1 omitida). Fallan EX-PM70S y
   EX-PM70D (mujeres a los 70 años: +1,15e-3 y +1,29e-3 con tolerancia 1e-3, por la tabla INE 2020
   de mujeres, que en el repositorio es otra edición que la del Excel) y el ä65 implícito del
   cuartil alto de mujeres (la especificación da 20,7315; el cálculo, 20,7314496). Omitida: la
   concordancia de la cohorte prospectiva con M5 (no implementada).
5. **Salidas** `m7_resultados.csv`, `m7_resumen.csv`, `m7_contraste_tema9.csv` y
   `LEEME_ejecucion.txt` (parámetros, tratamiento de los datos que faltan, commit y huellas); README
   de M7 y `modelos/README.md` actualizados.

## Pendiente

- **Las nueve dudas de la sección 11** de la especificación y cuatro nuevas
  (`docs/DECISIONES_ACTUARIALES.md`): todos los resultados son provisionales.
- **Datos**: Órdenes de cotización de 1986-1999 (bases mínima y máxima, tipos), base media del RG
  anterior a 2018, tabla INE 2020 exacta del Excel (sobre todo la de mujeres) y tablas de
  pensionistas VVRP15-20.
- **Cohorte prospectiva de 2001** (prioridad 2 de la especificación) y su concordancia con M5.
- **Palancas de la sección 8** sin interfaz propia: edad de alta y de jubilación, lagunas,
  múltiplo de la base, revalorización sobre el IPC y MEI dentro. El modelo admite tipo, descuento,
  mortalidad, k, porcentaje y diferencia de edad de la viudedad y multiplicador de cotizaciones.
- **Integración en la web**: fase R13 (no se ha tocado el código web).

## Texto del lector (`M7_descripcion.md`, sin tocar)

Puntos que no coinciden con la implementación, para el autor:

- §4 «Datos de entrada» enumera las bases y los tipos «de cada año»: en el repositorio empiezan en
  2000 (la base media en 2018) y M7 aplica el tratamiento de `docs/PENDIENTE_DATOS.md`.
- §9 «Ejecución»: además de M1 y M5, M7 necesita Node (`npm ci`) para el motor de la web.
- §5 «La carrera: … años sin cotizar»: M7 v1 no admite lagunas (las personas tipo no las tienen).
- §6 y §7: «Personas tipo: pendiente» y «Contra el simulador / contra un cálculo publicado:
  pendiente de la primera ejecución»: ya hay resultados (`m7_resumen.csv`) y contraste
  (`docs/DISCREPANCIAS.md`).

## Actualización de la fase RA2 (2026-12-09)

La consulta actuarial del 9-dic-2026 cambia M7 así (decisiones en `docs/DECISIONES.md`, «Fase RA2, M7»; diferencias en `docs/DISCREPANCIAS.md`):

- **A9**: bases y tipos de 1986-1999 de las órdenes del BOE (en `data-raw/boe/`), ya en `data/parametros`. Ya no faltan; sigue faltando el IPC anterior a 1992 (valor real plano de esos años).
- **A1**: tipo imputable año a año (cociente jubilación / prestaciones contributivas × tipo total); el 18,5 % es una variante.
- **A4, A5, A6**: principal sin complemento; cónyuge con pensión propia y variante del 60 %; k con la media INE 2015-2019.
- **A10**: contraste con el tema 9 descompuesto; quedan 0,27-0,31 puntos sin explicar. **Confianza baja.**
- Pruebas: 3 fallan (las mismas que antes); el resto pasa, con 9 pruebas nuevas.

