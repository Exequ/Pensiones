# Estado de la fase RC4: citas de las 73 normas restantes (15-dic-2026)

Rama `fase/rc4-normas`. Objetivo: descargar el texto oficial de las 73 normas que RC2 dejó en `docs/PENDIENTE_DATOS.md` («Fase RC2») y comprobar cada cita de `/data`: número de artículo o disposición, fecha, cita literal y vigencia en la fecha a la que se aplica. Corregir solo lo que no coincida.

## Cómo se comprobó

- **Textos.** XML del documento original del BOE (`https://www.boe.es/diario_boe/xml.php?id=<id>`), descargado el 15-12-2026 en `data-raw/boe/`; URL, fecha y SHA-256 de las 73 en `data-raw/boe/LEEME-rc4.txt` (ningún fichero existente tocado).
- **Qué se comprobó de cada cita** (`python3 -I scripts/etl/comprobar_citas_rc4.py [--json salida.json] [identificadores]`, que importa el de RC2): que la cita literal consta en el texto (si la comparación estricta falla, sin espacios ni signos y por trozos en orden); bajo qué artículo, disposición o anexo consta, también en las filas de tabla; que la ubicación del dato coincide con ese encabezado y con el apartado cuando lo nombra; que el valor consta en la cita o en la tabla que la sigue; que el título de la fuente es el del BOE.
- **Vigencia**, por familias: órdenes de cotización (22; «con efectos desde el día 1 de enero de» el año del dato, ninguna excepción); reales decretos del SMI (22; «surtirá efectos durante el período comprendido entre el 1 de enero y el 31 de diciembre» del año del dato, salvo 2004, véase abajo); reales decretos de revalorización (16; el ejercicio del título es el año del dato); leyes y reales decretos-ley del IPREM (el rótulo «IPREM para [año]»); RDL 18/2019 (en vigor al día siguiente; su artículo 7 rige «desde el 1 de enero de 2020») y RDL 1/2025 (los artículos 64 a 66 «producirán efectos económicos desde el día 1 de enero de 2025»).
- **Pruebas.** `scripts/citas-rc4.test.ts` (13 casos): SHA-256 de los 73 ficheros, el comprobador sin discrepancias, cada corrección en el texto oficial, las notas de 2004 y que ningún dato de las 73 normas conserva una ubicación genérica.

## Resultado

| Resultado           | Normas | Detalle                                                                                                                                                                         |
| ------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Correctas**       | 43     | Ubicación y cita coinciden con el texto oficial.                                                                                                                                |
| **Precisadas**      | 20     | La ubicación era genérica («Artículo sobre el IPREM», «Artículo o anexo sobre la pensión no contributiva»…): 77 datos con su artículo, apartado, disposición adicional o anexo. |
| **Corregidas**      | 10     | Ubicación que no coincidía (abajo): 155 datos.                                                                                                                                  |
| **No localizables** | 0      | Las 73 se descargaron y las 575 citas de datos constan en el texto (16 solo tras comparar sin signos: tablas antiguas con puntos de relleno y rótulos «Art. 3:»).               |

**Valores afectados: ninguno.** No ha cambiado ninguna cifra: solo el campo `location` de 232 datos y cinco notas de vigencia de 2004. Tampoco hay ninguna cita mal hecha que afecte a un valor.

### Correcciones

| Norma                                                                                                                        | Antes                   | Después                                             | Por qué                                                                                                       |
| ---------------------------------------------------------------------------------------------------------------------------- | ----------------------- | --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| RD 2/2004 y RD 2350/2004 (revalorización de 2004 y 2005)                                                                     | Artículo 3.1            | **Artículo 2.1**                                    | El artículo 2 es «Importe de la revalorización»; la numeración del 3 viene de las normas de 2006 en adelante. |
| Órdenes ESS/106/2014 y ESS/86/2015 (tipos de 2014 y 2015)                                                                    | Artículo 4.a)           | **Artículo 4.1**                                    | El tipo de contingencias comunes es el apartado 1; el artículo 4 no se divide en letras.                      |
| RDL 18/2019 (base máxima de 2020)                                                                                            | «Artículo de prórroga…» | **Artículo 7.2** (remite al art. 3 del RDL 28/2018) | La prórroga es el apartado 2 del artículo 7.                                                                  |
| RD 2007/2009, 1045/2013, 1107/2014, 1170/2015 y RDL 1/2020 (cuadro de mínimas, límite de ingresos y pensión no contributiva) | Anexo I                 | **Anexo**                                           | Tienen un único anexo sin numerar (148 datos).                                                                |

Las precisadas son: IPREM (nueve leyes de presupuestos, disposición adicional; RDL 3/2004, art. 2; RDL 1/2008, art. 1), límite máximo de percepción (art. 2.2 o 3.2 de los reales decretos de revalorización; anexo I en 2017 y 2018; art. 1 del RDL 1/2020; art. 64 del RDL 1/2025), límite de ingresos de los complementos por mínimos (art. 5.3 o 6.3) y pensión no contributiva (art. 16, 17.1 o anexo). Todo en `scripts/etl/entradas/ubicaciones_rc4.json`.

### Vigencia: lo que no coincide con «el año»

- **SMI de 2004.** El dato (460,50 euros/mes, RD 1793/2003) rige hasta el 30 de junio; el RDL 3/2004 (art. 4.1 y 4.3) fija 490,80 euros/mes del 1 de julio al 31 de diciembre. **IPREM de 2004:** rige solo desde el 1 de julio (art. 2.2). Se añade una nota a los cinco datos; el valor no se cambia y la decisión de qué cifra representa el año está en `PENDIENTE_DATOS.md`. La base mínima de 2004 ya lo decía en su nota.
- **Leyes de presupuestos con IPREM** (nueve): el XML descargado no trae la cláusula de entrada en vigor de la propia ley; la vigencia se apoya en el título y en el rótulo de la disposición adicional (en `PENDIENTE_DATOS.md`).

## Qué cambió

- `data/parametros/` (solo `location` de 232 datos y cinco `notes`), `data-raw/boe/` (73 XML y `LEEME-rc4.txt`).
- ETL: `scripts/etl/comun.py` (`ubicacion`, `nota_rc4`) y los de revalorización, SMI e IPREM, pensión no contributiva, cotización e incapacidad leen `scripts/etl/entradas/ubicaciones_rc4.json`; `scripts/etl/ubicaciones_rc4.py` lo aplica a `/data` (los ETL no se pueden ejecutar sin las descargas de la fase 1A; `incapacidad_reglas.py` sí y no cambia nada).
- Afirmaciones: `docs/afirmaciones-web/40-citas-rc4.json` (6 nuevas); `docs/claims-web.json` y `docs/claims.json` regenerados.
- Documentos: `DECISIONES.md`, `PENDIENTE_DATOS.md`.

## Siguientes pasos

1. Ubicaciones genéricas de normas con texto en `data-raw/` que no eran de las 73 (IPREM de 2012, 2018 y 2021 a 2023; límite de ingresos, pensión máxima y no contributiva de 2011, 2013 y 2021 a 2026): descargar el XML y repetir la comprobación (`PENDIENTE_DATOS.md`, «Fase RC4»).
2. Decidir el valor de 2004 del SMI y del IPREM (nota anterior).
3. Leer la entrada en vigor de las nueve leyes de presupuestos en el texto consolidado.
