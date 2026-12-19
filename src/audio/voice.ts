'use client'

/**
 * De stem van Pip.
 *
 * In productie is elke zin een vooraf gerenderd mp3-bestand: geen wachttijd, werkt
 * offline, en we horen elke regel voordat een kind hem hoort. Zie scripts/tts-render.ts.
 *
 * De sleutel van een zin is een hash van de zin zelf. Daardoor bestaat het klassieke
 * probleem "sleutel in de code, geen bestand op de schijf" niet: wie een zin aanpast,
 * krijgt automatisch een nieuwe sleutel, en het renderscript ziet dat er één bijgekomen is.
 *
 * Zolang een zin nog niet ingesproken is, valt de app terug op de Nederlandse stem van
 * het apparaat zelf (Web Speech API). Daarmee is de app vanaf dag één te testen, maar de
 * kwaliteit verschilt per toestel — het is dus geen productie-oplossing.
 */

import { naamOpname, naamSleutel } from './naam'

/**
 * Met welke stem Pip praat. Kinderen (en ouders) kiezen zelf.
 *
 * `pip` is de oorspronkelijke vrouwenstem en staat in `/audio/`. Elke andere stem heeft
 * een eigen map met een eigen manifest: `/audio/<stem>/`. Zo raakt een nieuwe stem de
 * opnames van Pip nooit, en kan hij stukje bij beetje ingesproken worden.
 *
 * Ontbreekt een zin in de gekozen stem, dan speelt de opname van de vrouwenstem. Even een
 * andere stem is minder erg dan de robot van het apparaat.
 */
export const STEMMEN = ['pip', 'berend'] as const
export type Stem = (typeof STEMMEN)[number]

type Config = { spraak: boolean; tempo: number; ondertiteling: boolean; stem: Stem }

const config: Config = { spraak: true, tempo: 1, ondertiteling: true, stem: 'pip' }

/** De map van een stem, ten opzichte van de domeinwortel. */
export function stemMap(stem: Stem): string {
  return stem === 'pip' ? '/audio' : `/audio/${stem}`
}

type Manifest = Record<string, unknown>
/**
 * De lopende ophaalactie per stem, niet een simpele "al gedaan"-vlag.
 *
 * Met een vlag zette de eerste aanroep hem meteen op waar, waarna een tweede aanroep
 * die er vlak achteraan kwam meteen doorliep — met een manifest dat nog leeg was. Die
 * zin viel dan terug op de apparaatstem terwijl er een opname voor bestond. Door de
 * belofte zelf te bewaren wacht iedereen netjes op dezelfde ophaalactie.
 */
const manifestBeloftes = new Map<Stem, Promise<Manifest | null>>()

/**
 * Welke zin de laatste is. Elke aanroep neemt een nummertje.
 *
 * speak() breekt aan het begin de vorige zin af, maar daarna staat er een await: het
 * manifest ophalen. Twee zinnen die vlak na elkaar beginnen kwamen daardoor allebei
 * voorbij dat afbreken heen, want de eerste had zijn geluid nog niet geregistreerd
 * toen de tweede het probeerde te stoppen. Resultaat: twee of drie stemmen door elkaar.
 * Wie na een await merkt dat er alweer iemand anders aan de beurt is, houdt op.
 */
let beurt = 0

/**
 * Een opname die niet mocht spelen omdat het kind nog niets had aangeraakt.
 *
 * Browsers weigeren geluid tot de eerste tik — een terechte regel tegen sites die
 * ongevraagd beginnen te schreeuwen. De apparaatstem valt níet onder die regel, en
 * daardoor deed de app precies het verkeerde: hij sloeg de opname over en zette de
 * robot in. Nu wachten we op de eerste aanraking en spelen dan alsnog Pip af.
 */
/**
 * Lost op zodra de huidige zin is uitgesproken.
 *
 * De lesmotor schakelde na een vaste 1300 ms door naar de volgende opgave, en die
 * vraagt dan meteen om een nieuwe zin — waarmee Pip zichzelf midden in "Hoppa! Precies
 * goed" afkapte. Een langere vaste wachttijd lost dat niet op: de ene zin is drie keer
 * zo lang als de andere, en dan zit een kind bij de korte zinnen te wachten op niets.
 *
 * Lost altijd op, ook als er niets speelt of als het geluid stukloopt: liever een keer
 * te vroeg doorschakelen dan een scherm dat blijft hangen.
 */
