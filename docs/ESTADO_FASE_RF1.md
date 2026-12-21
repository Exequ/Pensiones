# Estado de la fase RF1 (21-12-2026)

Rama `fase/rf1-fuentes-titulares`, un PR. Decisiones en `docs/DECISIONES.md` («Fase RF1»). La segunda mitad es RF2 (rama `fase/rf2-fuentes-titulares`).

## Hecho

1. **Formateador común de fuentes** (`src/engine/fuente-corta.ts`, reglas en `fuente-corta-tabla.ts`, pruebas en `fuente-corta.test.ts`): «Organismo, conjunto de datos»; normas con nombre corto y número.
2. **Efecto en toda la web** vía `src/components/fuentes.ts` y `SourceLine`: el diálogo muestra un enlace por fuente (texto corto), «Naturaleza» y, para normas, «Artículo(s)». Ya no muestra organismo aparte, identificador, cita literal, ubicación ni «Se refiere a» (siguen en `/data`).
3. **Prueba nueva** `scripts/lib/fuentes-visibles.ts` + `scripts/fuentes-visibles.test.ts` (máximo 140 caracteres; sin «Tabla», «Cuadro», «Hoja», «gráfico», «Anexo», «pág.» ni códigos de serie) sobre todos los datos y sobre cada ruta (`src/app/voz-rutas.test.tsx`). Lista de excepciones justificadas y lista temporal «pendiente de RF2»: ambas vacías.
4. **Páginas de RF1** (textos de fuente distintos visibles por ruta tras el cambio): Mitos y realidades 106; Reformas 42; Cobrado frente a cotizado 10; Proyecciones 20; Financiación y déficit 9. Además cambian por el componente compartido: Cómo se calcula 205, Tipos de pensión 82, Otros sistemas 49, Hucha 37, Portada 21, Cotizantes y pensionistas 9, Escala del gasto 5 (todos cumplen la prueba; RF2 revisa su contenido propio).
5. **Mitos**: dos textos de presentación de `data/mitos/afirmaciones-circulantes.json` sin «(ilc_peps01n)» ni «tabla 7» (y `scripts/etl/mitos.py` igual).
6. **Reformas**: columna «Dónde está en la norma» con solo el artículo o la disposición; título oficial de la norma en forma corta.
7. **Cobrado frente a cotizado**: cada una de las cuatro cifras es un titular (`h3.cc-titular`) con el número y su sujeto.
8. Pruebas unitarias y especificaciones Playwright adaptadas (hucha, otros sistemas, financiación, tipos, cómo se calcula, fuentes).

## Ejemplos antes → después

- «General government expenditure by function (COFOG) (gov_10a_exp)» → «Eurostat, gasto de las Administraciones Públicas por función (COFOG)».
- «Real Decreto 1058/2022, de 27 de diciembre, sobre revalorización de las pensiones … para el ejercicio 2023.» → «Real Decreto 1058/2022, revalorización de las pensiones para 2023».
- Serie de IPC del INE con código de serie → «Instituto Nacional de Estadística (INE), Índice de Precios de Consumo (IPC), índice general».
- «Ageing Report 2024: …» → «Comisión Europea, Informe sobre el envejecimiento 2024».
- Mitos: «…según el indicador de Eurostat (ilc_peps01n); la definición…» → «…según el indicador de Eurostat; la definición…».

## Límites

- Referencias que solo existían en el diálogo (cita literal, rótulo «Se refiere a», ubicación) ya no se ven; siguen en `/data`. Los artículos de normas se mantienen a propósito (reversible).
- Playwright no se ejecuta completo en local; lo decide el CI.
