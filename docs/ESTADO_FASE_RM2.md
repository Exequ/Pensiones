# Estado de la fase RM2: «Mitos y realidades», revisión del usuario (11-dic-2026)

## Hecho

- **Tarjeta 1 (hucha)**: respuesta en negrita con los meses de gasto; relleno con el MEI y su peso en
  las dotaciones desde 2023 (tabla por año); pregunta del autor; transferencias corrientes del Estado
  anuales y trimestrales y años sin disposiciones del Fondo; resumen de los préstamos con enlace al
  apartado nuevo «Qué significan en la práctica» de «La hucha» (condiciones por norma, nada devuelto a
  fin de 2023, primer vencimiento, deuda a fin de 2025, consolidación en S.13 y saldo con y sin
  transferencias).
- **Tarjeta 3 (cotizantes)**: ratio necesaria frente a la actual, visible, y «Cómo se calcula» con la
  variante sin accidentes de trabajo, cese de actividad ni MEI.
- **Tarjeta 5 (déficit)**: cotizaciones menos gasto en pensiones contributivas, en millones de euros al
  año y en % del PIB, más las transferencias del Estado; los tres saldos oficiales, en el desplegable.
- **Datos nuevos**: `data/parametros/prestamos-estado-seguridad-social-2017-2020.json` (BOE) y
  `data/sistema/consolidacion-administraciones-publicas.json` (Eurostat).
- **Cálculos**: `src/engine/financiacion-calculos.ts` con pruebas; contraste con los ficheros de datos en
  `src/modules/mitos-y-realidades/rm2.test.tsx`; Playwright de «Mitos» con negrita, enlace con ancla,
  desplegable y axe.
- **Afirmaciones**: `docs/afirmaciones-web/31-mitos-rm2.json` (siete); la ratio necesaria queda
  pendiente de revisión actuarial.

## Pendiente

- **Tarjeta 8 (pobreza)**: el usuario quiere reorientarla al poder adquisitivo por grupos de edad
  (18-34, edades intermedias y 65 o más) y su evolución, con gráficos que aportará. Fase futura; anotado
  en `docs/PENDIENTE_DATOS.md`.
- Texto de EUR-Lex del SEC 2010 y del Reglamento 479/2009 (no accesible desde el entorno).
- Revisión actuarial de `web-mitos-rm2-cotizantes-necesaria`.
