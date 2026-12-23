import { Fragment, type ReactNode } from 'react';
import {
  InteractiveSentence,
  SentenceInput,
  SentenceSelect,
  type OpcionFrase,
} from '../../components/InteractiveSentence';
import { SegmentedPills } from '../../components/SegmentedPills';
import { SourceLine } from '../../components/SourceLine';
import type { ModalidadSimulada } from '../../engine/comparar-modalidad';
import { formatearDuracion } from '../../engine/formato';
import type { GradoIncapacidad, OrigenIncapacidad } from '../../engine/incapacidad/tipos';
import type { Regimen } from '../../engine/jubilacion/tipos';
import { DefinicionBaseDeCotizacion, DondeVerLaBase } from '../historico/BaseDeCotizacion';
import type { ApartadoFrase } from './apartados';
import { idErrorCampo } from './id-error-grupo';
import type { FormularioProps } from './Formulario';
import { esOrigenProfesional, GRADOS, ORIGENES } from './incapacidad-mapeador';
import { fechaPorEdad, modalidadesDe, regimenDe, usaEdad } from './modalidad';
import {
  CamposCese,
  CamposLagunas,
  CamposModalidad,
  CamposOpciones,
  CamposTramos,
  CampoTrabaja,
  MarcoFormulario,
} from './PartesFormulario';
import { MESES, TEXTOS } from './textos';
import { TEXTOS_AUTONOMOS } from './textos-autonomos';
import { TEXTOS_FRASE } from './textos-frase';
import { TEXTOS_INCAPACIDAD_PROPIOS } from './textos-incapacidad';
import { AYUDA_MODALIDAD, TEXTOS_MODALIDAD } from './textos-modalidad';
import type { CampoFormulario, FormularioTuPension, Sexo, TipoCarrera } from './tipos';

const OPCIONES_MES: readonly OpcionFrase<string>[] = [
  ...MESES.map((texto, i) => ({ valor: String(i + 1), texto })),
];

const OPCIONES_SEXO: readonly OpcionFrase<Sexo>[] = [
  { valor: 'hombre', texto: 'hombre' },
  { valor: 'mujer', texto: 'mujer' },
];

/** Campos del formulario que se escriben como texto. */
type CampoEscrito = {
  [C in keyof FormularioTuPension]: string extends FormularioTuPension[C] ? C : never;
}[keyof FormularioTuPension];

const minuscula = (t: string): string => t.charAt(0).toLowerCase() + t.slice(1);

/** Ancho del campo: el de lo escrito (o el del texto que lo sustituye), con un mínimo. */
const ancho = (valor: string, marcador: string, minimo: number): number =>
  Math.max(minimo, valor.length, valor === '' ? marcador.length : 0);

interface FraseProps extends Omit<FormularioProps, 'onCambioSv' | 'avisoParejaHijos'> {
  /** Apartado de datos poco frecuentes que está abierto. */
  apartado: ApartadoFrase | undefined;
  onApartado: (apartado: ApartadoFrase | undefined) => void;
  /** La base mensual es aún la media de la que parte el formulario. */
  baseInicial: boolean;
}

/**
 * Los datos en una frase (fase UX6, propuestas G2 y G3), para la jubilación y la incapacidad. Los controles
 * tienen los mismos nombres accesibles que los del formulario y escriben en los mismos valores; lo poco
 * frecuente va en apartados que se abren con un botón, uno cada vez.
 */
