/**
 * Artikelen voor ouders en leerkrachten (fase 3, december 2026). Data, net als de lessen:
 * een nieuw artikel is een nieuw blok hieronder, de pagina doet de rest.
 *
 * De tekst is op verzoek van Kaj opgesteld (december 2026). De tussenkoppen zijn de
 * vragen die een ouder stelt. Zolang een artikel ergens een placeholder heeft of nog
 * geen datum, is het niet klaar:
 *   - in een gewone build staat er alleen "komt binnenkort", op noindex;
 *   - het staat niet in de sitemap, niet in /artikelen/ en nergens gelinkt;
 *   - in de conceptbuild (`npm run check`) zie je het hele artikel met placeholders.
 * Vul je alles in, dan verschijnt het vanzelf overal (zie artikelKlaar).
 *
 * Wat er per artikel in kan:
 *   lessen:      les-id's die bij het onderwerp passen (getest: ze bestaan)
 *   regels:      slugs van /schaakregels/ die erbij passen; die pagina's linken terug
 *   minispellen: id's van minispellen; de pagina toont naam en uitleg uit de app zelf
 *   verder:      paden op de site voor "Verder lezen", zoals /schaakclub/; de naam
 *                komt uit src/vindbaar.ts (getest: ze bestaan)
 *   tekst:       een alinea mag beginnen met **een vette aanloop**, voor een lijstje
 *                spelletjes of tips (layoutreview december 2026)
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
  /** Extra paden onder "Verder lezen". */
  verder?: string[]
}

const P = (wat: string) => `[PLACEHOLDER: ${wat}]`

