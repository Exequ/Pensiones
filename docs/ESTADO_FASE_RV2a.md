# Estado de la fase RV2a: voz impersonal, primera mitad

Rama `fase/rv2a-voz-impersonal`. Un PR. Páginas: portada (contador y «Lo esencial»), Mitos y realidades, Cobrado frente a cotizado y Proyecciones. Criterio y decisiones en `docs/DECISIONES.md`.

## Prueba automática

- `scripts/lib/meta-texto.ts` + `scripts/meta-texto.test.ts`: 13 patrones (el usuario, a petición, fase XX, PR, hilo, coordinador, Claude, chat, consulta actuarial, pendiente de revisar, nota interna, se ha decidido, hemos optado, no hemos podido, para no confundir, conviene aclarar, queremos dejar claro, autor de la web, ejecución local, por fases, LEEME, lectura provisional).
- Recorre todo el sitio: texto renderizado de todas las rutas (`src/app/voz-rutas.test.tsx`, con los diálogos de «Fuentes» abiertos, que es donde salen los campos de `data/`), literales de `src/` y JSON de `src/contenido/`.
- «Lectura por defecto» no se marca de forma automática: en «Tu pensión» es un término de la interfaz; lo decide RV2b.

## Textos cambiados por página (11)

| Página                    | Textos | Qué                                                                                                                                                  |
| ------------------------- | ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Portada                   | 1      | «Sobre esta web»                                                                                                                                     |
| Mitos y realidades        | 2      | definición «Pendiente de revisión» (se ve en cada tarjeta); «estimación del autor» (EsadeEcPol)                                                      |
| Cobrado frente a cotizado | 0      | sin coincidencias: lo que dice «autor» es de un tercero (el tema 9 del máster)                                                                       |
| Proyecciones              | 8      | 5 «LEEME de la salida» (aviso, cabecera de tabla, dos introducciones, «Cómo leerlo»); «Procedencia» de las sensibilidades; 2 «hipótesis de su autor» |

## 5 ejemplos, antes → después

1. «Las secciones se publicarán por fases y los datos se revisarán antes de darse por definitivos.» → «Algunas secciones y datos pueden cambiar hasta la versión definitiva.»
2. «…o cuando su redacción espera todavía la revisión técnica del autor de la web.» → «…o cuando su redacción aún no ha pasado la revisión técnica.»
3. «Los casos van en el orden del LEEME de la salida…» → «Los casos van en el orden de la salida del modelo…» (y «según el LEEME de la salida» → «según la descripción de la salida»).
4. «…en un entorno de ejecución automatizado, no en local por el autor. … que coincide con la ejecución local del autor. Reproducción local por el autor de todos los casos: no, todavía no.» → «…en un entorno de ejecución automatizado. El caso base es el escenario base de la salida de escenarios.»
5. «(unos 2.000 millones, estimación del autor, …)» → «(…, estimación de EsadeEcPol, …)»; y «una hipótesis de su autor» → «una hipótesis del modelo».

## Excepciones que quedan

Ninguna permanente. Temporales («pendiente de RV2b»), en `EXCEPCIONES_TEMPORALES`: «Tu pensión» (supuesto del usuario, «fase RS2/RS3» en los motivos del registro de lecturas, «lectura provisional»), «Cómo se calcula» («fase RS2/RS3», «fase 2-e»), «Metodología» (fases, «Claude», `CLAUDE.md`, `comprobar:pr`, «autor de la web, actuario», «lectura provisional»), y literales del motor y de Otros sistemas (`src/engine/lecturas.ts` «fase 2-a…», `lecturas-por-defecto.ts`, `esquema-datos.ts`, `incapacidad/calculo.ts`, `otros-sistemas/r10b/CuerpoFichas.tsx`). Al retirarlas, la prueba falla si una excepción ya no se usa.

## Pendiente / observado fuera de alcance

- Banner de desarrollo («Versión en desarrollo · Datos de muestra, pendientes de revisión»): componente compartido, no se tocó.
- La entradilla de la portada dice «indica cuándo se consultó», pero la fecha de descarga ya no se muestra (fase R2): revisar en RV2b o RT.
