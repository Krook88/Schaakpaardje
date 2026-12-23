import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { knipStukken, STUKVORM } from '@/board/pieces'
import { MetStukken, Stuk } from '@/board/Stuk'
import { STALSTUKKEN } from '@/content/stal'

/**
 * De stukken zijn een tekening en geen letterteken. Als teken maakte een iPhone van elke
 * pion een zwarte emoji, ook van die van wit, en leek je eigen pion die van de
 * tegenstander. Hier staat vast dat er geen teken meer op het scherm komt.
 */
const TEKEN = /[♔-♟]/u

describe('schaakstukken zijn getekend', () => {
  it('heeft voor elk stuk een eigen vorm', () => {
    expect(new Set(Object.values(STUKVORM).map((v) => v.omtrek)).size).toBe(6)
  })

  it('tekent wit en zwart in een andere kleur, zonder letterteken', () => {
    for (const stuk of Object.keys(STUKVORM) as (keyof typeof STUKVORM)[]) {
      const wit = renderToStaticMarkup(createElement(Stuk, { stuk, kleur: 'w' }))
      const zwart = renderToStaticMarkup(createElement(Stuk, { stuk, kleur: 'b' }))
      expect(wit).not.toBe(zwart)
      expect(wit).toContain(`data-stuk="w${stuk}"`)
      expect(wit + zwart).not.toMatch(TEKEN)
    }
  })

  it('maakt van een teken in de content het getekende stuk, met en zonder variantteken', () => {
    expect(knipStukken('♟️ Pion')).toEqual([{ stuk: 'p', kleur: 'b' }, ' Pion'])
    expect(knipStukken('♔♖')).toEqual([{ stuk: 'k', kleur: 'w' }, { stuk: 'r', kleur: 'w' }])
    expect(knipStukken('🗺️ Kaart')).toEqual(['🗺️ Kaart'])
  })

  it('tekent ook de stukken in de stal', () => {
    for (const vak of STALSTUKKEN.filter((v) => v.soort === 'stuk')) {
      const html = renderToStaticMarkup(createElement(MetStukken, { tekst: vak.teken }))
      expect(html, vak.id).toContain('data-stuk=')
      expect(html, vak.id).not.toMatch(/[♔-♟\uFE0E]/u)
    }
  })
})
