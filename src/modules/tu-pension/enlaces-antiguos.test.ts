/**
 * Enlaces compartidos con el formato que ya circula (fase UX6): se aceptan sin avisos, dan el mismo resultado y
 * se reescriben igual. Las cifras son las que daba la web antes del cambio de interfaz; si una cambia, o el
 * motor o los datos han cambiado, o se ha roto un enlace.
 */
import { describe, expect, it } from 'vitest';
import { calcularTuPension } from './calcular';
import { sugerenciaBase, supuestoIpcPorDefecto } from './datos';
import { escribirEnlace, leerEnlace } from './enlace';
import { numeroATexto } from './lectura';
import { crearMotorDelRepositorio, leerReferenciaDeRepositorio } from './motor';
import { personasDeRepositorio } from './personas-datos';
import { FORMULARIO_BASE } from './pruebas';
import { catalogoPorDefecto } from './referencias-datos';
import type { FormularioTuPension } from './tipos';

const ENLACES: readonly (readonly [enlace: string, resultado: string])[] = [
  [
    'v=1&nac=1961-11&jub=2026-11&sex=h&car=s&ini=1986-11&base=2500',
    'Pensión mensual bruta (por paga): 2.721,39 €',
  ],
  [
    'v=1&nac=1961-11&jub=2026-11&sex=h&car=s&ini=1986-11&lag=0&ubi=m&base=2500&med=media-cotizacion-rg&min=1&max=1&ipc=2&lec=jubilacion.actualizacionFactorMinimo:sin-suelo',
    'Pensión mensual bruta (por paga): 2.721,28 €',
  ],
  [
    'v=1&nac=1961-11&jub=2026-11&sex=m&hij=2&car=s&ini=1986-11&lag=24&ubi=f&base=2500&min=1&max=1&ipc=2',
    'Base reguladora: 2.655,81 € al mes',
  ],
  [
    'v=1&nac=1961-11&jub=2026-11&sex=h&car=s&ini=2024-11&base=2500',
    'Base reguladora: 652,51 € al mes',
  ],
  [
    'v=1&nac=1961-11&jub=2027-11&sex=h&car=t&tr=1986-11:2005-12:1200~2007-01:2027-10:max&pe=carrera-bases-maximas&ipc=2',
    'errores-formulario',
  ],
  [
    'v=1&nac=1961-11&jub=2026-11&sex=m&hij=1&car=t&tr=1983-11:2026-10:min&min=0&max=0&ipc=2',
    'errores-formulario',
  ],
  [
    'v=1&nac=1963-03&sex=h&car=s&ini=1984-03&base=2500&mod=av&edad=64-6',
    'Pensión mensual bruta (por paga): 2.670,28 €',
  ],
  [
    'v=1&nac=1961-09&sex=h&car=s&ini=1989-11&base=2000&ipc=2&mod=ai&edad=64-10&dem=6&cese=1',
    'Pensión mensual bruta (por paga): 1.875,44 €',
  ],
  [
    'v=1&nac=1959-01&sex=h&car=s&ini=1984-01&base=2500&ipc=2&mod=dem&edad=67-0&dop=t',
    'Pensión mensual bruta (por paga): 2.730,47 €',
  ],
  [
    'v=1&nac=1959-01&sex=m&hij=1&car=s&ini=1984-01&base=2500&ipc=2&mod=dem&edad=68-0&dop=m',
    'Pensión mensual bruta (por paga): 2.896,79 €',
  ],
  [
    'v=1&nac=1964-06&sex=h&car=s&ini=1986-01&base=2500&ipc=2&mod=par&edad=64-0&red=50&rel=1&ant=96&dis=0',
    'Pensión mensual bruta (por paga): 1.404,67 €',
  ],
  [
    'v=1&nac=1959-06&sex=h&car=s&ini=1982-01&base=2500&ipc=2&mod=act&edad=67-6&mea=12&aut=0',
    'Pensión mensual bruta (por paga): 1.770,59 €',
  ],
  [
    'v=1&nac=1960-06&sex=h&car=s&ini=1982-01&base=2500&ipc=2&mod=flx&edad=67-0&fcp=0&jor=50&fmi=6',
    'Pensión mensual bruta (por paga): 1.799,78 €',
  ],
  [
    'v=1&nac=1961-01&sex=h&ini=1987-01&base=1500&ipc=2&jub=2026-01&lag=8&ubi=f&reg=a&fca=2025-04',
    'Pensión mensual bruta (por paga): 1.631,20 €',
  ],
  [
    'v=1&nac=1959-01&jub=2026-01&edad=67-0&dop=p&sex=h&car=t&ipc=2&tr=1984-01:2022-12:1000~2023-01:2025-12:2000&reg=a&mod=dem',
    'Pensión mensual bruta (por paga): 1.294,45 €',
  ],
  [
    'v=1&p=inc&nac=1981-03&hc=2026-03&gr=tot&or=ec&sex=h&car=s&ini=2000-01&base=2000',
    'Pensión mensual bruta (por paga): 1.001,32 €',
  ],
  [
    'v=1&p=inc&nac=1981-03&hc=2026-03&gr=gin&or=at&alt=1&trb=0&br=2500&sex=h&car=s&ini=2000-01&lag=0&ubi=m&base=2000&med=media-cotizacion-rg&min=1&max=1&ipc=2',
    'Pensión mensual bruta (por paga): 3.740,98 €',
  ],
  [
    'v=1&p=inc&nac=1981-03&hc=2026-03&gr=par&or=anl&sex=m&hij=1&car=s&ini=2000-01&lag=12&ubi=f&base=2000',
    'Cantidad a tanto alzado (pago único): 0,00 €',
  ],
  [
    'v=1&p=viu&hc=2026-03&or=ec&sit=alt&vin=con&vnc=1976-05&vsx=h&vmt=2005-06&car=s&ini=2010-01&base=2000&ipc=2',
    'Pensión mensual bruta (por paga): 891,43 €',
  ],
  [
    'v=1&p=orf&hc=2026-03&or=ec&sit=alt&hn=2016-01&car=s&ini=2010-01&base=2000&ipc=2',
    'Pensión mensual bruta (por paga): 342,86 €',
  ],
  [
    'v=1&nac=1965-01&jub=2030-01&sex=m&hij=0&car=s&ini=1987-01&base=2500&ipc=2',
    'Pensión mensual bruta (por paga): 2.873,99 €',
  ],
  [
    'v=1&nac=1966-01&sex=m&hij=0&car=s&ini=1988-01&base=2500&ipc=2&mod=av&edad=64-0',
    'Pensión mensual bruta (por paga): 2.730,29 €',
  ],
  [
    'v=1&nac=1965-01&jub=2030-01&sex=m&hij=0&car=s&ini=1988-01&base=900&ipc=2',
    'Pensión mensual bruta (por paga): 1.034,64 €',
  ],
  [
    'v=1&nac=1964-01&sex=m&hij=0&car=s&ini=1986-01&base=2500&ipc=2&mod=dem&edad=67-0',
    'Pensión mensual bruta (por paga): 3.113,30 €',
  ],
  [
    'v=1&nac=1965-01&jub=2030-01&sex=m&hij=0&car=s&ini=1988-01&base=9000&ipc=2',
    'Pensión mensual bruta (por paga): 3.652,97 €',
  ],
];

