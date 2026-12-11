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
      { kop: 'Kan een kleuter al schaken?', tekst: [P('wat een kind van 3 tot 5 al kan leren, en wat nog niet')] },
      { kop: 'Wat kan een kind op welke leeftijd?', tekst: [P('wat je ongeveer per leeftijd kunt verwachten')] },
      { kop: 'Hoe merk je dat je kind eraan toe is?', tekst: [P('de tekenen dat een kind er zin in heeft')] },
      { kop: 'Zo begin je thuis', tekst: [P('de eerste stappen thuis, aan een echt bord of in de app')] },
      { kop: 'En daarna: een schaakclub?', tekst: [P('wanneer een club de volgende stap is')] },
    ],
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
      { kop: 'Samen aan een echt bord', tekst: [P('hoe je samen speelt, en wanneer je je kind laat winnen')] },
      { kop: 'Wat je beter niet doet', tekst: [P('valkuilen, bijvoorbeeld te veel regels in één keer')] },
    ],
    datum: '',
    lessen: ['weide-1', 'weide-2', 'toren-1'],
    regels: ['schaakbord-opzetten', 'toren', 'pion'],
    minispellen: ['vind-het-veld', 'torenjacht'],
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
    datum: '',
    lessen: ['toren-1', 'loper-1', 'paard-1'],
    regels: ['toren', 'loper', 'paard', 'pion'],
    minispellen: ['torenjacht', 'vang-de-vlag', 'hongerig-paardje', 'pionnenspel'],
  },
]

/** Is dit artikel klaar om live te gaan? Alle tekst ingevuld en een datum. */
export function artikelKlaar(a: Artikel): boolean {
  return (
    ingevuld(a.titel, a.omschrijving, a.intro, ...a.secties.flatMap((s) => [s.kop, ...s.tekst])) &&
    /^\d{4}-\d{2}-\d{2}$/.test(a.datum) &&
    a.omschrijving.length <= 155
  )
}

/** De artikelen die live staan en gelinkt mogen worden. */
export function klareArtikelen(): Artikel[] {
  return ARTIKELEN.filter(artikelKlaar)
}
