/**
 * Artikelen voor ouders en leerkrachten (fase 3, december 2026). Data, net als de lessen:
 * een nieuw artikel is een nieuw blok hieronder, de pagina doet de rest.
 *
 * De tekst levert Kaj. De tussenkoppen hieronder zijn een voorstel (de vragen die een
 * ouder stelt); de tekst eronder is een placeholder. Zolang een artikel ergens een
 * placeholder heeft of nog geen datum, is het niet klaar:
 *   - in een gewone build staat er alleen "komt binnenkort", op noindex;
 *   - het staat niet in de sitemap, niet in /artikelen/ en nergens gelinkt;
 *   - in de conceptbuild (`npm run check`) zie je het hele artikel met placeholders.
 * Vul je alles in, dan verschijnt het vanzelf overal (zie artikelKlaar).
 *
 * Wat er per artikel in kan:
 *   lessen:      les-id's die bij het onderwerp passen (getest: ze bestaan)
 *   regels:      slugs van /schaakregels/ die erbij passen; die pagina's linken terug
 *   minispellen: id's van minispellen; de pagina toont naam en uitleg uit de app zelf
 *   leeftijd:    het jongste kind voor wie het artikel is. Een test weigert een les,
 *                regel of spel uit een wereld die pas voor oudere kinderen bedoeld is
 *                (`minLeeftijd`), zoals de pion in een artikel over kleuters (75e review).
 */
import { ingevuld } from './invullen'

export type Artikel = {
  slug: string
  titel: string
  /** De zin onder de titel in Google, hooguit 155 tekens. */
  omschrijving: string
  /** De eerste alinea. */
  intro: string
  secties: { kop: string; tekst: string[] }[]
  /** Het bovenschrift: voor wie het artikel is. */
  voor: string
  /** Het jongste kind voor wie het artikel is, in jaren. */
  leeftijd: number
  /** Datum van publicatie, JJJJ-MM-DD. Leeg = nog niet gepubliceerd. */
  datum: string
  lessen: string[]
  regels: string[]
  minispellen?: string[]
}

const P = (wat: string) => `[PLACEHOLDER: ${wat}]`

