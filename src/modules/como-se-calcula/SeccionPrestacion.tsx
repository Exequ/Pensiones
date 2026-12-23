import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import type { MotorOfrecido } from '../../engine/comparar-lecturas';
import { idParte, PARTES, tieneParte, type IdParte } from './apartados';
import { EjemploPasoAPaso } from './EjemploPasoAPaso';
import { ejemplosDe } from './ejemplos';
import { EsquemaPasos } from './EsquemaPasos';
import { TextoDividido } from '../../components/TextoDividido';
import type { Esquema } from './esquemas';
import { GraficosJubilacion } from './GraficosJubilacion';
import {
  PARAMETROS_INCAPACIDAD,
  PARAMETROS_JUBILACION,
  PARAMETROS_SUPERVIVENCIA,
  type ParametroConfig,
} from './ids-datos';
import { LecturasQueInfluyen } from './LecturasQueInfluyen';
import { QueNoCalcula } from './QueNoCalcula';
import { TablaParametros } from './TablaParametros';

const PARAMETROS: Record<Esquema['id'], readonly ParametroConfig[]> = {
  jubilacion: PARAMETROS_JUBILACION,
  incapacidad: PARAMETROS_INCAPACIDAD,
  viudedad: PARAMETROS_SUPERVIVENCIA,
  orfandad: PARAMETROS_SUPERVIVENCIA,
};

const MOTOR: Record<Esquema['id'], MotorOfrecido> = {
  jubilacion: 'jubilacion',
  incapacidad: 'incapacidad',
  viudedad: 'viudedad',
  orfandad: 'orfandad',
};

/** Título de una parte de la prestación, destino de su entrada en el índice. */
function Titulo({ esquema, parte }: { readonly esquema: Esquema; readonly parte: IdParte }) {
  return (
    <h3 id={idParte(esquema, parte)} tabIndex={-1}>
      {PARTES[parte]}
    </h3>
  );
}

/** Una prestación: quién la cobra, esquema, parámetros, ejemplos, lecturas y límites. */
export function SeccionPrestacion({ esquema }: { readonly esquema: Esquema }) {
  const id = `como-${esquema.ancla}`;
  const ejemplos = useMemo(() => ejemplosDe(esquema.id), [esquema.id]);
  return (
    <section className="seccion prosa como-seccion" id={id} aria-labelledby={`${id}-titulo`}>
      <h2 id={`${id}-titulo`} tabIndex={-1}>
        {esquema.titulo}
      </h2>

      <Titulo esquema={esquema} parte="quien" />
      <TextoDividido titulo="Dónde están los requisitos" tipo="explicacion" texto={esquema.quien} />
      <p className="texto-interfaz">
        <Link to="/tipos-de-pension" className="enlace-suelto">
          Ver «Tipos de pensión»
        </Link>
      </p>

      <Titulo esquema={esquema} parte="esquema" />
      <EsquemaPasos esquema={esquema} ejemplo={ejemplos[0]} />

      <Titulo esquema={esquema} parte="parametros" />
      <p>Estos son los valores que intervienen en el cálculo de {esquema.titulo.toLowerCase()}.</p>
      <TablaParametros
        titulo={`Parámetros vigentes: ${esquema.titulo}`}
        parametros={PARAMETROS[esquema.id]}
      />

      {tieneParte(esquema, 'graficos') ? (
        <>
          <Titulo esquema={esquema} parte="graficos" />
          <GraficosJubilacion />
        </>
      ) : null}

      <Titulo esquema={esquema} parte="ejemplos" />
      <p>
        Cada ejemplo parte de unos supuestos ilustrativos y muestra, paso a paso, lo que devuelve el
        motor de cálculo de la web.
      </p>
      {ejemplos.map((e) => (
        <EjemploPasoAPaso key={e.id} ejemplo={e} esquema={esquema} />
      ))}

      {tieneParte(esquema, 'lecturas') ? (
        <>
          <Titulo esquema={esquema} parte="lecturas" />
          <LecturasQueInfluyen motor={MOTOR[esquema.id]} ejemplos={ejemplos} />
        </>
      ) : null}

      <Titulo esquema={esquema} parte="no-calcula" />
      <QueNoCalcula esquema={esquema} />

      <p className="como-enlace-simulador">
        <Link to="/tu-pension">Calcular un caso propio en «Calcula tu pensión»</Link>
      </p>
    </section>
  );
}