let uitgesprokenBelofte: Promise<void> = Promise.resolve()
let uitgesprokenKlaar: (() => void) | null = null

function beginTeSpreken() {
  uitgesprokenKlaar?.()
  uitgesprokenBelofte = new Promise<void>((los) => {
    uitgesprokenKlaar = los
  })
}

function klaarMetSpreken() {
  zetKlinkt(null)
  uitgesprokenKlaar?.()
  uitgesprokenKlaar = null
}

/**
 * Wie wil weten óf Pip nu hoorbaar praat (de praatmond in Pip.tsx). Hier, waar het
 * zeker is: bij elke route, ook "nog eens horen" en de zin die op de eerste tik
 * wachtte. Pip leidde het eerst zelf af van zijn eigen speak(), en dan bleef zijn mond
 * dicht bij een herhaling (negenenzestigste review, codebase B1).
 */
const klinktLuisteraars = new Set<() => void>()
function zetKlinkt(sinds: number | null) {
  const was = klinktSinds !== null
  klinktSinds = sinds
  if (was !== (sinds !== null)) klinktLuisteraars.forEach((fn) => fn())
}
export function luisterOfPipKlinkt(fn: () => void): () => void {
  klinktLuisteraars.add(fn)
  return () => klinktLuisteraars.delete(fn)
}
export function pipKlinkt(): boolean {
  return klinktSinds !== null
}

/**
 * Sinds wanneer Pip hoorbaar praat (ms), of null. Pas als het geluid echt klinkt: niet al
 * tijdens het laden van de mp3 (vierenzestigste review, B2).
 */
let klinktSinds: number | null = null

/**
 * Praat Pip nu hoorbaar, en al minstens `minMs`? Voor de telling "tikt een kind door".
 *
 * De drempel is er voor de tik die het geluid ontgrendelt: bij een direct geopende les
 * wacht Pip op de eerste aanraking, en die tik op Verder startte Pip en telde dan zelf
 * als "doorgetikt terwijl Pip praatte" (vierenzestigste review). Op toestellen waar de
 * apparaatstem nooit "klaar" meldt, vragen we de browser zelf of hij nog spreekt.
 */
export function praatNu(minMs = 0): boolean {
  if (klinktSinds === null || Date.now() - klinktSinds < minMs) return false
  if (huidigeAudio) return !huidigeAudio.paused && !huidigeAudio.ended
  return typeof window !== 'undefined' && 'speechSynthesis' in window && window.speechSynthesis.speaking
}

/**
 * Hoe Pip klonk: een ingesproken opname, of de stem van het apparaat (de robot). Meldt
 * alleen als er echt geluid begon. Voor de anonieme telling "Stem": klinkt Pip bij
 * veel kinderen als een robot, dan ligt de stem en niet de les aan het afhaken.
 */
export type StemBron = 'opname' | 'apparaat'
let bronListener: ((bron: StemBron) => void) | null = null
export function onStemBron(fn: ((bron: StemBron) => void) | null) {
  bronListener = fn
}

/**
 * Wacht tot Pip is uitgesproken, maar nooit langer dan `maxMs`.
 *
 * Die bovengrens is er omdat een browser niet altijd meldt dat hij klaar is — bij de
 * apparaatstem gebeurt dat op sommige toestellen gewoon niet. Zonder grens blijft het
 * lesscherm dan voorgoed op dezelfde opgave staan, en dat is erger dan een afgekapte zin.
 */
export function wachtTotUitgesproken(maxMs = 6000): Promise<void> {
  return Promise.race([
    uitgesprokenBelofte,
    new Promise<void>((los) => setTimeout(los, maxMs)),
  ])
}

/** Hoe lang we de apparaatstem de tijd geven om te beginnen voor we hem opgeven. */
const GEEN_GELUID_MS = 400

/** Zinnen die we al een keer opnieuw hebben aangeboden. Nooit twee keer. */
const alGeprobeerd = new Set<string>()

/**
 * Heeft iemand in deze pagina al ergens op getikt?
 *
 * Wie de site opent, komt binnen op het beginscherm, en daar begon Pip vanzelf te
 * praten. Omdat de browser geluid tegenhoudt tot er getikt is, gebeurde dat bij de
 * eerste tik op wat dan ook, en dat laat schrikken, elke keer weer. Wie al in de app
 * bezig is en terugkomt van een les, heeft wél getikt en verwacht Pip juist.
 */