export const ARTIKELEN: Artikel[] = [
  {
    slug: 'vanaf-welke-leeftijd-schaken',
    titel: 'Vanaf welke leeftijd kan een kind schaken?',
    omschrijving: P('één zin voor Google, hooguit 155 tekens, over de leeftijd waarop een kind kan beginnen met schaken'),
    intro: P('de eerste alinea: het korte antwoord op de vraag'),
    secties: [
      { kop: 'Kan een kind van 4 al schaken?', tekst: [P('kort wat een kind van 3 tot 5 al kan leren, en wat nog niet; verwijs voor meer naar het artikel over kleuters')] },
      {
        kop: 'Wat kan een kind van 4, 6 of 8 jaar?',
        tekst: [P('wat je ongeveer per leeftijd kunt verwachten; houd de volgorde van de app aan: eerst de stukken, schaak vanaf ongeveer 7, mat vanaf ongeveer 8 (zie de lesbrief)')],
      },
      { kop: 'Hoe merk je dat je kind eraan toe is?', tekst: [P('de tekenen dat een kind er zin in heeft')] },
      { kop: 'Zo begin je thuis', tekst: [P('de eerste stappen thuis, aan een echt bord of in de app')] },
      { kop: 'En daarna: een schaakclub?', tekst: [P('wanneer een club de volgende stap is')] },
    ],
    voor: 'Voor ouders',
    leeftijd: 3,
    datum: '',
    lessen: ['weide-1', 'toren-1'],
    regels: ['schaakbord-opzetten', 'toren'],
  },
  {
    slug: 'schaken-leren-met-een-kleuter',
    titel: 'Schaken leren met een kleuter',
    omschrijving: P('één zin voor Google, hooguit 155 tekens, over schaken leren met een kind van 3 tot 5'),
    intro: P('de eerste alinea: waarom het kan, en hoe je het leuk houdt'),
    secties: [
      { kop: 'Begin met één stuk', tekst: [P('waarom je niet met alle stukken tegelijk begint')] },
      { kop: 'Kort en vaak', tekst: [P('hoe lang en hoe vaak je oefent met een kleuter')] },
      { kop: 'Spelletjes in plaats van uitleg', tekst: [P('voorbeelden van spelletjes met een paar stukken')] },
      {
        kop: 'Samen aan een echt bord',
        tekst: [P('hoe je samen speelt met een paar stukken, zoals torenjacht aan een echt bord; een hele partij komt pas als alle stukken bekend zijn')],
      },
      { kop: 'Wat je beter niet doet', tekst: [P('valkuilen, bijvoorbeeld te veel regels in één keer')] },
    ],
    voor: 'Voor ouders',
    leeftijd: 3,
    datum: '',
    // Weide, toren en loper: precies wat de app een kleuter geeft. Niet de pion: die
    // heeft de meeste regels en komt in wereld 6 (75e review).
    lessen: ['weide-1', 'weide-2', 'toren-1', 'loper-1'],
    regels: ['schaakbord-opzetten', 'toren', 'loper'],
    minispellen: ['vind-het-veld', 'torenjacht', 'vang-de-vlag'],
  },
  {
    slug: 'schaakspelletjes-groep-3',
    titel: 'Schaakspelletjes voor groep 3',
    omschrijving: P('één zin voor Google, hooguit 155 tekens, over schaakspelletjes voor kinderen in groep 3'),
    intro: P('de eerste alinea: waarom spelletjes werken voor kinderen van 6 en 7'),
    secties: [
      { kop: 'Waarom spelletjes werken', tekst: [P('wat een kind leert van een spelletje met een paar stukken')] },
      { kop: 'Spelletjes aan een echt bord', tekst: [P('twee of drie spelletjes die je zonder app kunt doen')] },
      { kop: 'Spelletjes in Schaakmaatje', tekst: [P('een korte inleiding op de spelletjes in de app; de lijst eronder komt uit de app zelf')] },
      { kop: 'In de klas of op de BSO', tekst: [P('hoe je dit met een groep doet')] },
    ],
    voor: 'Voor ouders en leerkrachten',
    leeftijd: 6,
    datum: '',
    // In de volgorde van de app: toren, loper, dame, paard, pion.
    lessen: ['toren-1', 'loper-1', 'dame-1', 'paard-1', 'pion-1'],
    regels: ['toren', 'loper', 'dame', 'paard', 'pion'],
    minispellen: ['torenjacht', 'vang-de-vlag', 'dame-doolhof', 'hongerig-paardje', 'pionnenspel'],
  },
]

/**
 * Waarom dit artikel nog niet live gaat, per punt. Leeg = klaar.
 *
 * De build meldt dit (75e review): een artikel dat bijna af is, met een datum in de
 * verkeerde vorm of een te lange omschrijving, bleef anders stil op "komt binnenkort",
 * terwijl de conceptbuild het volledig liet zien.
 */
export function nogNietKlaar(a: Artikel): string[] {
  const mist: string[] = []
  const velden: [string, string][] = [
    ['titel', a.titel],
    ['omschrijving', a.omschrijving],
    ['intro', a.intro],
    ['bovenschrift', a.voor],
    ...a.secties.flatMap((s, i): [string, string][] => [
      [`kop van sectie ${i + 1}`, s.kop],
      ...s.tekst.map((t, j): [string, string] => [`sectie "${s.kop}", alinea ${j + 1}`, t]),
    ]),
  ]
  for (const [naam, tekst] of velden) {
    if (!ingevuld(tekst)) mist.push(`${naam}: ${tekst.trim() === '' ? 'leeg' : 'nog een placeholder, TODO of [ ]'}`)
  }
  if (a.datum === '') mist.push('datum: nog leeg')
  else if (!/^\d{4}-\d{2}-\d{2}$/.test(a.datum)) mist.push(`datum: "${a.datum}" moet JJJJ-MM-DD zijn`)
  if (a.omschrijving.length > 155) mist.push(`omschrijving: ${a.omschrijving.length} tekens, hooguit 155`)
  return mist
}

/** Is dit artikel klaar om live te gaan? Alle tekst ingevuld en een datum. */
export function artikelKlaar(a: Artikel): boolean {
  return nogNietKlaar(a).length === 0
}

/** De artikelen die live staan en gelinkt mogen worden. */
export function klareArtikelen(): Artikel[] {
  return ARTIKELEN.filter(artikelKlaar)
}