export function Frase(props: FraseProps) {
  const { valores, errores, erroresTramos, onCambio, onCalcular, textos } = props;
  const { apartado, onApartado, analisis } = props;
  const incapacidad = valores.prestacion === 'incapacidad';
  const simple = valores.tipoCarrera === 'simple';
  const autonomos = regimenDe(valores) === 'autonomos';
  const profesional = incapacidad && esOrigenProfesional(valores.origen);
  const lagunas = Number(valores.mesesSinCotizar.replace(',', '.'));

  const idError = (campo: CampoFormulario): string | undefined =>
    errores[campo] === undefined ? undefined : idErrorCampo(campo);
  const mes = (campo: CampoEscrito, etiqueta: string) => (
    <SentenceSelect
      etiqueta={etiqueta}
      opciones={OPCIONES_MES}
      marcador={TEXTOS_FRASE.mes}
      valor={valores[campo]}
      idError={idError(campo)}
      onCambio={(v) => {
        onCambio({ [campo]: v });
      }}
    />
  );
  const texto = (
    campo: CampoEscrito,
    etiqueta: string,
    marcador: string,
    minimo: number,
    modo: 'numeric' | 'decimal' = 'numeric',
  ) => {
    const valor = valores[campo];
    return (
      <SentenceInput
        etiqueta={etiqueta}
        valor={valor}
        marcador={marcador}
        caracteres={ancho(valor, marcador, minimo)}
        modo={modo}
        idError={idError(campo)}
        onCambio={(v) => {
          onCambio({ [campo]: v });
        }}
      />
    );
  };
  const anio = (campo: CampoEscrito, etiqueta: string) =>
    texto(campo, etiqueta, TEXTOS_FRASE.anio, 4);

  const fechaJubilacion = fechaPorEdad(valores);
  const apartados: readonly { id: ApartadoFrase; titulo: string; contenido: ReactNode }[] = [
    ...(simple || autonomos
      ? [
          {
            id: 'lagunas' as const,
            titulo: TEXTOS_FRASE.lagunas,
            contenido: (
              <>
                {simple ? (
                  <CamposLagunas
                    valores={valores}
                    errores={errores}
                    onCambio={onCambio}
                    textos={textos}
                  />
                ) : null}
                {autonomos ? (
                  <CamposCese valores={valores} errores={errores} onCambio={onCambio} />
                ) : null}
              </>
            ),
          },
        ]
      : []),
    {
      id: 'tramos',
      titulo: TEXTOS_FRASE.tramos,
      contenido: (
        <>
          <div className="tp-bloque">
            <SegmentedPills<TipoCarrera>
              leyenda={TEXTOS.tipoCarreraLeyenda}
              opciones={[
                { valor: 'simple', etiqueta: TEXTOS.carreraSimple },
                { valor: 'tramos', etiqueta: TEXTOS.carreraTramos },
              ]}
              valor={valores.tipoCarrera}
              onCambio={props.onCambioTipoCarrera}
            />
          </div>
          {simple ? (
            <p className="campo-ayuda">{textos.introCarrera}</p>
          ) : (
            <CamposTramos
              valores={valores}
              onCambio={onCambio}
              erroresTramos={erroresTramos}
              analisis={analisis}
              onCambioTramos={props.onCambioTramos}
              catalogo={props.catalogo}
              personas={props.personas}
              personaCargada={props.personaCargada}
              mensajePersona={props.mensajePersona}
              onCargarPersona={props.onCargarPersona}
              textos={textos}
            />
          )}
        </>
      ),
    },
    ...(incapacidad
      ? [
          {
            id: 'trabajo' as const,
            titulo: TEXTOS_FRASE.trabajo,
            contenido: <CampoTrabaja valores={valores} onCambio={onCambio} />,
          },
        ]
      : []),
    {
      id: 'opciones',
      titulo: TEXTOS_FRASE.opciones,
      contenido: (
        <CamposOpciones
          valores={valores}
          errores={errores}
          onCambio={onCambio}
          textos={textos}
          fuenteIpc={props.fuenteIpc}
        />
      ),
    },
    {
      id: 'ayuda',
      titulo: TEXTOS_FRASE.ayuda,
      contenido: <AyudaDatos {...props} incapacidad={incapacidad} autonomos={autonomos} />,
    },
  ];

  return (
    <MarcoFormulario errores={errores} erroresTramos={erroresTramos} onCalcular={onCalcular}>
      <div className="tp-frase">
        <p className="campo-ayuda">{TEXTOS_FRASE.instruccion}</p>
        <InteractiveSentence>
          Nací en {mes('nacimientoMes', 'Mes de nacimiento')} de{' '}
          {anio('nacimientoAnio', 'Año de nacimiento')} y soy{' '}
          <SentenceSelect
            etiqueta="Sexo"
            opciones={OPCIONES_SEXO}
            marcador={TEXTOS_FRASE.sexo}
            valor={valores.sexo}
            idError={idError('sexo')}
            onCambio={(v) => {
              onCambio({ sexo: v });
            }}
          />
          {valores.sexo === 'mujer' ? (
            <>
              , con {texto('hijos', 'Número de hijos', TEXTOS_FRASE.numero, 1)}{' '}
              {valores.hijos.trim() === '1' ? 'hijo' : 'hijos'}
            </>
          ) : null}
          .{' '}
          {simple ? (
            <>
              Empecé a cotizar en {mes('inicioMes', 'Mes de inicio de la cotización')} de{' '}
              {anio('inicioAnio', 'Año de inicio de la cotización')}
              {incapacidad ? null : (
                <>
                  , en el{' '}
                  <SelectorRegimen valor={valores.regimen} onCambio={props.onCambioRegimen} />
                </>
              )}
              , con una base de{' '}
              {texto(
                'baseMensual',
                'Base mensual de cotización (euros)',
                TEXTOS_FRASE.importe,
                4,
                'decimal',
              )}
              {'\u00a0'}€ al mes
              {lagunas > 0 ? (
                <>
                  {' '}
                  y con <strong className="frase-valor">{formatearMeses(lagunas)}</strong> sin
                  cotizar
                </>
              ) : null}
              .{' '}
            </>
          ) : (
            <>
              Mi carrera va por tramos
              {analisis && analisis.resumen.mesesCotizados > 0 ? (
                <>
                  , con{' '}
                  <strong className="frase-valor">
                    {formatearDuracion(analisis.resumen.mesesCotizados)}
                  </strong>{' '}
                  cotizados
                </>
              ) : null}
              {incapacidad ? null : (
                <>
                  , en el{' '}
                  <SelectorRegimen valor={valores.regimen} onCambio={props.onCambioRegimen} />
                </>
              )}
              .{' '}
            </>
          )}
          {incapacidad ? (
            <>
              Me reconocen la{' '}
              <SentenceSelect<GradoIncapacidad>
                etiqueta={TEXTOS_INCAPACIDAD_PROPIOS.gradoLeyenda}
                marcador={TEXTOS_FRASE.grado}
                opciones={GRADOS.map((g) => ({
                  valor: g.valor,
                  texto:
                    g.valor === 'gran-incapacidad'
                      ? minuscula(g.etiqueta)
                      : `incapacidad ${minuscula(g.etiqueta)}`,
                }))}
                valor={valores.grado}
                idError={idError('grado')}
                onCambio={(v) => {
                  onCambio({ grado: v });
                }}
              />{' '}
              por{' '}
              <SentenceSelect<OrigenIncapacidad>
                etiqueta={TEXTOS_INCAPACIDAD_PROPIOS.origenLeyenda}
                marcador={TEXTOS_FRASE.origen}
                opciones={ORIGENES.filter((o) => o.disponible).map((o) => ({
                  valor: o.valor,
                  texto: minuscula(o.etiqueta),
                }))}
                valor={valores.origen}
                idError={idError('origen')}
                onCambio={(v) => {
                  onCambio({ origen: v });
                }}
              />{' '}
              desde {mes('hechoCausanteMes', textos.etiquetaMes)} de{' '}
              {anio('hechoCausanteAnio', textos.etiquetaAnio)}, estando{' '}
              <SentenceSelect<'si' | 'no'>
                etiqueta={TEXTOS_INCAPACIDAD_PROPIOS.enAltaLeyenda}
                opciones={[
                  { valor: 'si', texto: TEXTOS_FRASE.enAlta },
                  { valor: 'no', texto: TEXTOS_FRASE.sinAlta },
                ]}
                valor={valores.enAlta ? 'si' : 'no'}
                idError={idError('enAlta')}
                onCambio={(v) => {
                  onCambio({ enAlta: v === 'si' });
                }}
              />
              {profesional ? (
                <>
                  , con una base reguladora de{' '}
                  {texto(
                    'baseReguladora',
                    TEXTOS_INCAPACIDAD_PROPIOS.baseReguladoraEtiqueta,
                    TEXTOS_FRASE.importe,
                    4,
                    'decimal',
                  )}
                  {'\u00a0'}€ al mes
                </>
              ) : null}
              .
            </>
          ) : (
            <>
              Me jubilo{' '}
              {usaEdad(valores) ? (
                <>
                  con {texto('edadAnios', TEXTOS_MODALIDAD.edadAnios, TEXTOS_FRASE.numero, 2)} años
                  y {texto('edadMeses', TEXTOS_MODALIDAD.edadMeses, TEXTOS_FRASE.numero, 2)} meses
                  {fechaJubilacion ? (
                    <>
                      , en{' '}
                      <strong className="frase-valor">
                        {MESES[fechaJubilacion.mes - 1]} de {fechaJubilacion.anio}
                      </strong>
                    </>
                  ) : null}
                </>
              ) : (
                <>
                  en {mes('hechoCausanteMes', textos.etiquetaMes)} de{' '}
                  {anio('hechoCausanteAnio', textos.etiquetaAnio)}
                </>
              )}
              , en la modalidad{' '}
              <SentenceSelect<ModalidadSimulada>
                etiqueta={TEXTOS_MODALIDAD.selectorLeyenda}
                opciones={modalidadesDe(valores.regimen).map((m) => ({
                  valor: m.valor,
                  texto: minuscula(m.etiqueta),
                }))}
                valor={valores.modalidad}
                onCambio={props.onCambioModalidad}
              />
              .
            </>
          )}
        </InteractiveSentence>
        {profesional ? (
          <p className="campo-ayuda">
            {valores.grado === 'parcial'
              ? `${TEXTOS_INCAPACIDAD_PROPIOS.baseReguladoraAyudaParcial} `
              : null}
            {TEXTOS_INCAPACIDAD_PROPIOS.baseReguladoraAviso}
          </p>
        ) : null}
        {simple && props.baseInicial ? (
          <div className="tp-base-inicial">
            <p className="campo-ayuda">
              {autonomos ? TEXTOS_FRASE.baseInicialAutonomos : TEXTOS_FRASE.baseInicial}
            </p>
            <SourceLine datos={props.fuenteBase} titulo="Base mensual de cotización" />
          </div>
        ) : null}
        <DefinicionBaseDeCotizacion />
        <DondeVerLaBase />
      </div>

      {/* Las preguntas propias de la modalidad (la reducción de jornada, el cese…), bajo la frase. */}
      <div className="tp-campos-modalidad">
        <CamposModalidad valores={valores} errores={errores} onCambio={onCambio} />
      </div>

      <div className="tp-apartados" role="group" aria-label={TEXTOS_FRASE.apartados}>
        <div className="tp-apartados-botones">
          {apartados.map((a) => (
            <button
              key={a.id}
              type="button"
              className="tp-apartado-boton"
              aria-expanded={apartado === a.id}
              aria-controls={`tp-apartado-${a.id}`}
              onClick={() => {
                onApartado(apartado === a.id ? undefined : a.id);
              }}
            >
              {a.titulo}
            </button>
          ))}
        </div>
        {apartados.map((a) => (
          <div
            key={a.id}
            id={`tp-apartado-${a.id}`}
            className="tp-apartado"
            hidden={apartado !== a.id}
          >
            {a.contenido}
          </div>
        ))}
      </div>
    </MarcoFormulario>
  );
}

