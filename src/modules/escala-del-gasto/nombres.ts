/**
 * Nombres en español de las divisiones COFOG y de las categorías de impuestos (Eurostat publica los
 * rótulos en inglés). Traducciones oficiales, guardadas en `data-raw/ux2/`: las divisiones, de la
 * IGAE («Clasificación funcional del gasto de las Administraciones Públicas»); las categorías, del
 * SEC 2010 (Reglamento (UE) n.º 549/2013, versión en español). El rótulo en inglés sigue en el dato.
 */
export const NOMBRE_DIVISION = {
  GF01: 'Servicios públicos generales',
  GF02: 'Defensa',
  GF03: 'Orden público y seguridad',
  GF04: 'Asuntos económicos',
  GF05: 'Protección del medio ambiente',
  GF06: 'Vivienda y servicios comunitarios',
  GF07: 'Salud',
  GF08: 'Ocio, cultura y religión',
  GF09: 'Educación',
  GF10: 'Protección social',
} as const;

export const NOMBRE_IMPUESTO = {
  D51A_C1:
    'Impuestos sobre la renta de las personas físicas o los hogares, incluidas las ganancias de posesión',
  D51B_C2:
    'Impuestos sobre la renta o beneficios de las sociedades, incluidas las ganancias de posesión',
  D211: 'Impuestos del tipo valor añadido (IVA)',
  D214A: 'Impuestos sobre consumos específicos e impuestos al consumo',
} as const;
