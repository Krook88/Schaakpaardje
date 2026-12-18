/**
 * Ervaringen van ouders, leerkrachten of scholen, voor de startpagina.
 *
 * Alleen echte citaten, met toestemming van wie het zei. Zolang deze lijst leeg is,
 * toont de startpagina het blok niet: liever niets dan iets verzonnens.
 *
 * Geen achternaam van een kind en geen foto. Een voornaam en een rol van de ouder of
 * leerkracht is genoeg ("Sanne, moeder van een kleuter"). Vul `wie` dus nooit met de naam
 * van een kind.
 *
 * Voorbeeld van de vorm (niet invullen met verzonnen tekst):
 *
 *   { tekst: '[PLACEHOLDER: citaat van een ouder]', wie: '[PLACEHOLDER: voornaam en rol]' },
 *   { tekst: '[PLACEHOLDER: citaat van een ouder]', wie: '[PLACEHOLDER: voornaam en rol]' },
 *   { tekst: '[PLACEHOLDER: citaat van een school of BSO]', wie: '[PLACEHOLDER: naam en plaats van de school]' },
 */
export type Ervaring = { tekst: string; wie: string }

export const ERVARINGEN: Ervaring[] = []

/** Een ervaring met een placeholder, TODO of blokhaken telt niet mee: die mag nooit live. */
export function echteErvaringen(lijst: Ervaring[] = ERVARINGEN): Ervaring[] {
  return lijst.filter((e) => e.tekst.trim() && e.wie.trim() && !/PLACEHOLDER|TODO|\[|\]/i.test(e.tekst + e.wie))
}
