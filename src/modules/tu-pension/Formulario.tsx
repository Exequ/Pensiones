import { SegmentedPills } from '../../components/SegmentedPills';
import { SourceLine } from '../../components/SourceLine';
import type { Dato } from '../../engine/esquema-datos';
import {
  CamposCese,
  CamposLagunas,
  CamposModalidad,
  CamposOpciones,
  CamposTramos,
  CampoTrabaja,
  MarcoFormulario,
} from './PartesFormulario';
import type { PersonaCargada } from './PersonasEjemplo';
import type { PersonaEjemplo } from './personas';
import type { CatalogoReferencias } from './referencias';
import type { GradoIncapacidad, OrigenIncapacidad } from '../../engine/incapacidad/tipos';
import { esOrigenProfesional, GRADOS, ORIGENES } from './incapacidad-mapeador';
import { DefinicionBaseDeCotizacion, DondeVerLaBase } from '../historico/BaseDeCotizacion';
import { CampoTexto, ErrorGrupo, PreguntaSiNo, SelectorMes } from './Campos';
import { idErrorGrupo } from './id-error-grupo';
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
import type { ModalidadSimulada } from '../../engine/comparar-modalidad';
import type { Regimen } from '../../engine/jubilacion/tipos';
import { fechaPorEdad, modalidadesDe, regimenDe, usaEdad } from './modalidad';
import { TEXTOS_AUTONOMOS } from './textos-autonomos';
import type { ErroresFormulario, FormularioTuPension, Sexo, TipoCarrera } from './tipos';
import type { ErrorTramo, ResultadoTramos, TramoFormulario } from './tramos';

export interface FormularioProps {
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

/** Formulario completo: todos los campos de la prestación elegida, a la vista. */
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
    <MarcoFormulario errores={errores} erroresTramos={erroresTramos} onCalcular={onCalcular}>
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
          {/* El título de la sección ya dice «Tus datos»: la leyenda queda para los lectores de pantalla. */}
          <legend className="visualmente-oculto">{TEXTOS.tituloDatos}</legend>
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
              idError={idErrorGrupo('sexo', errores.sexo)}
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
            <ErrorGrupo error={errores.sexo} id={idErrorGrupo('sexo', errores.sexo)} />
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
          <CamposModalidad valores={valores} errores={errores} onCambio={onCambio} />
        </fieldset>
      )}

      {incapacidad ? (
        <fieldset className="tp-grupo">
          <legend>{TEXTOS_INCAPACIDAD_PROPIOS.tituloIncapacidad}</legend>
          <p className="campo-ayuda">{TEXTOS_INCAPACIDAD_PROPIOS.introIncapacidad}</p>
          <div className="tp-bloque">
            <SegmentedPills<GradoIncapacidad | ''>
              idError={idErrorGrupo('grado', errores.grado)}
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
            <ErrorGrupo error={errores.grado} id={idErrorGrupo('grado', errores.grado)} />
          </div>
          <div className="tp-bloque">
            <SegmentedPills<OrigenIncapacidad | ''>
              idError={idErrorGrupo('origen', errores.origen)}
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
            <ErrorGrupo error={errores.origen} id={idErrorGrupo('origen', errores.origen)} />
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
              idError={idErrorGrupo('enAlta', errores.enAlta)}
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
            <ErrorGrupo error={errores.enAlta} id={idErrorGrupo('enAlta', errores.enAlta)} />
          </div>
          <CampoTrabaja valores={valores} onCambio={onCambio} />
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
              <CamposLagunas
                valores={valores}
                errores={errores}
                onCambio={onCambio}
                textos={textos}
              />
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
            <CamposTramos
              valores={valores}
              onCambio={onCambio}
              erroresTramos={erroresTramos}
              analisis={analisis}
              onCambioTramos={onCambioTramos}
              catalogo={catalogo}
              personas={personas}
              personaCargada={personaCargada}
              mensajePersona={mensajePersona}
              onCargarPersona={onCargarPersona}
              textos={textos}
            />
          )}
          <DefinicionBaseDeCotizacion />
          <DondeVerLaBase deOtraPersona={supervivencia} />
          {autonomos ? (
            <CamposCese valores={valores} errores={errores} onCambio={onCambio} />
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

      <CamposOpciones
        valores={valores}
        errores={errores}
        onCambio={onCambio}
        textos={textos}
        fuenteIpc={fuenteIpc}
      />
    </MarcoFormulario>
  );
}
