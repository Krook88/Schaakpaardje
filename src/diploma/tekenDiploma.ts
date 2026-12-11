/**
 * Tekent een wereld-diploma als PNG, helemaal op het apparaat (fase 2, december 2026).
 *
 * Geen bibliotheek en geen server: een canvas van A4-verhouding (1240 × 1754, A4 op
 * 150 dpi), de eigen tekeningen van Pip en het wereldwapen, en het lettertype van de
 * pagina. Er gaat niets naar internet; de afbeelding bestaat alleen in de browser tot
 * de ouder hem bewaart of deelt.
 */

export const BREED = 1240
export const HOOG = 1754

export type DiplomaInhoud = {
  wereldNaam: string
  kunnen: string
  naam: string
  datum: string
  wapen: string
  pip: string
}

function laad(src: string): Promise<HTMLImageElement | null> {
  return new Promise((klaar) => {
    const img = new Image()
    img.onload = () => klaar(img)
    // Een plaatje dat niet laadt, mag het diploma niet tegenhouden.
    img.onerror = () => klaar(null)
    img.src = src
  })
}

/** Zet een tekst gecentreerd neer, en maakt hem kleiner tot hij binnen `max` past. */
function tekst(ctx: CanvasRenderingContext2D, t: string, y: number, px: number, gewicht: number, kleur: string, font: string, max = 1000) {
  let maat = px
  do {
    ctx.font = `${gewicht} ${maat}px ${font}`
    maat -= 4
  } while (ctx.measureText(t).width > max && maat > 20)
  ctx.fillStyle = kleur
  ctx.fillText(t, BREED / 2, y)
}

/** Het adres onderaan, op het plaatje en op de print. */
export const ADRES = 'schaakmaatje.nl'

/**
 * Een plaatje tekenen dat mag mislukken: een SVG zonder eigen maat kan in sommige
 * browsers weigeren, en dan moet de rest van het diploma er gewoon staan (74e review).
 */
function teken(ctx: CanvasRenderingContext2D, img: HTMLImageElement | null, x: number, y: number, maat: number) {
  if (!img) return
  try {
    ctx.drawImage(img, x, y, maat, maat)
  } catch {
    // Dan zonder dit plaatje.
  }
}

export async function tekenDiploma(inhoud: DiplomaInhoud): Promise<Blob | null> {
  const canvas = document.createElement('canvas')
  canvas.width = BREED
  canvas.height = HOOG
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  const font = getComputedStyle(document.body).fontFamily || 'sans-serif'
  // fonts.ready wacht alleen op wat de pagina al gebruikt; gewicht 800 staat misschien
  // nog nergens, en dan kwam de naam in het reservelettertype (74e review).
  try {
    await Promise.all([700, 800].map((g) => document.fonts?.load(`${g} 100px ${font}`)))
  } catch {
    // Dan maar met wat er is.
  }
  await document.fonts?.ready
  const [wapen, pip] = await Promise.all([laad(inhoud.wapen), laad(inhoud.pip)])

  // Papier en een dubbele rand in het groen van de kaart.
  ctx.fillStyle = '#fffdf8'
  ctx.fillRect(0, 0, BREED, HOOG)
  ctx.strokeStyle = '#4e7a54'
  ctx.lineWidth = 14
  ctx.strokeRect(50, 50, BREED - 100, HOOG - 100)
  ctx.lineWidth = 4
  ctx.strokeRect(82, 82, BREED - 164, HOOG - 164)

  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  // Alles iets hoger dan eerst: onderaan zat Pip krap tegen de rand, en daar staat nu
  // ook het adres (74e review). Alleen het kale adres: niets per kind.
  tekst(ctx, 'S C H A A K M A A T J E', 190, 34, 700, '#6b6357', font)
  teken(ctx, wapen, (BREED - 360) / 2, 240, 360)
  tekst(ctx, 'Diploma', 730, 64, 700, '#22201b', font)
  tekst(ctx, inhoud.wereldNaam, 830, 96, 800, '#22201b', font)
  tekst(ctx, 'is uitgereikt aan', 950, 44, 400, '#6b6357', font)
  tekst(ctx, inhoud.naam, 1080, 110, 800, '#22201b', font, 900)
  ctx.fillStyle = '#ded3bf'
  ctx.fillRect(220, 1120, BREED - 440, 5)
  tekst(ctx, `Kan nu: ${inhoud.kunnen}`, 1220, 44, 600, '#22201b', font)
  if (inhoud.datum) tekst(ctx, inhoud.datum, 1300, 36, 400, '#6b6357', font)
  teken(ctx, pip, (BREED - 180) / 2, 1350, 180)
  tekst(ctx, 'Pip het schaakpaardje', 1580, 40, 700, '#22201b', font)
  tekst(ctx, ADRES, 1636, 30, 400, '#6b6357', font)

  return new Promise((klaar) => {
    try {
      canvas.toBlob((b) => klaar(b), 'image/png')
    } catch {
      klaar(null)
    }
  })
}

/** Een bestandsnaam zonder rare tekens: schaakmaatje-diploma-torenburcht.png. */
export function bestandsnaam(wereldNaam: string): string {
  const slug = wereldNaam
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  return `schaakmaatje-diploma-${slug}.png`
}
