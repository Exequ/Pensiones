import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTituloPagina } from '../../app/useTituloPagina';
import { Collapsible } from '../../components/Collapsible';
import { PageHeader } from '../../components/PageHeader';
import { LIMITACIONES_MOTOR } from '../../engine/limitaciones';
import { buscarSeccion } from '../secciones';
import { calcularTuPension, type RespuestaCalculo } from './calcular';
import { ResultadoModalidad } from './ResultadoModalidad';
import { conModalidad, conRegimen, regimenDe } from './modalidad';
import { TEXTOS_AUTONOMOS } from './textos-autonomos';
import { TEXTOS_MODALIDAD } from './textos-modalidad';
import type { ModalidadSimulada } from '../../engine/comparar-modalidad';
import type { Regimen } from '../../engine/jubilacion/tipos';
import { prestacionDe } from './prestaciones';
import { SelectorPrestacion } from './SelectorPrestacion';
import { TEXTOS_INCAPACIDAD, TEXTOS_INCAPACIDAD_PROPIOS } from './textos-incapacidad';
import { TEXTOS_ORFANDAD, TEXTOS_SUPERVIVENCIA, TEXTOS_VIUDEDAD } from './textos-supervivencia';
import { SUPERVIVENCIA_VACIA, type FormularioSupervivencia } from './supervivencia-tipos';
import { EnlaceCompartible } from './EnlaceCompartible';
import { escribirEnlace, leerEnlace, tramosParaEnlace, type ResultadoEnlace } from './enlace';
import { sugerenciaBase, supuestoIpcPorDefecto } from './datos';
import { Formulario, type FormularioProps } from './Formulario';
import { apartadoConErrores, type ApartadoFrase } from './apartados';
import { Ejemplos } from './Ejemplos';
import { ejemplosParaEmpezar, type EjemploParaEmpezar } from './ejemplos';
import { Frase } from './Frase';
import { lineaDeVida } from './linea-de-vida';
import { LineaDeVida } from './LineaDeVida';
import { ResultadoALaVista } from './ResultadoALaVista';
import { TEXTOS_FRASE } from './textos-frase';
import {
  analizarTramos,
  leerFechasFormulario,
  numeroATexto,
  tramosDeCarreraSimple,
} from './mapeador';
import { cargarPersona, type PersonaEjemplo } from './personas';
import { personasDeRepositorio } from './personas-datos';
import { type PersonaCargada } from './PersonasEjemplo';
import { catalogoDeRegimen, type CatalogoReferencias } from './referencias';
import { catalogoPorDefecto } from './referencias-datos';
import { crearMotorDelRepositorio, leerReferenciaDeRepositorio } from './motor';
import { InterpretacionesAplicadas } from './InterpretacionesAplicadas';
import { ErrorMotorVista, Resultado } from './Resultado';
import { TEXTOS, TEXTOS_JUBILACION, type TextosPrestacion } from './textos';
import type { ErroresFormulario, FormularioTuPension, IdPrestacion, TipoCarrera } from './tipos';
import { tramoVacio, type ErrorTramo, type TramoFormulario } from './tramos';
import './TuPension.css';

const seccion = buscarSeccion('tu-pension');

/** Parte de búsqueda de la URL de hash (`#/tu-pension?v=1&…` → `?v=1&…`), o cadena vacía. */
function busquedaDelHash(): string {
  const hash = window.location.hash;
  const i = hash.indexOf('?');
  return i < 0 ? '' : hash.slice(i);
}

/** Enlace completo (con la ruta base de la web) para una parte de búsqueda. */
function enlaceCompleto(busqueda: string): string {
  return `${window.location.href.split('#')[0] ?? ''}#/${seccion.slug}${busqueda}`;
}

const textosDe = (p: IdPrestacion): TextosPrestacion => {
  switch (p) {
    case 'incapacidad':
      return TEXTOS_INCAPACIDAD;
    case 'viudedad':
      return TEXTOS_VIUDEDAD;
    case 'orfandad':
      return TEXTOS_ORFANDAD;
    case 'jubilacion':
      return TEXTOS_JUBILACION;
  }
};