const formatearMeses = (n: number): string => (Number.isInteger(n) ? formatearDuracion(n) : '');

function SelectorRegimen({
  valor,
  onCambio,
}: {
  valor: Regimen;
  onCambio: (regimen: Regimen) => void;
}) {
  return (
    <SentenceSelect<Regimen>
      etiqueta={TEXTOS_AUTONOMOS.regimenLeyenda}
      opciones={[
        { valor: 'general', texto: TEXTOS_FRASE.regimenGeneral },
        { valor: 'autonomos', texto: TEXTOS_FRASE.regimenAutonomos },
      ]}
      valor={valor}
      onCambio={onCambio}
    />
  );
}

/** Las ayudas que en el formulario van bajo cada campo, juntas en un apartado. */
function AyudaDatos({
  valores,
  textos,
  fuenteBase,
  incapacidad,
  autonomos,
}: FraseProps & { incapacidad: boolean; autonomos: boolean }) {
  const grado = GRADOS.find((g) => g.valor === valores.grado);
  const ayudas: readonly (readonly [string, string])[] = [
    ['Sexo', autonomos ? TEXTOS_AUTONOMOS.ayudaSexo : TEXTOS.ayudaSexo],
    ['Número de hijos', TEXTOS.ayudaHijos],
    ...(incapacidad
      ? ([
          [
            TEXTOS_INCAPACIDAD_PROPIOS.gradoLeyenda,
            `${TEXTOS_INCAPACIDAD_PROPIOS.introIncapacidad}${grado ? ` ${grado.etiqueta}: ${minuscula(grado.descripcion)}` : ''}`,
          ],
          [TEXTOS_INCAPACIDAD_PROPIOS.origenLeyenda, TEXTOS_INCAPACIDAD_PROPIOS.origenAyuda],
          ['Hecho causante', textos.ayudaFecha],
          [TEXTOS_INCAPACIDAD_PROPIOS.enAltaLeyenda, TEXTOS_INCAPACIDAD_PROPIOS.enAltaAyuda],
        ] as const)
      : ([
          [
            TEXTOS_AUTONOMOS.regimenLeyenda,
            autonomos
              ? TEXTOS_AUTONOMOS.regimenAyudaAutonomos
              : TEXTOS_AUTONOMOS.regimenAyudaGeneral,
          ],
          [TEXTOS_MODALIDAD.selectorLeyenda, AYUDA_MODALIDAD[valores.modalidad]],
          [
            usaEdad(valores) ? 'Edad de jubilación' : 'Fecha de jubilación',
            usaEdad(valores) ? TEXTOS_MODALIDAD.edadAyuda : textos.ayudaFecha,
          ],
        ] as const)),
    ...(valores.tipoCarrera === 'simple'
      ? ([
          ['Base mensual', autonomos ? TEXTOS_AUTONOMOS.ayudaBase : TEXTOS.ayudaBase],
          ['Carrera', textos.introCarrera],
        ] as const)
      : []),
  ];
  return (
    <>
      <dl className="tp-ayudas">
        {ayudas.map(([termino, ayuda]) => (
          <Fragment key={termino}>
            <dt>{termino}</dt>
            <dd>{ayuda}</dd>
          </Fragment>
        ))}
      </dl>
      <SourceLine datos={fuenteBase} titulo="Valor inicial de la base mensual" />
    </>
  );
}
