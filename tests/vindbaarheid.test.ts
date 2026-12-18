import { afterEach, describe, expect, it } from 'vitest'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ALLE_LESSEN, WERELDEN } from '@/content'
import { ARTIKELEN, artikelKlaar, klareArtikelen, nogNietKlaar, type Artikel } from '@/content/artikelen'
import { concept, ingevuld, tonen } from '@/content/invullen'
import { SCHAAKREGELS } from '@/content/schaakregels'
import { MINISPELLEN } from '@/play/minispellen'
import { VOET_LINKS } from '@/ui/Voet'
import { allePaginas } from '@/vindbaar'
import { CACHE_REGEL, cacheNaam, gegevensFouten, lesbriefVingerafdruk, placeholderPaginas } from '../scripts/hosting-klaar'
import { vierStappen } from '@/lesson/fasen'

/** Fase 3 van december 2026: vindbaarheid en scholen. */
describe('invullen', () => {
  afterEach(() => {
    delete process.env.SCHAAKMAATJE_CONCEPT
  })

  it('een placeholder of lege tekst is niet ingevuld', () => {
    expect(ingevuld('Een gewone zin.')).toBe(true)
    expect(ingevuld('[PLACEHOLDER: iets]')).toBe(false)
    expect(ingevuld('')).toBe(false)
    expect(ingevuld('Klaar', 'TODO')).toBe(false)
  })

  it('een placeholder verschijnt alleen in de conceptbuild', () => {
    expect(concept()).toBe(false)
    expect(tonen('[PLACEHOLDER: iets]')).toBe(false)
    expect(tonen('Een gewone zin.')).toBe(true)
    process.env.SCHAAKMAATJE_CONCEPT = '1'
    expect(tonen('[PLACEHOLDER: iets]')).toBe(true)
    expect(tonen('')).toBe(false)
  })
})

describe('artikelen', () => {
  it('hebben een eigen adres en verwijzen naar dingen die bestaan', () => {
    expect(new Set(ARTIKELEN.map((a) => a.slug)).size).toBe(ARTIKELEN.length)
    for (const a of ARTIKELEN) {
      expect(a.slug).toMatch(/^[a-z0-9-]+$/)
      for (const id of a.lessen) expect(ALLE_LESSEN.some((l) => l.id === id), `${a.slug}: les ${id}`).toBe(true)
      for (const slug of a.regels) expect(SCHAAKREGELS.some((o) => o.slug === slug), `${a.slug}: regel ${slug}`).toBe(true)
      for (const id of a.minispellen ?? []) expect(MINISPELLEN.some((m) => m.id === id), `${a.slug}: spel ${id}`).toBe(true)
      for (const pad of a.verder ?? []) expect(allePaginas().some((v) => v.pad === pad), `${a.slug}: verder ${pad}`).toBe(true)
    }
  })

  it('een vette aanloop is netjes afgesloten', () => {
    // Een vergeten ** staat anders als sterretjes op de pagina.
    for (const a of ARTIKELEN)
      for (const t of a.secties.flatMap((x) => x.tekst)) expect((t.match(/\*\*/g) ?? []).length % 2, `${a.slug}: ${t}`).toBe(0)
  })

  it('er is er altijd minstens één, anders breekt de build', () => {
    // Met output: 'export' weigert Next een dynamische route zonder pagina's. Haal je
    // alle artikelen weg, haal dan ook src/app/artikelen/[slug]/ weg (75e review).
    expect(ARTIKELEN.length).toBeGreaterThan(0)
  })

  it('linken niets wat de app pas voor oudere kinderen bedoelt', () => {
    // Zelfde soort fout als een opgave over een stuk dat nog niet is uitgelegd: het
    // kleuterartikel linkte de pion (wereld 6, minLeeftijd 6) (75e review).
    const wereldVanLes = (id: string) => WERELDEN.find((w) => w.lessen.some((l) => l.id === id))!
    for (const a of ARTIKELEN) {
      // Een regelpagina telt met zijn eerste les: daar begint wie hem oefent. Het
      // schaakbord opzetten begint bij de Weide, ook al komt de hele opstelling later.
      const lessen = [...a.lessen, ...a.regels.map((slug) => SCHAAKREGELS.find((o) => o.slug === slug)!.lessen[0])]
      for (const id of lessen) {
        const w = wereldVanLes(id)
        expect(w.minLeeftijd, `${a.slug} (vanaf ${a.leeftijd}): ${id} in ${w.naam}, vanaf ${w.minLeeftijd}`).toBeLessThanOrEqual(a.leeftijd)
      }
      for (const id of a.minispellen ?? []) {
        const w = WERELDEN.find((x) => x.minispel === id)
        if (w) expect(w.minLeeftijd, `${a.slug} (vanaf ${a.leeftijd}): spel ${id} in ${w.naam}`).toBeLessThanOrEqual(a.leeftijd)
      }
    }
  })

  it('melden waarom ze nog niet live gaan', () => {
    const vol: Artikel = {
      ...ARTIKELEN[0],
      omschrijving: 'Een korte zin.',
      intro: 'Intro.',
      secties: [{ kop: 'Kop', tekst: ['Tekst.'] }],
      datum: '2027-01-15',
    }
    expect(nogNietKlaar(vol)).toEqual([])
    expect(nogNietKlaar({ ...vol, datum: '15-01-2027' }).join()).toMatch(/datum.*JJJJ-MM-DD/)
    expect(nogNietKlaar({ ...vol, omschrijving: 'x'.repeat(170) }).join()).toMatch(/170 tekens/)
    expect(nogNietKlaar({ ...vol, secties: [{ kop: 'Kop', tekst: ['Zie [1].'] }] }).join()).toMatch(/sectie "Kop", alinea 1/)
  })

  it('zijn pas klaar met alle tekst, een datum en een korte omschrijving', () => {
    const vol: Artikel = {
      ...ARTIKELEN[0],
      omschrijving: 'Een korte zin.',
      intro: 'Intro.',
      secties: [{ kop: 'Kop', tekst: ['Tekst.'] }],
      datum: '2027-01-15',
    }
    expect(artikelKlaar(vol)).toBe(true)
    expect(artikelKlaar({ ...vol, datum: '' })).toBe(false)
    expect(artikelKlaar({ ...vol, intro: '[PLACEHOLDER: intro]' })).toBe(false)
    expect(artikelKlaar({ ...vol, omschrijving: 'x'.repeat(156) })).toBe(false)
  })

  it('een artikel dat niet klaar is, staat niet in de sitemap', () => {
    const paden = allePaginas().map((p) => p.pad)
    for (const a of ARTIKELEN) expect(paden.includes(`/artikelen/${a.slug}/`)).toBe(artikelKlaar(a))
    expect(paden.includes('/artikelen/')).toBe(klareArtikelen().length > 0)
  })
})

