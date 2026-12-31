import { afterEach, describe, expect, it, vi } from 'vitest'
import { telToestel, toestelVan } from '@/progress/toestel'

const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15'
const LINUX = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/130.0 Safari/537.36'

describe('waar wordt op gespeeld', () => {
  afterEach(() => vi.unstubAllGlobals())

  it.each([
    ['iPhone', 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Mobile/15E148 Safari/604.1', 5, 'telefoon', 'ios'],
    ['iPad die zich als Mac meldt', MAC, 5, 'tablet', 'ios'],
    ['Mac', MAC, 0, 'computer', 'mac'],
    ['Android-telefoon', 'Mozilla/5.0 (Linux; Android 14; Pixel 8) Chrome/130.0 Mobile Safari/537.36', 5, 'telefoon', 'android'],
    ['Android-tablet', 'Mozilla/5.0 (Linux; Android 14; SM-X200) Chrome/130.0 Safari/537.36', 5, 'tablet', 'android'],
    ['Android-tablet met computerversie', LINUX, 5, 'tablet', 'android'],
    ['Linux-computer', LINUX, 0, 'computer', 'anders'],
    ['Windows met touchscherm', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130.0', 10, 'computer', 'windows'],
    ['Chromebook met touchscherm', 'Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) Chrome/130.0', 10, 'computer', 'chromebook'],
  ])('%s', (_naam, ua, punten, toestel, systeem) => {
    expect(toestelVan(ua, punten)).toEqual({ toestel, systeem })
  })

  it('stuurt alleen de grove klassen, niets uit de User-Agent zelf', () => {
    const verstuurd: { props: unknown }[] = []
    vi.stubGlobal('window', { location: { hostname: 'schaakmaatje.nl', pathname: '/' }, matchMedia: () => ({ matches: true }) })
    vi.stubGlobal('navigator', { userAgent: 'Mozilla/5.0 (Linux; Android 14; SM-X200) Chrome/130.0 Safari/537.36', maxTouchPoints: 5 })
    vi.stubGlobal('fetch', (_: string, init: { body: string }) => {
      verstuurd.push(JSON.parse(init.body))
      return Promise.resolve(new Response(null, { status: 204 }))
    })
    telToestel('les af')
    expect(verstuurd.map((v) => v.props)).toEqual([{ moment: 'les af', toestel: 'tablet', systeem: 'android', open: 'app' }])
    // Geen scherm: anders ligt het toestel naast een les.
    expect(Object.keys(verstuurd[0]).sort()).toEqual(['name', 'props'])
    expect(JSON.stringify(verstuurd)).not.toContain('SM-X200')
  })
})
