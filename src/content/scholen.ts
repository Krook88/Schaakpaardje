/**
 * Wat Kaj aanlevert voor /scholen/ en de lesbrief (fase 3). Alles wat uit de app zelf
 * volgt (aantal werelden, lessen, wat een kind daarna kan) staat hier niet: dat rekent
 * de pagina uit de content uit. Hier alleen wat niemand anders dan Kaj kan weten.
 *
 * Een veld dat nog een placeholder is, verschijnt niet op de site (zie invullen.ts).
 */
export const SCHOLEN = {
  /** Hoe lang een les of blok in de klas duurt. */
  // Opgesteld op verzoek van Kaj (december 2026): advies, geen gemeten ervaring.
  lesduur: 'Houd een schaakmoment kort: één les per keer, en stop terwijl het nog leuk is. Voor kleuters is tien minuten genoeg. Vanaf groep 3 kan het langer: eerst een les, daarna het spelletje dat erbij hoort.',
  /** Of en hoe het aansluit op de kerndoelen. Alleen wat nagegaan is. */
  // Bewust geen bewering over een kerndoel: die worden vernieuwd (SLO, 2024-2025) en de
  // aansluiting is niet nagegaan. Wel wat een kind aantoonbaar doet in de app.
  kerndoelen: 'Schaken is geen eigen kerndoel, en Schaakmaatje is niet op de kerndoelen afgestemd. Wel oefenen kinderen ermee wat in de klas vaak terugkomt: een plek op een bord vinden, vooruitdenken, om de beurt spelen en tegen hun verlies kunnen.',
  /** Een ervaring van een school of BSO, met toestemming. */
  ervaring: {
    tekst: '[PLACEHOLDER: een ervaring van een school of BSO, letterlijk en met toestemming]',
    wie: '[PLACEHOLDER: wie het zei, bijvoorbeeld "leerkracht groep 3, Utrecht"]',
  },
  /** Wie scholen kunnen benaderen. Het algemene adres staat er altijd. */
  // Kaj zelf (december 2026).
  contactpersoon: 'Je mailt met Kaj, die Schaakmaatje maakt.',
  /** Tips voor de klas, voor de lesbrief. */
  klastips: [
    // Opgesteld op verzoek van Kaj (december 2026).
    'Werk in tweetallen: één kind tikt, het andere kijkt mee en zegt of het klopt. Na elke opgave wisselen ze.',
    'Sluit af aan een echt bord: laat het stuk van vandaag zien en vraag een kind om een zet voor te doen.',
    'Is een kind klaar? Dan speelt het het spelletje bij de wereld, of helpt het een ander tweetal zonder voor te zeggen.',
  ],
}
