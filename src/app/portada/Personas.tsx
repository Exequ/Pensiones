import type { ReactNode } from 'react';
import { token } from '../../components/estiloGrafico';

/**
 * Dibujos de personas de la portada (fase UX4, propuesta K6): propios, sin rasgos, con los colores de
 * los tokens. Solo se usan en la portada y son decorativos (`aria-hidden`): lo que cuentan está en el
 * texto que acompañan. Cada persona se dibuja en una caja de 120 × 340 con los pies en y = 340.
 */
const PRINCIPAL = token('principal');
const VERDE = token('verde-azulado');
const VERDE_OSCURO = token('enlace-oscuro');
const OCRE = token('ocre');
const OCRE_MEDIO = token('cat-ocre');
const VINO = token('vino');
const TINTA = token('tinta');
const TINTA_2 = token('tinta-2');
const PAPEL = token('papel');
const FILETE = token('filete');

/** Tonos de piel: los ocres de la paleta, del más claro al más oscuro. */
const PIEL_CLARA = token('ocre-suave');
const PIEL_MEDIA = token('cat-ocre');
const PIEL_OSCURA = token('cat-ocre-texto');

function Cabeza({ piel, children }: { readonly piel: string; readonly children: ReactNode }) {
  return (
    <>
      <path d="M52 40h16v20q-8 9-16 0z" fill={piel} />
      <path d="M41 26a19 19 0 0 1 38 0v5c0 13-9 21-19 21s-19-8-19-21z" fill={piel} />
      {children}
    </>
  );
}

function Zapatos({ color }: { readonly color: string }) {
  return <path d="M24 340v-5q0-7 10-8l4-5h16v18zM96 340v-5q0-7-10-8l-4-5H66v18z" fill={color} />;
}

/** Brazo: trazo grueso con la mano al final. */
function Brazo({
  d,
  color,
  mano,
  piel,
}: {
  readonly d: string;
  readonly color: string;
  readonly mano: readonly [number, number];
  readonly piel: string;
}) {
  return (
    <>
      <circle cx={mano[0]} cy={mano[1]} r="7.5" fill={piel} />
      <path
        d={d}
        fill="none"
        stroke={color}
        strokeWidth="16"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  );
}

const PANTALON = 'M31 168h58l-4 158H66l-6-112-6 112H35z';
const TORSO = 'M25 82c0-15 12-21 27-25q8 8 16 0c15 4 27 10 27 25l-4 96H29z';

/** Estudiante: sudadera, mochila al hombro y carpeta. */
export function Estudiante() {
  return (
    <>
      <path d="M12 86q0-14 14-14h14v84H20q-8 0-8-8z" fill={VINO} />
      <Zapatos color={TINTA} />
      <path d={PANTALON} fill={PRINCIPAL} />
      <Brazo d="M30 84 22 128 27 166" color={OCRE} mano={[28, 177]} piel={PIEL_OSCURA} />
      <path d={TORSO} fill={OCRE} />
      <path d="M44 58q16 20 32 0l5 3q-21 28-42 0z" fill={OCRE_MEDIO} />
      <path d="M38 63v72" stroke={VINO} strokeWidth="6" />
      <path d="M52 118h42v52H52z" fill={PAPEL} />
      <path d="M52 118h7v52h-7z" fill={VERDE} />
      <Brazo d="M91 84 99 126 74 148" color={OCRE} mano={[65, 152]} piel={PIEL_OSCURA} />
      <Cabeza piel={PIEL_OSCURA}>
        <path
          d="M39 28C36 10 46 3 60 3s24 7 21 25c-3-4-4-9-5-12-10 3-22 3-31 0-1 3-3 8-6 12z"
          fill={TINTA}
        />
      </Cabeza>
    </>
  );
}

/** Obrero de la construcción: casco, chaleco y plano enrollado. */
export function Obrero() {
  return (
    <>
      <Zapatos color={TINTA} />
      <path d={PANTALON} fill={TINTA_2} />
      <Brazo d="M30 84 20 128 24 168" color={PRINCIPAL} mano={[25, 179]} piel={PIEL_CLARA} />
      <path d={TORSO} fill={PRINCIPAL} />
      <path d="M82 176l34-62 8 5-34 62z" fill={PAPEL} />
      <path d="M116 114l8 5" stroke={VERDE} strokeWidth="3" />
      <Brazo d="M90 84 104 124 101 146" color={PRINCIPAL} mano={[101, 153]} piel={PIEL_CLARA} />
      <path d="M36 62l16-5 8 20 8-20 16 5v116H36z" fill={OCRE} />
      <path d="M36 128h48v9H36zM36 150h48v9H36z" fill={PAPEL} />
      <path d="M60 77v101" stroke={PRINCIPAL} strokeWidth="2.5" />
      <Cabeza piel={PIEL_CLARA}>
        <path d="M40 20h40v13q-4-1-5-6H45q-1 5-5 6z" fill={PIEL_OSCURA} />
        <path d="M38 22a22 20 0 0 1 44 0h5v5H33v-5z" fill={VINO} />
        <path d="M56 1h8v18h-8z" fill={VINO} />
      </Cabeza>
    </>
  );
}

