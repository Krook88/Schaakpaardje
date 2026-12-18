/**
 * De lesbrief als pdf in public/ (fase 3, december 2026).
 *
 *   npm run build
 *   npm run lesbrief:pdf
 *   npm run build        # zodat de pdf en de downloadknop op /scholen/ meegaan
 *
 * Geen bibliotheek erbij: dezelfde Chromium die de doorloop gebruikt, print de pagina
 * /scholen/lesbrief/ op A4. Eén bron, dus de pdf zegt altijd hetzelfde als de pagina.
 *
 * Staat er nog een placeholder in de lesbrief (bijvoorbeeld omdat er met
 * SCHAAKMAATJE_CONCEPT=1 gebouwd is), dan maakt dit script geen pdf: die zou anders
 * buiten de controle van `npm run build` om alsnog live gaan.
 *
 * Naast de pdf komt een vingerafdruk van de lesbrief (.lesbrief-pdf-vingerafdruk). De
 * build vergelijkt die met de lesbrief zoals hij dan gebouwd wordt, en weigert een pdf
 * die niet meer klopt (75e review). De pdf en de vingerafdruk staan niet in git: ze
 * bestaan alleen op de machine die de release maakt. Zonder pdf toont /scholen/ geen
 * pdf-knop; de lesbrief zelf staat er altijd.
 */
import { chromium } from 'playwright'
import { createServer } from 'node:http'
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { extname, join, resolve, sep } from 'node:path'
import { LESBRIEF_AFDRUK, lesbriefVingerafdruk } from './hosting-klaar.ts'

const UIT = resolve(import.meta.dirname, '..', 'out')
const DOEL = join(import.meta.dirname, '..', 'public', 'lesbrief.pdf')
const CHROMIUM = process.env.CHROMIUM_PAD ?? '/opt/pw-browsers/chromium'
const SOORT = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json', '.txt': 'text/plain' }

if (!existsSync(join(UIT, 'scholen', 'lesbrief', 'index.html'))) {
  console.error('Geen out/scholen/lesbrief/. Draai eerst npm run build.')
  process.exit(1)
}

// Een kleine server voor out/, zodat de pagina met lettertypen en stijl laadt.
const server = createServer((req, res) => {
  let pad
  try {
    pad = decodeURIComponent(req.url.split('?')[0])
  } catch {
    // Een kapotte URL (bijvoorbeeld %E0%A4%A) mag het script niet laten vallen.
    res.writeHead(400)
    return res.end()
  }
  let bestand = resolve(UIT, '.' + pad)
  // Nooit buiten out/, wat er ook in de URL staat.
  if (bestand !== UIT && !bestand.startsWith(UIT + sep)) {
    res.writeHead(403)
    return res.end()
  }
  if (existsSync(bestand) && statSync(bestand).isDirectory()) bestand = join(bestand, 'index.html')
  if (!existsSync(bestand)) {
    res.writeHead(404)
    return res.end()
  }
  res.writeHead(200, { 'content-type': SOORT[extname(bestand)] ?? 'application/octet-stream' })
  res.end(readFileSync(bestand))
})
await new Promise((klaar) => server.listen(0, '127.0.0.1', klaar))
const { port } = server.address()

const browser = await chromium.launch(existsSync(CHROMIUM) ? { executablePath: CHROMIUM } : {})
try {
  const p = await browser.newPage()
  await p.goto(`http://127.0.0.1:${port}/scholen/lesbrief/`, { waitUntil: 'networkidle' })
  const tekst = await p.locator('main').innerText()
  if (/PLACEHOLDER|TODO/.test(tekst)) {
    console.error('De lesbrief heeft nog een placeholder. Geen pdf gemaakt. Bouw zonder SCHAAKMAATJE_CONCEPT, of vul src/content/scholen.ts in.')
    process.exitCode = 1
  } else {
    await p.emulateMedia({ media: 'print' })
    const pdf = await p.pdf({ format: 'A4', printBackground: true, preferCSSPageSize: true })
    writeFileSync(DOEL, pdf)
    writeFileSync(LESBRIEF_AFDRUK, lesbriefVingerafdruk(readFileSync(join(UIT, 'scholen', 'lesbrief', 'index.html'), 'utf8')) + '\n')
    const paginas = (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) ?? []).length
    console.log(`Lesbrief: public/lesbrief.pdf, ${paginas} pagina's A4, ${Math.round(pdf.length / 1024)} kB. Bouw opnieuw om hem mee te nemen.`)
  }
} finally {
  await browser.close()
  server.close()
}
