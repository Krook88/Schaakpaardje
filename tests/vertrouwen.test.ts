import { describe, expect, it } from 'vitest'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { ERVARINGEN, echteErvaringen } from '@/content/ervaringen'
import { VOET_LINKS } from '@/ui/Voet'

/**
 * Fase 1 van december 2026: vertrouwen bij ouders. Wat hier staat, is makkelijk per
 * ongeluk terug te draaien en valt dan niemand op.
 */
describe('vertrouwen', () => {
  it('zoomen kan: geen maximum-scale in de viewport', () => {
    // Met maximum-scale=1 kon een slechtziende ouder niet inzoomen (WCAG 1.4.4).
    const layout = readFileSync('src/app/layout.tsx', 'utf8')
    const viewport = layout.split('export const viewport')[1].split('}')[0]
    expect(viewport).not.toMatch(/maximumScale|userScalable/)
  })

  it('een dubbele tik zoomt niet, ook zonder maximum-scale', () => {
    const css = readFileSync('src/ui/globals.css', 'utf8')
    expect(css).toMatch(/html, body \{ touch-action: manipulation; \}/)
  })

  it('elke link in de voet wijst naar een pagina die bestaat', () => {
    for (const { pad } of VOET_LINKS) {
      expect(existsSync(join('src/app', pad, 'page.tsx')), pad).toBe(true)
    }
    expect(VOET_LINKS.map((l) => l.naam)).toEqual(['Over Schaakmaatje', 'Voor ouders', 'Privacy', 'Contact'])
  })

  it('een ervaring met een placeholder komt nooit op de startpagina', () => {
    expect(echteErvaringen([{ tekst: '[PLACEHOLDER: citaat]', wie: 'Sanne' }])).toEqual([])
    expect(echteErvaringen([{ tekst: 'Mijn zoon wil elke dag.', wie: '' }])).toEqual([])
    expect(echteErvaringen([{ tekst: 'Mijn zoon wil elke dag.', wie: 'Sanne, moeder' }])).toHaveLength(1)
    // Wat er nu in staat, is echt of leeg.
    expect(echteErvaringen()).toHaveLength(ERVARINGEN.length)
  })

  it('de startpagina noemt de naam geen profiel, naast "Geen account"', () => {
    const welkom = readFileSync('src/app/Welkom.tsx', 'utf8')
    expect(welkom).toContain('href="#beginnen"')
    expect(welkom).toContain('Of kies eerst een naam voor je kind')
    expect(welkom).not.toMatch(/>\s*Of maak eerst een profiel/)
    // Het doel van het anker staat bij het formulier, niet onderaan Welkom.
    expect(welkom).not.toContain('id="beginnen"')
    expect(readFileSync('src/app/Thuis.tsx', 'utf8')).toContain('id="beginnen"')
  })
})
