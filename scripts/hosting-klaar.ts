/**
 * Blokhaken uit de gebouwde bestandsnamen halen.
 *
 * Next.js noemt de map van een dynamische route naar het routepatroon zelf, dus de
 * uitvoer bevat mappen als `_next/static/chunks/app/les/[lesId]`. De browser vraagt die
 * op als `%5BlesId%5D`, en dáár struikelt gewone gedeelde hosting over: Apache met
 * mod_security weigert zulke URL's, en menig SFTP-programma weigert de map überhaupt te
 * uploaden. Het resultaat op schaakmaatje.nl was een wit scherm met ChunkLoadError.
 *
 * Vercel heeft er geen last van; onze eigen hosting wel. Dus hernoemen we na het bouwen
 * `[lesId]` naar `lesId` en schrijven we de verwijzingen in de HTML bij.
 *
 * Let op wat we NIET aanraken: `_ssgManifest.js` bevat `/les/[lesId]` als routepatroon,
 * niet als bestandspad. Dat heeft de router nodig om te weten welke routes dynamisch
 * zijn. Daarom vervangen we alleen de URL-gecodeerde vorm (%5B…%5D), want dat is per
 * definitie een pad dat is opgevraagd, nooit een patroon.
 */
import { readdirSync, renameSync, readFileSync, writeFileSync, existsSync, statSync, rmSync } from 'node:fs'
import { join, type PlatformPath } from 'node:path'
import * as pad_ from 'node:path'
import { createHash } from 'node:crypto'
import { WERELDEN } from '../src/content'
import { ARTIKELEN, nogNietKlaar } from '../src/content/artikelen'

const UIT = join(process.cwd(), 'out')
const TEKSTBESTANDEN = /\.(html|txt|json|webmanifest)$/

/** Alle bestanden onder een map, plat. */
function alleBestanden(map: string): string[] {
  const uit: string[] = []
  for (const naam of readdirSync(map)) {
    const pad = join(map, naam)
    if (statSync(pad).isDirectory()) uit.push(...alleBestanden(pad))
    else uit.push(pad)
  }
  return uit
}

/** Mappen met blokhaken in hun naam, diepste eerst zodat hernoemen geen pad breekt. */
function mappenMetBlokhaken(map: string): string[] {
  const uit: string[] = []
  for (const naam of readdirSync(map)) {
    const pad = join(map, naam)
    if (!statSync(pad).isDirectory()) continue
    uit.push(...mappenMetBlokhaken(pad))
    if (/^\[.+\]$/.test(naam)) uit.push(pad)
  }
  return uit
}

/**
 * Waar moet `.../[lesId]` heen, en hoe heet hij dan?
 *
 * Dit was een regel of drie binnen main(), en die rekende met `lastIndexOf('/')`. Op
 * Linux klopt dat; op Windows niet, want daar levert join() backslashes op. Dan geeft
 * lastIndexOf('/') een −1, hakt slice(0, −1) het laatste teken van het pad af, en komt
 * er een doel uit als `out\_next\...\diploma\[soort\:\Users\kajro\...`. Het
 * bouwen viel om met een ENOENT, en alleen bij degene die op Windows werkt.
 *
 * Vandaar nu dirname en basename, die weten zelf welk scheidingsteken hun systeem
 * gebruikt. En vandaar dat `p` meegegeven kan worden: zo kan de test de Windows-variant
 * echt naspelen, op een machine die geen Windows is.
 */
export function zonderBlokhaken(pad: string, p: PlatformPath = pad_) {
  const naam = p.basename(pad)
  const schoon = naam.slice(1, -1)
  return { naam, schoon, doel: p.join(p.dirname(pad), schoon) }
}

