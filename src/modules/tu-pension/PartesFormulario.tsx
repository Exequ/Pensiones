/**
 * Partes del formulario de «Calcula tu pensión» que comparten las dos vistas de los datos: la frase, que
 * las lleva en apartados que se abren con un botón, y el formulario completo.
 */
import type { ReactNode, SyntheticEvent } from 'react';
import { SegmentedPills } from '../../components/SegmentedPills';
import { SourceLine } from '../../components/SourceLine';
import { OPCIONES_DEMORA } from '../../engine/comparar-modalidad';
import type { Dato } from '../../engine/esquema-datos';
import type { OpcionDemora } from '../../engine/jubilacion/tipos';
import { CampoTexto, PreguntaSiNo, SelectorMes } from './Campos';
import { idErrorCampo } from './id-error-grupo';
import { regimenDe } from './modalidad';
import { PersonasEjemplo, type PersonaCargada } from './PersonasEjemplo';
import { notaSalarioMedioIlustrativo, type PersonaEjemplo } from './personas';
import type { CatalogoReferencias } from './referencias';
import { ReferenciasBase } from './ReferenciasBase';
import { ResumenTramos } from './ResumenTramos';
import { TablaTramos } from './TablaTramos';
import { TEXTOS, type TextosPrestacion } from './textos';
import { TEXTOS_AUTONOMOS } from './textos-autonomos';
import { TEXTOS_INCAPACIDAD_PROPIOS } from './textos-incapacidad';
import { TEXTOS_MODALIDAD } from './textos-modalidad';
import type { ErroresFormulario, FormularioTuPension } from './tipos';
import type { ErrorTramo, ResultadoTramos, TramoFormulario } from './tramos';

/** Lo que necesita cualquier parte: los valores, sus errores y cómo cambiarlos. */
export interface PropsParte {
  readonly valores: FormularioTuPension;
  readonly errores: ErroresFormulario;
  readonly onCambio: (cambios: Partial<FormularioTuPension>) => void;
}

const SI_NO = [
  { valor: 'si', etiqueta: 'Sí' },
  { valor: 'no', etiqueta: 'No' },
] as const;

interface PropsMarco {
  readonly errores: ErroresFormulario;
  readonly erroresTramos: readonly ErrorTramo[];
  readonly onCalcular: () => void;
  readonly children: ReactNode;
}

