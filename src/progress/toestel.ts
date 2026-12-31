import { tel } from './tellen'

/**
 * Waar wordt op gespeeld? Alleen het soort toestel, het systeem, en of Schaakmaatje als
 * app of in de browser open is. Gevraagd door Kaj (december 2026), om gerichter te kunnen
 * verbeteren. Bewust grof: geen merk, model, versie of schermmaat, want samen zouden die
 * een toestel herkenbaar maken. Er gaat geen scherm of les mee, en de teller bewaart alleen
 * dagtotalen: zo is een toestel niet naast een les te leggen.
 */
export type Toestel = 'telefoon' | 'tablet' | 'computer'
export type Systeem = 'ios' | 'android' | 'windows' | 'mac' | 'chromebook' | 'anders'

/** Dezelfde momenten als de trechter op het dashboard: binnen, echt gespeeld, les af. */
export type Moment = 'bezoek' | 'eerste opgave' | 'les af'

export function toestelVan(ua: string, aanraakpunten: number): { toestel: Toestel; systeem: Systeem } {
  if (/iPhone|iPod/.test(ua)) return { toestel: 'telefoon', systeem: 'ios' }
  // iPadOS meldt zich als Mac, maar heeft een touchscherm.
  if (/iPad/.test(ua) || (/Macintosh/.test(ua) && aanraakpunten > 1)) return { toestel: 'tablet', systeem: 'ios' }
  // Een Android-telefoon zegt "Mobile", een tablet niet.
  if (/Android/.test(ua)) return { toestel: /Mobile/.test(ua) ? 'telefoon' : 'tablet', systeem: 'android' }
  if (/CrOS/.test(ua)) return { toestel: 'computer', systeem: 'chromebook' }
  if (/Windows/.test(ua)) return { toestel: 'computer', systeem: 'windows' }
  if (/Macintosh/.test(ua)) return { toestel: 'computer', systeem: 'mac' }
  // Chrome op een grote Android-tablet vraagt vaak de computerversie van een site, en
  // noemt zich dan Linux. Een Linux-computer met touchscherm is veel zeldzamer.
  if (/Linux/.test(ua) && aanraakpunten > 1) return { toestel: 'tablet', systeem: 'android' }
  return { toestel: 'computer', systeem: 'anders' }
}

/** Geopend vanaf het beginscherm, zonder adresbalk? */
export function alsApp(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  )
}

export function telToestel(moment: Moment) {
  const { toestel, systeem } = toestelVan(navigator.userAgent, navigator.maxTouchPoints)
  const open = alsApp() ? 'app' : 'browser'
  tel('Toestel', { moment, toestel, systeem, open })
}
