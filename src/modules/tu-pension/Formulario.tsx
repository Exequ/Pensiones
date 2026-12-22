import type { SyntheticEvent } from 'react';
import { SegmentedPills } from '../../components/SegmentedPills';
import { SourceLine } from '../../components/SourceLine';
import type { Dato } from '../../engine/esquema-datos';
import { PersonasEjemplo, type PersonaCargada } from './PersonasEjemplo';
import { notaSalarioMedioIlustrativo, type PersonaEjemplo } from './personas';
import type { CatalogoReferencias } from './referencias';
import { ReferenciasBase } from './ReferenciasBase';
import { ResumenTramos } from './ResumenTramos';
import { TablaTramos } from './TablaTramos';
import type { GradoIncapacidad, OrigenIncapacidad } from '../../engine/incapacidad/tipos';
import { esOrigenProfesional, GRADOS, ORIGENES } from './incapacidad-mapeador';
import { CampoTexto, PreguntaSiNo, SelectorMes } from './Campos';
import {
  CausanteSupervivencia,
  DatosHuerfano,
  DatosViudo,
  OtrosHuerfanos,
} from './FormularioSupervivencia';
import { TEXTOS_SUPERVIVENCIA } from './textos-supervivencia';
import type {
  FormularioHuerfano,
  FormularioSupervivencia,
  FormularioViudo,
} from './supervivencia-tipos';
import { MESES, TEXTOS, type TextosPrestacion } from './textos';
import { TEXTOS_INCAPACIDAD_PROPIOS } from './textos-incapacidad';
import { AYUDA_MODALIDAD, TEXTOS_MODALIDAD } from './textos-modalidad';
import { OPCIONES_DEMORA, type ModalidadSimulada } from '../../engine/comparar-modalidad';
import type { OpcionDemora, Regimen } from '../../engine/jubilacion/tipos';
import { fechaPorEdad, modalidadesDe, regimenDe, usaEdad } from './modalidad';
import { TEXTOS_AUTONOMOS } from './textos-autonomos';
import type { ErroresFormulario, FormularioTuPension, Sexo, TipoCarrera } from './tipos';
import type { ErrorTramo, ResultadoTramos, TramoFormulario } from './tramos';

interface FormularioProps {
  valores: FormularioTuPension;
  errores: ErroresFormulario;
  /** Errores de la tabla de tramos (carrera por tramos). */
  erroresTramos: readonly ErrorTramo[];
  /** Análisis vivo de los tramos (resumen y avisos de límites); solo con la carrera por tramos. */
  analisis: ResultadoTramos | undefined;
  onCambio: (cambios: Partial<FormularioTuPension>) => void;
  onCambioTipoCarrera: (tipo: TipoCarrera) => void;
  onCambioTramos: (tramos: readonly TramoFormulario[]) => void;
  onCalcular: () => void;
  fuenteBase: Dato;
  fuenteIpc: Dato;
  catalogo: CatalogoReferencias;
  personas: readonly PersonaEjemplo[];
  personaCargada: PersonaCargada | undefined;
  mensajePersona: string | undefined;
  onCargarPersona: (id: string) => void;
  /** Textos que cambian con la prestación (fecha final de la carrera, introducciones). */
  textos: TextosPrestacion;
  /** Viudedad y orfandad: cambios en la parte de supervivencia del formulario. */
  onCambioSv: (cambios: Partial<FormularioSupervivencia>) => void;
  /** Viudedad y orfandad: se avisa de la frontera del artículo de parejas de hecho. */
  avisoParejaHijos: boolean;
  /** Jubilación: cambia la modalidad (Fase RS). */
  onCambioModalidad: (modalidad: ModalidadSimulada) => void;
  /** Jubilación: cambia el régimen (Fase RS4). */
  onCambioRegimen: (regimen: Regimen) => void;
}

const SI_NO = [
  { valor: 'si', etiqueta: 'Sí' },
  { valor: 'no', etiqueta: 'No' },
] as const;

