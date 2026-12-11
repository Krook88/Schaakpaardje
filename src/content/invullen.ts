/**
 * Tekst die Kaj nog moet aanleveren (fase 3, december 2026).
 *
 * Een placeholder mag nooit live (`npm run build` weigert hem). Maar een hele pagina
 * tegenhouden omdat één alinea nog leeg is, zou ook de rest van de site tegenhouden.
 * Daarom: een stuk tekst dat nog een placeholder is, verschijnt in een gewone build
 * niet, en in de conceptbuild (`SCHAAKMAATJE_CONCEPT=1`, die `npm run check` gebruikt)
 * wel, zodat te zien is waar het komt. Hetzelfde idee als `makerKlaar()`.
 */

/** Bouwen we een concept? Dan mogen placeholders zichtbaar zijn (alleen een waarschuwing). */
export function concept(): boolean {
  return process.env.SCHAAKMAATJE_CONCEPT === '1'
}

/** Is deze tekst echt ingevuld? Leeg, een placeholder of een TODO telt niet. */
export function ingevuld(...teksten: string[]): boolean {
  return teksten.length > 0 && teksten.every((t) => t.trim() !== '' && !/PLACEHOLDER|TODO|\[|\]/.test(t))
}

/** Tonen we deze tekst? Ingevuld altijd; een placeholder alleen in de conceptbuild. */
export function tonen(...teksten: string[]): boolean {
  return ingevuld(...teksten) || (concept() && teksten.some((t) => t.trim() !== ''))
}
