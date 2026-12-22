# Estado de la fase UX5: gráficos (22-12-2026)

Rama `fase/ux5-graficos`, un PR. Decisiones en `docs/DECISIONES.md` («Fase UX5»). Fase 3 del plan de
`docs/propuestas-interfaz/LEEME.md`: E1 a E9, D2 (solo gráficos) y D4.

## Hecho

1. **Titulares (D2)**: el resultado encima del título técnico, con cifras, años y verbo tomados de los datos.
2. **Tres etiquetas (D4)**: «Dato observado», «Cálculo de la web» y «Proyección», en gráficos, tablas y cifras.
3. **Nombre y último valor (E1)** al final de cada serie, y **valor al señalar (E2)** con ratón, dedo,
   teclado y lector de pantalla.
4. **Formas (E3)**: área entre ingresos y gastos y figuras de personas para los afiliados por pensionista.
5. **Un color por concepto (E4)**, edades en años y escalones (E5), pirámides por edad y sexo (E9).
6. **Tamaño (E6)**: los principales a todo el ancho y cuatro parejas de gráficos pequeños.
7. **Notas en los gráficos del Fondo de Reserva (E7)**, con momentos que la página ya explica.
8. **Fila Tabla | Cómo leerlo | Fuente | Ampliar (E8)**, que abre una cosa cada vez.

## Pruebas

`src/app/titulares-rutas.test.tsx` comprueba las cifras de los titulares en todas las rutas y con sus
selectores, y tiene la lista de los gráficos sin titular con su motivo. `e2e/graficos-lectura.spec.ts`
comprueba la lectura punto a punto y la fila de botones.

## Fuera de esta fase

«Descargar» (E10) y las fases 4 a 6 del plan. Ni datos ni cálculos cambian.
