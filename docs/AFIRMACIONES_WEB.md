# Afirmaciones de los textos de la web (`docs/claims-web.json`)

Desde la fase R15, `docs/claims-web.json` es un fichero **generado**: no se edita a mano.

## Dónde están las afirmaciones

- `docs/afirmaciones-web/_cabecera.json`: `version` y `descripcion` del fichero generado.
- `docs/afirmaciones-web/NN-tema.json`: un fichero por tema o fase, con `{"claims": [...]}`. El prefijo
  numérico fija el orden: el generador concatena los ficheros por orden de nombre. Los ficheros
  `01` a `27` son la migración del fichero que se mantenía a mano (una racha de identificadores con
  el mismo prefijo por fichero, para conservar el orden exacto); `28-reformas-r15.json` es el primero
  nuevo.

Cada afirmación conserva el formato de siempre (`id`, `texto`, `ubicacion`, `datos`, `fuentes`,
`fetchedAt`, `estado` y, si procede, `revisionActuarial`, `preguntaActuarial`, `respuestaActuarial`
y `notas`), que valida `npm run validate:data` con el esquema `Afirmacion`.

## Cómo añadir o cambiar una afirmación

1. Añádela al fichero de su tema o crea uno nuevo con el siguiente prefijo (`29-tema.json`).
   El `id` debe ser único (empieza por `web-`).
2. Genera el fichero: `npm run generar:claims-web`.
3. Lleva las afirmaciones al registro completo: `python3 -I scripts/etl/fuentes_claims.py` (escribe
   `docs/claims.json`, `docs/FUENTES.md` y `docs/REVISION_ACTUARIAL.md`).
4. `npm run lint` incluye `validate:claims-web`, que falla si `docs/claims-web.json` no coincide con
   el generado; también lo comprueba `scripts/claims-web-generador.test.ts`.

## Migración (fase R15)

El generador reproduce el fichero anterior byte a byte (comprobado antes de añadir afirmaciones
nuevas: mismo contenido, afirmación a afirmación, y mismo texto). `scripts/etl/aplicar_tanda4.py`
no se retira: su parte del catálogo de afirmaciones circulantes sigue vigente; su parte de
`claims-web` queda como registro histórico y no debe volver a ejecutarse.
