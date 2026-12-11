import { describe, expect, it } from 'vitest'
import { ALLE_LESSEN, WERELDEN } from '@/content'
import { overzichtVan, type LesResultaat } from '@/progress/store'
import { WERELD_DIPLOMA, wereldDiplomaPad, wereldUitSlug } from '@/content/diplomas'
import { iosBrowser } from '@/ui/Beginscherm'
import { bestandsnaam } from '@/diploma/tekenDiploma'

const goed = (sterren: 0 | 1 | 2 | 3 = 3): LesResultaat => ({ sterren, fouten: 0, hints: 0, laatst: '2026-12-11' })
const wereldAf = (n: number) =>
  Object.fromEntries(WERELDEN.slice(0, n).flatMap((w) => w.lessen.map((l) => [l.id, goed()])))

describe('overzicht voor de ouder', () => {
  it('begint bij nul, in de eerste wereld', () => {
    const o = overzichtVan({})
    expect(o.wereldenAf).toBe(0)
    expect(o.werelden).toBe(WERELDEN.length)
    expect(o.lessen).toBe(ALLE_LESSEN.length)
    expect(o.nuBij.id).toBe(WERELDEN[0].id)
    expect(o.wereldDiplomas).toEqual([])
    expect(o.hoefijzers).toEqual([])
    expect(o.allesAf).toBe(false)
  })

  it('telt een wereld pas als af met minstens twee sterren per les', () => {
    const een = Object.fromEntries(WERELDEN[0].lessen.map((l) => [l.id, goed(1)]))
    const o = overzichtVan(een)
    expect(o.wereldenAf).toBe(0)
    expect(o.lessenAf).toBe(WERELDEN[0].lessen.length)
  })

  it('geeft een diploma per afgemaakte wereld en het brons na wereld 6', () => {
    const o = overzichtVan(wereldAf(7))
    expect(o.wereldenAf).toBe(7)
    expect(o.wereldDiplomas).toEqual(WERELDEN.slice(0, 7).map((w) => w.id))
    expect(o.hoefijzers).toEqual(['brons'])
    expect(o.nuBij.id).toBe(WERELDEN[7].id)
  })

  it('weet wanneer alles af is', () => {
    const o = overzichtVan(wereldAf(WERELDEN.length))
    expect(o.allesAf).toBe(true)
    expect(o.hoefijzers).toEqual(['brons', 'zilver', 'goud'])
  })
})

describe('wereld-diploma', () => {
  it('heeft voor elke wereld een eigen adres dat terug te lezen is', () => {
    for (const w of WERELDEN) {
      const pad = wereldDiplomaPad(w.id)
      expect(pad).toBe(`/diploma/${WERELD_DIPLOMA}${w.id}/`)
      expect(wereldUitSlug(pad.split('/')[2])).toBe(w.id)
    }
    expect(wereldUitSlug('brons')).toBeNull()
  })

  it('maakt een bestandsnaam zonder rare tekens', () => {
    for (const w of WERELDEN) expect(bestandsnaam(w.naam)).toMatch(/^[a-z0-9-]+\.png$/)
  })
})

describe('beginscherm op iOS', () => {
  const iphone = (extra: string) =>
    `Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) ${extra}`
  it('herkent Safari, Chrome en Edge, en laat Firefox en Android met rust', () => {
    expect(iosBrowser(iphone('Version/17.0 Mobile/15E148 Safari/604.1'), 5)).toBe('safari')
    expect(iosBrowser(iphone('CriOS/120.0 Mobile/15E148 Safari/604.1'), 5)).toBe('chrome')
    expect(iosBrowser(iphone('EdgiOS/120.0 Mobile/15E148 Safari/605.1.15'), 5)).toBe('chrome')
    expect(iosBrowser(iphone('FxiOS/120.0 Mobile/15E148 Safari/605.1.15'), 5)).toBeNull()
    expect(iosBrowser('Mozilla/5.0 (Linux; Android 14) Chrome/120 Mobile Safari/537.36', 5)).toBeNull()
  })
  it('ziet een iPad die zich als Mac meldt', () => {
    const mac = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15'
    expect(iosBrowser(mac, 5)).toBe('safari')
    expect(iosBrowser(mac, 0)).toBeNull()
  })
})
