# Estado de la fase UX4: portada (22-12-2026)

Rama `fase/ux4-portada`, un PR. Decisiones en `docs/DECISIONES.md` («Fase UX4»). Fase 2 del plan de
`docs/propuestas-interfaz/LEEME.md`: C1 a C6 y K6.

## Hecho

1. **Orden (C2)**: título, lo esencial, «¿Por dónde empezar?», contador e índice.
2. **Apertura (C1)**: el mismo título y entradilla, el botón «Calcula tu pensión» y un dibujo de seis personas.
3. **Lo esencial (C4)**: cuatro bloques de color con el número en grande. Las frases son las mismas.
4. **«¿Por dónde empezar?» (C6)**: tres puertas con dibujo y dos enlaces cada una.
5. **Contador (C3)**: una barra por partida con su cifra. El gráfico del año queda plegado, a un clic. Siguen
   el selector de año o mes, el botón de pausa y el movimiento reducido.
6. **Índice (C5)**: un grupo por columna, con el icono de cada página y una frase de diez palabras como máximo.
7. **Dibujos (K6)**: `src/app/portada/Personas.tsx`, propios, solo en la portada.
8. **Franja de «El sistema por dentro»**: ocre muy claro (`--color-ocre-claro`) con el título en principal,
   9,72:1.

## Pruebas

Nueva `e2e/portada-ux4.spec.ts`; ampliadas `e2e/contador-rcg.spec.ts` (cifras enteras a 390, 360 y 320 px) y
las de unidad del contador, su motor y la navegación.

## Fuera de esta fase

Las fases 3 a 6 del plan. Ni datos ni cálculos cambian.
