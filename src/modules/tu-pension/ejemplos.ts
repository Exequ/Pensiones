/**
 * Ejemplos para empezar de «Calcula tu pensión» (fase UX6, propuesta G4). Son los supuestos ilustrativos de
 * «Cómo se calcula» (`data/ejemplos/como-se-calcula.json`), que reproducen casos de oro del motor: aquí solo
 * se traducen a los campos del formulario. El resultado lo calcula el motor, con las opciones del simulador.
 */
import ejemplosJson from '../../../data/ejemplos/como-se-calcula.json';
import { ArchivoEjemplosCalculo } from '../../engine/esquema-datos';
import { numeroATexto } from './lectura';
import { conModalidad, esModalidad } from './modalidad';
import type { FormularioTuPension } from './tipos';

/** Ejemplos que se ofrecen, en orden: solo jubilaciones que el simulador calcula tal cual. */
const IDS = ['jub-ordinaria', 'jub-anticipada-voluntaria', 'jub-demorada'] as const;

export interface EjemploParaEmpezar {
  readonly id: string;
  readonly titulo: string;
  /** «Nace en 1965, cotiza desde 1987 y se jubila en 2030.» */
  readonly descripcion: string;
  readonly aplicar: (defecto: FormularioTuPension) => FormularioTuPension;
}

/** «AAAA-MM» o «AAAA-MM-DD» en los dos campos del formulario. */
function partes(fecha: string): { readonly mes: string; readonly anio: string } {
  const [anio = '', mes = ''] = fecha.split('-');
  return { mes: String(Number(mes)), anio };
}

export function ejemplosParaEmpezar(): readonly EjemploParaEmpezar[] {
  const { ejemplos } = ArchivoEjemplosCalculo.parse(ejemplosJson);
  return IDS.map((id) => {
    const ejemplo = ejemplos.find((e) => e.id === id);
    const entrada = ejemplo?.prestacion === 'jubilacion' ? ejemplo.entrada : undefined;
    const periodo = entrada?.carrera[0];
    if (
      !ejemplo ||
      !entrada ||
      !periodo ||
      !('baseMensual' in periodo) ||
      entrada.carrera.length !== 1 ||
      !esModalidad(entrada.modalidad)
    ) {
      throw new Error(`El ejemplo ${id} no se puede llevar al formulario`);
    }
    const nacimiento = partes(entrada.nacimiento);
    const jubilacion = partes(entrada.fechaJubilacion);
    const inicio = partes(periodo.desde);
    const { modalidad } = entrada;
    const base = numeroATexto(periodo.baseMensual);
    const ipc = numeroATexto(Math.round((ejemplo.escenarioIpc ?? 0) * 10000) / 100);
    return {
      id,
      titulo: ejemplo.titulo,
      descripcion: `Nace en ${nacimiento.anio}, cotiza desde ${inicio.anio} y se jubila en ${jubilacion.anio}.`,
      aplicar: (defecto) =>
        conModalidad(
          {
            ...defecto,
            nacimientoMes: nacimiento.mes,
            nacimientoAnio: nacimiento.anio,
            sexo: 'mujer',
            hechoCausanteMes: jubilacion.mes,
            hechoCausanteAnio: jubilacion.anio,
            inicioMes: inicio.mes,
            inicioAnio: inicio.anio,
            baseMensual: base,
            ipcSupuesto: ipc,
          },
          modalidad,
        ),
    };
  });
}