let alGetiktVlag = false
if (typeof window !== 'undefined') {
  const getikt = () => {
    alGetiktVlag = true
    window.removeEventListener('pointerdown', getikt, true)
    window.removeEventListener('keydown', getikt, true)
  }
  window.addEventListener('pointerdown', getikt, true)
  window.addEventListener('keydown', getikt, true)
}
export function alGetikt(): boolean {
  return alGetiktVlag
}

let geblokkeerdeZin: string | null = null
let geblokkeerdeBeurt = 0
let geblokkeerdeNaam: string | undefined
let luistertNaarTik = false

function wachtOpEersteTik() {
  if (luistertNaarTik || typeof window === 'undefined') return
  luistertNaarTik = true
  const los = () => {
    window.removeEventListener('pointerdown', los)
    window.removeEventListener('keydown', los)
    luistertNaarTik = false
    const zin = geblokkeerdeZin
    const vanBeurt = geblokkeerdeBeurt
    const naam = geblokkeerdeNaam
    geblokkeerdeZin = null
    geblokkeerdeNaam = undefined
    // Alleen als er ondertussen niets nieuwers gevraagd is. Anders overstemt een
    // begroeting van drie schermen terug wat er nú op het scherm staat.
    // Met de naam erbij: anders viel de begroeting met de naam weg als de browser eerst weigerde (83e review).
    if (zin && vanBeurt === beurt) void speak(zin, true, naam)
  }
  window.addEventListener('pointerdown', los, { once: true })
  window.addEventListener('keydown', los, { once: true })
}
let huidigeAudio: HTMLAudioElement | null = null
let ondertitelListener: ((tekst: string | null) => void) | null = null
let stemmenGeladen = false
/**
 * Zijn de instellingen van het profiel al toegepast?
 *
 * Ze komen uit localStorage en dus pas ná de eerste render binnen. Tot dat moment
 * stond hier de standaard "spraak aan", en die won: een kind van wie de ouder Pip had
 * uitgezet, kreeg bij binnenkomst op een les alsnog de eerste zin te horen. We houden
 * de zin daarom vast tot we weten wat er mag.
 */
let configToegepast = false
let wachtendeZin: string | null = null

/** Waar de app gehost wordt. Leeg = domeinwortel; zet NEXT_PUBLIC_BASE_PATH als de
 *  app in een submap staat. Zonder dit zoekt de browser audio onder de huidige route. */
const BASIS = process.env.NEXT_PUBLIC_BASE_PATH ?? ''

/** Stabiele sleutel voor een zin (djb2, hex). Ook gebruikt door scripts/tts-render.ts. */
export function zinSleutel(tekst: string): string {
  let h = 5381
  const genormaliseerd = tekst.trim().replace(/\s+/g, ' ')
  for (let i = 0; i < genormaliseerd.length; i++) {
    h = ((h << 5) + h + genormaliseerd.charCodeAt(i)) >>> 0
  }
  return h.toString(16).padStart(8, '0')
}

export function setVoiceConfig(next: Partial<Config>) {
  Object.assign(config, next)
  const eerdereKeer = configToegepast
  configToegepast = true
  const zin = wachtendeZin
  wachtendeZin = null
  if (!config.spraak && eerdereKeer) stopSpeaking()
  // De vastgehouden zin alsnog aanbieden: speak() past nu de echte regels toe, en die
  // bepalen of hij te horen is, alleen te lezen, of geen van beide.
  if (zin) void speak(zin)
}

/**
 * Pip begroet het kind bij naam vóór de volgende zin ("Hoi Maartje!", dan "Welkom in mijn
 * stal!"). Alleen als die naam is ingesproken; zie naam.ts. Blijft staan tot de begroeting
 * echt geklonken heeft: wordt de zin afgebroken door een nieuwe (Pip op het beginscherm
 * begint vanzelf), dan zegt die nieuwe zin de naam.
 */
let voorafNaam: string | null = null
let voorafTot = 0
/**
 * Wie Pip dit bezoek al bij naam begroet heeft. Een begroeting bij terugkomst klinkt één
 * keer per bezoek, niet na elke les opnieuw. Alleen in het geheugen: herladen is een
 * nieuw bezoek. Kaj, december 2026.
 */