function main() {
  if (!existsSync(UIT)) {
    console.error('Geen out/ gevonden. Draai eerst next build.')
    process.exit(1)
  }

  const hernoemd: string[] = []
  for (const pad of mappenMetBlokhaken(UIT)) {
    const { naam, schoon, doel } = zonderBlokhaken(pad)
    if (existsSync(doel)) {
      console.error(`Kan ${naam} niet hernoemen: ${schoon} bestaat al.`)
      process.exit(1)
    }
    renameSync(pad, doel)
    hernoemd.push(schoon)
  }

  let aangepast = 0
  if (hernoemd.length) {
    for (const bestand of alleBestanden(UIT)) {
      if (!TEKSTBESTANDEN.test(bestand)) continue
      const oud = readFileSync(bestand, 'utf8')
      let nieuw = oud
      for (const naam of hernoemd) nieuw = nieuw.replaceAll(`%5B${naam}%5D`, naam)
      if (nieuw !== oud) {
        writeFileSync(bestand, nieuw)
        aangepast++
      }
    }
  }

  // Narekenen in plaats van hopen: blijft er ergens een blokhaak staan, dan is de
  // reparatie half gelukt en krijgt een kind straks alsnog een wit scherm.
  const restMappen = mappenMetBlokhaken(UIT)
  const restVerwijzingen = alleBestanden(UIT).filter(
    (b) => TEKSTBESTANDEN.test(b) && /%5B[^%]+%5D/.test(readFileSync(b, 'utf8')),
  )
  if (restMappen.length || restVerwijzingen.length) {
    console.error('Er staan nog blokhaken in de uitvoer:')
    restMappen.forEach((m) => console.error(`  map: ${m}`))
    restVerwijzingen.slice(0, 5).forEach((b) => console.error(`  verwijzing in: ${b}`))
    process.exit(1)
  }

  console.log(
    hernoemd.length
      ? `Hosting-klaar: ${hernoemd.length} mappen hernoemd (${hernoemd.join(', ')}), ${aangepast} bestanden bijgewerkt.`
      : 'Hosting-klaar: geen blokhaken gevonden.',
  )

  laatOpnamesMetRust()
  lessenVoorDeTeller()
  stempelDeCacheversie()
  vooraadOffline()
  controleerDeelplaatjes()
  controleerSitemap()
  controleerHoofdkoppen()
  controleerGegevens()
  meldOnafArtikelen()
  controleerLesbriefPdf()
  controleerPlaceholders()
}

/**
 * Staat er nog een [PLACEHOLDER: ...] in de gebouwde site? Dan mag hij niet live
 * (73e review: /privacy/ en /over-schaakmaatje/ toonden ze zichtbaar). De build die je
 * uploadt faalt dan. `npm run check` zet SCHAAKMAATJE_CONCEPT=1: daar is het een
 * waarschuwing, zodat er verder gewerkt kan worden tot Kaj de tekst aanlevert.
 */
export function placeholderPaginas(uit: string): string[] {
  const html = alleBestanden(uit)
    // Hoofdlettergevoelig: het attribuut placeholder="..." van een invoerveld is geen placeholder.
    .filter((b) => b.endsWith('.html') && /PLACEHOLDER/.test(readFileSync(b, 'utf8')))
    .map((b) => b.slice(uit.length).replace(/index\.html$/, ''))
  // Ook de JavaScript en de RSC-bestanden (75e review): zodra een clientcomponent
  // src/content/scholen.ts of artikelen.ts importeert, staat de placeholdertekst in een
  // publieke chunk, ook als de pagina hem niet toont. Hier met haak en dubbele punt: het
  // woord alleen staat in de regex van ingevuld() en makerKlaar(), en dat is geen tekst.
  const overig = alleBestanden(uit)
    .filter((b) => /\.(js|txt)$/.test(b) && readFileSync(b, 'utf8').includes('[PLACEHOLDER:'))
    .map((b) => b.slice(uit.length).replace(/index\.txt$/, ''))
    .filter((p) => !html.includes(p))
  return [...html, ...overig]
}

/**
 * Een artikel dat niet af is, blijft live "komt binnenkort". Is er geen placeholder meer,
 * dan zegt verder niets waarom: de datum in de verkeerde vorm, een te lange
 * omschrijving. Dus hier per artikel wat er nog mist (75e review). Alleen een melding:
 * een onaf artikel mag gewoon, het gaat alleen niet live.
 */
function meldOnafArtikelen() {
  for (const a of ARTIKELEN) {
    const mist = nogNietKlaar(a)
    if (!mist.length) continue
    // Alleen placeholders nog? Dan is het gewoon nog niet geschreven: één regel is genoeg.
    const echt = mist.filter((m) => !/placeholder/.test(m) && m !== 'datum: nog leeg')
    if (!echt.length) {
      console.log(`Hosting-klaar: artikel /artikelen/${a.slug}/ nog niet geschreven, staat op "komt binnenkort".`)
      continue
    }
    console.warn(`\n⚠ Artikel /artikelen/${a.slug}/ gaat nog niet live, want:\n${mist.map((m) => `  - ${m}`).join('\n')}\n`)
  }
}