/** Sanitaria: casaca y pantalón del mismo color, tablilla. */
export function Sanitaria() {
  return (
    <>
      <Zapatos color={TINTA_2} />
      <path d={PANTALON} fill={VERDE_OSCURO} />
      <Brazo d="M31 84 21 126 25 162" color={VERDE} mano={[26, 174]} piel={PIEL_MEDIA} />
      <path
        d="M27 82c0-15 11-21 25-25l8 18 8-18c14 4 25 10 25 25l-5 34 5 72H27l5-72z"
        fill={VERDE}
      />
      <path d="M52 57l8 18 8-18q-8 7-16 0z" fill={PIEL_MEDIA} />
      <path d="M50 57l10 21 10-21" fill="none" stroke={PAPEL} strokeWidth="3" />
      <path d="M56 116h36v48H56z" fill={PAPEL} />
      <path
        d="M68 111h12v9H68zM62 130h24M62 139h24M62 148h15"
        fill={PRINCIPAL}
        stroke={PRINCIPAL}
        strokeWidth="2.5"
      />
      <Brazo d="M89 84 100 126 80 150" color={VERDE} mano={[72, 154]} piel={PIEL_MEDIA} />
      <Cabeza piel={PIEL_MEDIA}>
        <path
          d="M39 30C35 8 47 2 60 2s25 6 21 28c-3-3-5-8-6-12-9-1-19-4-25-8-2 8-5 15-11 20z"
          fill={TINTA}
        />
        <circle cx="79" cy="10" r="9" fill={TINTA} />
      </Cabeza>
    </>
  );
}

/** Oficinista: abrigo largo, bolso al hombro y móvil. */
export function Oficinista() {
  return (
    <>
      <path d="M42 250h12v76H42zM66 250h12v76H66z" fill={PIEL_CLARA} />
      <path d="M32 340v-5q0-6 9-9h14v14zM88 340v-5q0-6-9-9H65v14z" fill={TINTA} />
      <Brazo d="M31 84 20 126 25 164" color={VINO} mano={[26, 175]} piel={PIEL_CLARA} />
      <path d="M27 82c0-15 11-21 25-25h16c14 4 25 10 25 25l-6 40 11 138H22l11-138z" fill={VINO} />
      <path d="M50 57l10 40 10-40z" fill={PAPEL} />
      <path d="M50 57l-5 5 15 40 15-40-5-5-10 38z" fill={PRINCIPAL} />
      <path d="M60 102v158" stroke={PRINCIPAL} strokeWidth="2.5" />
      <path d="M36 62 22 176" stroke={PRINCIPAL} strokeWidth="4" />
      <path d="M2 174h40v36H2z" fill={PRINCIPAL} />
      <path d="M2 184h40" stroke={OCRE} strokeWidth="3" />
      <Brazo d="M89 84 102 124 82 128" color={VINO} mano={[72, 126]} piel={PIEL_CLARA} />
      <path d="M62 106l12-3 5 21-12 3z" fill={TINTA} />
      <Cabeza piel={PIEL_CLARA}>
        <path
          d="M37 58C33 10 41 2 60 2s28 8 23 56c-4 2-9 2-12 0 5-10 6-24 4-36-10-1-19-4-25-9-4 10-6 30-1 45-3 2-8 2-12 0z"
          fill={PIEL_OSCURA}
        />
      </Cabeza>
    </>
  );
}

/** Jubilado: chaqueta de punto y bastón. */
export function Jubilado() {
  return (
    <>
      <Zapatos color={PIEL_OSCURA} />
      <path d={PANTALON} fill={TINTA_2} />
      <Brazo d="M30 86 20 130 27 168" color={PRINCIPAL} mano={[29, 178]} piel={PIEL_MEDIA} />
      <path d="M25 84c0-15 12-23 27-27h16c15 4 27 12 27 27l-3 98H28z" fill={PRINCIPAL} />
      <path d="M50 57l10 46 10-46z" fill={PAPEL} />
      <path d="M60 103v79" stroke={FILETE} strokeWidth="2.5" />
      <path d="M108 340V176q0-10-10-10t-10 8" fill="none" stroke={PIEL_OSCURA} strokeWidth="5" />
      <Brazo d="M90 86 104 128 102 156" color={PRINCIPAL} mano={[101, 165]} piel={PIEL_MEDIA} />
      <Cabeza piel={PIEL_MEDIA}>
        <path
          d="M42 36c-8-2-9-19-1-23 3 7 3 15 1 23zM78 36c8-2 9-19 1-23-3 7-3 15-1 23z"
          fill={FILETE}
        />
      </Cabeza>
    </>
  );
}

