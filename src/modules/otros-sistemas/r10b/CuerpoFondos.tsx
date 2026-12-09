import { DataTable, type Columna } from '../../../components/DataTable';
import { SourceLine } from '../../../components/SourceLine';
import { formatearFechaIso } from '../../../engine/formato';
import { datosFondos } from './datos-fondos';
import { elemento, rotulado } from './items';
import { cifraConUnidad, unir } from './texto';

const FONDOS = [
  ['fondo-swe-', 'Suecia'],
  ['fondo-can-', 'Canadá'],
  ['fondo-usa-', 'Estados Unidos'],
] as const;

type Fila = { pais: string; fondo: string; descripcion: string; cifra: string };
const COLUMNAS: readonly Columna<Fila>[] = [
  { clave: 'pais', titulo: 'País' },
  { clave: 'fondo', titulo: 'Fondo' },
  { clave: 'descripcion', titulo: 'Descripción' },
  { clave: 'cifra', titulo: 'Cifra más reciente y fecha' },
];

type FilaDos = { concepto: string; valor: string };
const COLUMNAS_USA: readonly Columna<FilaDos>[] = [
  { clave: 'concepto', titulo: 'Fondos fiduciarios de Estados Unidos' },
  { clave: 'valor', titulo: 'Proyección del informe de 2026 de los administradores' },
];

/** Fondos colchón de Suecia, Canadá y Estados Unidos: descripción, cifra más reciente y fecha. */
export default function CuerpoFondos() {
  const f = datosFondos();
  const swe = f.con('fondo-swe-');
  const can = f.con('fondo-can-');
  const usa = f.con('fondo-usa-');
  const cifra = (id: string) => elemento(f, id);
  const filas: Fila[] = [
    {
      pais: 'Suecia',
      fondo: 'Fondos AP (fondo colchón de la pensión por ingresos)',
      descripcion: unir(
        swe.filter((i) => i.id === 'fondo-swe-descripcion' || i.id === 'fondo-swe-composicion'),
      ),
      cifra: cifraConUnidad(cifra('fondo-swe-cifra-valor')),
    },
    {
      pais: 'Canadá',
      fondo: 'CPP Investments (fondo del Plan de Pensiones de Canadá)',
      descripcion: unir(can.filter((i) => i.id === 'fondo-can-descripcion')),
      cifra: `${cifraConUnidad(cifra('fondo-can-cifra-activos-netos'))}; plan base: ${cifraConUnidad(cifra('fondo-can-cifra-plan-base'))}; plan adicional: ${cifraConUnidad(cifra('fondo-can-cifra-plan-adicional'))}`,
    },
    {
      pais: 'Estados Unidos',
      fondo: 'Fondos fiduciarios del OASDI',
      descripcion: unir(usa.filter((i) => i.id === 'fondo-usa-descripcion')),
      cifra: cifraConUnidad(cifra('fondo-usa-cifra-reservas')),
    },
  ];
  const filasUsa: FilaDos[] = [
    { concepto: 'Escenario', valor: String(cifra('fondo-usa-escenario').valor) },
    {
      concepto:
        'Agotamiento de las reservas, fondos de vejez y supervivencia e incapacidad en conjunto',
      valor: String(cifra('fondo-usa-agotamiento-oasdi').valor),
    },
    {
      concepto: 'Agotamiento de las reservas, fondo de vejez y supervivencia',
      valor: String(cifra('fondo-usa-agotamiento-oasi').valor),
    },
    { concepto: 'Fondo de incapacidad', valor: String(cifra('fondo-usa-agotamiento-di').valor) },
    {
      concepto:
        'Parte de las prestaciones programadas que cubrirían los ingresos tras el agotamiento',
      valor: cifraConUnidad(cifra('fondo-usa-cifra-prestaciones-pagables-2034')),
    },
  ];
  return (
    <>
      <DataTable
        titulo="Fondos colchón de Suecia, Canadá y Estados Unidos"
        columnas={COLUMNAS}
        filas={filas}
        pie={
          <p>
            Las monedas, los tipos de fondo y las fechas son distintos: las cifras no se comparan
            entre sí.
          </p>
        }
      />
      {FONDOS.map(([prefijo, pais]) => (
        <SourceLine
          key={prefijo}
          datos={f
            .con(prefijo)
            .map((i) => (typeof i.valor === 'number' ? rotulado(i, i.unidad) : i.dato))}
          titulo={`Fondo de ${pais}`}
        />
      ))}
      <h3>Estados Unidos: fecha de agotamiento proyectada y su escenario</h3>
      <DataTable
        titulo="Fecha de agotamiento proyectada de los fondos fiduciarios de Estados Unidos, tal como la recoge la fuente"
        columnas={COLUMNAS_USA}
        filas={filasUsa}
        pie={
          <p>
            Es una proyección de los administradores del programa (informe de 2026), según el
            resumen del Servicio de Investigación del Congreso (CRS) del{' '}
            {formatearFechaIso(String(cifra('fondo-usa-fecha-resumen-crs').valor))}; no es una
            estimación de esta web.
          </p>
        }
      />
    </>
  );
}
