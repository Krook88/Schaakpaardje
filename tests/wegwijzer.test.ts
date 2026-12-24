import { describe, expect, it } from 'vitest'
import { isNieuweling, isZetOpgave, nogNooitGezet } from '../src/lesson/wegwijzer'
import { ALLE_LESSEN } from '../src/content'
import { alleOpgaven } from '../src/content/types'
import * as voice from '../src/content/voice'

describe('Pip legt de knoppen uit', () => {
  it('alleen zolang er nog geen les met twee sterren is', () => {
    expect(isNieuweling({})).toBe(true)
    expect(isNieuweling({ 'weide-1': { sterren: 1 } })).toBe(true)
    expect(isNieuweling({ 'weide-1': { sterren: 2 } })).toBe(false)
  })

  it('hoe je zet, tot er een les met een zet af is', () => {
    const zonder = ALLE_LESSEN.find((l) => !alleOpgaven(l).some(isZetOpgave))!
    const met = ALLE_LESSEN.find((l) => alleOpgaven(l).some(isZetOpgave))!
    expect(nogNooitGezet({ [zonder.id]: { sterren: 3 } })).toBe(true)
    expect(nogNooitGezet({ [met.id]: { sterren: 1 } })).toBe(false)
  })

  it('noemt nooit een kleur: die verschilt per thema', () => {
    for (const [naam, zin] of Object.entries(voice))
      if (/^(KNOP|ZO_ZET)/.test(naam)) expect(zin).not.toMatch(/oranje|bruin|groen|geel/i)
  })
})
