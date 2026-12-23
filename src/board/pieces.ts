import type { Color, PieceType } from '@/engine/board'

/**
 * De zes schaakstukken als eigen tekening, in de stijl van Pip en de wapens: platte
 * warme kleuren, een bruine lijn en een crème randje als van een sticker (december 2026).
 *
 * De vormen zijn bewust die van een gewoon houten schaakspel (Staunton): een kind moet
 * bij de club dezelfde stukken terugvinden. Geen gezichtjes, geen dieren.
 *
 * Eerst waren het Unicode-tekens uit een lettertype. Dat gaf een iPhone zwarte pionnen
 * voor wit (hij maakte er een emoji van) en stukken die per toestel anders stonden. Een
 * tekening heeft daar geen last van.
 *
 * Alles staat in een vak van 100 bij 100, met de voet op dezelfde hoogte.
 */
export interface StukVorm {
  /** Het silhouet: gesloten vormen die elkaar mogen overlappen. */
  omtrek: string
  /** Losse lijnen erop: een kraag, de gleuf van de loper, de manen. */
  lijnen: string
  /** Alleen het paard heeft een oog. */
  oog?: [number, number]
}

const VOET = 'M22 90C22 82 27 79 32 78H68C73 79 78 82 78 90Z'

export const STUKVORM: Record<PieceType, StukVorm> = {
  p: {
    omtrek: `M37 80C43 70 44 62 43 54H57C56 62 57 70 63 80ZM36 50H64Q67 50 67 53T64 56H36Q33 56 33 53T36 50ZM50 18A17 17 0 1 1 49.9 18Z${VOET}`,
    lijnen: '',
  },
  r: {
    omtrek: `M33 80L37 46H63L67 80ZM27 20H38V27H45V20H55V27H62V20H73V40Q73 46 67 46H33Q27 46 27 40Z${VOET}`,
    lijnen: 'M34 46H66',
  },
  b: {
    omtrek: `M35 80C42 72 43 66 42 60H58C57 66 58 72 65 80ZM34 56H66Q69 56 69 59.5T66 63H34Q31 63 31 59.5T34 56ZM50 17C62 25 69 36 67 46C66 52 62 56 58 57H42C38 56 34 52 33 46C31 36 38 25 50 17ZM50 9A5.5 5.5 0 1 1 49.9 9Z${VOET}`,
    lijnen: 'M61 28L51 41',
  },
  q: {
    omtrek: `M34 80C41 70 42 62 40 54H60C58 62 59 70 66 80ZM35 56L22 27L37 37L50 20L63 37L78 27L65 56ZM22 20A5.5 5.5 0 1 1 21.9 20ZM50 11A5.5 5.5 0 1 1 49.9 11ZM78 20A5.5 5.5 0 1 1 77.9 20Z${VOET}`,
    lijnen: 'M35 56H65',
  },
  k: {
    omtrek: `M34 80C41 71 42 64 41 58H59C58 64 59 71 66 80ZM36 58C22 50 21 32 36 30C43 29 48 33 50 38C52 33 57 29 64 30C79 32 78 50 64 58ZM46 8H54V14H60V22H54V43H46V22H40V14H46Z${VOET}`,
    lijnen: 'M36 58H64',
  },
  n: {
    omtrek: `M31 80C31 66 45 60 47 50C42 54 36 53 32 57C27 61 19 57 19 50C19 43 29 37 33 28C36 22 40 19 44 18L45 9L54 17C70 20 77 36 75 54C74 66 70 72 70 80Z${VOET}`,
    lijnen: 'M58 25C66 32 68 42 66 54',
    oog: [42, 33],
  },
}

/** De lichte kraaglijn boven de voet, bij elk stuk gelijk. */
export const VOETLIJN = 'M30 78H70'

/**
 * Wit is crème, zwart is bijna zwart met een warme gloed. Niet bruin: Pip zegt "zwart",
 * en een kind kijkt of dat klopt. Vaste kleuren in beide thema's, net als bij Pip.
 */
export const STUKKLEUR: Record<Color, { vlak: string; schaduw: string; rand: string; lijn: string }> = {
  w: { vlak: '#fff6e3', schaduw: '#ecd2a4', rand: '#3b2414', lijn: '#3b2414' },
  b: { vlak: '#40342c', schaduw: '#2a211b', rand: '#17100b', lijn: '#e8b872' },
}

const LETTERS: Record<string, PieceType> = { '♔': 'k', '♕': 'q', '♖': 'r', '♗': 'b', '♘': 'n', '♙': 'p' }
const DICHT: Record<string, PieceType> = { '♚': 'k', '♛': 'q', '♜': 'r', '♝': 'b', '♞': 'n', '♟': 'p' }

/**
 * Knipt een tekst in gewone stukjes tekst en schaakstukken. De content mag dus gewoon
 * '♗' of '♟️' schrijven; het scherm tekent er het eigen stuk van.
 */
export function knipStukken(tekst: string): (string | { stuk: PieceType; kleur: Color })[] {
  return tekst
    .split(/([♔-♟])[\uFE0E\uFE0F]?/u)
    .filter(Boolean)
    .map((deel) =>
      LETTERS[deel] ? { stuk: LETTERS[deel], kleur: 'w' as const } : DICHT[deel] ? { stuk: DICHT[deel], kleur: 'b' as const } : deel,
    )
}
