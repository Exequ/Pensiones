import type { Mito } from './Afirmacion';

/**
 * Una tarjeta está «pendiente de revisión» si su afirmación del catálogo lo está o si alguna de las
 * afirmaciones que la sostienen en `docs/claims-web.json` está sin verificar o con la revisión
 * actuarial pendiente (el generador del catálogo calcula esa lista).
 */
export function mitoPendienteDeRevision(mito: Mito): boolean {
  return mito.revisionActuarial === 'pendiente' || mito.afirmacionesPorRevisar.length > 0;
}
