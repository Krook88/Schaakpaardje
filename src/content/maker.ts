/**
 * Het verhaal van de maker, voor /over-schaakmaatje/. Kaj vult dit zelf in.
 *
 * Zolang `kort` of `verhaal` leeg is, staat de pagina op noindex, niet in de voet en
 * niet in de sitemap, en toont hij alleen wat al vaststaat. Zo gaat er nooit een half
 * af verhaal live (73e review). Vul je het in, dan verschijnt de pagina vanzelf overal.
 *
 * Wat erin moet:
 *   kort:    [PLACEHOLDER: één of twee zinnen over de maker: wie je bent en wat je met schaken hebt]
 *   verhaal: [PLACEHOLDER: het verhaal achter de app, hoe het begon]
 *            [PLACEHOLDER: wat je kinderen gunt, en waarom je dat met een app probeert]
 *   foto:    [PLACEHOLDER: pad naar een foto in public/, met een alt-tekst. Geen foto van een kind.]
 */
export type Maker = {
  kort: string
  verhaal: string[]
  foto?: { pad: string; alt: string }
}

export const MAKER: Maker = {
  kort: '',
  verhaal: [],
}

/** Is het verhaal er? Een placeholder telt niet. */
export function makerKlaar(m: Maker = MAKER): boolean {
  const alles = [m.kort, ...m.verhaal, m.foto?.alt ?? ''].join(' ')
  return m.kort.trim() !== '' && m.verhaal.some((a) => a.trim() !== '') && !/PLACEHOLDER|TODO|\[|\]/i.test(alles)
}