/** Formulario de la jubilación ordinaria con carrera simple. */
export function Formulario({
  valores,
  errores,
  erroresTramos,
  analisis,
  onCambio,
  onCambioTipoCarrera,
  onCambioTramos,
  onCalcular,
  fuenteBase,
  fuenteIpc,
  catalogo,
  personas,
  personaCargada,
  mensajePersona,
  onCargarPersona,
  textos,
  onCambioSv,
  avisoParejaHijos,
  onCambioModalidad,
  onCambioRegimen,
}: FormularioProps) {
  const enviar = (e: SyntheticEvent) => {
    e.preventDefault();
    onCalcular();
  };
  const lagunas = Number(valores.mesesSinCotizar.replace(',', '.'));
  const hayErrores = Object.keys(errores).length > 0 || erroresTramos.length > 0;
  const simple = valores.tipoCarrera === 'simple';
  const incapacidad = valores.prestacion === 'incapacidad';
  const supervivencia = valores.prestacion === 'viudedad' || valores.prestacion === 'orfandad';
  const sv = valores.supervivencia;
  const pensionista = supervivencia && sv.situacion === 'pensionista';
  const viudedad = valores.prestacion === 'viudedad';
  const jubilacion = valores.prestacion === 'jubilacion';
  const autonomos = regimenDe(valores) === 'autonomos';
  const porEdad = usaEdad(valores);
  const fechaPorEdadElegida = porEdad ? fechaPorEdad(valores) : undefined;
  const cambiarViudo = (c: Partial<FormularioViudo>) => {
    onCambioSv({ viudo: { ...sv.viudo, ...c } });
  };
  const cambiarOtros = (otros: readonly FormularioHuerfano[]) => {
    onCambioSv({ otrosHuerfanos: otros });
  };
  return (
    <form
      className="tp-formulario"
      onSubmit={enviar}
      noValidate
      aria-label="Datos para calcular tu pensión"
    >
      {hayErrores ? (
        <div className="tp-resumen-errores" role="alert">
          <p>{TEXTOS.erroresResumen}</p>
          <ul>
            {Object.entries(errores).map(([campo, mensaje]) => (
              <li key={campo}>{mensaje}</li>
            ))}
            {erroresTramos.map((e) => (
              <li key={`${e.tramoId}-${e.mensaje}`}>{e.mensaje}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {supervivencia ? (
        <CausanteSupervivencia
          valores={valores}
          errores={errores}
          textos={textos}
          onCambio={onCambio}
          onCambioSv={onCambioSv}
        />
      ) : (
        <fieldset className="tp-grupo">
          <legend>{TEXTOS.tituloDatos}</legend>
          <div className="tp-fila">
            <SelectorMes
              etiqueta="Mes de nacimiento"
              valor={valores.nacimientoMes}
              error={errores.nacimientoMes}
              onCambio={(v) => {
                onCambio({ nacimientoMes: v });
              }}
            />
            <CampoTexto
              etiqueta="Año de nacimiento"
              valor={valores.nacimientoAnio}
              error={errores.nacimientoAnio}
              onCambio={(v) => {
                onCambio({ nacimientoAnio: v });
              }}
            />
          </div>
          <div className="tp-bloque">
            <SegmentedPills<Sexo | ''>
              leyenda="Sexo"
              opciones={[
                { valor: 'hombre', etiqueta: 'Hombre' },
                { valor: 'mujer', etiqueta: 'Mujer' },
              ]}
              valor={valores.sexo}
              onCambio={(v) => {
                onCambio({ sexo: v });
              }}
            />
            <p className="campo-ayuda">
              {autonomos ? TEXTOS_AUTONOMOS.ayudaSexo : TEXTOS.ayudaSexo}
            </p>
            {errores.sexo ? (
              <p className="campo-error" aria-live="polite">
                <span className="campo-error-prefijo">Error: </span>
                {errores.sexo}
              </p>
            ) : null}
          </div>
          {valores.sexo === 'mujer' ? (
            <CampoTexto
              etiqueta="Número de hijos"
              ayuda={TEXTOS.ayudaHijos}
              valor={valores.hijos}
              error={errores.hijos}
              onCambio={(v) => {
                onCambio({ hijos: v });
              }}
            />
          ) : null}
          {jubilacion ? (
            <div className="tp-bloque">
              <SegmentedPills<Regimen>
                leyenda={TEXTOS_AUTONOMOS.regimenLeyenda}
                opciones={[
                  { valor: 'general', etiqueta: TEXTOS_AUTONOMOS.regimenGeneral },
                  { valor: 'autonomos', etiqueta: TEXTOS_AUTONOMOS.regimenAutonomos },
                ]}
                valor={valores.regimen}
                onCambio={onCambioRegimen}
              />
              <p className="campo-ayuda">
                {autonomos
                  ? TEXTOS_AUTONOMOS.regimenAyudaAutonomos
                  : TEXTOS_AUTONOMOS.regimenAyudaGeneral}
              </p>
            </div>
          ) : null}
          {jubilacion ? (
            <div className="tp-bloque">
              <SegmentedPills<ModalidadSimulada>
                leyenda={TEXTOS_MODALIDAD.selectorLeyenda}
                opciones={modalidadesDe(valores.regimen).map((m) => ({
                  valor: m.valor,
                  etiqueta: m.etiqueta,
                }))}
                valor={valores.modalidad}
                onCambio={onCambioModalidad}
              />
              <p className="campo-ayuda">{AYUDA_MODALIDAD[valores.modalidad]}</p>
            </div>
          ) : null}
          {porEdad ? (
            <>
              <div className="tp-fila">
                <CampoTexto
                  etiqueta={TEXTOS_MODALIDAD.edadAnios}
                  valor={valores.edadAnios}
                  error={errores.edadAnios}
                  onCambio={(v) => {
                    onCambio({ edadAnios: v });
                  }}
                />
                <CampoTexto
                  etiqueta={TEXTOS_MODALIDAD.edadMeses}
                  valor={valores.edadMeses}
                  error={errores.edadMeses}
                  onCambio={(v) => {
                    onCambio({ edadMeses: v });
                  }}
                />
              </div>
              <p className="campo-ayuda">{TEXTOS_MODALIDAD.edadAyuda}</p>
              <p className="tp-fecha-resultante" aria-live="polite">
                <strong>{TEXTOS_MODALIDAD.fechaResultante}:</strong>{' '}
                {fechaPorEdadElegida
                  ? `${MESES[fechaPorEdadElegida.mes - 1] ?? ''} de ${String(fechaPorEdadElegida.anio)}`
                  : TEXTOS_MODALIDAD.fechaSinDatos}
              </p>
            </>
          ) : (
            <>
              <div className="tp-fila">
                <SelectorMes
                  etiqueta={textos.etiquetaMes}
                  valor={valores.hechoCausanteMes}
                  error={errores.hechoCausanteMes}
                  onCambio={(v) => {
                    onCambio({ hechoCausanteMes: v });
                  }}
                />
                <CampoTexto
                  etiqueta={textos.etiquetaAnio}
                  valor={valores.hechoCausanteAnio}
                  error={errores.hechoCausanteAnio}
                  onCambio={(v) => {
                    onCambio({ hechoCausanteAnio: v });
                  }}
                />
              </div>
              <p className="campo-ayuda">{textos.ayudaFecha}</p>
            </>
          )}
          {valores.modalidad === 'anticipada-involuntaria' && jubilacion ? (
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
          {valores.modalidad === 'demorada' && jubilacion ? (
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
          {valores.modalidad === 'parcial' && jubilacion ? (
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
          {valores.modalidad === 'activa' && jubilacion ? (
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
          {valores.modalidad === 'flexible' && jubilacion ? (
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
        </fieldset>
      )}

      {incapacidad ? (
        <fieldset className="tp-grupo">
          <legend>{TEXTOS_INCAPACIDAD_PROPIOS.tituloIncapacidad}</legend>
          <p className="campo-ayuda">{TEXTOS_INCAPACIDAD_PROPIOS.introIncapacidad}</p>
          <div className="tp-bloque">
            <SegmentedPills<GradoIncapacidad | ''>
              leyenda={TEXTOS_INCAPACIDAD_PROPIOS.gradoLeyenda}
              opciones={GRADOS.map((g) => ({ valor: g.valor, etiqueta: g.etiqueta }))}
              valor={valores.grado}
              onCambio={(v) => {
                onCambio({ grado: v });
              }}
            />
            <p className="campo-ayuda">
              {GRADOS.find((g) => g.valor === valores.grado)?.descripcion ??
                'Elige un grado para ver qué significa.'}
            </p>
            {errores.grado ? (
              <p className="campo-error" aria-live="polite">
                <span className="campo-error-prefijo">Error: </span>
                {errores.grado}
              </p>
            ) : null}
          </div>
          <div className="tp-bloque">
            <SegmentedPills<OrigenIncapacidad | ''>
              leyenda={TEXTOS_INCAPACIDAD_PROPIOS.origenLeyenda}
              opciones={ORIGENES.map((o) => ({
                valor: o.valor,
                etiqueta: o.disponible ? o.etiqueta : `${o.etiqueta} (no disponible)`,
                deshabilitada: !o.disponible,
              }))}
              valor={valores.origen}
              onCambio={(v) => {
                onCambio({ origen: v });
              }}
            />
            <p className="campo-ayuda">{TEXTOS_INCAPACIDAD_PROPIOS.origenAyuda}</p>
            {errores.origen ? (
              <p className="campo-error" aria-live="polite">
                <span className="campo-error-prefijo">Error: </span>
                {errores.origen}
              </p>
            ) : null}
          </div>
          {valores.origen !== '' && esOrigenProfesional(valores.origen) ? (
            <div className="tp-bloque">
              <CampoTexto
                etiqueta={TEXTOS_INCAPACIDAD_PROPIOS.baseReguladoraEtiqueta}
                ayuda={
                  valores.grado === 'parcial'
                    ? `${TEXTOS_INCAPACIDAD_PROPIOS.baseReguladoraAyuda} ${TEXTOS_INCAPACIDAD_PROPIOS.baseReguladoraAyudaParcial}`
                    : TEXTOS_INCAPACIDAD_PROPIOS.baseReguladoraAyuda
                }
                valor={valores.baseReguladora}
                error={errores.baseReguladora}
                modo="decimal"
                onCambio={(v) => {
                  onCambio({ baseReguladora: v });
                }}
              />
              <p className="campo-ayuda">{TEXTOS_INCAPACIDAD_PROPIOS.baseReguladoraAviso}</p>
            </div>
          ) : null}
          <div className="tp-bloque">
            <SegmentedPills
              leyenda={TEXTOS_INCAPACIDAD_PROPIOS.enAltaLeyenda}
              opciones={[
                { valor: 'si', etiqueta: TEXTOS_INCAPACIDAD_PROPIOS.enAltaSi },
                { valor: 'no', etiqueta: TEXTOS_INCAPACIDAD_PROPIOS.enAltaNo },
              ]}
              valor={valores.enAlta ? 'si' : 'no'}
              onCambio={(v) => {
                onCambio({ enAlta: v === 'si' });
              }}
            />
            <p className="campo-ayuda">{TEXTOS_INCAPACIDAD_PROPIOS.enAltaAyuda}</p>
            {errores.enAlta ? (
              <p className="campo-error" aria-live="polite">
                <span className="campo-error-prefijo">Error: </span>
                {errores.enAlta}
              </p>
            ) : null}
          </div>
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
        </fieldset>
      ) : null}

      {pensionista ? null : (
        <fieldset className="tp-grupo">
          <legend>
            {supervivencia ? TEXTOS_SUPERVIVENCIA.carreraCausante : TEXTOS.tituloCarrera}
          </legend>
          {supervivencia ? (
            <p className="campo-ayuda">{TEXTOS_SUPERVIVENCIA.carreraCausanteAyuda}</p>
          ) : null}
          <div className="tp-bloque">
            <SegmentedPills<TipoCarrera>
              leyenda={TEXTOS.tipoCarreraLeyenda}
              opciones={[
                { valor: 'simple', etiqueta: TEXTOS.carreraSimple },
                { valor: 'tramos', etiqueta: TEXTOS.carreraTramos },
              ]}
              valor={valores.tipoCarrera}
              onCambio={onCambioTipoCarrera}
            />
          </div>
          {simple ? (
            <>
              <p className="campo-ayuda">{textos.introCarrera}</p>
              <div className="tp-fila">
                <SelectorMes
                  etiqueta="Mes de inicio de la cotización"
                  valor={valores.inicioMes}
                  error={errores.inicioMes}
                  onCambio={(v) => {
                    onCambio({ inicioMes: v });
                  }}
                />
                <CampoTexto
                  etiqueta="Año de inicio de la cotización"
                  valor={valores.inicioAnio}
                  error={errores.inicioAnio}
                  onCambio={(v) => {
                    onCambio({ inicioAnio: v });
                  }}
                />
              </div>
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
              <CampoTexto
                etiqueta="Base mensual de cotización (euros)"
                ayuda={autonomos ? TEXTOS_AUTONOMOS.ayudaBase : TEXTOS.ayudaBase}
                modo="decimal"
                valor={valores.baseMensual}
                error={errores.baseMensual}
                onCambio={(v) => {
                  onCambio({ baseMensual: v });
                }}
              />
              <SourceLine datos={fuenteBase} titulo="Base mensual de cotización" />
            </>
          ) : (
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
                <TablaTramos
                  tramos={valores.tramos}
                  errores={erroresTramos}
                  onCambio={onCambioTramos}
                />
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
                introduccion={
                  autonomos ? TEXTOS_AUTONOMOS.referenciasIntro : TEXTOS.referenciasIntro
                }
                definicionMedia={valores.definicionMedia}
                onCambio={(id) => {
                  onCambio({ definicionMedia: id });
                }}
              />
            </>
          )}
          {autonomos ? (
            <>
              <div className="tp-fila">
                <SelectorMes
                  etiqueta={TEXTOS_AUTONOMOS.ceseMes}
                  valor={valores.ceseActividadMes}
                  error={errores.ceseActividadMes}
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
          ) : null}
        </fieldset>
      )}

      {viudedad ? (
        <>
          <DatosViudo
            viudo={sv.viudo}
            errores={errores}
            avisoParejaHijos={avisoParejaHijos}
            titulo={TEXTOS_SUPERVIVENCIA.tituloViudedad}
            intro={TEXTOS_SUPERVIVENCIA.introViudedad}
            onCambio={cambiarViudo}
          />
          <OtrosHuerfanos
            titulo={TEXTOS_SUPERVIVENCIA.otrosHuerfanosViudedad}
            ayuda={TEXTOS_SUPERVIVENCIA.otrosHuerfanosViudedadAyuda}
            otros={sv.otrosHuerfanos}
            error={errores.otrosHuerfanos}
            onCambio={cambiarOtros}
          />
        </>
      ) : null}
      {supervivencia && !viudedad ? (
        <>
          <DatosHuerfano sv={sv} errores={errores} onCambioSv={onCambioSv} />
          <OtrosHuerfanos
            titulo={TEXTOS_SUPERVIVENCIA.otrosHuerfanosOrfandad}
            ayuda={TEXTOS_SUPERVIVENCIA.otrosHuerfanosOrfandadAyuda}
            otros={sv.otrosHuerfanos}
            error={errores.otrosHuerfanos}
            onCambio={cambiarOtros}
          />
          <fieldset className="tp-grupo">
            <legend>{TEXTOS_SUPERVIVENCIA.tituloViudoSuperviviente}</legend>
            <PreguntaSiNo
              leyenda={TEXTOS_SUPERVIVENCIA.hayViudoLeyenda}
              ayuda={TEXTOS_SUPERVIVENCIA.hayViudoAyuda}
              valor={sv.hayViudo}
              onCambio={(x) => {
                onCambioSv({ hayViudo: x });
              }}
            />
          </fieldset>
          {sv.hayViudo ? (
            <DatosViudo
              viudo={sv.viudo}
              errores={errores}
              avisoParejaHijos={avisoParejaHijos}
              titulo={TEXTOS_SUPERVIVENCIA.tituloViudoSuperviviente}
              intro={TEXTOS_SUPERVIVENCIA.introViudoSuperviviente}
              onCambio={cambiarViudo}
            />
          ) : null}
        </>
      ) : null}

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

      <button type="submit" className="tp-boton">
        {TEXTOS.calcular}
      </button>
    </form>
  );
}