/** Jubilada: pelo corto cano, chaqueta larga, falda y bolsa de la compra. */
export function Jubilada() {
  return (
    <>
      <path d="M42 262h12v64H42zM66 262h12v64H66z" fill={PIEL_CLARA} />
      <path d="M31 340v-5q0-6 10-9h14v14zM89 340v-5q0-6-10-9H65v14z" fill={TINTA} />
      <path d="M32 176h56l10 90H22z" fill={PRINCIPAL} />
      <Brazo d="M31 86 21 128 27 164" color={OCRE} mano={[29, 175]} piel={PIEL_CLARA} />
      <path d="M27 84c0-15 11-23 25-27h16c14 4 25 12 25 27l-3 118H30z" fill={OCRE} />
      <path d="M50 57l10 32 10-32z" fill={PAPEL} />
      <path d="M60 89v113" stroke={PIEL_OSCURA} strokeWidth="2.5" />
      <path d="M92 180q8-22 16 0" fill="none" stroke={VERDE_OSCURO} strokeWidth="4" />
      <path d="M82 180h38l-4 54H86z" fill={VERDE} />
      <Brazo d="M89 86 102 128 100 156" color={OCRE} mano={[100, 167]} piel={PIEL_CLARA} />
      <Cabeza piel={PIEL_CLARA}>
        <path
          d="M38 40C30 14 42 0 60 0s30 14 22 40c-5-2-7-9-7-17-11 2-22-1-28-7 0 10-3 21-9 24z"
          fill={FILETE}
        />
      </Cabeza>
    </>
  );
}

/** Persona colocada en una escena, con los pies en `y`. */
function En({
  x,
  y,
  escala,
  children,
}: {
  readonly x: number;
  readonly y: number;
  readonly escala: number;
  readonly children: ReactNode;
}) {
  return (
    <g transform={`translate(${String(x)} ${String(y - 340 * escala)}) scale(${String(escala)})`}>
      {children}
    </g>
  );
}

/**
 * Dibujo de la apertura: personas que estudian, que trabajan y que ya están jubiladas. Los pies tocan el
 * borde inferior, que en la página es el suelo de la franja.
 */
export function GrupoDePersonas({ className }: { readonly className: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 594 394"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M0 394V140a99 99 0 0 1 198 0v254z" fill={PAPEL} />
      <path d="M198 394V110a99 99 0 0 1 198 0v284z" fill={FILETE} />
      <path d="M396 394V140a99 99 0 0 1 198 0v254z" fill={PAPEL} />
      <En x={2} y={394} escala={0.93}>
        <Estudiante />
      </En>
      <En x={92} y={394} escala={0.97}>
        <Sanitaria />
      </En>
      <En x={188} y={394} escala={1}>
        <Obrero />
      </En>
      <En x={292} y={394} escala={0.97}>
        <Oficinista />
      </En>
      <En x={390} y={394} escala={0.94}>
        <Jubilada />
      </En>
      <En x={480} y={394} escala={0.96}>
        <Jubilado />
      </En>
    </svg>
  );
}

const PUERTAS = {
  calcular: { fondo: PRINCIPAL, persona: <Estudiante /> },
  entender: { fondo: OCRE, persona: <Sanitaria /> },
  comprobar: { fondo: VINO, persona: <Jubilada /> },
} as const;

export type IdPuerta = keyof typeof PUERTAS;

/** Una persona de cintura para arriba, para cada puerta de «¿Por dónde empezar?». */
export function PersonaDePuerta({
  puerta,
  className,
}: {
  readonly puerta: IdPuerta;
  readonly className: string;
}) {
  const { fondo, persona } = PUERTAS[puerta];
  return (
    <svg
      className={className}
      viewBox="0 0 340 190"
      preserveAspectRatio="xMidYMax slice"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M0 0h340v190H0z" fill={fondo} />
      <path d="M85 190v-85a85 85 0 0 1 170 0v85z" fill={PAPEL} />
      <g transform="translate(107 32) scale(1.05)">{persona}</g>
    </svg>
  );
}