/**
 * De vingerafdruk van de lesbrief: de tekst van /scholen/lesbrief/ zoals hij gebouwd is.
 * `npm run lesbrief:pdf` schrijft hem naast de pdf; de build vergelijkt. Verandert er een
 * les, een wereld of een tip, dan klopt de pdf niet meer (75e review).
 */
export function lesbriefVingerafdruk(html: string): string {
  const main = html.match(/<main[\s\S]*?<\/main>/)?.[0] ?? ''
  const tekst = main
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z]+;|&#\d+;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  return createHash('sha256').update(tekst).digest('hex').slice(0, 16)
}

export const LESBRIEF_PDF = join(process.cwd(), 'public', 'lesbrief.pdf')
export const LESBRIEF_AFDRUK = join(process.cwd(), '.lesbrief-pdf-vingerafdruk')

function controleerLesbriefPdf() {
  if (!existsSync(LESBRIEF_PDF)) {
    console.log('Hosting-klaar: geen public/lesbrief.pdf, dus /scholen/ toont geen pdf-knop (maak hem met npm run lesbrief:pdf).')
    return
  }
  const pagina = join(UIT, 'scholen', 'lesbrief', 'index.html')
  const nu = existsSync(pagina) ? lesbriefVingerafdruk(readFileSync(pagina, 'utf8')) : ''
  const toen = existsSync(LESBRIEF_AFDRUK) ? readFileSync(LESBRIEF_AFDRUK, 'utf8').trim() : ''
  if (nu && nu === toen) return console.log('Hosting-klaar: lesbrief.pdf hoort bij de huidige lesbrief.')
  const melding =
    'Hosting-klaar: public/lesbrief.pdf hoort niet (meer) bij de lesbrief zoals hij nu gebouwd is. ' +
    'Draai npm run lesbrief:pdf en daarna nog eens npm run build, of haal de pdf weg.'
  if (process.env.SCHAAKMAATJE_CONCEPT === '1') {
    console.warn(`\n⚠ ${melding}\n`)
    return
  }
  console.error(melding)
  process.exit(1)
}

function controleerPlaceholders() {
  const paginas = placeholderPaginas(UIT)
  if (!paginas.length) return console.log('Hosting-klaar: geen placeholders in de gebouwde site.')
  const melding = `Hosting-klaar: ${paginas.length} pagina('s) met een placeholder, nog niet klaar om live te gaan: ${paginas.join(', ')}`
  if (process.env.SCHAAKMAATJE_CONCEPT === '1') {
    console.warn(`\n⚠ ${melding}\n  (alleen een waarschuwing, want SCHAAKMAATJE_CONCEPT=1; npm run build faalt hierop)\n`)
    return
  }
  console.error(melding)
  process.exit(1)
}

/**
 * Elke URL in sitemap.xml moet een echte pagina zijn die zichzelf als canonical noemt en
 * niet op noindex staat. Zo niet, dan zegt de sitemap tegen Google "indexeer dit" en de
 * pagina zelf "niet mij": Google gelooft dan geen van beide. Pas na het hernoemen van
 * de blokhaakmappen, want daarvoor staan de lespagina's nog op de verkeerde plek.
 */
export function sitemapFouten(uit: string): string[] {
  const bestand = join(uit, 'sitemap.xml')
  if (!existsSync(bestand)) return ['geen sitemap.xml']
  const urls = [...readFileSync(bestand, 'utf8').matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1])
  if (!urls.length) return ['sitemap.xml is leeg']
  const fouten: string[] = []
  for (const url of urls) {
    const pagina = join(uit, new URL(url).pathname, 'index.html')
    if (!existsSync(pagina)) {
      fouten.push(`${url}: bestaat niet`)
      continue
    }
    const html = readFileSync(pagina, 'utf8')
    const canonical = canonicalVan(html)
    if (canonical !== url) fouten.push(`${url}: canonical is ${canonical ?? 'leeg'}`)
    if (staatOpNoindex(html)) fouten.push(`${url}: staat op noindex`)
  }
  // En andersom: een pagina die zichzelf als canonical noemt en niet op noindex staat,
  // wil gevonden worden, dus hoort hij in de sitemap. Een nieuwe pagina dieper in de
  // boom (zoals /schaakclub/den-haag/) ontsnapte anders aan tests/sitemap.test.ts.
  const inSitemap = new Set(urls)
  const origin = new URL(urls[0]).origin
  for (const html of alleBestanden(uit).filter((b) => b.endsWith('index.html'))) {
    const tekst = readFileSync(html, 'utf8')
    const canonical = canonicalVan(tekst)
    if (!canonical || staatOpNoindex(tekst)) continue
    const eigen = `${origin}${html.slice(uit.length).replace(/index\.html$/, '')}`
    if (canonical === eigen && !inSitemap.has(eigen)) fouten.push(`${eigen}: wil gevonden worden, maar staat niet in de sitemap`)
  }
  // En wat de bezoeker ziet: de pagina /sitemap/ moet elke pagina uit sitemap.xml linken.
  const leesbaar = join(uit, 'sitemap', 'index.html')
  if (existsSync(leesbaar)) {
    const html = readFileSync(leesbaar, 'utf8')
    for (const url of urls) {
      const pad = new URL(url).pathname
      if (pad !== '/sitemap/' && !html.includes(`href="${pad}"`)) fouten.push(`${url}: ontbreekt op de pagina /sitemap/`)
    }
  }
  return fouten
}