/** Campos de la parte de supervivencia que se limpian de errores al cambiar cada grupo de datos. */
const ERRORES_DE_GRUPO: Readonly<Record<keyof FormularioSupervivencia, RegExp>> = {
  situacion: /^situacion$/,
  clasePension: /^pension/,
  pensionMes: /^pension/,
  pensionAnio: /^pension/,
  viudo: /^viudo/,
  hayViudo: /^viudo/,
  huerfano: /^huerfano/,
  otrosHuerfanos: /^otrosHuerfanos$/,
  orfandadAbsoluta: /^$/,
};

/**
 * Espera desde la última tecla hasta recalcular, en milisegundos: el resultado cambia al tocar los datos sin
 * calcular con números a medio escribir.
 */
const ESPERA_RECALCULO = 500;

/** `true` si los dos formularios calculan lo mismo (prestación, modalidad y régimen) con otros datos. */
const mismoCalculo = (a: FormularioTuPension, b: FormularioTuPension): boolean =>
  a.prestacion === b.prestacion && a.modalidad === b.modalidad && a.regimen === b.regimen;

/** Lo que anuncia el lector de pantalla cuando el resultado se actualiza solo. */
function anuncioDe(r: RespuestaCalculo): string {
  if (r.tipo === 'errores-formulario') return '';
  if (r.tipo === 'error-motor') return r.error.titulo;
  const [cifra] = r.modelo.cifras;
  return r.modelo.cumpleRequisitos && cifra
    ? `${TEXTOS_FRASE.anuncio}: ${cifra.valor}. ${cifra.etiqueta}.`
    : `${TEXTOS_FRASE.anuncio}: ${r.modelo.textoEstado}`;
}

/** Estado que produce un enlace: formulario, avisos, persona cargada y resultado ya calculado. */
interface EstadoDeEnlace {
  readonly valores: FormularioTuPension;
  readonly avisos: readonly string[];
  readonly personaCargada: PersonaCargada | undefined;
  readonly respuesta: RespuestaCalculo | undefined;
}

/** Cómo se nombra el final de la carrera en los mensajes de las personas-ejemplo. */
const contextoFecha = (p: IdPrestacion): { anteriorA: string; deFin: string } =>
  p === 'incapacidad'
    ? { anteriorA: 'al hecho causante', deFin: 'del hecho causante' }
    : p === 'jubilacion'
      ? { anteriorA: 'a la jubilación', deFin: 'de jubilación' }
      : { anteriorA: 'al fallecimiento', deFin: 'del fallecimiento' };

function estadoDeEnlace(
  enlace: ResultadoEnlace,
  personas: readonly PersonaEjemplo[],
  catalogo: CatalogoReferencias,
): EstadoDeEnlace {
  const persona = personas.find((p) => p.id === enlace.personaId);
  const { nacimiento, jubilacion } = leerFechasFormulario(enlace.formulario);
  const carga =
    persona && nacimiento && jubilacion
      ? cargarPersona(persona, {
          nacimiento,
          jubilacion,
          catalogo: catalogoDeRegimen(catalogo, regimenDe(enlace.formulario)),
          definicionMedia: enlace.formulario.definicionMedia,
          ...contextoFecha(enlace.formulario.prestacion),
        })
      : undefined;
  // Con un enlace válido se calcula en silencio: si el formulario está incompleto, solo se rellena.
  const r = enlace.aplicado
    ? calcularTuPension(enlace.formulario, {
        fabricaMotor: crearMotorDelRepositorio,
        leerReferencia: leerReferenciaDeRepositorio,
        catalogo,
      })
    : undefined;
  const calculado = r !== undefined && r.tipo !== 'errores-formulario';
  return {
    valores: enlace.formulario,
    avisos: enlace.avisos,
    personaCargada:
      persona && enlace.aplicado
        ? { id: persona.id, notas: carga?.ok ? carga.notas : [] }
        : undefined,
    respuesta: calculado ? r : undefined,
  };
}

/**
 * Parte de la fecha de entrada en vigor de la redacción de 2026 del artículo de las parejas de hecho
 * (dato de /data): con pareja de hecho e hijos en común y fallecimiento en ese mes, el día importa.
 */
