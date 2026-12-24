import { describe, expect, it } from 'vitest'
import { BOTS } from '@/engine/bots'
import { botBegroeting } from '@/content/botzinnen'
import { STALSTUKKEN, stalTelling, stalZin } from '@/content/stal'
import { alleZinnen } from '@/content/validate'

/**
 * Zinnen met een naam of een getal erin werden in het scherm samengesteld en stonden dus
 * niet in de lijst om in te spreken. Kaj hoorde daardoor de robotstem aan het begin van
 * een partijtje. Wat het scherm kan zeggen, moet het inspreekscript kennen.
 */
describe('samengestelde zinnen worden ook ingesproken', () => {
  const ingesproken = new Set(alleZinnen())

  it('de begroeting van elke tegenstander', () => {
    expect(BOTS.length).toBe(7)
    expect(BOTS.map(botBegroeting).filter((z) => !ingesproken.has(z))).toEqual([])
  })

  it('alles wat Pip in de stal zegt, bij elk vak en elke stand', () => {
    const zinnen = STALSTUKKEN.flatMap((v, i) => [stalZin(v, true), stalZin(v, false), stalTelling(i)])
    expect(zinnen.filter((z) => !ingesproken.has(z))).toEqual([])
  })
})
