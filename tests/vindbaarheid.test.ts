import { afterEach, describe, expect, it } from 'vitest'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ALLE_LESSEN } from '@/content'
import { ARTIKELEN, artikelKlaar, klareArtikelen, type Artikel } from '@/content/artikelen'
import { concept, ingevuld, tonen } from '@/content/invullen'
import { SCHAAKREGELS } from '@/content/schaakregels'
import { MINISPELLEN } from '@/play/minispellen'
import { VOET_LINKS } from '@/ui/Voet'
import { allePaginas } from '@/vindbaar'
import { gegevensFouten } from '../scripts/hosting-klaar'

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
    }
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
  it('staat in de sitemap en in de voet', () => {
    const paden = allePaginas().map((p) => p.pad)
    expect(paden).toContain('/scholen/')
    expect(paden).toContain('/scholen/lesbrief/')
    expect(VOET_LINKS.map((l) => l.pad)).toContain('/scholen/')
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
  })
})