const gegroet = new Set<string>()
export function begroetMetNaam(naam: string | null) {
  voorafNaam = naam?.trim() || null
  // Alleen bij het begin. Staat het geluid uit, dan hoort niemand hem, en dan moet de
  // luidsprekerknop een uur later niet ineens "Hoi Maartje!" zeggen.
  voorafTot = Date.now() + 15_000
}

/**
 * Speelt de naambegroeting af. 'klaar' als hij geklonken heeft, 'weg' als er intussen een
 * andere zin begon, 'mis' als het niet lukte (dan gewoon door met de zin zelf), en
 * 'geweigerd' als de browser nog op een tik wacht.
 */
function speelVooraf(
  audio: HTMLAudioElement,
  mijnBeurt: number,
): Promise<'klaar' | 'weg' | 'mis' | 'geweigerd'> {
  return new Promise((klaar) => {
    audio.playbackRate = config.tempo
    huidigeAudio = audio
    let klaarGemeld = false
    const einde = (uitkomst: 'klaar' | 'mis' | 'geweigerd') => {
      if (klaarGemeld) return
      klaarGemeld = true
      if (huidigeAudio === audio) huidigeAudio = null
      klaar(mijnBeurt !== beurt ? 'weg' : uitkomst)
    }
    audio.addEventListener('playing', () => {
      if (huidigeAudio === audio) zetKlinkt(Date.now())
    })
    audio.addEventListener('ended', () => einde('klaar'))
    audio.addEventListener('error', () => einde('mis'))
    // stopSpeaking() pauzeert: dan komt er geen 'ended' meer.
    audio.addEventListener('pause', () => !audio.ended && einde('mis'))
    // Geweigerd omdat er nog niet getikt is: dan wacht de zin op de eerste tik (zie
    // speak), en zegt hij de naam alsnog.
    audio.play().catch((e) => einde((e as DOMException)?.name === 'NotAllowedError' ? 'geweigerd' : 'mis'))
  })
}

export function getVoiceConfig(): Config {
  return { ...config }
}

export function onSubtitle(fn: ((tekst: string | null) => void) | null) {
  ondertitelListener = fn
}

function laadManifest(stem: Stem): Promise<Manifest | null> {
  const lopend = manifestBeloftes.get(stem)
  if (lopend) return lopend
  const belofte = (async () => {
    let manifest: Manifest | null = null
    try {
      // Geen force-cache: de service worker doet voor dit bestand al netwerk-eerst
      // (public/sw.js), en force-cache pakt de HTTP-cache ook als die verlopen is.
      // Dan blijft een kind na een nieuwe opname op het oude manifest hangen en valt
      // elke nieuwe zin terug op de apparaatstem.
      const res = await fetch(`${BASIS}${stemMap(stem)}/manifest.json`, { cache: 'no-cache' })
      if (res.ok) manifest = await res.json()
    } catch {
      // Netwerkfout (offline, wifi weg): niet voor de hele sessie onthouden, de volgende
      // zin probeert het opnieuw. Een 404 hierboven is wél een antwoord en blijft staan.
      manifestBeloftes.delete(stem)
      manifest = null // nog niets ingesproken: we gebruiken de stem van het apparaat
    }
    return manifest
  })()
  manifestBeloftes.set(stem, belofte)
  return belofte
}

/**
 * Is deze stem (bijna) helemaal ingesproken? Voor het ouderscherm.
 *
 * Niet al bij één zin: met een half gevulde map wisselt Pip binnen één les van stem,
 * want een ontbrekende zin valt terug op de vrouwenstem (78e review). Negen op de tien
 * van wat Pip heeft is genoeg; een paar nieuwe zinnen die nog wachten, vallen niet op.
 */
export async function stemBeschikbaar(stem: Stem): Promise<boolean> {
  const [m, pip] = await Promise.all([laadManifest(stem), laadManifest('pip')])
  if (!m || !pip) return false
  // Alleen tellen wat Pip in hetzelfde model heeft. Haar manifest houdt met opzet de regels
  // van zinnen die niet meer in de app staan (voor tablets met een oudere versie), en die
  // worden niet opnieuw ingesproken. Met alles meegeteld had Berend na het volledig
  // inspreken 720 van de 806, net onder de grens: de keuze bleef onzichtbaar (december 2026).
  const model = (r: unknown) => ((r as { model?: unknown } | null)?.model as string | undefined) ?? 'oud'
  const modellen = new Set(Object.values(m).map(model))
  const aantal = Object.keys(m).length
  const vol = Object.values(pip).filter((r) => modellen.has(model(r))).length
  return aantal > 0 && aantal >= 0.9 * vol
}

