# Estado de la fase UX8d: Proyecciones por temas, en pestañas (23-12-2026)

Rama `fase/ux8d-proyecciones`. Decisiones en `docs/DECISIONES.md` («Fase UX8d»). Propuestas H9 y B2 de
`docs/propuestas-interfaz/LEEME.md`, según la guía de `docs/ESTADO_FASE_UX7.md`.

## Hecho

| Pestaña y apartado   | Dirección                           | Antes                          | `id`              |
| -------------------- | ----------------------------------- | ------------------------------ | ----------------- |
| Población de mayores | `#/proyecciones` (la de entrada)    | Demografía (modelo M1)         | `proy-demografia` |
| Pensiones            | `#/proyecciones?pestana=pensiones`  | Pensiones en vigor (modelo M3) | `proy-pensiones`  |
| Cotizantes           | `#/proyecciones?pestana=cotizantes` | Cotizantes y bases (modelo M2) | `proy-cotizantes` |
| Gasto y saldos       | `#/proyecciones?pestana=gasto`      | Sistema financiero (modelo M4) | `proy-financiero` |

- Todos los `id` de encabezado se mantienen; los títulos de los apartados están en `apartados.ts`.
- El nombre del modelo va en pequeño bajo el título y lleva al desplegable que lo explica.
- Los enlaces desde «Hucha» y «Financiación y déficit» abren «Gasto y saldos».
- No cambian datos, cálculos ni gráficos.

## Pendiente

- «Cotizaciones, MEI y gasto en pensiones» sigue en euros corrientes: la salida de M4 no trae las
  cotizaciones ni el MEI en porcentaje del PIB. Para mostrarlo habría que añadir esas dos series al modelo.
