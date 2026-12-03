# Estado de la fase R17a «Rendimiento técnico (CI, pruebas y peso de carga)»

Rama `fase/r17a-rendimiento`, desde `main` en el commit de fusión de la fase R15
(`2a74df5301e149e564f87aa7ce61372044dd4305`, [Exequ/Pensiones#66](https://github.com/Exequ/Pensiones/pull/66));
CI («Lint, tipos, tests, datos y compilación», «Interfaz (Playwright)») y despliegue de ese commit en
verde, y la URL pública responde. Medidas: `docs/RENDIMIENTO_R17a.md`. Decisiones: `docs/DECISIONES.md`
(«Fase R17a»). Ningún texto, dato, enlace ni comportamiento visible cambia; no hay entrada en el
«Registro de cambios».

## Qué se hizo

1. **Línea base (hecho).** Tiempos del CI de las seis últimas ejecuciones en `main`, las 20 pruebas
   más lentas de Vitest y de Playwright, peso de las 15 rutas (sin comprimir, gzip y peticiones, al
   cargar y tras recorrer la página) y fragmentos mayores de `dist/`, con dos scripts nuevos
   (`scripts/medir-peso.ts`, `scripts/analizar-chunks.ts`).
2. **CI paralelo (hecho).** Vitest en tres fragmentos, Playwright en seis (informes `blob` reunidos en
   el trabajo de síntesis), con los dos nombres de siempre como síntesis. `main` no tiene protección de
   rama. Playwright en el CI: de 14:29 (mediana) a 4:22; total del CI, de 14:34 a 4:22.
3. **Pruebas lentas e inestables (hecho).** Plazo de 15 s en Vitest; la prueba de las sensibilidades de
   «Proyecciones» pinta solo el apartado que cambia con el año (2,6 s → 0,5 s); la prueba de los
   plegables de «Proyecciones» ya no depende de la carga diferida (fallaba a veces). Ninguna prueba
   retirada ni debilitada. Se descartaron `isolate: false` (cambiaba resultados según el orden) y los
   hilos (sin ganancia). No hay esperas fijas en Playwright; las pruebas más lentas (axe con plegables
   abiertos, flujos completos del simulador) no se tocaron: su duración depende de la página que
   recorren.
4. **Peso de carga (parcial).** JSON de `data/` compactos al compilar y CSV filtrados por filas en
   «Proyecciones». Ninguna página pesa más. «Proyecciones», la más pesada con gzip: −13,2 % con gzip
   y −22,5 % sin comprimir; sin comprimir, «Metodología» −47,9 %, «Tu pensión» −41,7 %, «Cómo se
   calcula» −41,6 %, «Tipos de pensión» −26,5 %, «Mitos y realidades» −15,2 %. No se difirieron más
   bloques (véase «Pendiente»).
5. **Documentación (hecho).** `docs/RENDIMIENTO_R17a.md`, este fichero, `docs/DECISIONES.md` y la
   línea del CI de `CLAUDE.md`.

## Batería local (tras el último cambio de código)

`npm run lint` (incluye `validate:data`), `npx tsc -b --force`, `npm test` (3.660 pruebas, todas
correctas), `npm run build` y Playwright completo: 802 correctas y 8 fallidas, las 8 conocidas de
`e2e/sitio.spec.ts` (radios de los `INPUT` de `SegmentedPills`), que pasan en el CI. Capturas de las 15
rutas a 1360 y 390 px comparadas con las de `main`: idénticas salvo el puerto local en el enlace de
«Tu pensión» y el recuento automático de ficheros de pruebas de «Metodología».

## Pendiente (R17b)

- Diferir el bloque financiero de «Proyecciones» y los cuerpos de las tarjetas de «Mitos y
  realidades», con reserva de altura y carga cuando un enlace o el índice apunta dentro.
- Datos compartidos que se cargan enteros (`datos-financiacion`, `fuentes-sistemas`) y Zod en casi
  todas las páginas.
- La prueba de neutralidad de «Otros sistemas» no recorre los apartados diferidos, que contienen
  palabras de la lista de valoraciones (véase `docs/DECISIONES.md`).
- Accesibilidad y revisión móvil final.