/** Marco de las dos vistas de los datos: resumen de errores, controles y botón de calcular. */
export function MarcoFormulario({ errores, erroresTramos, onCalcular, children }: PropsMarco) {
  const enviar = (e: SyntheticEvent) => {
    e.preventDefault();
    onCalcular();
  };
  const hayErrores = Object.keys(errores).length > 0 || erroresTramos.length > 0;
  return (
    <form
      className="tp-formulario"
      onSubmit={enviar}
      noValidate
      aria-label="Datos para calcular tu pensión"
    >
      {hayErrores ? (
        <div className="tp-resumen-errores" role="alert" tabIndex={-1}>
          <p>{TEXTOS.erroresResumen}</p>
          <ul>
            {Object.entries(errores).map(([campo, mensaje]) => (
              <li key={campo} id={idErrorCampo(campo)}>
                {mensaje}
              </li>
            ))}
            {erroresTramos.map((e) => (
              <li key={`${e.tramoId}-${e.mensaje}`}>{e.mensaje}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {children}
      <button type="submit" className="tp-boton">
        {TEXTOS.calcular}
      </button>
    </form>
  );
}

/** Datos propios de la modalidad de jubilación elegida (ninguno en la ordinaria ni en la voluntaria). */
export function CamposModalidad({ valores, errores, onCambio }: PropsParte) {
  if (valores.prestacion !== 'jubilacion') return null;
  return (
    <>
      {valores.modalidad === 'anticipada-involuntaria' ? (
        <>
          <CampoTexto
            etiqueta={TEXTOS_MODALIDAD.demandanteEtiqueta}
            ayuda={TEXTOS_MODALIDAD.demandanteAyuda}
            valor={valores.mesesDemandante}
            error={errores.mesesDemandante}
            onCambio={(v) => {
              onCambio({ mesesDemandante: v });
            }}
          />
          <div className="tp-bloque">
            <SegmentedPills<'' | 'si' | 'no'>
              leyenda={TEXTOS_MODALIDAD.ceseLeyenda}
              opciones={[
                { valor: '', etiqueta: TEXTOS_MODALIDAD.ceseNoIndicado },
                { valor: 'si', etiqueta: 'Sí' },
                { valor: 'no', etiqueta: 'No' },
              ]}
              valor={valores.ceseCausaTasada}
              onCambio={(v) => {
                onCambio({ ceseCausaTasada: v });
              }}
            />
            <p className="campo-ayuda">{TEXTOS_MODALIDAD.ceseAyuda}</p>
          </div>
        </>
      ) : null}
      {valores.modalidad === 'demorada' ? (
        <div className="tp-bloque">
          <SegmentedPills<OpcionDemora>
            leyenda={TEXTOS_MODALIDAD.demoraOpcionLeyenda}
            opciones={OPCIONES_DEMORA.map((o) => ({
              valor: o,
              etiqueta: TEXTOS_MODALIDAD.demoraOpciones[o],
            }))}
            valor={valores.demoraOpcion}
            onCambio={(v) => {
              onCambio({ demoraOpcion: v });
            }}
          />
          <p className="campo-ayuda">{TEXTOS_MODALIDAD.demoraOpcionAyuda}</p>
        </div>
      ) : null}
      {valores.modalidad === 'parcial' ? (
        <>
          <PreguntaSiNo
            leyenda={TEXTOS_MODALIDAD.parcialRelevoLeyenda}
            ayuda={TEXTOS_MODALIDAD.parcialRelevoAyuda}
            valor={valores.parcialConRelevo}
            onCambio={(v) => {
              onCambio({ parcialConRelevo: v });
            }}
          />
          <CampoTexto
            etiqueta={TEXTOS_MODALIDAD.parcialReduccionEtiqueta}
            ayuda={TEXTOS_MODALIDAD.parcialReduccionAyuda}
            valor={valores.reduccionJornada}
            error={errores.reduccionJornada}
            onCambio={(v) => {
              onCambio({ reduccionJornada: v });
            }}
          />
          {valores.parcialConRelevo ? (
            <>
              <CampoTexto
                etiqueta={TEXTOS_MODALIDAD.parcialAntiguedadEtiqueta}
                ayuda={TEXTOS_MODALIDAD.parcialAntiguedadAyuda}
                valor={valores.antiguedadEmpresa}
                error={errores.antiguedadEmpresa}
                onCambio={(v) => {
                  onCambio({ antiguedadEmpresa: v });
                }}
              />
              <PreguntaSiNo
                leyenda={TEXTOS_MODALIDAD.parcialDiscapacidadLeyenda}
                ayuda={TEXTOS_MODALIDAD.parcialDiscapacidadAyuda}
                valor={valores.parcialDiscapacidad}
                onCambio={(v) => {
                  onCambio({ parcialDiscapacidad: v });
                }}
              />
            </>
          ) : null}
        </>
      ) : null}
      {valores.modalidad === 'activa' ? (
        <>
          <CampoTexto
            etiqueta={TEXTOS_MODALIDAD.activaMesesEtiqueta}
            ayuda={TEXTOS_MODALIDAD.activaMesesAyuda}
            valor={valores.activaMeses}
            error={errores.activaMeses}
            onCambio={(v) => {
              onCambio({ activaMeses: v });
            }}
          />
          <PreguntaSiNo
            leyenda={TEXTOS_MODALIDAD.activaAutonomoLeyenda}
            ayuda={TEXTOS_MODALIDAD.activaAutonomoAyuda}
            valor={valores.activaAutonomo}
            onCambio={(v) => {
              onCambio({ activaAutonomo: v });
            }}
          />
        </>
      ) : null}
      {valores.modalidad === 'flexible' ? (
        <>
          <PreguntaSiNo
            leyenda={TEXTOS_MODALIDAD.flexibleCuentaPropiaLeyenda}
            ayuda={TEXTOS_MODALIDAD.flexibleCuentaPropiaAyuda}
            valor={valores.flexibleCuentaPropia}
            onCambio={(v) => {
              onCambio({ flexibleCuentaPropia: v });
            }}
          />
          {valores.flexibleCuentaPropia ? (
            <PreguntaSiNo
              leyenda={TEXTOS_MODALIDAD.flexibleAltaLeyenda}
              ayuda={TEXTOS_MODALIDAD.flexibleAltaAyuda}
              valor={valores.flexibleAltaAutonomo}
              onCambio={(v) => {
                onCambio({ flexibleAltaAutonomo: v });
              }}
            />
          ) : (
            <>
              <CampoTexto
                etiqueta={TEXTOS_MODALIDAD.flexibleJornadaEtiqueta}
                ayuda={TEXTOS_MODALIDAD.flexibleJornadaAyuda}
                valor={valores.flexibleJornada}
                error={errores.flexibleJornada}
                onCambio={(v) => {
                  onCambio({ flexibleJornada: v });
                }}
              />
              <CampoTexto
                etiqueta={TEXTOS_MODALIDAD.flexibleInicioEtiqueta}
                ayuda={TEXTOS_MODALIDAD.flexibleInicioAyuda}
                valor={valores.flexibleMesesInicio}
                error={errores.flexibleMesesInicio}
                onCambio={(v) => {
                  onCambio({ flexibleMesesInicio: v });
                }}
              />
            </>
          )}
        </>
      ) : null}
    </>
  );
}

/** Incapacidad: trabajo tras el reconocimiento. */
export function CampoTrabaja({ valores, onCambio }: Omit<PropsParte, 'errores'>) {
  return (
    <div className="tp-bloque">
      <SegmentedPills
        leyenda={TEXTOS_INCAPACIDAD_PROPIOS.trabajaLeyenda}
        opciones={[
          { valor: 'no', etiqueta: TEXTOS_INCAPACIDAD_PROPIOS.trabajaNo },
          { valor: 'si', etiqueta: TEXTOS_INCAPACIDAD_PROPIOS.trabajaSi },
        ]}
        valor={valores.trabaja ? 'si' : 'no'}
        onCambio={(v) => {
          onCambio({ trabaja: v === 'si' });
        }}
      />
      <p className="campo-ayuda">{TEXTOS_INCAPACIDAD_PROPIOS.trabajaAyuda}</p>
    </div>
  );
}

/** Meses sin cotizar de la carrera simple y dónde están. */
export function CamposLagunas({
  valores,
  errores,
  onCambio,
  textos,
}: PropsParte & { readonly textos: TextosPrestacion }) {
  const lagunas = Number(valores.mesesSinCotizar.replace(',', '.'));
  return (
    <>
      <CampoTexto
        etiqueta="Meses sin cotizar (lagunas)"
        ayuda={textos.ayudaLagunas}
        valor={valores.mesesSinCotizar}
        error={errores.mesesSinCotizar}
        onCambio={(v) => {
          onCambio({ mesesSinCotizar: v });
        }}
      />
      {lagunas > 0 ? (
        <div className="tp-bloque">
          <SegmentedPills
            leyenda="Dónde están los meses sin cotizar"
            opciones={[
              { valor: 'mitad', etiqueta: 'En mitad de la carrera' },
              { valor: 'final', etiqueta: textos.ubicacionFinal },
            ]}
            valor={valores.ubicacionLagunas}
            onCambio={(v) => {
              onCambio({ ubicacionLagunas: v });
            }}
          />
          <p className="campo-ayuda">{TEXTOS.ayudaUbicacionLagunas}</p>
        </div>
      ) : null}
    </>
  );
}

/** Autónomos: último mes en que se cobró la prestación por cese de actividad. */
export function CamposCese({ valores, errores, onCambio }: PropsParte) {
  return (
    <>
      <div className="tp-fila">
        <SelectorMes
          etiqueta={TEXTOS_AUTONOMOS.ceseMes}
          valor={valores.ceseActividadMes}
          error={errores.ceseActividadMes}
          opcional
          onCambio={(v) => {
            onCambio({ ceseActividadMes: v });
          }}
        />
        <CampoTexto
          etiqueta={TEXTOS_AUTONOMOS.ceseAnio}
          valor={valores.ceseActividadAnio}
          error={errores.ceseActividadAnio}
          onCambio={(v) => {
            onCambio({ ceseActividadAnio: v });
          }}
        />
      </div>
      <p className="campo-ayuda">{TEXTOS_AUTONOMOS.ceseAyuda}</p>
    </>
  );
}

export interface PropsTramos {
  readonly valores: FormularioTuPension;
  readonly onCambio: (cambios: Partial<FormularioTuPension>) => void;
  /** Errores de la tabla de tramos. */
  readonly erroresTramos: readonly ErrorTramo[];
  /** Análisis vivo de los tramos (resumen y avisos de límites). */
  readonly analisis: ResultadoTramos | undefined;
  readonly onCambioTramos: (tramos: readonly TramoFormulario[]) => void;
  readonly catalogo: CatalogoReferencias;
  readonly personas: readonly PersonaEjemplo[];
  readonly personaCargada: PersonaCargada | undefined;
  readonly mensajePersona: string | undefined;
  readonly onCargarPersona: (id: string) => void;
  readonly textos: TextosPrestacion;
}

/** Carrera por tramos: personas-ejemplo, tabla, resumen y referencias de base. */
export function CamposTramos({
  valores,
  onCambio,
  erroresTramos,
  analisis,
  onCambioTramos,
  catalogo,
  personas,
  personaCargada,
  mensajePersona,
  onCargarPersona,
  textos,
}: PropsTramos) {
  const autonomos = regimenDe(valores) === 'autonomos';
  const supervivencia = valores.prestacion === 'viudedad' || valores.prestacion === 'orfandad';
  return (
    <>
      <p className="campo-ayuda">{TEXTOS.introTramos}</p>
      {supervivencia ? null : (
        <PersonasEjemplo
          personas={personas}
          onCargar={onCargarPersona}
          mensaje={mensajePersona}
          cargada={personaCargada}
          introduccion={textos.personasIntro}
          notaMedia={notaSalarioMedioIlustrativo(catalogo, valores.definicionMedia)}
        />
      )}
      <section className="tp-tramos-seccion" aria-labelledby="tp-tramos-titulo">
        <h3 id="tp-tramos-titulo">{TEXTOS.tramosTitulo}</h3>
        <TablaTramos tramos={valores.tramos} errores={erroresTramos} onCambio={onCambioTramos} />
      </section>
      <ResumenTramos
        resumen={
          analisis?.resumen ?? {
            mesesCotizados: 0,
            mesesSinCotizar: 0,
            huecos: [],
            primerMes: undefined,
            ultimoMes: undefined,
          }
        }
        avisos={analisis?.avisos ?? []}
        textoSinHuecos={textos.resumenSinHuecos}
      />
      <ReferenciasBase
        catalogo={catalogo}
        introduccion={autonomos ? TEXTOS_AUTONOMOS.referenciasIntro : TEXTOS.referenciasIntro}
        definicionMedia={valores.definicionMedia}
        onCambio={(id) => {
          onCambio({ definicionMedia: id });
        }}
      />
    </>
  );
}

/** Mínimos, máxima e IPC supuesto. */
export function CamposOpciones({
  valores,
  errores,
  onCambio,
  textos,
  fuenteIpc,
}: PropsParte & { readonly textos: TextosPrestacion; readonly fuenteIpc: Dato }) {
  return (
    <>
      <fieldset className="tp-grupo">
        <legend>{TEXTOS.tituloOpciones}</legend>
        <div className="tp-bloque">
          <SegmentedPills
            leyenda="Aplicar el complemento a mínimos"
            opciones={SI_NO}
            valor={valores.aplicarMinimos ? 'si' : 'no'}
            onCambio={(v) => {
              onCambio({ aplicarMinimos: v === 'si' });
            }}
          />
          <p className="campo-ayuda">{TEXTOS.ayudaMinimos}</p>
        </div>
        <div className="tp-bloque">
          <SegmentedPills
            leyenda="Aplicar el límite de pensión máxima"
            opciones={SI_NO}
            valor={valores.aplicarPensionMaxima ? 'si' : 'no'}
            onCambio={(v) => {
              onCambio({ aplicarPensionMaxima: v === 'si' });
            }}
          />
          <p className="campo-ayuda">{TEXTOS.ayudaMaxima}</p>
        </div>
      </fieldset>

      <fieldset className="tp-grupo">
        <legend>{TEXTOS.tituloEscenario}</legend>
        <p className="tp-aviso-supuesto">
          <strong>Supuesto tuyo.</strong> {TEXTOS.avisoIpc}
        </p>
        <CampoTexto
          etiqueta="IPC anual supuesto (%)"
          ayuda={`${TEXTOS.ayudaIpc} ${textos.avisoIpcVacio}`}
          modo="decimal"
          valor={valores.ipcSupuesto}
          error={errores.ipcSupuesto}
          onCambio={(v) => {
            onCambio({ ipcSupuesto: v });
          }}
        />
        <SourceLine datos={fuenteIpc} titulo="IPC anual supuesto" />
      </fieldset>
    </>
  );
}
