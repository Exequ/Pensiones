import { DataTable, type Columna } from '../../../components/DataTable';
import { SourceLine } from '../../../components/SourceLine';
import { datosFichas } from './datos-fichas';
import { rotulado } from './items';
import { cifraDelDato } from './texto';

const PAISES = [
  ['swe', 'Suecia'],
  ['ita', 'Italia'],
  ['usa', 'Estados Unidos'],
  ['can', 'Canadá'],
] as const;

const CAMPOS = [
  ['tipo', 'Tipo de sistema'],
  ['financiacion', 'Financiación'],
  ['inicial', 'Cálculo de la pensión inicial'],
  ['revalorizacion', 'Revalorización'],
  ['fondo', 'Fondo de reserva'],
  ['ajuste', 'Mecanismo de ajuste'],
] as const;

/** Nombre de cada cifra de las fichas; el valor, la unidad y la fuente salen del dato. */
const ETIQUETA_CIFRA: Readonly<Record<string, string>> = {
  'ficha-swe-cifra-tipo-total':
    'Porcentaje de los ingresos pensionables que se anota en las cuentas',
  'ficha-swe-cifra-tipo-nocional': 'Parte que va a las cuentas nocionales',
  'ficha-swe-cifra-tipo-capitalizacion': 'Parte que va a la capitalización',
  'ficha-swe-cifra-indexacion-descuento':
    'Descuento sobre el crecimiento de los salarios en la indexación de las pensiones',
  'ficha-swe-cifra-balanstal': 'Índice de balance del último año de cálculo',
  'ficha-ita-cifra-tipo-computo':
    'Tipo de cómputo de las cotizaciones de los trabajadores por cuenta ajena',
  'ficha-usa-cifra-peso-impuesto-nomina':
    'Peso del impuesto sobre la nómina en los ingresos del programa',
  'ficha-usa-cifra-cotizacion-total': 'Cotización obligatoria a pensiones (trabajador y empresa)',
  'ficha-can-cifra-tipo-base': 'Tipo de cotización del plan base',
  'ficha-can-cifra-tipo-adicional-1': 'Primer tipo adicional',
  'ficha-can-cifra-tipo-adicional-2': 'Segundo tipo adicional',
  'ficha-can-cifra-tipo-minimo-base': 'Tipo mínimo del plan base según el actuario jefe',
  'ficha-can-cifra-tipo-base-propuesto':
    'Tipo base que resultaría si se aprobara la modificación de un proyecto de ley',
};

type FilaCifra = { concepto: string; valor: string; unidad: string };
const COLUMNAS_CIFRAS: readonly Columna<FilaCifra>[] = [
  { clave: 'concepto', titulo: 'Concepto' },
  { clave: 'valor', titulo: 'Valor' },
  { clave: 'unidad', titulo: 'Unidad' },
];

/** Fichas de Suecia, Italia, Estados Unidos y Canadá: descripciones de la fuente, sin valoración. */
export default function CuerpoFichas() {
  const f = datosFichas();
  return (
    <>
      {PAISES.map(([iso, pais]) => {
        const delPais = f.con(`ficha-${iso}-`);
        const cifras = delPais.filter((i) => i.id.startsWith(`ficha-${iso}-cifra-`));
        return (
          <article key={iso} className="sistemas-ficha-pais" aria-label={`Ficha de ${pais}`}>
            <h3>{pais}</h3>
            <dl className="sistemas-ficha">
              {CAMPOS.map(([campo, titulo]) => {
                const frases = delPais.filter((i) => i.id.startsWith(`ficha-${iso}-${campo}-`));
                if (frases.length === 0) return null;
                return (
                  <div key={campo}>
                    <dt>{titulo}</dt>
                    {frases.map((i) => (
                      <dd key={i.id}>{String(i.valor)}</dd>
                    ))}
                  </div>
                );
              })}
            </dl>
            {cifras.length === 0 ? null : (
              <DataTable
                titulo={`Cifras de la ficha de ${pais}`}
                columnas={COLUMNAS_CIFRAS}
                filas={cifras.map((i) => ({
                  concepto: ETIQUETA_CIFRA[i.id] ?? i.id,
                  valor: typeof i.valor === 'number' ? cifraDelDato(i.valor) : i.valor,
                  unidad: i.unidad,
                }))}
              />
            )}
            <SourceLine
              datos={delPais.map((i) =>
                i.id.startsWith(`ficha-${iso}-cifra-`)
                  ? rotulado(i, ETIQUETA_CIFRA[i.id] ?? i.id)
                  : i.dato,
              )}
              titulo={`Ficha de ${pais}`}
            />
          </article>
        );
      })}
    </>
  );
}
