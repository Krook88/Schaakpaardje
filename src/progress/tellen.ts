/**
 * Anonieme tellingen, zodat Kaj ziet hoeveel de app gebruikt wordt en waar kinderen
 * afhaken.
 *
 * Afspraak (oktober 2026, besloten door Kaj): er gaat niets ÓVER een kind naar
 * internet. Geen naam, geen leeftijd, geen profiel, geen voortgang per kind, geen
 * cookie en geen eigen ID. Alleen losse tellingen zoals "les toren-1 is begonnen".
 *
 * Ze gaan naar de eigen teller op schaakmaatje.nl zelf (`public/teller/`, een klein
 * PHP-script op de eigen hosting): geen dienst van buiten, geen kosten. Die bewaart geen
 * IP-adres en weigert alles wat niet op zijn vaste lijst staat. Alleen op schaakmaatje.nl
 * zelf, dus niet in ontwikkeling, de doorloop of de tests. Een ouder kan het uitzetten
 * op het ouderscherm; dat geldt voor het hele apparaat.
 */

const DOMEIN = 'schaakmaatje.nl'
// Met index.php erbij: op de hosting gaf alleen /teller/ een 404 (geen DirectoryIndex).
const ADRES = '/teller/index.php'
const UIT_SLEUTEL = 'schaakmaatje-tellen'

/**
 * Vraagt de browser zelf om niet gevolgd te worden (Global Privacy Control, zoals in
 * Firefox, Brave en DuckDuckGo)? Dan telt Schaakmaatje niet mee, wat er op het
 * ouderscherm ook staat (fase 4, december 2026). De teller weigert het ook zelf, op de
 * kop Sec-GPC.
 */