/**
 * De bestandsnaam van een opname, zoals het manifest hem noemt.
 *
 * Een opname met een nieuw model krijgt een nieuwe naam (`<sleutel>.eleven_v4.mp3`). De
 * server stuurt mp3's als `immutable` voor een jaar mee (public/.htaccess): onder de oude
 * naam zou een kind dat Pip al eens hoorde nog een jaar de oude opname krijgen. Oude
 * manifesten kennen `bestand` niet; daar is het gewoon `<sleutel>.mp3`.
 */
export function opnameBestand(sleutel: string, regel: unknown): string {
  const bestand = (regel as { bestand?: unknown } | null)?.bestand
  return typeof bestand === 'string' && /^[\w.-]+\.mp3$/.test(bestand) ? bestand : `${sleutel}.mp3`
}

/**
 * Is deze zin in deze stem echt ingesproken? Voor de stemkiezer: het voorbeeld moet in de
 * gekozen stem klinken, niet in de terugval (79e review).
 */
export async function heeftOpname(stem: Stem, tekst: string): Promise<boolean> {
  const m = await laadManifest(stem)
  return !!m && zinSleutel(tekst) in m
}

/** Het mp3-adres van een zin: eerst de gekozen stem, dan de vrouwenstem, anders niets. */
async function opnameVoor(sleutel: string): Promise<string | null> {
  const volgorde: Stem[] = config.stem === 'pip' ? ['pip'] : [config.stem, 'pip']
  // Tegelijk ophalen: na elkaar wachtte de eerste terugvalzin twee keer op het netwerk.
  const manifesten = await Promise.all(volgorde.map(laadManifest))
  for (const [i, stem] of volgorde.entries()) {
    const m = manifesten[i]
    if (m && sleutel in m) return `${BASIS}${stemMap(stem)}/${opnameBestand(sleutel, m[sleutel])}`
  }
  return null
}

/**
 * De lopende controle "is de apparaatstem gaan praten?", zodat stoppen hem kan afbreken.
 *
 * Zonder dit liep hij na stopSpeaking() gewoon door, zag dat er niet gepraat werd (want
 * cancel()), en zette de zin klaar voor de volgende tik. Wie binnen 400 ms van scherm
 * wisselde, hoorde op het nieuwe scherm de zin van het oude.
 */
let stilteControle: ReturnType<typeof setTimeout> | null = null

export function stopSpeaking() {
  // Wie stopt, maakt ook een zin af die nog aan het laden is (een manifest, een
  // namenpakketje): die mag daarna niet alsnog beginnen. Codebase, 80e review.
  beurt++
  if (stilteControle) {
    clearTimeout(stilteControle)
    stilteControle = null
  }
  geblokkeerdeZin = null
  klaarMetSpreken()
  if (huidigeAudio) {
    huidigeAudio.pause()
    huidigeAudio = null
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel()
  }
  ondertitelListener?.(null)
}

function nederlandseStem(): SpeechSynthesisVoice | null {
  const stemmen = window.speechSynthesis.getVoices()
  const alleNl = stemmen.filter((v) => v.lang?.toLowerCase().startsWith('nl'))
  // Eerst een stem die op het apparaat zelf draait. Chrome biedt ook "Google Nederlands"
  // aan, en die stuurt de zin naar Google (73e review). Alleen als er geen lokale is.
  const lokaal = alleNl.filter((v) => v.localService)
  const nl = lokaal.length ? lokaal : alleNl
  return nl.find((v) => /female|vrouw|ellen|lotte|fenna|colette/i.test(v.name)) ?? nl[0] ?? null
}

/** Kiest één van meerdere varianten. Nooit twee keer achter elkaar dezelfde. */
const laatsteKeuze = new Map<string, number>()
export function kies(varianten: readonly string[], groep = 'algemeen'): string {
  if (varianten.length === 1) return varianten[0]
  const vorige = laatsteKeuze.get(groep)
  let i = Math.floor(Math.random() * varianten.length)
  if (i === vorige) i = (i + 1) % varianten.length
  laatsteKeuze.set(groep, i)
  return varianten[i]
}

