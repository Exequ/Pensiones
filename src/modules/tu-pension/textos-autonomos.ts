/**
 * Textos del régimen de autónomos de «Calcula tu pensión» (Fase RS4). Sin cifras (regla a de CLAUDE.md; lo
 * comprueba un test): toda cifra que se ve sale del motor o de /data.
 */
export const TEXTOS_AUTONOMOS = {
  regimenLeyenda: 'Régimen',
  regimenGeneral: 'Régimen General',
  regimenAutonomos: 'Autónomos',
  regimenAyudaGeneral: 'Para quien ha cotizado toda su carrera por cuenta ajena.',
  regimenAyudaAutonomos:
    'Para quien ha cotizado toda su carrera en el Régimen Especial de Trabajadores Autónomos (RETA): los meses sin cotizar no se rellenan y no hay anticipada involuntaria.',
  ceseMes: 'Fin del cese de actividad: mes (opcional)',
  ceseAnio: 'Fin del cese de actividad: año (opcional)',
  ceseAyuda:
    'Solo si cobraste la prestación por cese de actividad: los seis meses siguientes al último de cobro, si no cotizas, entran con la base mínima.',
  ayudaSexo: 'El cálculo lo usa para el complemento por hijos.',
  ayudaBase:
    'Base mensual por la que cotizas, igual todos los meses; si sale de los límites del régimen, el cálculo la ajusta. El valor inicial es la base media del Régimen General: cámbialo por el tuyo.',
  referenciasIntro:
    'Las referencias salen de la carpeta de datos, con su fuente. La base mínima y la máxima son las de autónomos de cada año; la mínima es la más baja de las tablas por rendimientos. Para la base media hay varias definiciones de salario, ninguna propia de los autónomos.',
  limitaciones: [
    'Autónomos con cuota reducida (tarifa plana): para la pensión cuenta la base mínima del primer tramo de la tabla general; escribe esa base en los meses de cuota reducida.',
    'Autónomos, base mínima: el cálculo usa la más baja de las tablas por rendimientos, porque no pide los rendimientos de cada año. Escribe las bases definitivas, las que quedan tras la regularización anual.',
    'Autónomos que en los años de transición de las tablas estaban en la tabla reducida: la ley les garantiza una base para la pensión durante unos meses de cada año; el cálculo no la añade, hay que escribirla en esos meses.',
    'Autónomos: el cálculo supone que se está al corriente en el pago de las cuotas, requisito para cobrar la pensión.',
  ],
} as const;