export function browserZegtNee(): boolean {
  if (typeof navigator === 'undefined') return false
  return (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true
}

/** Mag er geteld worden? Alleen op de echte site, en niet als een ouder of de browser nee zei. */
export function tellenAan(): boolean {
  if (typeof window === 'undefined') return false
  if (browserZegtNee()) return false
  try {
    return localStorage.getItem(UIT_SLEUTEL) !== 'uit'
  } catch {
    return true
  }
}

export function zetTellen(aan: boolean) {
  try {
    if (aan) localStorage.removeItem(UIT_SLEUTEL)
    else localStorage.setItem(UIT_SLEUTEL, 'uit')
  } catch {
    // Geen opslag: dan valt er ook niets te onthouden.
  }
}

/**
 * Zoekmachines en meetprogramma's. Googlebot voert JavaScript uit om een pagina te lezen,
 * en telde zo elke les uit de sitemap één keer als "begonnen" (oktober 2026). Dezelfde
 * lijst staat in public/teller/opslag.php: de server weigert ze hoe dan ook; dit scheelt
 * alleen het versturen. Geen "bot" los: dat zit ook in telefoonmerken als Cubot.
 */
export const BOT = /googlebot|google-inspectiontool|googleother|storebot-google|google-read-aloud|mediapartners-google|apis-google|adsbot|bingbot|bingpreview|yandexbot|yandexrender|gptbot|oai-searchbot|claudebot|amazonbot|perplexitybot|baiduspider|duckduckbot|slurp|applebot|petalbot|semrush|ahrefs|mj12bot|dotbot|facebookexternalhit|crawler|spider|headlesschrome|lighthouse|pagespeed|gtmetrix|python-requests|curl\/|wget/i

/** Is dit een kruiper of een geautomatiseerde browser, en geen mens? */
export function isBot(): boolean {
  if (typeof navigator === 'undefined') return false
  return navigator.webdriver === true || BOT.test(navigator.userAgent ?? '')
}

function opDeSite(): boolean {
  if (typeof window === 'undefined') return false
  const h = window.location.hostname
  return h === DOMEIN || h === `www.${DOMEIN}`
}

/**
 * Alleen eenvoudige waarden die niets over een kind zeggen: een les-id, een spel-id,
 * een uitslag, een grove tijdsklasse. Nooit een naam of iets wat een kind intypt.
 */
export type Eigenschappen = Record<string, string | number>

/** De schermen van de app. Een ander pad is door iemand ingetypt en gaat niet mee. */
const BEKEND = /^\/(|(les|lessen|kaart|spel|spelen|stal|ouders|over|diploma|opfrissen|contact|schaakregels|schaakclub|sitemap|over-schaakmaatje|privacy|scholen|artikelen)(\/[a-z0-9-]+)?\/)$/

/**
 * Het pad zonder hekje en zonder vraagteken: in het hekje van een afstandslink staat de
 * partij. En alleen een bekend scherm; een zelf ingetypt adres wordt `/onbekend/`. De
 * teller controleert dit zelf nog eens.
 */
export function pad(pathname: string): string {
  return BEKEND.test(pathname) ? pathname : '/onbekend/'
}

function stuur(naam: string, props?: Eigenschappen, referrer?: string) {
  if (!opDeSite() || !tellenAan() || isBot()) return
  try {
    void fetch(ADRES, {
      method: 'POST',
      // keepalive: het laatste bericht (speelduur) gaat vaak net als de tab sluit.
      keepalive: true,
      headers: { 'Content-Type': 'application/json' },
      // 'Toestel' gaat zonder scherm: anders ligt het toestel naast een les.
      body: JSON.stringify({ name: naam, url: naam === 'Toestel' ? undefined : pad(window.location.pathname), referrer, props }),
    }).catch(() => {})
  } catch {
    // Tellen mag nooit iets kapotmaken.
  }
}

let eersteScherm = true

/**
 * Het pad waarop dit bezoek binnenkwam: het scherm waarmee de pagina geladen werd. Een
 * module wordt maar één keer ingelezen, dus later navigeren binnen de app verandert dit
 * niet. Voor de eigenschap `binnen` van "Les begonnen": kwam iemand direct op deze les
 * binnen (Google, een gedeelde link), of liep hij er vanuit de app naartoe?
 *
 * Bij het inlezen en niet in de eerste `telScherm()`: het lesscherm kan tellen vóór de
 * layout zijn pageview telt, en dan kreeg de eerste les ten onrechte "nee". Dit werkt
 * omdat tellen.ts statisch vanuit de layout (Tellingen) geladen wordt; wordt dat ooit
 * lazy, dan moet dit mee (66e review).
 */
const binnenPad = typeof window !== 'undefined' ? window.location.pathname : null

/**
 * Is de pagina opnieuw geladen (vernieuwen, een tabblad dat Safari de volgende dag weer
 * laadt)? Dan is de les geen binnenkomst: het kind zat er al.
 */
const herladen = (() => {
  try {
    const n = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
    return n?.type === 'reload'
  } catch {
    return false
  }
})()

/**
 * Heeft dit bezoek het binnenkomstscherm al eens verlaten? Wie via Google op een les
 * binnenkomt, naar de kaart gaat en dezelfde les opnieuw opent, is daar niet meer
 * "direct binnen" (codebase, 66e review). `telScherm()` zet dit bij elk ander scherm.
 */
let verlaten = false

/** Is dit pad het scherm waarop dit bezoek binnenkwam, en is het daar nooit weggegaan? */
export function isBinnenkomst(pathname: string): boolean {
  return binnenPad !== null && !herladen && !verlaten && binnenPad === pathname
}

/** Het hoogste aantal geoefende dagen over de profielen op dit apparaat. Eén plek, voor Bezoek en Les begonnen. */
export function hoogsteOefendagen(oefendagen: Record<string, { aantal: number } | undefined> | undefined): number {
  return Object.values(oefendagen ?? {}).reduce((m, d) => Math.max(m, d?.aantal ?? 0), 0)
}

/**
 * Nieuw of bekend apparaat: is er op dit apparaat al eens geoefend? Dezelfde grens als
 * "nog niet" bij "Bezoek". Zegt iets over het toestel, niets over het kind.
 */
export function apparaatKlasse(geoefendeDagen: number): 'nieuw' | 'bekend' {
  return geoefendeDagen > 0 ? 'bekend' : 'nieuw'
}

/**
 * Een scherm is geopend. Bij het eerste scherm ook waar de bezoeker vandaan kwam
 * (Google, WhatsApp): dat zegt iets over de site, niets over het kind.
 */
export function telScherm() {
  if (typeof window !== 'undefined' && window.location.pathname !== binnenPad) verlaten = true
  const van = eersteScherm && typeof document !== 'undefined' ? document.referrer || undefined : undefined
  eersteScherm = false
  stuur('pageview', undefined, van)
}

/** Iets gebeurde: een les begon, een partij eindigde. */
export function tel(naam: string, props?: Eigenschappen) {
  stuur(naam, props)
}

/** Een speelduur in grove klassen: precieze seconden zeggen niets extra's. */
export function duurKlasse(ms: number): string {
  const min = ms / 60000
  if (min < 1) return 'minder dan 1 min'
  if (min < 5) return '1 tot 5 min'
  if (min < 15) return '5 tot 15 min'
  if (min < 30) return '15 tot 30 min'
  return '30 min of meer'
}

/**
 * Hoeveel lessen er al af waren toen er een profiel kwam, in klassen. Zo is te zien of
 * ouders eerst laten spelen (als gast) en pas daarna een naam kiezen.
 */
export function naKlasse(lessen: number, alEenProfiel = false): string {
  // Een broertje of zusje erbij: dat is geen ouder die meteen een profiel maakt.
  if (alEenProfiel) return 'al een profiel'
  if (lessen <= 0) return 'geen les'
  if (lessen === 1) return '1 les'
  return '2 of meer'
}

/** Hoeveel dagen er op dit apparaat geoefend is, in klassen: wie komt terug, en hoe vaak? */
export function dagenKlasse(dagen: number): string {
  if (dagen <= 1) return '1 dag'
  if (dagen <= 2) return '2 dagen'
  if (dagen <= 5) return '3 tot 5 dagen'
  if (dagen <= 10) return '6 tot 10 dagen'
  return 'meer dan 10 dagen'
}
