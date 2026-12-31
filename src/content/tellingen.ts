/**
 * Wat elke anonieme telling betekent, in gewone woorden, voor de privacypagina.
 *
 * Eén regel per telling uit de vaste lijst in `public/teller/opslag.php` (TELLINGEN).
 * `tests/vertrouwen.test.ts` controleert dat ze gelijk lopen: komt er een telling bij
 * zonder uitleg hier, dan faalt de test. Zo kan de privacypagina niet stil verouderen
 * (73e review: de lijst leek volledig, maar miste er zes).
 */
export const TELLING_UITLEG: Record<string, string> = {
  pageview: 'Welk scherm er opengaat, zoals /les/toren-1/. Bij het eerste scherm ook de naam van de site waar je vandaan kwam, zoals google.com.',
  Bezoek: 'Dat er een bezoek begint, en op hoeveel dagen er op dit apparaat al geoefend is, in grove klassen.',
  'Les begonnen': 'Welke les begint. Of het een les is die halverwege was gebleven. Of er op dit apparaat al eerder geoefend is. En of de les het eerste scherm van het bezoek was.',
  'Eerste opgave': 'Welke les bij de eerste opgave aankomt.',
  'Opgave lastig': 'Bij welke les en welke opgave een kind vaak misklikte of een hint nodig had.',
  'Les gestopt': 'Welke les werd weggelegd, en in welk deel van de les.',
  'Les af': 'Welke les af is, en met hoeveel sterren.',
  Uitleg: 'Of Pips uitleg in een les werd uitgeluisterd of weggetikt, bij welke zin dat was, en of het geluid aan stond.',
  'Minispel rondje': 'Welk minispel, en het hoeveelste rondje.',
  Partij: 'Tegen wie er gespeeld werd (een maatje, samen, live of op afstand) en de uitslag.',
  Terugblik: 'Of er na een partij op "Wat zag Pip?" getikt werd, en wat voor terugblik dat was.',
  Speelduur: 'Hoe lang er gespeeld werd, in grove klassen.',
  'Profiel gemaakt': 'Dat er een kind bij kwam, en hoeveel lessen er toen al af waren, in klassen. Niet de naam of leeftijd.',
  Stem: 'Of Pip klonk met de ingesproken stem of met de stem van het apparaat, en of de vrouwen- of de mannenstem gekozen is.',
  Geluid: 'Of het geluid aan- of uitgezet werd, en of het kind of de ouder dat deed.',
  Gedeeld: 'Of er een diploma of afgeronde wereld gedeeld, gekopieerd of als afbeelding bewaard werd.',
  Toestel: 'Of er op een telefoon, tablet of computer gespeeld wordt, met welk systeem (zoals Android of Windows), en of Schaakmaatje als app of in de browser open is. Bij het begin van een bezoek, bij de eerste opgave van een les en als een les af is. Niet welk merk of model, en niet bij welke les. Hiervan bewaart de teller alleen totalen per dag.',
  'Held naar les': 'Of iemand vanaf het springende paard op de startpagina naar de eerste les ging.',
  'Regel naar les': 'Of iemand van een pagina met schaakregels naar een les ging, met welke knop, en of het apparaat nieuw was.',
}