/**
 * Spreekt een zin uit. Breekt een lopende zin netjes af — wat het kind nú doet is
 * altijd belangrijker dan wat Pip nog aan het zeggen was.
 *
 * `opVerzoek` is voor de luidsprekerknop: de instelling "Pip praat" zet het
 * automatische voorlezen uit, maar een kind dat zélf op de luidspreker tikt vraagt er
 * om. Zonder dit onderscheid was die knop dood voor precies het kind dat hem nodig
 * heeft — een van vier, dat de tekst eronder niet kan lezen.
 */
/**
 * @param naam Zeg eerst "Hoi <naam>!", als dat dit bezoek nog niet gebeurd is en de naam
 *   is ingesproken (het welkom op het beginscherm, Thuis.tsx).
 */
export async function speak(tekst: string, opVerzoek = false, naam?: string): Promise<void> {
  if (!tekst) return
  stopSpeaking()
  const mijnBeurt = ++beurt
  if (typeof window === 'undefined') return
  // Eerst de vraag "mag dit al?", pas daarna de ondertitel. Andersom verscheen de
  // ondertitel met de standaardinstelling in beeld voordat bekend was wat de ouder
  // had gekozen — dezelfde race die voor de stem al gerepareerd was.
  if (!opVerzoek && !configToegepast) {
    wachtendeZin = tekst
    return
  }
  if (config.ondertiteling) ondertitelListener?.(tekst)
  if (!opVerzoek && !config.spraak) return

  const adres = await opnameVoor(zinSleutel(tekst))
  // Tijdens het ophalen kan er alweer een nieuwe zin gestart zijn.
  if (mijnBeurt !== beurt) return

  if (voorafNaam && Date.now() > voorafTot) voorafNaam = null
  const uitVooraf = Boolean(voorafNaam)
  const naamNu = voorafNaam ?? (naam?.trim() && !gegroet.has(naamSleutel(naam)) ? naam.trim() : null)
  // Hetzelfde geluidselement voor naam en zin: Safari staat een tweede, nieuw element na
  // het wachten niet altijd toe zonder een nieuwe tik (codebase, 80e review).
  let hergebruik: HTMLAudioElement | null = null
  if (adres && naamNu) {
    // Niet eindeloos wachten op het pakketje: op een trage lijn liever meteen het welkom
    // dan seconden stilte (conversie, 80e review).
    let teLaat = false
    const naamAdres = await Promise.race([
      naamOpname(`${BASIS}${stemMap(config.stem)}`, naamNu),
      new Promise<null>((los) =>
        setTimeout(() => {
          teLaat = true
          los(null)
        }, 2500),
      ),
    ])
    if (mijnBeurt !== beurt) return
    if (!naamAdres) {
      if (uitVooraf) voorafNaam = null
      // Niet ingesproken: dit bezoek niet nog eens proberen. Kwam het pakketje alleen niet op
      // tijd, dan bij de volgende zin wel; dan staat het er inmiddels (83e review).
      if (!teLaat) gegroet.add(naamSleutel(naamNu))
    } else {
      beginTeSpreken()
      hergebruik = new Audio(naamAdres)
      const uitkomst = await speelVooraf(hergebruik, mijnBeurt)
      if (uitkomst === 'weg') return
      if (uitkomst !== 'geweigerd') {
        if (uitVooraf) voorafNaam = null
        gegroet.add(naamSleutel(naamNu))
      }
    }
  }

  if (adres) {
    const audio = hergebruik ?? new Audio(adres)
    if (hergebruik) audio.src = adres
    audio.playbackRate = config.tempo
    huidigeAudio = audio
    audio.addEventListener('playing', () => {
      if (huidigeAudio === audio) zetKlinkt(Date.now())
    })
    audio.addEventListener('ended', klaarMetSpreken, { once: true })
    audio.addEventListener('error', klaarMetSpreken, { once: true })
    try {
      // Na de naam loopt het al: anders lost "uitgesproken" op tussen naam en zin.
      if (!hergebruik) beginTeSpreken()
      await audio.play()
      bronListener?.('opname')
      return
    } catch (e) {
      if (huidigeAudio === audio) huidigeAudio = null
      // Geweigerd omdat er nog niet getikt is? Dan niet de robot erin gooien, maar
      // wachten tot het kind iets aanraakt en dan alsnog Pip laten praten.
      klaarMetSpreken()
      // Afgebroken omdat Pip moest stoppen (terug getikt terwijl de mp3 nog laadde): dan
      // niets meer zeggen. Hier viel hij door naar de robotstem, die de oude zin alsnog op
      // het volgende scherm uitsprak (vierenzestigste review, B1).
      if ((e as DOMException)?.name === 'AbortError') return
      if ((e as DOMException)?.name === 'NotAllowedError') {
        geblokkeerdeZin = tekst
        geblokkeerdeBeurt = mijnBeurt
        geblokkeerdeNaam = naam
        wachtOpEersteTik()
        return
      }
      // Iets anders mis met het bestand: dan is de apparaatstem beter dan stilte.
    }
  }

  if (mijnBeurt !== beurt) return
  if (!('speechSynthesis' in window)) return
  // Nog niet getikt: de browser zou de zin toch weigeren (en Chrome keurt het af als
  // afgeschafte API, Lighthouse). Dan meteen klaarzetten voor de eerste aanraking, in
  // plaats van eerst te proberen en na een stilte pas te merken dat het niets werd.
  const activatie = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation
  if (activatie && !activatie.hasBeenActive) {
    geblokkeerdeZin = tekst
    geblokkeerdeBeurt = mijnBeurt
    geblokkeerdeNaam = naam
    wachtOpEersteTik()
    return
  }
  if (!stemmenGeladen) {
    // Safari en Chrome leveren de stemmenlijst pas asynchroon aan.
    stemmenGeladen = true
    window.speechSynthesis.getVoices()
  }
  const zin = new SpeechSynthesisUtterance(tekst)
  zin.lang = 'nl-NL'
  zin.rate = 0.95 * config.tempo
  zin.pitch = 1.15
  const stem = nederlandseStem()
  if (stem) zin.voice = stem
  beginTeSpreken()
  let begonnen = false
  zin.onstart = () => {
    begonnen = true
    zetKlinkt(Date.now())
    // Sommige toestellen melden nooit dat de apparaatstem klaar is. Dan zou de mond
    // blijven bewegen; daarom kijken we zelf af en toe of hij nog spreekt.
    const kijk = setInterval(() => {
      if (mijnBeurt !== beurt || !window.speechSynthesis.speaking) {
        clearInterval(kijk)
        if (mijnBeurt === beurt && klinktSinds !== null) klaarMetSpreken()
      }
    }, 500)
    bronListener?.('apparaat')
  }
  zin.onend = klaarMetSpreken
  zin.onerror = klaarMetSpreken
  window.speechSynthesis.speak(zin)

  // Hetzelfde vangnet als bij de opnames, maar dan voor de apparaatstem.
  //
  // Een browser weigert geluid tot er getikt is. Bij een opname zegt hij dat met een
  // NotAllowedError en vangen we dat hierboven af; speechSynthesis.speak() zégt niets
  // en gooit niets, hij doet gewoon niets. Het gevolg is stilte, en voor een kind dat
  // niet leest is stilte hetzelfde als een leeg scherm.
  //
  // Er is geen nette manier om te vragen "is het gelukt", dus we kijken even later of
  // hij aan het praten is of nog in de wachtrij staat. Zo niet, dan is de zin
  // verdampt en zetten we hem klaar voor de eerstvolgende aanraking.
  //
  // Eén keer, en niet vaker: anders herhaalt een zin zich bij elke tik op een apparaat
  // dat helemaal geen stem heeft, en dat is erger dan de stilte die we repareren.
  if (!alGeprobeerd.has(tekst)) {
    stilteControle = setTimeout(() => {
      stilteControle = null
      const praat = window.speechSynthesis.speaking || window.speechSynthesis.pending
      if (begonnen || praat || mijnBeurt !== beurt) return
      alGeprobeerd.add(tekst)
      klaarMetSpreken()
      geblokkeerdeZin = tekst
      geblokkeerdeBeurt = mijnBeurt
      geblokkeerdeNaam = naam
      wachtOpEersteTik()
    }, GEEN_GELUID_MS)
  }
}

/** Spreekt één willekeurige variant uit een lijstje uit. */
export function speakOne(varianten: readonly string[], groep?: string): Promise<void> {
  return speak(kies(varianten, groep))
}
