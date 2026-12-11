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

export async function tekenDiploma(inhoud: DiplomaInhoud): Promise<Blob | null> {
  const canvas = document.createElement('canvas')
  canvas.width = BREED
  canvas.height = HOOG
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  await document.fonts?.ready
  const font = getComputedStyle(document.body).fontFamily || 'sans-serif'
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
  tekst(ctx, 'S C H A A K M A A T J E', 230, 34, 700, '#6b6357', font)
  if (wapen) ctx.drawImage(wapen, (BREED - 360) / 2, 290, 360, 360)
  tekst(ctx, 'Diploma', 780, 64, 700, '#22201b', font)
  tekst(ctx, inhoud.wereldNaam, 880, 96, 800, '#22201b', font)
  tekst(ctx, 'is uitgereikt aan', 1000, 44, 400, '#6b6357', font)
  tekst(ctx, inhoud.naam, 1130, 110, 800, '#22201b', font, 900)
  ctx.fillStyle = '#ded3bf'
  ctx.fillRect(220, 1170, BREED - 440, 5)
  tekst(ctx, `Geleerd: ${inhoud.kunnen}`, 1270, 44, 600, '#22201b', font)
  if (inhoud.datum) tekst(ctx, inhoud.datum, 1350, 36, 400, '#6b6357', font)
  if (pip) ctx.drawImage(pip, (BREED - 180) / 2, 1420, 180, 180)
  tekst(ctx, 'Pip het schaakpaardje', 1650, 40, 700, '#22201b', font)

  return new Promise((klaar) => canvas.toBlob((b) => klaar(b), 'image/png'))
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