function avisarFronteraPareja(
  f: FormularioTuPension,
  leer: (referencia: string) => number | undefined,
): boolean {
  if (f.prestacion !== 'viudedad' && f.prestacion !== 'orfandad') return false;
  const v = f.supervivencia.viudo;
  if (v.vinculo !== 'pareja-hecho' || !v.hijosComunes) return false;
  if (f.prestacion === 'orfandad' && !f.supervivencia.hayViudo) return false;
  const desde = leer('parametros/supervivencia-reglas.json#pareja-redaccion-2026-desde');
  if (desde === undefined) return false;
  return (
    Number(f.hechoCausanteAnio) === Math.floor(desde / 10000) &&
    Number(f.hechoCausanteMes) === Math.floor(desde / 100) % 100
  );
}

/** Módulo «tu-pension»: jubilación, incapacidad permanente, viudedad y orfandad, con carrera simple o por tramos, lecturas y enlace. */
export default function TuPension() {
  useTituloPagina(seccion.titulo);
  const base = useMemo(() => sugerenciaBase(), []);
  const ipc = useMemo(() => supuestoIpcPorDefecto(), []);
  const catalogo = useMemo(() => catalogoPorDefecto(), []);
  const personas = useMemo(() => personasDeRepositorio().personas, []);
  const ejemplos = useMemo(() => ejemplosParaEmpezar(), []);
  const defecto = useMemo<FormularioTuPension>(
    () => ({
      prestacion: 'jubilacion',
      regimen: 'general',
      ceseActividadMes: '',
      ceseActividadAnio: '',
      modalidad: 'ordinaria',
      edadAnios: '',
      edadMeses: '',
      mesesDemandante: '',
      ceseCausaTasada: '',
      demoraOpcion: 'porcentaje',
      parcialConRelevo: false,
      reduccionJornada: '',
      antiguedadEmpresa: '',
      parcialDiscapacidad: false,
      activaMeses: '',
      activaAutonomo: false,
      flexibleCuentaPropia: false,
      flexibleJornada: '',
      flexibleMesesInicio: '',
      flexibleAltaAutonomo: false,
      grado: '',
      origen: '',
      enAlta: true,
      trabaja: false,
      baseReguladora: '',
      nacimientoMes: '',
      nacimientoAnio: '',
      sexo: '',
      hijos: '0',
      hechoCausanteMes: '',
      hechoCausanteAnio: '',
      inicioMes: '',
      inicioAnio: '',
      mesesSinCotizar: '0',
      ubicacionLagunas: 'mitad',
      baseMensual: numeroATexto(base.valor),
      tipoCarrera: 'simple',
      tramos: [],
      definicionMedia: catalogo.mediaPorDefecto,
      aplicarMinimos: true,
      aplicarPensionMaxima: true,
      ipcSupuesto: numeroATexto(ipc.porcentaje),
      lecturas: {},
      supervivencia: SUPERVIVENCIA_VACIA,
    }),
    [base, ipc, catalogo],
  );
  const contextoEnlace = useMemo(
    () => ({
      defecto,
      definicionesMedia: catalogo.referencias.filter((r) => r.tipo === 'media').map((r) => r.id),
      personas: personas.map((p) => p.id),
    }),
    [defecto, catalogo, personas],
  );
  // Enlace con el que se abre la página (si lo hay): rellena el formulario y se calcula.
  const [enlaceInicial] = useState<ResultadoEnlace | undefined>(() =>
    leerEnlace(busquedaDelHash(), contextoEnlace),
  );
  const [busquedaInicial] = useState(busquedaDelHash);
  const [estadoInicial] = useState<EstadoDeEnlace | undefined>(() =>
    enlaceInicial ? estadoDeEnlace(enlaceInicial, personas, catalogo) : undefined,
  );
  const [avisosEnlace, setAvisosEnlace] = useState<readonly string[]>(estadoInicial?.avisos ?? []);
  const [valores, setValores] = useState<FormularioTuPension>(
    () => estadoInicial?.valores ?? defecto,
  );
  const [respuesta, setRespuesta] = useState<RespuestaCalculo | undefined>(
    estadoInicial?.respuesta,
  );
  const [erroresVista, setErroresVista] = useState<ErroresFormulario>({});
  const [erroresTramos, setErroresTramos] = useState<readonly ErrorTramo[]>([]);
  const [personaCargada, setPersonaCargada] = useState<PersonaCargada | undefined>(
    estadoInicial?.personaCargada,
  );
  const [mensajePersona, setMensajePersona] = useState<string | undefined>(undefined);
  /** El resultado que se ve es el de los datos anteriores: con los de ahora no se puede calcular. */
  const [anterior, setAnterior] = useState(false);
  const [anuncio, setAnuncio] = useState('');
  /** La frase es la vista inicial; las dos vistas escriben en los mismos valores. */
  const [vista, setVista] = useState<'frase' | 'formulario'>('frase');
  const [apartado, setApartado] = useState<ApartadoFrase | undefined>(undefined);
  /** Formulario con el que se calculó el resultado que se ve. */
  const ultimoCalculado = useRef<FormularioTuPension | undefined>(
    estadoInicial?.respuesta ? estadoInicial.valores : undefined,
  );
  /** Último formulario que se ha intentado calcular, haya podido o no: no se vuelve a intentar. */
  const ultimoIntento = useRef<FormularioTuPension>(valores);
  const encabezadoResultado = useRef<HTMLHeadingElement>(null);
  const errorMotor = useRef<HTMLDivElement>(null);

  const prestacion = prestacionDe(valores.prestacion);
  const textos = textosDe(valores.prestacion);
  const regimen = regimenDe(valores);
  /** Con autónomos, la base mínima y la máxima del catálogo son las de su régimen. */
  const catalogoVisible = useMemo(() => catalogoDeRegimen(catalogo, regimen), [catalogo, regimen]);
  const incapacidad = valores.prestacion === 'incapacidad';
  const supervivencia = valores.prestacion === 'viudedad' || valores.prestacion === 'orfandad';

  const resolver = useCallback(
    (f: FormularioTuPension) =>
      calcularTuPension(f, {
        fabricaMotor: crearMotorDelRepositorio,
        leerReferencia: leerReferenciaDeRepositorio,
        catalogo,
      }),
    [catalogo],
  );

  const mostrar = useCallback((f: FormularioTuPension, r: RespuestaCalculo) => {
    ultimoCalculado.current = f;
    setRespuesta(r);
    setAnterior(false);
    setErroresVista({});
    setErroresTramos([]);
  }, []);

  const verResultado = () => {
    (encabezadoResultado.current ?? errorMotor.current)?.focus();
  };

  /** Botón «Calcular mi pensión»: enseña los errores o lleva al resultado completo. */
  const calcular = (aCalcular: FormularioTuPension = valores) => {
    const r = resolver(aCalcular);
    ultimoIntento.current = aCalcular;
    setAnuncio('');
    if (r.tipo === 'errores-formulario') {
      ultimoCalculado.current = undefined;
      setRespuesta(undefined);
      setAnterior(false);
      setErroresVista(r.errores);
      setErroresTramos(r.erroresTramos);
      // Un error en un apartado plegado de la frase lo abre.
      setApartado((a) => apartadoConErrores(r.errores, r.erroresTramos) ?? a);
      // El foco va al primer control con error, para el teclado y los lectores de pantalla. Si el error
      // no es de un control concreto, va al resumen de errores.
      requestAnimationFrame(() => {
        (
          document.querySelector<HTMLElement>(
            '.tp-formulario :is([aria-invalid="true"], [data-no-valido])',
          ) ?? document.querySelector<HTMLElement>('.tp-formulario .tp-resumen-errores')
        )?.focus();
      });
      return;
    }
    mostrar(aCalcular, r);
    requestAnimationFrame(verResultado);
  };

  /** Recalcula sin mover el foco ni enseñar errores: con datos incompletos deja el resultado anterior. */
  const actualizar = useCallback(
    (f: FormularioTuPension) => {
      ultimoIntento.current = f;
      const r = resolver(f);
      if (r.tipo !== 'errores-formulario') {
        mostrar(f, r);
        setAnuncio(anuncioDe(r));
        return;
      }
      setAnuncio('');
      const previo = ultimoCalculado.current;
      if (previo !== undefined && mismoCalculo(previo, f)) {
        setAnterior(true);
        return;
      }
      ultimoCalculado.current = undefined;
      setRespuesta(undefined);
      setAnterior(false);
    },
    [resolver, mostrar],
  );

  // El resultado cambia al tocar los datos. Un cambio de prestación, modalidad o régimen no espera.
  useEffect(() => {
    if (valores === ultimoIntento.current) return;
    const previo = ultimoCalculado.current;
    const espera = previo !== undefined && mismoCalculo(previo, valores) ? ESPERA_RECALCULO : 0;
    const temporizador = window.setTimeout(() => {
      actualizar(valores);
    }, espera);
    return () => {
      window.clearTimeout(temporizador);
    };
  }, [valores, actualizar]);

  /** Aplica un enlace pegado en la misma pestaña (la página no se vuelve a montar). */
  const aplicarEnlace = useCallback(
    (enlace: ResultadoEnlace) => {
      const e = estadoDeEnlace(enlace, personas, catalogo);
      setValores(e.valores);
      setAvisosEnlace(e.avisos);
      setErroresVista({});
      setErroresTramos([]);
      setMensajePersona(undefined);
      setPersonaCargada(e.personaCargada);
      ultimoIntento.current = e.valores;
      ultimoCalculado.current = e.respuesta ? e.valores : undefined;
      setRespuesta(e.respuesta);
      setAnterior(false);
      setAnuncio('');
    },
    [personas, catalogo],
  );

  const busquedaAplicada = useRef<string>(busquedaInicial);
  // Si se pega otro enlace en la misma pestaña, la página no se vuelve a montar: se escucha el hash.
  useEffect(() => {
    const alCambiarHash = () => {
      const busqueda = busquedaDelHash();
      if (busqueda === busquedaAplicada.current) return;
      busquedaAplicada.current = busqueda;
      const enlace = leerEnlace(busqueda, contextoEnlace);
      if (enlace) aplicarEnlace(enlace);
    };
    window.addEventListener('hashchange', alCambiarHash);
    return () => {
      window.removeEventListener('hashchange', alCambiarHash);
    };
  }, [contextoEnlace, aplicarEnlace]);

  /** Cambia de prestación: la carrera y los datos personales se conservan; las lecturas, no. */
  const cambiarPrestacion = (id: IdPrestacion) => {
    if (id === valores.prestacion) return;
    setValores((v) => ({ ...v, prestacion: id, lecturas: {} }));
    setErroresVista({});
    setErroresTramos([]);
    setMensajePersona(undefined);
  };

  /** Cambia la modalidad de jubilación: se conservan la carrera y los datos. */
  const cambiarModalidad = (modalidad: ModalidadSimulada) => {
    if (modalidad === valores.modalidad) return;
    setValores((v) => conModalidad(v, modalidad));
    setErroresVista({});
    setMensajePersona(undefined);
  };

  /** Cambia el régimen de la jubilación: se conservan la carrera y los datos. */
  const cambiarRegimen = (regimen: Regimen) => {
    if (regimen === valores.regimen) return;
    setValores((v) => conRegimen(v, regimen));
    setErroresVista({});
    setErroresTramos([]);
    setMensajePersona(undefined);
  };

  /** Cambia datos de la parte de supervivencia y retira los errores de ese grupo. */
  const cambiarSupervivencia = (cambios: Partial<FormularioSupervivencia>) => {
    setValores((v) => ({ ...v, supervivencia: { ...v.supervivencia, ...cambios } }));
    const patrones = (Object.keys(cambios) as (keyof FormularioSupervivencia)[]).map(
      (k) => ERRORES_DE_GRUPO[k],
    );
    setErroresVista((e) =>
      Object.fromEntries(
        Object.entries(e).filter(([campo]) => !patrones.some((p) => p.test(campo))),
      ),
    );
  };

  const cambiarTipoCarrera = (tipo: TipoCarrera) => {
    setErroresVista({});
    setErroresTramos([]);
    setMensajePersona(undefined);
    if (tipo === 'simple') setPersonaCargada(undefined);
    setValores((v) => ({
      ...v,
      tipoCarrera: tipo,
      // Al pasar a tramos se parte de la carrera simple si está completa.
      tramos:
        tipo === 'tramos' && v.tramos.length === 0
          ? (tramosDeCarreraSimple(v) ?? [tramoVacio()])
          : v.tramos,
    }));
  };

  const cambiarTramos = (nuevos: readonly TramoFormulario[]) => {
    const previos = new Map(valores.tramos.map((t) => [t.id, t]));
    // Al añadir o quitar tramos cambia la numeración: se retiran todos los errores; al editar uno,
    // solo los suyos.
    const estructural = nuevos.length !== valores.tramos.length;
    const editados = new Set(nuevos.filter((t) => previos.get(t.id) !== t).map((t) => t.id));
    setErroresTramos((e) => (estructural ? [] : e.filter((x) => !editados.has(x.tramoId))));
    setValores((v) => ({ ...v, tramos: nuevos }));
  };

  const cargarPersonaEjemplo = (id: string) => {
    const persona = personas.find((p) => p.id === id);
    const { nacimiento, jubilacion } = leerFechasFormulario(valores);
    if (!persona) return;
    if (!nacimiento || !jubilacion) {
      setMensajePersona(textos.personaSinFechas);
      return;
    }
    const carga = cargarPersona(persona, {
      nacimiento,
      jubilacion,
      catalogo: catalogoVisible,
      definicionMedia: valores.definicionMedia,
      ...contextoFecha(valores.prestacion),
    });
    if (!carga.ok) {
      setMensajePersona(carga.mensaje);
      return;
    }
    setMensajePersona(undefined);
    setPersonaCargada({ id, notas: carga.notas });
    const nuevos: FormularioTuPension = { ...valores, tipoCarrera: 'tramos', tramos: carga.tramos };
    setValores(nuevos);
    setErroresTramos([]);
    calcular(nuevos);
  };

  const elegirEjemplo = (ejemplo: EjemploParaEmpezar) => {
    const nuevos = ejemplo.aplicar(defecto);
    setValores(nuevos);
    setPersonaCargada(undefined);
    setMensajePersona(undefined);
    setApartado(undefined);
    actualizar(nuevos);
  };

  const analisis = useMemo(
    () => (valores.tipoCarrera === 'tramos' ? analizarTramos(valores, catalogo) : undefined),
    [valores, catalogo],
  );

  const linea = useMemo(() => lineaDeVida(valores, analisis), [valores, analisis]);

  const busquedaActual = useMemo(
    () => escribirEnlace(valores, personaCargada?.id),
    [valores, personaCargada],
  );
  const tramosOmitidos = tramosParaEnlace(valores.tramos).omitidosPorLimite;
  const avisoParejaHijos = useMemo(
    () => avisarFronteraPareja(valores, leerReferenciaDeRepositorio),
    [valores],
  );
  const limitaciones = LIMITACIONES_MOTOR.filter((l) => l.motor === prestacion.motorLimitaciones);

  const datosFormulario: FormularioProps = {
    valores,
    errores: erroresVista,
    onCambio: (c) => {
      setValores((v) => ({ ...v, ...c }));
      // Al corregir un campo se retira su error.
      setErroresVista((e) =>
        Object.fromEntries(Object.entries(e).filter(([campo]) => !(campo in c))),
      );
    },
    onCalcular: () => {
      calcular();
    },
    fuenteBase: base.dato,
    fuenteIpc: ipc.dato,
    erroresTramos,
    analisis,
    onCambioTipoCarrera: cambiarTipoCarrera,
    onCambioTramos: cambiarTramos,
    catalogo: catalogoVisible,
    personas,
    personaCargada,
    mensajePersona,
    onCargarPersona: cargarPersonaEjemplo,
    textos,
    onCambioSv: cambiarSupervivencia,
    avisoParejaHijos,
    onCambioModalidad: cambiarModalidad,
    onCambioRegimen: cambiarRegimen,
  };

  return (
    <article className="contenedor pagina tp-pagina">
      <div className="articulo">
        <PageHeader pagina="tu-pension" titulo={seccion.titulo} entradilla={seccion.resumen} />
        <aside className="tp-aviso" aria-label={TEXTOS.avisoTitulo}>
          <p>
            <strong>{TEXTOS.avisoTitulo}.</strong> {textos.aviso}
          </p>
        </aside>
        {avisosEnlace.length > 0 ? (
          <aside className="tp-aviso tp-aviso-enlace" aria-labelledby="tp-aviso-enlace-titulo">
            <h2 id="tp-aviso-enlace-titulo">{TEXTOS.enlaceAvisoTitulo}</h2>
            <p>{TEXTOS.enlaceAvisoIntro}</p>
            <ul>
              {avisosEnlace.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
          </aside>
        ) : null}

        <SelectorPrestacion valor={valores.prestacion} onCambio={cambiarPrestacion} />

        <section className="seccion ancho-completo tp-mesa" aria-labelledby="tp-datos">
          <div className="tp-mesa-datos">
            <div className="tp-mesa-cabecera">
              <h2 id="tp-datos">Tus datos y tu carrera</h2>
              {supervivencia ? null : (
                <button
                  type="button"
                  className="tp-boton-secundario"
                  onClick={() => {
                    setVista(vista === 'frase' ? 'formulario' : 'frase');
                  }}
                >
                  {vista === 'frase' ? TEXTOS_FRASE.verFormulario : TEXTOS_FRASE.verFrase}
                </button>
              )}
            </div>
            {valores.prestacion === 'jubilacion' ? (
              <Ejemplos ejemplos={ejemplos} onElegir={elegirEjemplo} />
            ) : null}
            {supervivencia || vista === 'formulario' ? (
              <Formulario {...datosFormulario} />
            ) : (
              <Frase
                {...datosFormulario}
                apartado={apartado}
                onApartado={setApartado}
                baseInicial={valores.baseMensual === defecto.baseMensual}
              />
            )}
            {linea ? <LineaDeVida linea={linea} esIncapacidad={incapacidad} /> : null}
          </div>
          <ResultadoALaVista
            respuesta={respuesta}
            anterior={anterior}
            onVerCompleto={verResultado}
          />
          <p className="visualmente-oculto" role="status">
            {anuncio}
          </p>
        </section>

        {respuesta === undefined || respuesta.tipo === 'errores-formulario' ? null : (
          <section className="seccion" aria-labelledby="tp-resultado-seccion">
            <h2 id="tp-resultado-seccion" className="visualmente-oculto">
              Resultado
            </h2>
            {anterior ? (
              <p className="tp-resultado-anterior">{TEXTOS_FRASE.resultadoAnterior}</p>
            ) : null}
            {respuesta.tipo === 'error-motor' ? (
              <ErrorMotorVista error={respuesta.error} ref={errorMotor} />
            ) : (
              <Resultado
                modelo={respuesta.modelo}
                ipcUsado={respuesta.ipcUsado}
                bases={respuesta.bases}
                notaSinBases={
                  incapacidad
                    ? TEXTOS_INCAPACIDAD_PROPIOS.sinGrafico
                    : supervivencia
                      ? TEXTOS_SUPERVIVENCIA.sinGrafico
                      : undefined
                }
                modalidad={
                  respuesta.modalidad ? (
                    <ResultadoModalidad modelo={respuesta.modalidad} />
                  ) : undefined
                }
                aviso={
                  <InterpretacionesAplicadas
                    lecturas={respuesta.lecturas}
                    {...(respuesta.modalidad ? { modalidad: respuesta.modalidad.modalidad } : {})}
                  />
                }
                ref={encabezadoResultado}
              />
            )}
          </section>
        )}

        <EnlaceCompartible
          enlace={enlaceCompleto(busquedaActual)}
          tramosOmitidos={tramosOmitidos}
        />

        <section className="seccion" aria-labelledby="tp-limitaciones">
          <h2 id="tp-limitaciones">{TEXTOS.limitacionesTitulo}</h2>
          <p>{textos.limitacionesIntro}</p>
          <Collapsible titulo="Ver los casos que quedan fuera" tipo="limites">
            <ul className="tp-limitaciones">
              {limitaciones.map((l) => (
                <li key={l.regla}>
                  <strong>{l.regla}.</strong> {l.motivo}
                </li>
              ))}
              {prestacion.id === 'jubilacion'
                ? TEXTOS_MODALIDAD.limitacionesModalidades.map((t) => <li key={t}>{t}</li>)
                : null}
              {regimen === 'autonomos'
                ? TEXTOS_AUTONOMOS.limitaciones.map((t) => <li key={t}>{t}</li>)
                : null}
            </ul>
          </Collapsible>
          <p className="texto-interfaz">
            Cuánto se espera cobrar por lo cotizado, en tres personas tipo:{' '}
            <a href="#/cobrado-frente-a-cotizado">Cobrado frente a cotizado</a>.
          </p>
        </section>
      </div>
    </article>
  );
}