export const ARTIKELEN: Artikel[] = [
  {
    slug: 'vanaf-welke-leeftijd-schaken',
    titel: 'Vanaf welke leeftijd kan een kind schaken?',
    omschrijving: 'Kan je kind al schaken? Vanaf een jaar of 3 leert een kind de eerste stukken. Zo weet je wat je per leeftijd kunt verwachten.',
    intro: 'Eerder dan je denkt, als je klein begint. Een kind van 3 kan leren hoe een toren loopt. Een hele partij met alle regels komt later, meestal rond 8 jaar. Daartussen ligt een lange en leuke weg, met één stuk per keer.',
    secties: [
      {
        kop: 'Kan een kind van 4 al schaken?',
        tekst: [
          'Een kind van 4 speelt nog geen partij. Het kan wel leren hoe het bord eruitziet, dat een toren rechtdoor gaat en een loper schuin. Dat is echt schaken, alleen in kleine stukjes.',
          'Wat nog niet lukt, is vooruitdenken over wat de ander gaat doen. Dat hoeft ook nog niet. Meer over beginnen met een kind van 3 tot 5 lees je in het artikel over schaken leren met een kleuter, onderaan deze pagina.',
        ],
      },
      {
        kop: 'Wat kan een kind van 4, 6 of 8 jaar?',
        tekst: [
          '**Rond 3 tot 5 jaar.** Het bord, de toren en de loper. Vanaf een jaar of 5 komen de dame en het paard erbij. Het paard is lastig, want dat springt.',
          '**Rond 6 jaar.** De koning en de pion, en wat elk stuk waard is. Een kind leert dat je je dame niet zomaar weggeeft.',
          '**Rond 7 jaar.** Aanvallen, verdedigen en wat schaak is.',
          '**Vanaf ongeveer 8 jaar.** Mat, rokeren en de eerste echte partijen.',
          'Dit zijn richtleeftijden, dezelfde die Schaakmaatje aanhoudt. Het ene kind is er eerder aan toe dan het andere, en dat is prima.',
        ],
      },
      {
        kop: 'Hoe merk je dat je kind eraan toe is?',
        tekst: [
          'Je kind wil weten wat die torentjes en paardjes zijn. Het blijft een paar minuten bij één spelletje. En het vindt het leuk om een regel te leren en die zelf toe te passen, zoals “de toren gaat rechtdoor”.',
          'Zie je dat nog niet? Wacht dan een paar maanden en probeer het opnieuw. Er is geen haast.',
        ],
      },
      {
        kop: 'Zo begin je thuis',
        tekst: [
          'Begin met één stuk, niet met het hele bord. Zet een toren op een leeg bord en laat je kind ontdekken waar hij heen kan. Zet er een paar pionnen bij die de toren mag slaan. Tien minuten is genoeg.',
          'In Schaakmaatje gaat het net zo. Pip legt één stuk per keer uit, en je kind oefent tot het zit. Doe de eerste les samen, dan weet je wat je kind leert.',
        ],
      },
      {
        kop: 'En daarna: een schaakclub?',
        tekst: [
          'Een club is leuk als je kind alle stukken kent en tegen andere kinderen wil spelen. Vraag bij een club in de buurt vanaf welke leeftijd kinderen welkom zijn. Op de site van de KNSB, de Nederlandse schaakbond, vind je een club bij jou in de buurt.',
        ],
      },
    ],
    voor: 'Voor ouders',
    leeftijd: 3,
    datum: '2026-12-18',
    lessen: ['weide-1', 'toren-1'],
    regels: ['schaakbord-opzetten', 'toren'],
    verder: ['/artikelen/schaken-leren-met-een-kleuter/', '/schaakclub/'],
  },
  {
    slug: 'schaken-leren-met-een-kleuter',
    titel: 'Schaken leren met een kleuter',
    omschrijving: 'Schaken met een kind van 3 tot 5? Dat kan, als je klein begint: één stuk, korte spelletjes en veel samen doen. Zo pak je het aan.',
    intro: 'Een kleuter kan best met schaken beginnen. Niet met een hele partij, wel met één stuk tegelijk. Het geheim is dat het een spelletje blijft. Kleuters leren door te doen, niet door naar uitleg te luisteren.',
    secties: [
      {
        kop: 'Begin met één stuk',
        tekst: [
          'Een bord met 32 stukken is veel te veel voor een kleuter: zes soorten stukken, elk met eigen regels. Begin daarom met één stuk op een leeg bord.',
          'De toren is een goede eerste. Hij gaat rechtdoor, vooruit, achteruit of opzij, zo ver als hij wil, tot er een stuk in de weg staat. Is dat een stuk van de ander, dan mag hij het slaan. Daarna komt de loper, die schuin gaat. Pas als een stuk echt zit, komt het volgende.',
          'Leer je kind ook het bord kennen: de lichte en donkere velden, en dat het bord ligt met een licht veld rechtsonder.',
        ],
      },
      {
        kop: 'Kort en vaak',
        tekst: [
          'Vijf tot tien minuten is genoeg voor een kleuter. Liever vaak even dan één keer per week een half uur. Stop als je kind nog zin heeft. Dan wil het de volgende keer weer.',
        ],
      },
      {
        kop: 'Spelletjes in plaats van uitleg',
        tekst: [
          '**Vind het veld.** Jij wijst een veld aan, je kind zet er een stuk op. Daarna andersom.',
          '**Torenjacht.** Zet een toren en een paar pionnen op het bord. De pionnen staan stil. Je kind slaat ze één voor één met de toren. Lukt het in minder zetten?',
          '**Vang de vlag.** Leg een muntje op een veld en laat je kind er met de loper naartoe lopen. Leg het muntje dan wel op een veld met dezelfde kleur als de loper. Een loper blijft altijd op zijn eigen kleur.',
        ],
      },
      {
        kop: 'Samen aan een echt bord',
        tekst: [
          'Een echt bord voelt anders dan een scherm. Pak de stukken samen uit, noem ze bij hun naam en speel de spelletjes van hierboven. Wissel elkaar af: eerst lost je kind het op, daarna jij. Zo leert het alvast dat schaken om de beurt gaat.',
          'Een hele partij komt pas als alle stukken bekend zijn. Daar is geen haast bij: met één of twee stukken valt al genoeg te ontdekken.',
        ],
      },
      {
        kop: 'Wat je beter niet doet',
        tekst: [
          '**Geef niet te veel regels in één keer.** Rokeren en en passant komen pas jaren later.',
          '**Verbeter niet elke fout.** Laat je kind zelf ontdekken dat een toren niet schuin kan. Vraag liever: kan dat?',
          '**Speel niet altijd tegen elkaar.** Bij een kleuter werkt samen een opdracht doen vaak beter dan winnen of verliezen.',
          '**Ga niet door als de aandacht weg is.** Dan is het voor vandaag klaar, en dat is goed.',
        ],
      },
    ],
    voor: 'Voor ouders',
    leeftijd: 3,
    datum: '2026-12-18',
    // Weide, toren en loper: precies wat de app een kleuter geeft. Niet de pion: die
    // heeft de meeste regels en komt in wereld 6 (75e review).
    lessen: ['weide-1', 'weide-2', 'toren-1', 'loper-1'],
    regels: ['schaakbord-opzetten', 'toren', 'loper'],
    minispellen: ['vind-het-veld', 'torenjacht', 'vang-de-vlag'],
  },
  {
    slug: 'schaakspelletjes-groep-3',
    titel: 'Schaakspelletjes voor groep 3',
    omschrijving: 'Schaakspelletjes voor kinderen van 6 en 7, aan een echt bord en in de app. Met een paar stukken leren ze spelenderwijs hoe elk stuk loopt.',
    intro: 'Kinderen in groep 3 kunnen al heel wat regels onthouden. Toch is een hele partij schaken nog veel. Met spelletjes met maar één of twee soorten stukken leren ze één regel tegelijk, en hebben ze snel succes. Dat werkt thuis en in de klas.',
    secties: [
      {
        kop: 'Waarom spelletjes werken',
        tekst: [
          'In een spelletje met één of twee soorten stukken gaat het om één ding: hoe loopt de dame, of hoe springt het paard. Een kind doet die beweging tientallen keren, zonder dat het saai wordt.',
          'Het leert ook vooruitdenken: waar sta ik na deze zet? En een spelletje is kort, dus winnen en verliezen wisselen snel af.',
        ],
      },
      {
        kop: 'Spelletjes aan een echt bord',
        tekst: [
          '**Pionnenspel.** Allebei acht pionnen op hun gewone plek, verder niets. Om de beurt een zet, met de gewone pionregels. En passant mag je eerst weglaten. Wie het eerst een pion aan de overkant heeft, wint. Kun je niet meer zetten, of zijn al je pionnen geslagen, dan heb je verloren. Zo leert een kind dat een pion rechtdoor loopt en schuin slaat.',
          '**Hongerig paardje.** Zet een paard en een paar pionnen zo neer dat het paard steeds met één sprong een pion kan slaan. De pionnen doen niets. Elke sprong moet raak zijn: lukt het om ze allemaal op te eten?',
          '**Dame tegen pionnen.** Het ene kind heeft een dame op haar eigen plek, het andere de pionnen op hun gewone plek. De pionnen beginnen, en ze mogen de dame ook slaan. Haalt één pion de overkant of wordt de dame geslagen, dan winnen de pionnen. Zijn alle pionnen weg, dan wint de dame. Begin gerust met vier pionnen, en wissel daarna.',
        ],
      },
      {
        kop: 'Spelletjes in Schaakmaatje',
        tekst: [
          'In Schaakmaatje hoort bij elk stuk een eigen spelletje, met zes niveaus. Pip leest de opdracht voor, dus ook een kind dat nog niet goed leest kan meedoen. Dit zijn de spelletjes bij de stukken uit dit artikel.',
        ],
      },
      {
        kop: 'In de klas of op de BSO',
        tekst: [
          'Leg op het digibord één stuk uit met een les van Schaakmaatje. Laat de kinderen daarna in tweetallen het spelletje spelen dat erbij hoort, aan een echt bord of op een tablet. Wissel na elk spelletje van kant.',
          'Op de pagina voor scholen staat een lesbrief met wat er in elke wereld geleerd wordt.',
        ],
      },
    ],
    voor: 'Voor ouders en leerkrachten',
    leeftijd: 6,
    datum: '2026-12-18',
    // In de volgorde van de app: toren, loper, dame, paard, pion.
    lessen: ['toren-1', 'loper-1', 'dame-1', 'paard-1', 'pion-1'],
    regels: ['toren', 'loper', 'dame', 'paard', 'pion'],
    minispellen: ['torenjacht', 'vang-de-vlag', 'dame-doolhof', 'hongerig-paardje', 'pionnenspel'],
    verder: ['/scholen/lesbrief/'],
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