describe('scholen', () => {
  it('noemen de lesstappen zoals het lesscherm ze noemt', () => {
    expect(vierStappen()).toBe('Kijken, Meedoen, Zelf doen en Laat maar zien')
    for (const f of ['src/app/scholen/page.tsx', 'src/app/scholen/lesbrief/page.tsx']) {
      expect(readFileSync(f, 'utf8'), f).not.toMatch(/samen doen/)
    }
  })

  it('de leeftijden op /scholen/ en het ouderscherm overlappen niet', () => {
    // modusVoorLeeftijd: 7 is Ontdekker, 8 is Schaker (75e review: "6 tot 8" en "8 tot 10").
    expect(readFileSync('src/app/scholen/page.tsx', 'utf8')).toContain('Ontdekker (6 en 7)')
    expect(readFileSync('src/app/ouders/page.tsx', 'utf8')).toContain("'Ontdekker · 6-7'")
  })

  it('het dashboard deelt binnenkomst op /scholen/, een artikel en de vertrouwenspagina\'s in een eigen groep in', () => {
    const php = readFileSync('public/teller/dashboard.php', 'utf8')
    const groepen = php.match(/preg_match\('#\^\/\(([^)]+)\)/)![1].split('|')
    expect(groepen).toEqual(expect.arrayContaining(['scholen', 'artikelen', 'privacy', 'over-schaakmaatje', 'contact']))
    // Geen groep "diploma": een gedeeld diploma linkt naar de startpagina, dus die bleef leeg (76e review).
    expect(groepen).not.toContain('diploma')
  })

  it('de teller herkent de versienaam die de build in sw.js zet', () => {
    // Anders verdwijnen de streepjes op het dashboard zonder dat iets faalt (76e review).
    const php = readFileSync('public/teller/opslag.php', 'utf8')
    const regel = php.match(/preg_match\("#(const CACHE = [^#]+)#"/)![1]
    const herkent = new RegExp(regel)
    const naam = cacheNaam(new Date('2026-12-15T09:05:00Z'))
    expect(naam).toBe('schaakmaatje-2026-12-15-0905')
    expect(herkent.exec(`const CACHE = '${naam}'`)?.[1]).toBe(naam)
    // De echte sw.js: de regel die de build stempelt bestaat, en staat in het stuk dat de teller leest.
    const sw = readFileSync('public/sw.js', 'utf8')
    expect(CACHE_REGEL.test(sw)).toBe(true)
    expect(Buffer.from(sw).subarray(0, 4096).toString()).toMatch(CACHE_REGEL)
    expect(php).toContain('file_get_contents($sw, false, null, 0, 4096)')
  })

  it('staat in de sitemap en in de voet', () => {
    const paden = allePaginas().map((p) => p.pad)
    expect(paden).toContain('/scholen/')
    expect(paden).toContain('/scholen/lesbrief/')
    expect(VOET_LINKS.map((l) => l.pad)).toContain('/scholen/')
  })
})

describe('de build', () => {
  it('vindt een placeholder ook in JavaScript en RSC-bestanden', () => {
    const uit = mkdtempSync(join(tmpdir(), 'placeholder-js-'))
    mkdirSync(join(uit, '_next'), { recursive: true })
    mkdirSync(join(uit, 'scholen'), { recursive: true })
    writeFileSync(join(uit, '_next', 'chunk.js'), 'const t="[PLACEHOLDER: lesduur]"')
    writeFileSync(join(uit, 'scholen', 'index.txt'), '[PLACEHOLDER: tip]')
    // Het woord in een regex is geen tekst.
    writeFileSync(join(uit, '_next', 'regex.js'), '/PLACEHOLDER|TODO/.test(t)')
    expect(placeholderPaginas(uit).sort()).toEqual(['/_next/chunk.js', '/scholen/'])
  })

  it('herkent een lesbrief die veranderd is', () => {
    const a = lesbriefVingerafdruk('<html><main><h1>Lesbrief</h1><td>Toren</td></main><footer>x</footer></html>')
    expect(lesbriefVingerafdruk('<main class="x"><h1>Lesbrief</h1> <td>Toren</td></main><footer>y</footer>')).toBe(a)
    expect(lesbriefVingerafdruk('<main><h1>Lesbrief</h1><td>Dame</td></main>')).not.toBe(a)
  })
})

describe('gestructureerde gegevens', () => {
  const SITE = 'https://schaakmaatje.nl'
  const pagina = (uit: string, pad: string, ...blokken: string[]) => {
    mkdirSync(join(uit, pad), { recursive: true })
    writeFileSync(
      join(uit, pad, 'index.html'),
      blokken.map((b) => `<script type="application/ld+json">${b}</script>`).join(''),
    )
  }
  const org = { '@type': 'Organization', '@id': `${SITE}/#organisatie`, name: 'Schaakmaatje' }
  const kruimel = (...paden: string[]) => ({
    '@type': 'BreadcrumbList',
    itemListElement: paden.map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: p, item: `${SITE}${p}` })),
  })

  it('keurt goede gegevens goed', () => {
    const uit = mkdtempSync(join(tmpdir(), 'ld-'))
    pagina(uit, '', JSON.stringify({ '@context': 'https://schema.org', '@graph': [org] }))
    pagina(
      uit,
      'scholen',
      JSON.stringify({ '@context': 'https://schema.org', '@graph': [org, { '@type': 'WebSite', publisher: { '@id': org['@id'] } }] }),
      JSON.stringify({ '@context': 'https://schema.org', ...kruimel('/', '/scholen/') }),
    )
    expect(gegevensFouten(uit, SITE)).toEqual([])
  })

  it('vindt kapotte JSON, losse verwijzingen, kruimels naar niets en een kaal Article', () => {
    const uit = mkdtempSync(join(tmpdir(), 'ld-'))
    pagina(uit, '', '{ kapot')
    pagina(uit, 'a', JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebSite', publisher: { '@id': `${SITE}/#wie` } }))
    pagina(uit, 'b', JSON.stringify({ '@context': 'https://schema.org', ...kruimel('/', '/bestaat-niet/') }))
    pagina(uit, 'c', JSON.stringify({ '@context': 'https://schema.org', '@type': 'Article', headline: 'Kop' }))
    const fouten = gegevensFouten(uit, SITE).join('\n')
    expect(fouten).toMatch(/geen geldige JSON/)
    expect(fouten).toMatch(/verwijzing naar .*#wie/)
    expect(fouten).toMatch(/kruimel naar .*bestaat-niet/)
    expect(fouten).toMatch(/Article zonder/)
    expect(fouten).toMatch(/b\/: laatste kruimel .* niet de pagina zelf/)
  })

  it('ziet ook een blok waar type niet het eerste attribuut is', () => {
    const uit = mkdtempSync(join(tmpdir(), 'ld-'))
    mkdirSync(join(uit, 'x'), { recursive: true })
    writeFileSync(join(uit, 'x', 'index.html'), '<script id="ld" type="application/ld+json">{ kapot</script>')
    expect(gegevensFouten(uit, SITE).join()).toMatch(/geen geldige JSON/)
  })
})