/** De canonical van een pagina, ongeacht de volgorde van de attributen. */
function canonicalVan(html: string): string | undefined {
  const tag = html.match(/<link\b[^>]*\brel="canonical"[^>]*>/)?.[0]
  return tag?.match(/\bhref="([^"]+)"/)?.[1]
}

/** Staat er ergens een robots-meta met noindex, ongeacht de volgorde van de attributen? */
function staatOpNoindex(html: string): boolean {
  return [...html.matchAll(/<meta\b[^>]*\bname="robots"[^>]*>/g)].some((m) => /noindex/.test(m[0]))
}

/**
 * Elke pagina precies één h1, in de HTML zoals Google en een gedeelde link hem zien.
 *
 * De doorloop telt pas na het laden, en dan klopte het. Maar in de geëxporteerde HTML
 * hadden alle 49 lespagina's er twee: de bovenbalk en de tekstversie van de les. En de
 * stal en opfrissen hadden er nul, omdat ze tot het laden een lege pagina tekenden
 * (zevenenzestigste review, codebase 1 en 2).
 */
export function hoofdkopFouten(uit: string): string[] {
  const fouten: string[] = []
  for (const html of alleBestanden(uit).filter((b) => b.endsWith('index.html'))) {
    const n = (readFileSync(html, 'utf8').match(/<h1[\s>]/g) ?? []).length
    if (n !== 1) fouten.push(`${html.slice(uit.length)}: ${n} keer een h1`)
  }
  return fouten
}

function controleerHoofdkoppen() {
  const fouten = hoofdkopFouten(UIT)
  if (fouten.length) {
    console.error('Niet elke pagina heeft precies één hoofdkop:')
    fouten.slice(0, 10).forEach((f) => console.error(`  ${f}`))
    if (fouten.length > 10) console.error(`  … en ${fouten.length - 10} meer`)
    process.exit(1)
  }
  console.log('Hosting-klaar: elke pagina heeft precies één hoofdkop.')
}

/**
 * De gestructureerde gegevens (schema.org) op elke pagina, zoals Google ze leest (fase 3).
 *
 * Een fout hierin ziet niemand: de pagina werkt gewoon, alleen Google slaat het blok
 * over. Daarom rekenen we na wat een validator ook zou zeggen:
 *   - elk blok is geldige JSON met @context https://schema.org;
 *   - elk ding heeft een @type;
 *   - een verwijzing ({ "@id": … }) wijst naar iets wat op dezelfde pagina staat;
 *   - een kruimelpad wijst naar pagina's die echt bestaan, met posities 1, 2, 3;
 *   - een Article heeft een kop, een beschrijving en een datum.
 */
