import { describe, expect, it } from 'vitest'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ERVARINGEN, echteErvaringen } from '@/content/ervaringen'
import { MAKER, makerKlaar } from '@/content/maker'
import { TELLING_UITLEG } from '@/content/tellingen'
import { VOET_LINKS } from '@/ui/Voet'
import { allePaginas } from '@/vindbaar'
import { placeholderPaginas } from '../scripts/hosting-klaar'

/**
 * Fase 1 van december 2026: vertrouwen bij ouders. Wat hier staat, is makkelijk per
 * ongeluk terug te draaien en valt dan niemand op.
 */
describe('vertrouwen', () => {
  it('zoomen kan: geen maximum-scale in de viewport', () => {
    // Met maximum-scale=1 kon een slechtziende ouder niet inzoomen (WCAG 1.4.4).
    const layout = readFileSync('src/app/layout.tsx', 'utf8')
    const blok = layout.match(/export const viewport[^]*?\n\}/)?.[0]
    expect(blok).toBeDefined()
    expect(blok).not.toMatch(/maximumScale|userScalable/)
  })

  it('een dubbele tik zoomt niet, ook zonder maximum-scale', () => {
    // touch-action op html en body werkt door naar alles eronder.
    const css = readFileSync('src/ui/globals.css', 'utf8').replace(/\/\*[^]*?\*\//g, '')
    const regels = [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)]
    const opWortel = regels.some(
      ([, kiezer, inhoud]) => /(^|,)\s*html\b/.test(kiezer.trim()) && /touch-action:\s*manipulation/.test(inhoud),
    )
    expect(opWortel).toBe(true)
  })

  it('elke link in de voet wijst naar een pagina die bestaat', () => {
    for (const { pad } of VOET_LINKS) {
      expect(existsSync(join('src/app', pad, 'page.tsx')), pad).toBe(true)
    }
    for (const pad of ['/over/', '/privacy/', '/contact/']) expect(VOET_LINKS.map((l) => l.pad)).toContain(pad)
  })

  it('een ervaring met een placeholder komt nooit op de startpagina', () => {
    expect(echteErvaringen([{ tekst: '[PLACEHOLDER: citaat]', wie: 'Sanne' }])).toEqual([])
    expect(echteErvaringen([{ tekst: '[citaat van Sanne]', wie: 'Sanne' }])).toEqual([])
    expect(echteErvaringen([{ tekst: 'TODO', wie: 'Sanne' }])).toEqual([])
    expect(echteErvaringen([{ tekst: 'Mijn zoon wil elke dag.', wie: '' }])).toEqual([])
    expect(echteErvaringen([{ tekst: 'Mijn zoon wil elke dag.', wie: 'Sanne, moeder' }])).toHaveLength(1)
    // Wat er nu in staat, is echt of leeg.
    expect(echteErvaringen()).toHaveLength(ERVARINGEN.length)
  })

  it('zonder verhaal van de maker: geen link, geen sitemap, wel noindex', () => {
    expect(makerKlaar({ kort: '', verhaal: [] })).toBe(false)
    expect(makerKlaar({ kort: '[PLACEHOLDER: wie]', verhaal: ['Zo begon het.'] })).toBe(false)
    expect(makerKlaar({ kort: 'Ik ben Kaj.', verhaal: ['Zo begon het.'] })).toBe(true)
    const klaar = makerKlaar(MAKER)
    expect(VOET_LINKS.some((l) => l.pad === '/over-schaakmaatje/')).toBe(klaar)
    expect(allePaginas().some((p) => p.pad === '/over-schaakmaatje/')).toBe(klaar)
  })

  it('de privacypagina legt elke telling uit die de teller kent', () => {
    // Zelfde lijst als TELLINGEN in opslag.php: een nieuwe telling zonder uitleg faalt hier.
    const php = readFileSync('public/teller/opslag.php', 'utf8').split('const TELLINGEN')[1].split('];')[0]
    const namen = [...php.matchAll(/^\s*'([^']+)' =>/gm)].map((m) => m[1]).sort()
    expect(namen.length).toBeGreaterThan(10)
    expect(Object.keys(TELLING_UITLEG).sort()).toEqual(namen)
  })

  it('de build vindt elke placeholder in de gebouwde site', () => {
    const uit = mkdtempSync(join(tmpdir(), 'placeholder-'))
    mkdirSync(join(uit, 'privacy'))
    mkdirSync(join(uit, 'contact'))
    writeFileSync(join(uit, 'privacy', 'index.html'), '<p>[PLACEHOLDER: naam]</p>')
    writeFileSync(join(uit, 'contact', 'index.html'), '<input placeholder="Je bericht">')
    expect(placeholderPaginas(uit)).toEqual(['/privacy/'])
  })

  it('de startpagina noemt de naam geen profiel, en het anker staat bij het formulier', () => {
    const welkom = readFileSync('src/app/Welkom.tsx', 'utf8')
    expect(welkom).toContain('href="#beginnen"')
    expect(welkom).not.toMatch(/>\s*Of maak eerst een profiel/)
    expect(welkom).not.toContain('id="beginnen"')
    expect(readFileSync('src/app/Thuis.tsx', 'utf8')).toContain('id="beginnen"')
  })
})