const catalogo = catalogoPorDefecto();
const defecto: FormularioTuPension = {
  ...FORMULARIO_BASE,
  nacimientoMes: '',
  nacimientoAnio: '',
  sexo: '',
  hechoCausanteMes: '',
  hechoCausanteAnio: '',
  inicioMes: '',
  inicioAnio: '',
  baseMensual: numeroATexto(sugerenciaBase().valor),
  ipcSupuesto: numeroATexto(supuestoIpcPorDefecto().porcentaje),
  definicionMedia: catalogo.mediaPorDefecto,
};
const contexto = {
  defecto,
  definicionesMedia: catalogo.referencias.filter((r) => r.tipo === 'media').map((r) => r.id),
  personas: personasDeRepositorio().personas.map((p) => p.id),
};
const leer = (enlace: string) => {
  const leido = leerEnlace(enlace, contexto);
  if (!leido) throw new Error(`Enlace no reconocido: ${enlace}`);
  return leido;
};

function resumir(formulario: FormularioTuPension): string {
  const r = calcularTuPension(formulario, {
    fabricaMotor: crearMotorDelRepositorio,
    leerReferencia: leerReferenciaDeRepositorio,
    catalogo,
  });
  if (r.tipo !== 'resultado') return r.tipo;
  const [cifra] = r.modelo.cifras;
  return `${cifra?.etiqueta ?? ''}: ${cifra?.valor ?? ''}`.replace(/\u00a0/g, ' ');
}

describe('enlaces compartidos antiguos', () => {
  it.each(ENLACES)('%s', (enlace, resultado) => {
    const leido = leer(`?${enlace}`);
    expect(leido.aplicado).toBe(true);
    expect(leido.avisos).toEqual([]);
    expect(resumir(leido.formulario)).toBe(resultado);
    // Al compartirlo otra vez se obtiene un enlace con el mismo resultado.
    const otra = leer(escribirEnlace(leido.formulario, leido.personaId));
    expect(otra.avisos).toEqual([]);
    expect(resumir(otra.formulario)).toBe(resultado);
  });
});