export function gegevensFouten(uit: string, site = 'https://schaakmaatje.nl'): string[] {
  const fouten: string[] = []
  for (const html of alleBestanden(uit).filter((b) => b.endsWith('.html'))) {
    const pagina = html.slice(uit.length).replace(/index\.html$/, '')
    // Ook als type niet het eerste attribuut is (75e review).
    const blokken = [...readFileSync(html, 'utf8').matchAll(/<script\b[^>]*\btype="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1])
    const dingen: Record<string, unknown>[] = []
    for (const blok of blokken) {
      let data: Record<string, unknown>
      try {
        data = JSON.parse(blok)
      } catch {
        fouten.push(`${pagina}: JSON-LD is geen geldige JSON`)
        continue
      }
      if (data['@context'] !== 'https://schema.org') fouten.push(`${pagina}: @context is niet https://schema.org`)
      const graaf = Array.isArray(data['@graph']) ? (data['@graph'] as Record<string, unknown>[]) : [data]
      dingen.push(...graaf)
    }
    const ids = new Set(dingen.map((d) => d['@id']).filter(Boolean))
    const verwijzingen: string[] = []
    const loop = (x: unknown) => {
      if (Array.isArray(x)) return x.forEach(loop)
      if (x && typeof x === 'object') {
        const o = x as Record<string, unknown>
        if (Object.keys(o).length === 1 && typeof o['@id'] === 'string') verwijzingen.push(o['@id'])
        Object.values(o).forEach(loop)
      }
    }
    for (const d of dingen) {
      if (!d['@type']) fouten.push(`${pagina}: een ding zonder @type`)
      Object.entries(d).forEach(([k, v]) => k !== '@id' && loop(v))
      if (d['@type'] === 'BreadcrumbList') {
        const items = (d.itemListElement ?? []) as { position: number; item: string }[]
        items.forEach((it, i) => {
          if (it.position !== i + 1) fouten.push(`${pagina}: kruimel ${i + 1} heeft positie ${it.position}`)
          const doel = it.item?.startsWith(site) ? it.item.slice(site.length) : null
          if (doel === null || !existsSync(join(uit, doel, 'index.html'))) fouten.push(`${pagina}: kruimel naar ${it.item} bestaat niet`)
        })
        // De laatste kruimel is de pagina zelf.
        const laatste = items.at(-1)?.item
        if (laatste && laatste !== `${site}${pagina}`) fouten.push(`${pagina}: laatste kruimel ${laatste} is niet de pagina zelf`)
      }
      if (d['@type'] === 'Article' && !(d.headline && d.description && d.datePublished)) {
        fouten.push(`${pagina}: Article zonder kop, beschrijving of datum`)
      }
    }
    for (const id of verwijzingen) if (!ids.has(id)) fouten.push(`${pagina}: verwijzing naar ${id} die niet op de pagina staat`)
  }
  return fouten
}

function controleerGegevens() {
  const fouten = gegevensFouten(UIT, process.env.NEXT_PUBLIC_SITE_URL ?? 'https://schaakmaatje.nl')
  if (fouten.length) {
    console.error('Fouten in de gestructureerde gegevens (JSON-LD):')
    fouten.slice(0, 10).forEach((f) => console.error(`  ${f}`))
    if (fouten.length > 10) console.error(`  … en ${fouten.length - 10} meer`)
    process.exit(1)
  }
  console.log('Hosting-klaar: gestructureerde gegevens gecontroleerd, verwijzingen en kruimels kloppen.')
}

function controleerSitemap() {
  const fouten = sitemapFouten(UIT)
  if (fouten.length) {
    console.error('De sitemap klopt niet met de pagina\'s:')
    fouten.slice(0, 10).forEach((f) => console.error(`  ${f}`))
    if (fouten.length > 10) console.error(`  … en ${fouten.length - 10} meer`)
    process.exit(1)
  }
  const aantal = readFileSync(join(UIT, 'sitemap.xml'), 'utf8').split('<loc>').length - 1
  console.log(`Hosting-klaar: sitemap gecontroleerd, ${aantal} pagina's bestaan en mogen gevonden worden.`)
}

/**
 * Zet de datum van deze uitrol in de service worker.
 *
 * In `public/sw.js` stond `const CACHE = 'schaakmaatje-...'` met een datum erin en het
 * verzoek eronder om die met de hand bij te werken. Dat is precies één keer goed
 * gegaan: de versie die op schaakmaatje.nl staat is van 5 september, terwijl er sinds
 * die dag drie keer een nieuwe zip overheen is gegaan.
 *
 * Zolang die naam gelijk blijft, ruimt het activate-blok van de service worker niets
 * op en blijven alle oude `_next/static`-brokken van elke vorige uitrol op de tablet
 * van het kind staan. De app zelf raakt niet achterop — pagina's worden netwerk-eerst
 * opgehaald en de brokken hebben een hash in hun naam — maar het is rommel die nooit
 * meer weggaat, en op een schooltablet met weinig ruimte telt dat.
 *
 * Een taak die de mens bij elke uitrol moet onthouden, is een taak die vergeten wordt.
 * Dus doet het bouwscript het nu.
 */
/**
 * De versienaam van een build: de datum plus het tijdstip. Twee zips op dezelfde dag zijn
 * eerder regel dan uitzondering geweest, en dan moet de naam alsnog verschillen.
 *
 * Let op: de teller leest deze naam uit sw.js om op het dashboard een streepje te zetten
 * bij elke nieuwe versie (`huidigeVersie()` in public/teller/opslag.php). Verander je de
 * vorm, verander hem daar ook; tests/vindbaarheid.test.ts houdt ze gelijk.
 */
export function cacheNaam(d = new Date()): string {
  return `schaakmaatje-${d.toISOString().slice(0, 16).replace('T', '-').replace(':', '')}`
}

/** De regel in sw.js die de build stempelt. */
export const CACHE_REGEL = /const CACHE = '[^']*'/

function stempelDeCacheversie() {
  const pad = join(UIT, 'sw.js')
  if (!existsSync(pad)) return
  const inhoud = readFileSync(pad, 'utf8')
  const nu = cacheNaam().slice('schaakmaatje-'.length)
  const uit = inhoud.replace(CACHE_REGEL, `const CACHE = 'schaakmaatje-${nu}'`)
  if (uit === inhoud) {
    console.error('Hosting-klaar: geen CACHE-regel gevonden in sw.js. Is hij hernoemd?')
    process.exit(1)
  }
  writeFileSync(pad, uit)
  console.log(`Hosting-klaar: service worker gestempeld als schaakmaatje-${nu}.`)
}

/**
 * Haal lege audiomappen uit de uitvoer, zodat ze de opnames op de server niet slopen.
 *
 * De mp3's staan met opzet niet in git — ze horen bij de release, niet bij de broncode.
 * Maar `public/audio/manifest.json` staat er wél in, als leeg `{}`, en die kwam dus in
 * elke zip terecht. Wie de zip over zijn webmap uitpakte, overschreef daarmee het
 * manifest van de opnames die er al stonden: de app dacht vanaf dat moment dat er niets
 * ingesproken was en viel terug op de stem van het apparaat. Twee minuten uploaden om
 * negenduizend credits aan opnames onbruikbaar te maken.
 *
 * Is er niets ingesproken, dan hoort er ook niets in de zip te zitten. Ontbreekt het
 * manifest, dan valt de app netjes terug op de apparaatstem — precies wat hij zonder
 * opnames toch al doet. Staan er wél opnames, dan blijft alles staan en gaat het
 * gewoon mee.
 */
function laatOpnamesMetRust() {
  // Elke stem apart, de diepste eerst: audio/berend/ vóór audio/ (78e review). Een lege
  // map van Berend zou anders in de zip het echte manifest op de server overschrijven,
  // en een lege audio/ nam Berend mee de prullenbak in.
  const audio = join(UIT, 'audio')
  const stemmen = existsSync(audio)
    ? readdirSync(audio, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => `audio/${d.name}`)
    : []
  for (const map of [...stemmen, 'audio', 'sfx']) {
    const pad = join(UIT, map)
    const manifest = join(pad, 'manifest.json')
    if (!existsSync(manifest)) continue
    let leeg = false
    try {
      leeg = Object.keys(JSON.parse(readFileSync(manifest, 'utf8'))).length === 0
    } catch {
      leeg = true
    }
    if (!leeg) {
      console.log(`Hosting-klaar: ${map}/ bevat opnames en gaat mee.`)
      continue
    }
    const submappen = readdirSync(pad, { withFileTypes: true }).filter((d) => d.isDirectory())
    if (submappen.length) {
      // Er staat nog een andere stem in: alleen het lege manifest van deze map weg.
      rmSync(manifest, { force: true })
    } else {
      rmSync(pad, { recursive: true, force: true })
    }
    console.log(
      `Hosting-klaar: ${map}/ was leeg en is uit de uitvoer gehaald, zodat het ` +
        `de opnames op de server niet overschrijft.`,
    )
  }
}

/**
 * De lessen in de volgorde van de app, voor het dashboard van de teller (teller/
 * dashboard.php). Zonder dit staan daar alleen id's als "toren-1", in willekeurige volgorde.
 */
function lessenVoorDeTeller() {
  const map = join(UIT, 'teller')
  if (!existsSync(map)) return
  // nr en leeftijd: zodat het dashboard weet dat afhaken in de uitleg vanaf wereld 9
  // (schaak, mat, rokade) normaal is, en voor welke leeftijd een les bedoeld is.
  const lessen = WERELDEN.flatMap((w, nr) =>
    w.lessen.map((l) => ({ id: l.id, titel: l.titel, wereld: w.naam, nr, leeftijd: w.minLeeftijd })),
  )
  writeFileSync(join(map, 'lessen.json'), JSON.stringify(lessen))
  console.log(`Hosting-klaar: ${lessen.length} lessen klaargezet voor het dashboard van de teller.`)
}

// Alleen draaien als het script zelf gestart wordt, niet als de test hem importeert.
if (process.argv[1]?.includes('hosting-klaar')) main()

/**
 * Wereld 0 tot en met 2 offline, al bij het eerste bezoek.
 *
 * De service worker bewaarde alleen wat het kind al gezien had. Hier zoeken we per
 * pagina (startpagina, kaart, elke les van wereld 0–2 en hun minispellen) de HTML, het
 * RSC-bestand voor navigeren binnen de app, en alle _next/static-bestanden en lettertypen
 * die erin genoemd worden, en zetten die lijst in out/sw.js. Afgeleid uit de uitvoer
 * zelf, dus een nieuwe les of een ander brokje komt vanzelf mee.
 */
function vooraadOffline() {
  const sw = join(UIT, 'sw.js')
  if (!existsSync(sw)) return
  const werelden = WERELDEN.filter((w) => w.nummer <= 2)
  const paginas = [
    '',
    'kaart/',
    ...werelden.flatMap((w) => w.lessen.map((l) => `les/${l.id}/`)),
    ...werelden.flatMap((w) => (w.minispel ? [`spel/${w.minispel}/`] : [])),
    // Het diploma op het feestscherm hoort bij de wereld: offline stond daar de
    // offlinepagina (74e review).
    ...werelden.map((w) => `diploma/wereld-${w.id}/`),
  ]
  const basis = (process.env.NEXT_PUBLIC_BASE_PATH ?? '').replace(/^\/|\/$/g, '')
  const relatief = (url: string) => {
    let u = url.replace(/^\//, '')
    if (basis && u.startsWith(basis + '/')) u = u.slice(basis.length + 1)
    return u
  }
  const bestanden = new Set<string>()
  const css = new Set<string>()
  for (const pagina of paginas) {
    const html = join(UIT, pagina, 'index.html')
    const txt = join(UIT, pagina, 'index.txt')
    if (!existsSync(html)) {
      console.error(`Hosting-klaar: ${pagina || '/'} ontbreekt voor offline.`)
      process.exit(1)
    }
    bestanden.add(pagina === '' ? './' : `./${pagina}`)
    const inhoud = readFileSync(html, 'utf8') + (existsSync(txt) ? readFileSync(txt, 'utf8') : '')
    if (existsSync(txt)) bestanden.add(`./${pagina}index.txt`)
    for (const m of inhoud.matchAll(/(?:\/[\w.-]+)*\/?_next\/static\/[^"'\s,\\)\]]+/g)) {
      const pad = relatief(m[0])
      bestanden.add(`./${pad.replace(/^.*?_next\//, '_next/')}`)
      if (pad.endsWith('.css')) css.add(pad.replace(/^.*?_next\//, '_next/'))
    }
    // In het RSC-bestand staan brokjes zonder _next ervoor: "static/chunks/…".
    for (const m of inhoud.matchAll(/"(static\/(?:chunks|css|media)\/[^"\\]+)\\?"/g)) bestanden.add(`./_next/${m[1]}`)
  }
  // Lettertypen en plaatjes die alleen vanuit de CSS genoemd worden.
  for (const c of css) {
    const pad = join(UIT, c)
    if (!existsSync(pad)) continue
    for (const m of readFileSync(pad, 'utf8').matchAll(/url\(([^)]+)\)/g)) {
      const u = m[1].replace(/["']/g, '')
      if (u.startsWith('data:')) continue
      bestanden.add(`./${relatief(u.startsWith('/') ? u : '_next/static/css/' + u).replace(/^\.\.\//, '_next/static/')}`)
    }
  }
  // De illustraties: alle Pips en wapens (klein, overal te zien) en de kaartstroken van
  // wereld 0–2. Ze staan in geen HTML of CSS, dus het zoeken hierboven vond ze niet, en
  // offline was Pip een lege cirkel (37e review).
  for (const map of ['pip', 'werelden', 'iconen']) {
    const pad = join(UIT, 'illustraties', map)
    if (existsSync(pad)) for (const f of readdirSync(pad)) bestanden.add(`./illustraties/${map}/${f}`)
  }
  for (const w of werelden) for (const d of ['', '-donker']) bestanden.add(`./illustraties/kaart/kaart-${w.id}${d}.svg`)
  // Alleen wat echt bestaat; een verkeerd pad zou de installatie stil een gat laten.
  const lijst = [...bestanden].filter((b) => b === './' || existsSync(join(UIT, b.replace(/^\.\//, '').replace(/\/$/, '/index.html'))))
  const weg = [...bestanden].filter((b) => !lijst.includes(b))
  // Genoemd maar niet gevonden is een fout in het zoeken, en dan heeft offline een gat.
  if (weg.length) {
    console.error(`Hosting-klaar: offline-voorraad noemt bestanden die niet bestaan: ${weg.slice(0, 5).join(', ')}`)
    process.exit(1)
  }
  // Elke pagina moet minstens HTML en RSC hebben; bij een Next-upgrade kan het zoeken
  // naar brokjes stil niets meer vinden.
  if (![...lijst].some((b) => b.includes('/_next/static/chunks/'))) {
    console.error('Hosting-klaar: geen enkel JS-brokje gevonden voor offline. Is de uitvoer van Next veranderd?')
    process.exit(1)
  }
  const inhoud = readFileSync(sw, 'utf8')
  const uit = inhoud.replace('const VOORAF = []', `const VOORAF = ${JSON.stringify(lijst)}`)
  if (uit === inhoud) {
    console.error('Hosting-klaar: geen VOORAF-regel gevonden in sw.js.')
    process.exit(1)
  }
  writeFileSync(sw, uit)
  const kb = Math.round(
    lijst.reduce((n, b) => {
      const p = join(UIT, b.replace(/^\.\//, '').replace(/\/$/, '/index.html'))
      return n + (b === './' ? statSync(join(UIT, 'index.html')).size : existsSync(p) ? statSync(p).size : 0)
    }, 0) / 1024,
  )
  console.log(`Hosting-klaar: ${paginas.length} pagina's van wereld 0–2 offline, ${lijst.length} bestanden, ${kb} kB${weg.length ? ` (${weg.length} genoemd maar niet gevonden: ${weg.slice(0, 4).join(', ')})` : ''}.`)
}

/**
 * Elk deelplaatje (og:image) moet echt bestaan. Een pagina die naar een plaatje wijst
 * dat er niet is, geeft in WhatsApp een kale link zonder beeld, en dat merk je pas als
 * een ouder hem doorstuurt.
 */
function controleerDeelplaatjes() {
  const fout: string[] = []
  let geteld = 0
  const basis = (process.env.NEXT_PUBLIC_BASE_PATH ?? '').replace(/^\/|\/$/g, '')
  for (const b of alleBestanden(UIT)) {
    if (!b.endsWith('.html')) continue
    const html = readFileSync(b, 'utf8')
    // og:image én twitter:image, en in welke volgorde Next de attributen ook zet.
    for (const m of html.matchAll(/<meta[^>]*(?:property="og:image"|name="twitter:image")[^>]*>/g)) {
      const inhoud = m[0].match(/content="([^"]+)"/)?.[1]
      if (!inhoud) continue
      geteld++
      let pad = new URL(inhoud, 'https://schaakmaatje.nl').pathname.replace(/^\//, '')
      if (basis) {
        if (!pad.startsWith(basis + '/')) {
          fout.push(`${b.slice(UIT.length)} → ${inhoud} (zonder ${basis}/)`)
          continue
        }
        pad = pad.slice(basis.length + 1)
      }
      if (!existsSync(join(UIT, pad))) fout.push(`${b.slice(UIT.length)} → ${inhoud}`)
    }
  }
  if (geteld === 0) {
    console.error('Hosting-klaar: geen enkel deelplaatje gevonden in de HTML. Is de uitvoer van Next veranderd?')
    process.exit(1)
  }
  if (fout.length) {
    console.error(`Hosting-klaar: deelplaatjes die niet bestaan:\n  ${fout.slice(0, 5).join('\n  ')}`)
    process.exit(1)
  }
  console.log(`Hosting-klaar: ${geteld} deelplaatjes nagekeken, alle bestaan.`)
}
