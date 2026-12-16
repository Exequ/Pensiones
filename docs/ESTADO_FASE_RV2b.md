# Estado de la fase RV2b: voz impersonal (segunda mitad)

## Hecho

Páginas revisadas: «Tu pensión» (avisos de lecturas y de requisitos), «Otros sistemas», «Reformas»,
«Metodología», «Fuentes» y el resto («Tipos de pensión», «Cómo se calcula», «Financiación y déficit»,
«La hucha», «Cotizantes y pensionistas», «Escala del gasto»). Método: volcado del texto de todas las
rutas (incluido el plegado y los desplegables de fuentes) y búsqueda de las expresiones del criterio,
más búsqueda en el código de los literales que pintan las páginas.

Textos cambiados por página (líneas de texto modificadas en el código y los datos que se muestran):

| Página                                                                                                    | Textos |
| --------------------------------------------------------------------------------------------------------- | -----: |
| «Tu pensión» (14 de la interfaz, 25 motivos de lecturas y 18 límites y avisos del motor)                  |     57 |
| «Cómo se calcula» (3 propios; muestra además los 43 del motor y las lecturas de «Tu pensión»)             |      3 |
| «Metodología»                                                                                             |     35 |
| «La hucha» y «Cotizantes y pensionistas»                                                                  |      2 |
| «Otros sistemas», «Reformas», «Fuentes», «Tipos de pensión», «Financiación y déficit», «Escala del gasto» |      0 |

(Las cuentas son de líneas del diff; un texto largo puede ocupar varias líneas.)

Cinco ejemplos (antes → después):

1. Motivo de una lectura: «Decisión del 14-11-2026; confianza alta. El art. 209.1.b integra…» →
   «Confianza alta. El art. 209.1.b integra…».
2. Motivo de otra: «…Confirmada el 14-11-2026; confianza media. Cuarta tanda (19-11-2026): sigue
   provisional. Norma: …» → «Confianza media. … Alternativa: ignorarlos.».
3. Estado «pendiente»: «Lectura sin decidir: el cálculo usa la opción más sencilla mientras no se
   revise.» → «Lectura sin fijar: el cálculo usa la opción más sencilla y se muestra el efecto de las
   demás.».
4. Limitaciones del motor: «…el SMI posterior a 2026 lanza DatoNoDisponible cuando lo exige un
   requisito de ingresos.» → «…sin SMI posterior a 2026, el simulador no calcula las prestaciones
   cuyo requisito de ingresos lo exige.».
5. «Metodología»: «Una tanda es una ronda de preguntas al revisor… no identifica con ese nombre una
   primera y una segunda tanda, y esa falta queda anotada como pendiente.» → «Una ronda de revisión
   reúne preguntas de interpretación y las respuestas que se incorporan al registro. Constan
   «Revisión del …» y la tercera ronda.».

También: «Supuesto del usuario» → «Supuesto tuyo»; «Motivo del registro» → «Motivo»; «(fuera de esta
fase)» → «(no incluidas en esta página)»; el nombre del asistente de inteligencia artificial sale de
«Metodología» (queda la declaración de que la web se ha desarrollado con uno).

Pruebas actualizadas (no cambia ninguna cifra): `scripts/config-lecturas.test.ts`,
`src/engine/confianza-palabras.test.ts`, `Incapacidad.test.tsx`, `Lecturas.test.tsx`, `Pagina.test.tsx`
de «Tu pensión», `pagina.test.tsx` de «Metodología» y `e2e/incapacidad.spec.ts`.

## Prueba meta-texto

RV2a (ya fusionada, #104) dejó `scripts/lib/meta-texto.ts` con excepciones temporales marcadas
«pendiente de RV2b». Esta rama actualiza con `main`, las retira todas y la prueba pasa en todo el sitio
(`scripts/meta-texto.test.ts` y `src/app/voz-rutas.test.tsx`). Las que no eran un texto que lea el
público pasan a `EXCEPCIONES_META_TEXTO`, cada una con su motivo: el campo `origen.leeme` del esquema, las
referencias a secciones del informe de verificación del registro de lecturas, las cadenas que la
prueba de «Metodología» busca en `docs/` y `CLAUDE.md`, el nombre `CLAUDE.md` y la descripción del
comando `comprobar:pr` en «Dónde consta» y «Cómo reproducirlo» (zona permitida), y la autoría editorial
(«lectura del autor de la web, actuario»). `EXCEPCIONES_TEMPORALES` queda vacía.

Además, tras ver el resultado de la prueba: se quitan «(Fase …)» y «(cuarta tanda)» de las ubicaciones y
preguntas de las afirmaciones pendientes de «Metodología», «lectura provisional» pasa a «lectura de
confianza baja o media» allí y «lectura con alternativa» en el texto de «Tu pensión».

## Lo que queda

- Banner de desarrollo («Versión en desarrollo · Datos de muestra, pendientes de revisión»): es global,
  lo controla `MOSTRAR_BANNER_DESARROLLO` y no se ha tocado.
- «Metodología», zona permitida: nombres de ficheros del repositorio (`CLAUDE.md`, `docs/…`) y la
  descripción de `comprobar:pr` (procede del propio `CLAUDE.md`), como excepciones justificadas.
- «Autor» en «Metodología» y en «Mitos y realidades» cuando es la autoría editorial pública.
- El test `scripts/registro-cambios.test.ts` falla en clones superficiales de git (sin las fusiones de
  PR en el historial); con el historial completo pasa y no depende de esta fase.
