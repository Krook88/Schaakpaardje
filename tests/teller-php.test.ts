import { afterAll, beforeAll, describe, expect, it, onTestFinished } from 'vitest'
import { spawn, spawnSync, type ChildProcess } from 'node:child_process'
import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

/**
 * De teller op de server (public/teller/), echt gedraaid met PHP's eigen webserver.
 *
 * Wat hier vastligt: alleen tellingen van de vaste lijst komen binnen, er staat geen
 * IP-adres of tekst van buiten in wat bewaard wordt, en het dashboard zit achter een
 * wachtwoord. Zonder PHP op de machine slaat deze test zich over; op GitHub staat PHP er.
 */
const heeftPhp = spawnSync('php', ['-v']).status === 0
const POORT = 8765
const BASIS = `http://127.0.0.1:${POORT}`

let server: ChildProcess
let map: string
const www = () => join(map, 'www')
const dataMap = () => join(map, 'teller-data')

const stuur = (body: unknown) =>
  fetch(`${BASIS}/teller/index.php`, { method: 'POST', body: JSON.stringify(body) })

function bewaard(): Record<string, unknown>[] {
  return readdirSync(dataMap()).filter((f) => f.startsWith('dag-')).flatMap((f) =>
    readFileSync(join(dataMap(), f), 'utf8').trim().split('\n').filter(Boolean).map((r) => JSON.parse(r)),
  )
}

