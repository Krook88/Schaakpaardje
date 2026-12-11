/**
 * Wat Kaj aanlevert voor /scholen/ en de lesbrief (fase 3). Alles wat uit de app zelf
 * volgt (aantal werelden, lessen, wat een kind daarna kan) staat hier niet: dat rekent
 * de pagina uit de content uit. Hier alleen wat niemand anders dan Kaj kan weten.
 *
 * Een veld dat nog een placeholder is, verschijnt niet op de site (zie invullen.ts).
 */
export const SCHOLEN = {
  /** Hoe lang een les of blok in de klas duurt. */
  lesduur: '[PLACEHOLDER: hoe lang een schaakmoment in de klas of op de BSO duurt, uit eigen ervaring of van een leerkracht]',
  /** Of en hoe het aansluit op de kerndoelen. Alleen wat nagegaan is. */
  kerndoelen: '[PLACEHOLDER: of en hoe Schaakmaatje aansluit op de kerndoelen, alleen als dat nagegaan is]',
  /** Een ervaring van een school of BSO, met toestemming. */
  ervaring: {
    tekst: '[PLACEHOLDER: een ervaring van een school of BSO, letterlijk en met toestemming]',
    wie: '[PLACEHOLDER: wie het zei, bijvoorbeeld "leerkracht groep 3, Utrecht"]',
  },
  /** Wie scholen kunnen benaderen. Het algemene adres staat er altijd. */
  contactpersoon: '[PLACEHOLDER: naam van wie scholen te woord staat, of leeg laten voor alleen info@schaakmaatje.nl]',
  /** Tips voor de klas, voor de lesbrief. */
  klastips: [
    '[PLACEHOLDER: tip voor de klas, bijvoorbeeld hoe je groepjes maakt]',
    '[PLACEHOLDER: tip voor de klas, bijvoorbeeld hoe je een les afsluit]',
    '[PLACEHOLDER: tip voor de klas, bijvoorbeeld wat je doet als een kind klaar is]',
  ],
}
