/**
 * De vier stappen van elke les, met de namen die het kind op het scherm ziet. Apart
 * van het lesscherm, zodat /scholen/ en de lesbrief dezelfde namen gebruiken (75e
 * review: daar stond "samen doen", op het scherm "Meedoen").
 */
export type Fase = 'kijken' | 'meedoen' | 'zelf' | 'toets' | 'beloning'

export const FASE_NAAM: Record<Fase, string> = {
  kijken: 'Kijken',
  meedoen: 'Meedoen',
  zelf: 'Zelf doen',
  toets: 'Laat maar zien',
  beloning: 'Klaar!',
}

/** "Kijken, Meedoen, Zelf doen en Laat maar zien", voor in een zin. */
export function vierStappen(): string {
  const n = (['kijken', 'meedoen', 'zelf', 'toets'] as const).map((f) => FASE_NAAM[f])
  return `${n.slice(0, -1).join(', ')} en ${n[n.length - 1]}`
}