describe.skipIf(!heeftPhp)('de teller op de server', () => {
  beforeAll(async () => {
    map = mkdtempSync(join(tmpdir(), 'teller-'))
    cpSync('public/teller', join(www(), 'teller'), { recursive: true })
    // Krap geheugen, zoals op goedkope hosting: het dashboard moet volle dagbestanden aankunnen.
    // Een nep-sendmail: elke mail komt in mail.txt, zodat de test kan zien wat er verstuurd wordt.
    writeFileSync(join(map, 'sendmail.sh'), `#!/bin/sh\ncat >> '${join(map, 'mail.txt')}'\n`, { mode: 0o755 })
    server = spawn('php', ['-d', `sendmail_path=${join(map, 'sendmail.sh')}`, '-d', 'memory_limit=32M', '-S', `127.0.0.1:${POORT}`, '-t', www()], { stdio: 'ignore' })
    for (let i = 0; i < 50; i++) {
      try {
        await fetch(`${BASIS}/teller/index.php`)
        return
      } catch {
        await new Promise((r) => setTimeout(r, 100))
      }
    }
  })
  afterAll(() => {
    server?.kill()
    rmSync(map, { recursive: true, force: true })
  })

  it('een geldige telling wordt bewaard, zonder IP-adres en met alleen het uur', async () => {
    const r = await stuur({ name: 'Les af', url: '/les/toren-1/', props: { les: 'toren-1', sterren: 3 } })
    expect(r.status).toBe(204)
    const regels = bewaard()
    expect(regels).toHaveLength(1)
    expect(Object.keys(regels[0]).sort()).toEqual(['e', 'n', 'p', 'u'])
    expect(regels[0]).toMatchObject({ n: 'Les af', p: '/les/toren-1/', e: { les: 'toren-1', sterren: 3 } })
    expect(JSON.stringify(regels)).not.toContain('127.0.0.1')
  })

  it('weigert een onbekende telling, eigenschap of waarde met tekst erin', async () => {
    expect((await stuur({ name: 'Naam', url: '/' })).status).toBe(400)
    expect((await stuur({ name: 'Les af', url: '/', props: { naam: 'daan' } })).status).toBe(400)
    expect((await stuur({ name: 'Les af', url: '/', props: { les: 'Daan Jansen' } })).status).toBe(400)
    expect((await stuur({ name: 'Les af', url: '/', props: { les: { x: 1 } } })).status).toBe(400)
    // Precies de eigenschappen van de lijst: niet minder, anders vervuilt een "les ?" de tabel.
    expect((await stuur({ name: 'Les af', url: '/' })).status).toBe(400)
    expect((await stuur({ name: 'Les af', url: '/', props: { les: 'toren-1' } })).status).toBe(400)
    expect(bewaard()).toHaveLength(1)
  })

  it('een ingetypt pad wordt /onbekend/, en van een verwijzer alleen de sitenaam', async () => {
    await stuur({ name: 'pageview', url: '/ik-heet-daan/', referrer: 'https://www.google.com/search?q=daan' })
    const laatste = bewaard().at(-1)!
    expect(laatste.p).toBe('/onbekend/')
    expect(laatste.v).toBe('google.com')
  })

  it('het diploma van een wereld komt binnen onder zijn eigen pad', async () => {
    expect((await stuur({ name: 'pageview', url: '/diploma/wereld-weide/' })).status).toBe(204)
    expect(bewaard().at(-1)!.p).toBe('/diploma/wereld-weide/')
    expect((await stuur({ name: 'Gedeeld', url: '/diploma/wereld-weide/', props: { hoe: 'bewaard', waar: 'diploma' } })).status).toBe(204)
  })

  // Let op: `php -S` leest geen .htaccess. De 403 hieronder komt van de eigen controle in
  // opslag.php; of Apache de map dichthoudt, controleert de publiceer-workflow op de echte site.
  it('alleen POST, en opslag.php is niet los te openen', async () => {
    expect((await fetch(`${BASIS}/teller/index.php`)).status).toBe(405)
    expect((await fetch(`${BASIS}/teller/opslag.php`)).status).toBe(403)
  })

  it('een profiel zonder eigenschappen, een lastige opgave, en de schaakregelpagina\'s komen binnen', async () => {
    expect((await stuur({ name: 'Profiel gemaakt', url: '/', props: { na: 'geen les' } })).status).toBe(204)
    expect((await stuur({ name: 'Profiel gemaakt', url: '/', props: { naam: 'daan' } })).status).toBe(400)
    // De overgang van oktober is voorbij: zonder 'na' telt hij niet meer (fase 4).
    expect((await stuur({ name: 'Profiel gemaakt', url: '/' })).status).toBe(400)
    expect((await stuur({ name: 'Eerste opgave', url: '/les/weide-1/', props: { les: 'weide-1' } })).status).toBe(204)
    // 'Les begonnen' met apparaat en binnen. De vorige vorm (zonder) tot en met OUDE_LES_TOT,
    // voor tabbladen die nooit herladen; daarna niet meer (76e review).
    const nieuweVorm = { les: 'weide-1', hervat: 'nee', apparaat: 'nieuw', binnen: 'ja' }
    expect((await stuur({ name: 'Les begonnen', url: '/les/weide-1/', props: nieuweVorm })).status).toBe(204)
    const totEn = readFileSync('public/teller/opslag.php', 'utf8').match(/const OUDE_LES_TOT = '(\d{4}-\d{2}-\d{2})'/)![1]
    const nogOud = new Date().toISOString().slice(0, 10) <= totEn
    expect((await stuur({ name: 'Les begonnen', url: '/les/weide-1/', props: { les: 'weide-1', hervat: 'nee' } })).status).toBe(nogOud ? 204 : 400)
    expect((await stuur({ name: 'Les begonnen', url: '/les/weide-1/', props: { les: 'weide-1', hervat: 'nee', apparaat: 'nieuw' } })).status).toBe(400)
    // Een vaste eigenschap met een andere waarde wordt geweigerd.
    expect((await stuur({ name: 'Les begonnen', url: '/les/weide-1/', props: { ...nieuweVorm, apparaat: 'xyz' } })).status).toBe(400)
    const lastig = { name: 'Opgave lastig', url: '/les/weide-1/', props: { les: 'weide-1', opgave: 'zelf-1', hulp: 'missers' } }
    expect((await stuur(lastig)).status).toBe(204)
    expect((await stuur({ name: 'pageview', url: '/schaakregels/en-passant/' })).status).toBe(204)
    // Pips stem: hoe hij klonk, hoe de uitleg afliep, en wie het geluid uitzette.
    // Welke stem er aan stond: alleen vrouw of man, niets anders. Zonder stemkeuze (een tabblad
    // met de vorige versie) mag tot en met OUDE_STEM_TOT, daarna niet meer.
    const stemTot = readFileSync('public/teller/opslag.php', 'utf8').match(/const OUDE_STEM_TOT = '(\d{4}-\d{2}-\d{2})'/)![1]
    const stemOud = new Date().toISOString().slice(0, 10) <= stemTot
    expect((await stuur({ name: 'Stem', url: '/les/weide-1/', props: { bron: 'apparaat' } })).status).toBe(stemOud ? 204 : 400)
    expect((await stuur({ name: 'Stem', url: '/les/weide-1/', props: { stemkeuze: 'man' } })).status).toBe(400)
    expect((await stuur({ name: 'Stem', url: '/stal/', props: { bron: 'opname', stemkeuze: 'man' } })).status).toBe(204)
    expect((await stuur({ name: 'Stem', url: '/stal/', props: { bron: 'opname', stemkeuze: 'berend' } })).status).toBe(400)
    const uitleg = { les: 'weide-1', einde: 'weg', zin: 2, doorgetikt: 'meestal', stem: 'aan' }
    expect((await stuur({ name: 'Uitleg', url: '/les/weide-1/', props: uitleg })).status).toBe(204)
    expect((await stuur({ name: 'Geluid', url: '/les/weide-1/', props: { aan: 'nee', door: 'kind' } })).status).toBe(204)
    expect((await stuur({ name: 'Geluid', url: '/', props: { aan: 'nee', door: 'kind', naam: 'daan' } })).status).toBe(400)
    const naarLes = { onderwerp: 'waarde-van-de-stukken', plek: 'boven', apparaat: 'nieuw' }
    expect((await stuur({ name: 'Regel naar les', url: '/schaakregels/waarde-van-de-stukken/', props: naarLes })).status).toBe(204)
    expect((await stuur({ name: 'Regel naar les', url: '/schaakregels/pat/', props: { onderwerp: 'pat', plek: 'midden', apparaat: 'nieuw' } })).status).toBe(400)
    expect((await stuur({ name: 'Regel naar les', url: '/schaakregels/pat/', props: { onderwerp: 'pat', plek: 'begin' } })).status).toBe(400)
    // Waar wordt op gespeeld: alleen vaste, grove waarden, dus geen model of versie.
    const toestel = { moment: 'bezoek', toestel: 'tablet', systeem: 'ios', open: 'app' }
    for (const moment of ['bezoek', 'bezoek', 'eerste opgave', 'eerste opgave', 'les af']) {
      expect((await stuur({ name: 'Toestel', url: '/', props: { ...toestel, moment } })).status).toBe(204)
    }
    expect((await stuur({ name: 'Toestel', url: '/', props: { ...toestel, toestel: 'ipad pro 11' } })).status).toBe(400)
    expect((await stuur({ name: 'Toestel', url: '/', props: { ...toestel, systeem: 5 } })).status).toBe(400)
    const regels = bewaard()
    // Alleen als dagtotaal: geen regel tussen de andere, geen uur en geen scherm.
    expect(regels.some((r) => r.n === 'Toestel')).toBe(false)
    const totaal = readdirSync(dataMap()).find((f) => f.startsWith('toestel-'))!
    expect(JSON.parse(readFileSync(join(dataMap(), totaal), 'utf8'))).toEqual({
      'bezoek|tablet|ios|app': 2,
      'eerste opgave|tablet|ios|app': 2,
      'les af|tablet|ios|app': 1,
    })
    expect(regels).toContainEqual(expect.objectContaining({ n: 'Regel naar les', e: naarLes }))
    expect(regels).toContainEqual(expect.objectContaining({ n: 'Profiel gemaakt', p: '/' }))
    expect(regels).toContainEqual(expect.objectContaining({ n: 'Opgave lastig', e: lastig.props }))
    expect(regels).toContainEqual(expect.objectContaining({ n: 'pageview', p: '/schaakregels/en-passant/' }))
  })

  it('een browser die om niet volgen vraagt (Sec-GPC) krijgt "gelukt", maar er wordt niets bewaard', async () => {
    const voor = bewaard().length
    const r = await fetch(`${BASIS}/teller/index.php`, {
      method: 'POST',
      headers: { 'Sec-GPC': '1' },
      body: JSON.stringify({ name: 'Les af', url: '/les/toren-1/', props: { les: 'toren-1', sterren: 3 } }),
    })
    expect(r.status).toBe(204)
    expect(r.headers.get('x-teller')).toBe('genegeerd')
    expect(bewaard().length).toBe(voor)
  })

  it('een nieuwe versie van de app wordt één keer genoteerd, met alleen de dag en de naam', async () => {
    const versies = () => (existsSync(join(dataMap(), 'versies.txt')) ? readFileSync(join(dataMap(), 'versies.txt'), 'utf8').trim().split('\n') : [])
    const zetVersie = (naam: string) => writeFileSync(join(www(), 'sw.js'), `// sw\nconst CACHE = '${naam}'\n`)
    zetVersie('schaakmaatje-2026-12-01-0900')
    await stuur({ name: 'pageview', url: '/' })
    await stuur({ name: 'pageview', url: '/' })
    zetVersie('schaakmaatje-2026-12-12-1015')
    await stuur({ name: 'pageview', url: '/' })
    const regels = versies()
    expect(regels).toHaveLength(2)
    for (const r of regels) expect(r).toMatch(/^\d{4}-\d{2}-\d{2} schaakmaatje-\d{4}-\d{2}-\d{2}-\d{4}$/)
    expect(regels[1]).toContain('schaakmaatje-2026-12-12-1015')
    // Een ontwikkelversie (schaakmaatje-dev) is geen release.
    zetVersie('schaakmaatje-dev')
    await stuur({ name: 'pageview', url: '/' })
    expect(versies()).toHaveLength(2)
  })

  it('een zoekmachine krijgt "gelukt", maar er wordt niets bewaard', async () => {
    const voor = bewaard().length
    const googlebot = 'Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)'
    for (const ua of [googlebot, 'Mozilla/5.0 HeadlessChrome/130.0.0.0', 'Mozilla/5.0 (compatible; bingbot/2.0)']) {
      const r = await fetch(`${BASIS}/teller/index.php`, {
        method: 'POST',
        headers: { 'User-Agent': ua },
        body: JSON.stringify({ name: 'Les begonnen', url: '/les/mat-1/', props: { les: 'mat-1', hervat: 'nee' } }),
      })
      expect(r.status).toBe(204)
      expect(r.headers.get('x-teller')).toBe('genegeerd')
    }
    expect(bewaard().length).toBe(voor)
    // Een gewone telefoon met "bot" in de merknaam telt wél.
    const cubot = await fetch(`${BASIS}/teller/index.php`, {
      method: 'POST',
      headers: { 'User-Agent': 'Mozilla/5.0 (Linux; Android 12; CUBOT KINGKONG 7) AppleWebKit/537.36 Chrome/130 Mobile Safari/537.36' },
      body: JSON.stringify({ name: 'pageview', url: '/' }),
    })
    expect(cubot.status).toBe(204)
    expect(bewaard().length).toBe(voor + 1)
  })

  it('het dashboard vraagt een wachtwoord en toont dan de tellingen', async () => {
    const zonder = await (await fetch(`${BASIS}/teller/dashboard.php`)).text()
    expect(zonder).toContain('nog geen wachtwoord')

    const hash = spawnSync('php', ['-r', 'echo password_hash("proef-wachtwoord", PASSWORD_DEFAULT);']).stdout.toString()
    writeFileSync(join(www(), 'teller', 'wachtwoord.php'), `<?php return '${hash}';\n`)

    const dicht = await (await fetch(`${BASIS}/teller/dashboard.php`)).text()
    expect(dicht).toContain('type="password"')
    expect(dicht).not.toContain('toren-1')

    const inloggen = await fetch(`${BASIS}/teller/dashboard.php`, {
      method: 'POST',
      body: new URLSearchParams({ wachtwoord: 'proef-wachtwoord' }),
      redirect: 'manual',
    })
    const koekje = (inloggen.headers.get('set-cookie') ?? '').split(';')[0]
    expect(koekje).toMatch(/^teller=/)
    const open = await (await fetch(`${BASIS}/teller/dashboard.php`, { headers: { cookie: koekje } })).text()
    expect(open).toContain('Lessen: waar haken kinderen af?')
    expect(open).toContain('toren-1')
    expect(open).toContain('profielen gemaakt')
    expect(open).toContain('Opgaven: waar lopen kinderen vast?')
    expect(open).toContain('<td>zelf 1</td>')
    expect(open).toContain('Van binnenkomst naar profiel')
    expect(open).toContain('Gespeeld')
    expect(open).toContain('meteen (nog geen les)')
    expect(open).toContain('Waar verbeteren?')
    expect(open).toContain('Welke stem stond aan?')
    expect(open).toContain('mannenstem (Berend)')
    // 2 bezoeken op een tablet, 2 keer een les gespeeld, 1 af: 50%.
    expect(open).toContain('Waar spelen ze op?')
    expect(open).toContain('<td>tablet</td><td class="n">100%</td><td class="n">50%</td><td class="n">2</td><td class="n">2</td><td class="n">1</td>')
    expect(open).toContain('<td>iPhone of iPad</td>')
    // Een versie van gisteren: een streepje in de grafieken en in woorden eronder. Deze test
    // schrijft hem zelf, zodat hij niet leunt op de versietest erboven (76e review).
    const gisteren = new Date(Date.now() - 86400000).toISOString().slice(0, 10)
    writeFileSync(join(dataMap(), 'versies.txt'), `${gisteren} schaakmaatje-${gisteren}-0900\n`, { flag: 'a' })
    await stuur({ name: 'Bezoek', url: '/', props: { geoefend: 'nog niet' } })
    const metVersie = await (await fetch(`${BASIS}/teller/dashboard.php`, { headers: { cookie: koekje } })).text()
    expect(metVersie).toContain('class="s-versie"')
    expect(metVersie).toMatch(/Nieuwe versie online op .*\d{1,2} (jan|feb|mrt|apr|mei|jun|jul|aug|sep|okt|nov|dec) \d{4}/)
    expect(metVersie).toContain('nieuwe versie online')
    // De lijn en het kerncijfer voor nieuwe apparaten, en welke rij bij welke fase hoort.
    expect(metVersie).toContain('nieuw apparaat opent een les')
    expect(metVersie).toContain('Nieuw apparaat opent een les')
    expect(metVersie).toContain('Wat zegt dit over de fasen')
    expect(metVersie).toContain('Gedeelde links (een diploma')
    // De pagina in vijf hoofdstukken, met de kerncijfers bovenaan.
    expect(open).toContain('In het kort')
    for (const id of ['doen', 'gaat', 'afhaken', 'spelen', 'berichten']) expect(open).toContain(`id="${id}"`)
    // Welke van de twee er staat, hangt af van de datum van vandaag. Een pijltje komt er pas
    // met bezoeken in de vorige periode: die schrijft deze test zelf, want zonder die dag
    // viel hij vanzelf om zodra de vorige 30 dagen schoon waren (eind december 2026).
    expect(open).toMatch(/Nog geen volledige vorige periode|Pijltjes vergelijken met de 30 dagen daarvóór/)
    const vorigeWeek = join(dataMap(), `dag-${new Date(Date.now() - 10 * 86400000).toISOString().slice(0, 10)}.ndjson`)
    writeFileSync(vorigeWeek, JSON.stringify({ u: '10', n: 'Bezoek', p: '/', e: { geoefend: 'nog niet' } }) + '\n')
    const week = await (await fetch(`${BASIS}/teller/dashboard.php?dagen=7`, { headers: { cookie: koekje } })).text()
    rmSync(vorigeWeek)
    expect(week).toContain('Pijltjes vergelijken met de 7 dagen daarvóór')
    expect(week).toMatch(/class="pijl[^"]*">[↑↓→] \d+%/)
    expect(open).toContain('Pips stem')
    expect(open).toContain('Van een regelpagina naar een les')
    expect(open).toContain('stem van het apparaat')

    // Van vóór de botfilter (SCHOON_VANAF in dashboard.php) telt niets mee.
    writeFileSync(join(dataMap(), 'dag-2026-10-21.ndjson'), JSON.stringify({ u: '01', n: 'Les begonnen', p: '/les/googlebot-1/', e: { les: 'googlebot-1', hervat: 'nee' } }) + '\n')
    const oud = await (await fetch(`${BASIS}/teller/dashboard.php?dagen=90`, { headers: { cookie: koekje } })).text()
    expect(oud).not.toContain('googlebot-1')
  })

  it('raden wordt afgeremd: na 10 mislukte pogingen in een uur gaat niemand er meer in', async () => {
    const pogingen = join(dataMap(), `pogingen-${new Date().toISOString().slice(0, 13).replace('T', '-')}.txt`)
    writeFileSync(pogingen, 'x'.repeat(10))
    const r = await fetch(`${BASIS}/teller/dashboard.php`, {
      method: 'POST',
      body: new URLSearchParams({ wachtwoord: 'proef-wachtwoord' }),
      redirect: 'manual',
    })
    expect(await r.text()).toContain('Te veel mislukte pogingen')
    rmSync(pogingen)
  })

  it('"Waar verbeteren?" rekent goed, en duwt niet blind naar korter en sneller', async () => {
    const regels: unknown[] = []
    const voeg = (n: number, naam: string, les: string, e?: Record<string, unknown>) => {
      for (let i = 0; i < n; i++) regels.push({ u: '10', n: naam, p: `/les/${les}/`, ...(e ? { e } : {}) })
    }
    // proef-1: 10 keer geopend, 3 keer weg in kijken (precies 30%): 3 bij zin 1, niemand later.
    voeg(10, 'Les begonnen', 'proef-1', { les: 'proef-1', hervat: 'nee' })
    voeg(3, 'Les gestopt', 'proef-1', { les: 'proef-1', fase: 'kijken' })
    voeg(3, 'Uitleg', 'proef-1', { les: 'proef-1', einde: 'weg', zin: 1, doorgetikt: 'geen', stem: 'aan' })
    // proef-2: weg later in de uitleg, zonder vastlopen: het advies mag niets laten schrappen.
    voeg(10, 'Les begonnen', 'proef-2', { les: 'proef-2', hervat: 'nee' })
    voeg(4, 'Les gestopt', 'proef-2', { les: 'proef-2', fase: 'kijken' })
    voeg(4, 'Uitleg', 'proef-2', { les: 'proef-2', einde: 'weg', zin: 3, doorgetikt: 'geen', stem: 'aan' })
    // proef-3: wereld 9, daar is afhaken in de uitleg normaal.
    voeg(10, 'Les begonnen', 'proef-3', { les: 'proef-3', hervat: 'nee' })
    voeg(5, 'Les gestopt', 'proef-3', { les: 'proef-3', fase: 'kijken' })
    // proef-4: net onder de grens (29%): geen bevinding.
    voeg(14, 'Les begonnen', 'proef-4', { les: 'proef-4', hervat: 'nee' })
    voeg(4, 'Les gestopt', 'proef-4', { les: 'proef-4', fase: 'kijken' })
    // Doortikken: 3 van 6 uitgespeelde uitleggen "meestal" (50%); een weggegane telt niet mee.
    voeg(3, 'Uitleg', 'proef-5', { les: 'proef-5', einde: 'verder', zin: 3, doorgetikt: 'meestal', stem: 'aan' })
    voeg(3, 'Uitleg', 'proef-5', { les: 'proef-5', einde: 'verder', zin: 3, doorgetikt: 'geen', stem: 'aan' })
    const gisteren = new Date(Date.now() - 86400000).toISOString().slice(0, 10)
    writeFileSync(join(dataMap(), `dag-${gisteren}.ndjson`), regels.map((r) => JSON.stringify(r)).join('\n') + '\n')
    const lijst = [1, 2, 3, 4, 5].map((i) => ({ id: `proef-${i}`, titel: `Proef ${i}`, wereld: 'Proefland', nr: i === 3 ? 9 : 2, leeftijd: 5 }))
    writeFileSync(join(www(), 'teller', 'lessen.json'), JSON.stringify(lijst))

    const inloggen = await fetch(`${BASIS}/teller/dashboard.php`, {
      method: 'POST',
      body: new URLSearchParams({ wachtwoord: 'proef-wachtwoord' }),
      redirect: 'manual',
    })
    const koekje = (inloggen.headers.get('set-cookie') ?? '').split(';')[0]
    const html = await (await fetch(`${BASIS}/teller/dashboard.php`, { headers: { cookie: koekje } })).text()
    rmSync(join(www(), 'teller', 'lessen.json'))
    const lijstHtml = html.slice(html.indexOf('Waar verbeteren?'), html.indexOf('</ol>'))
    const bevinding = (titel: string) => lijstHtml.split('<li>').find((b) => b.includes(titel)) ?? ''

    expect(html).not.toMatch(/Warning|Notice|Deprecated|Fatal/)
    expect(bevinding('Proef 1')).toContain('3 keer (30%)')
    expect(bevinding('Proef 1')).toContain('vóór ze één keer tikten')
    expect(bevinding('Proef 2')).toContain('Schrap geen regel of uitzondering')
    expect(bevinding('Proef 3')).toContain('Vanaf wereld 9')
    expect(lijstHtml).not.toContain('Proef 4')
    const door = lijstHtml.split('<li>').find((b) => b.includes('tikte het in')) ?? ''
    expect(door).toContain('50%')
    expect(door).toContain('Niet het tempo voor iedereen omhoog')
    expect(lijstHtml).not.toMatch(/spreektempo standaard/i)
  })

  it('de vorige periode telt alleen voor de pijltjes, en een les met één keer openen gaat op één regel', async () => {
    const inloggen = await fetch(`${BASIS}/teller/dashboard.php`, {
      method: 'POST',
      body: new URLSearchParams({ wachtwoord: 'proef-wachtwoord' }),
      redirect: 'manual',
    })
    const koekje = (inloggen.headers.get('set-cookie') ?? '').split(';')[0]
    const kijk = async () => (await fetch(`${BASIS}/teller/dashboard.php?dagen=7`, { headers: { cookie: koekje } })).text()
    const bezoeken = (html: string) => html.match(/Bezoeken <span class="zacht">(\d+) in totaal/)?.[1]
    const voor = await kijk()

    // 8 en 13 dagen geleden: de vorige periode bij 7 dagen.
    const bezoek = JSON.stringify({ u: '10', n: 'Bezoek', p: '/', e: { geoefend: 'nog niet' } })
    for (const terug of [8, 13]) {
      const dag = new Date(Date.now() - terug * 86400000).toISOString().slice(0, 10)
      writeFileSync(join(dataMap(), `dag-${dag}.ndjson`), (bezoek + '\n').repeat(5))
    }
    // Vandaag: fold-a één keer geopend en verder niets; fold-b werd hervat.
    const vandaag = new Date().toISOString().slice(0, 10)
    const regels = [
      { n: 'Les begonnen', e: { les: 'fold-a', hervat: 'nee' } },
      { n: 'Les begonnen', e: { les: 'fold-b', hervat: 'ja' } },
      { n: 'Les begonnen', e: { les: 'fold-b', hervat: 'ja' } },
    ].map((r) => JSON.stringify({ u: '10', p: '/les/x/', ...r })).join('\n')
    writeFileSync(join(dataMap(), `dag-${vandaag}.ndjson`), regels + '\n', { flag: 'a' })

    const na = await kijk()
    expect(na).not.toMatch(/Warning|Notice|Deprecated|Fatal/)
    // De oude bezoeken tellen niet mee in de periode zelf...
    expect(bezoeken(na)).toBe(bezoeken(voor))
    // ...maar wel in de vergelijking: er staat een pijltje bij de bezoeken.
    expect(na).toMatch(/bezoeken<\/span><span class="pijl[^"]*">[↑↓→] \d+%/)
    const eenRegel = na.match(/Eén keer geopend, niet gespeeld[^<]*/)?.[0] ?? ''
    expect(eenRegel).toContain('fold-a')
    expect(eenRegel).not.toContain('fold-b')
    expect(na).toContain('<td title="fold-b">')
    // Hoofdstukken zijn h2, de secties eronder h3.
    expect(na).toContain('<h2 class="hfd">3 · Waar haken ze af?</h2>')
    expect(na).toContain('<h3 class="kop">Lessen: waar haken kinderen af?</h3>')
  })

  it('het dashboard werkt ook als iemand de dagbestanden heeft volgeschreven', async () => {
    const regel = JSON.stringify({ u: '08', n: 'Bezoek', p: '/', e: { geoefend: '1 dag' } }) + '\n'
    const vol = regel.repeat(Math.ceil((1024 * 1024) / regel.length))
    // 180 dagen: bij 90 dagen leest het dashboard ook de 90 dagen daarvóór (de pijltjes).
    const bestanden = Array.from({ length: 180 }, (_, i) =>
      join(dataMap(), `dag-${new Date(Date.now() - i * 86400000).toISOString().slice(0, 10)}.ndjson`),
    )
    // Wat er al stond terugzetten na afloop. Zonder dat lieten we 180 MB achter, en elk
    // dashboardbezoek in de tests hierna las daar tientallen MB van: in een drukke CI
    // haalde het contactformulier daardoor de 5 seconden niet (zevenenzestigste review, CI).
    const eerder = new Map(bestanden.filter((b) => existsSync(b)).map((b) => [b, readFileSync(b)]))
    onTestFinished(() => {
      for (const b of bestanden) rmSync(b, { force: true })
      for (const [b, inhoud] of eerder) writeFileSync(b, inhoud)
    })
    for (const b of bestanden) writeFileSync(b, vol)
    const inloggen = await fetch(`${BASIS}/teller/dashboard.php`, {
      method: 'POST',
      body: new URLSearchParams({ wachtwoord: 'proef-wachtwoord' }),
      redirect: 'manual',
    })
    const koekje = (inloggen.headers.get('set-cookie') ?? '').split(';')[0]
    const r = await fetch(`${BASIS}/teller/dashboard.php?dagen=90`, { headers: { cookie: koekje } })
    expect(r.status).toBe(200)
    expect(await r.text()).toContain('Verloop per dag')
    // En een vol dagbestand neemt niets meer aan.
    expect((await stuur({ name: 'Bezoek', url: '/', props: { geoefend: '1 dag' } })).status).toBe(507)
  }, 60000)

  describe('het contactformulier', () => {
    const bericht = (body: unknown) =>
      fetch(`${BASIS}/teller/bericht.php`, { method: 'POST', body: JSON.stringify(body) })
    const berichten = () =>
      readdirSync(dataMap())
        .filter((f) => /^berichten-\d{4}-\d{2}\.ndjson$/.test(f))
        .flatMap((f) => readFileSync(join(dataMap(), f), 'utf8').trim().split('\n').map((r) => JSON.parse(r)))

    it('een bericht wordt bewaard, met het adres alleen als dat is opgegeven', async () => {
      // mail() lukt niet op de testmachine; het bewaren wel, en dat is genoeg voor 204.
      expect((await bericht({ soort: 'fout', bericht: 'Bij toren-1 <b>bleef</b> Pip stil.', email: '' })).status).toBe(204)
      expect((await bericht({ soort: 'vraag', bericht: 'Komt er een les over rokade?', email: 'ouder@voorbeeld.nl' })).status).toBe(204)
      const b = berichten()
      expect(b).toHaveLength(2)
      expect(b[0]).not.toHaveProperty('e')
      expect(b[1].e).toBe('ouder@voorbeeld.nl')
      expect(JSON.stringify(b)).not.toContain('127.0.0.1')
    })

    it('de mail heeft een HTML-versie in de stijl van de site en een tekstversie, met de tekst veilig', () => {
      const mail = readFileSync(join(map, 'mail.txt'), 'utf8')
      expect(mail).toContain('multipart/alternative')
      expect(mail).toContain('Reply-To: ouder@voorbeeld.nl')
      const delen = [...mail.matchAll(/Content-Transfer-Encoding: base64\r?\n\r?\n([A-Za-z0-9+/=\r\n]+)/g)].map((m) =>
        Buffer.from(m[1].replace(/\s/g, ''), 'base64').toString('utf8'),
      )
      const html = delen.find((d) => d.includes('<html'))!
      expect(html).toContain('https://schaakmaatje.nl/mail/logo.png')
      expect(html).toContain('&lt;b&gt;bleef&lt;/b&gt;')
      expect(html).not.toContain('<b>bleef</b>')
      expect(delen.some((d) => d.startsWith('Soort: Een fout gezien'))).toBe(true)
    })

    it('weigert een onzinnig bericht, een vreemd soort of een adres met extra mailkoppen', async () => {
      expect((await bericht({ soort: 'fout', bericht: 'kort' })).status).toBe(400)
      expect((await bericht({ soort: 'spam', bericht: 'Een heel gewoon bericht.' })).status).toBe(400)
      expect((await bericht({ soort: 'idee', bericht: 'x'.repeat(2001) })).status).toBe(400)
      expect(
        (await bericht({ soort: 'idee', bericht: 'Een heel gewoon bericht.', email: 'a@b.nl\r\nBcc: iedereen@x.nl' })).status,
      ).toBe(400)
      expect((await fetch(`${BASIS}/teller/bericht.php`)).status).toBe(405)
      expect(berichten()).toHaveLength(2)
    })

    it('een robot die het verborgen veld invult, krijgt "gelukt"; het bericht wordt gemarkeerd en niet gemaild', async () => {
      expect((await bericht({ soort: 'idee', bericht: 'Koop nu goedkope horloges!', extra_veld: 'http://spam' })).status).toBe(204)
      const b = berichten()
      expect(b).toHaveLength(3)
      expect(b[2]).toMatchObject({ r: true, m: false })
    })

    it('hoogstens 3 berichten per uur van dezelfde afzender, zonder het IP-adres te bewaren', async () => {
      // Er zijn er al 3 van deze afzender (127.0.0.1): het vierde wordt geweigerd.
      expect((await bericht({ soort: 'idee', bericht: 'Nog een heel gewoon bericht.' })).status).toBe(429)
      const alles = readdirSync(dataMap()).map((f) => f + readFileSync(join(dataMap(), f), 'utf8')).join('\n')
      expect(alles).not.toContain('127.0.0.1')
    })

    it('hoogstens 60 berichten per uur voor iedereen samen', async () => {
      for (const f of readdirSync(dataMap()).filter((f) => f.startsWith('afzender-'))) rmSync(join(dataMap(), f))
      const uur = join(dataMap(), `berichten-uur-${new Date().toISOString().slice(0, 13).replace('T', '-')}.txt`)
      writeFileSync(uur, 'x'.repeat(60))
      expect((await bericht({ soort: 'idee', bericht: 'Nog een heel gewoon bericht.' })).status).toBe(429)
      rmSync(uur)
    })

    it('berichten van meer dan een jaar oud worden gewist, ook zonder nieuw bericht', async () => {
      const oud = join(dataMap(), 'berichten-2020-01.ndjson')
      writeFileSync(oud, JSON.stringify({ t: '2020-01-01 10:00', s: 'idee', b: 'Oud bericht', e: 'oud@voorbeeld.nl' }) + '\n')
      const inloggen = await fetch(`${BASIS}/teller/dashboard.php`, {
        method: 'POST',
        body: new URLSearchParams({ wachtwoord: 'proef-wachtwoord' }),
        redirect: 'manual',
      })
      const koekje = (inloggen.headers.get('set-cookie') ?? '').split(';')[0]
      await fetch(`${BASIS}/teller/dashboard.php`, { headers: { cookie: koekje } })
      expect(readdirSync(dataMap())).not.toContain('berichten-2020-01.ndjson')
    })

    it('het dashboard toont de berichten, met tekst als tekst en niet als HTML', async () => {
      const inloggen = await fetch(`${BASIS}/teller/dashboard.php`, {
        method: 'POST',
        body: new URLSearchParams({ wachtwoord: 'proef-wachtwoord' }),
        redirect: 'manual',
      })
      const koekje = (inloggen.headers.get('set-cookie') ?? '').split(';')[0]
      const html = await (await fetch(`${BASIS}/teller/dashboard.php`, { headers: { cookie: koekje } })).text()
      expect(html).toContain('Berichten van ouders')
      expect(html).toContain('&lt;b&gt;bleef&lt;/b&gt;')
      expect(html).not.toContain('<b>bleef</b>')
      expect(html).toContain('ouder@voorbeeld.nl')
      expect(html).toContain('waarschijnlijk een robot')
    })
  })
})
