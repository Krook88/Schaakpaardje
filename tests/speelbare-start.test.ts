import { describe, expect, it } from 'vitest'
import { Game } from '../src/engine/game'
import { OPSTELLING } from '../src/play/opstellingen'
import { minispelMet } from '../src/play/minispellen'

/** Twee fouten die geen enkele controle zag (86e review, december 2026). */
describe('elke partij en elk rondje begint met iets te spelen', () => {
  it('geen tegenstander staat na de eerste zet al mat', () => {
    for (const [id, o] of Object.entries(OPSTELLING)) {
      const begin = new Game(o.fen)
      for (const z of begin.legalMoves()) {
        const na = begin.clone()
        na.move(z.from, z.to)
        expect(na.status().over, `${id}: ${z.from}-${z.to}`).toBe(false)
      }
    }
  })

  it('hongerig paardje heeft steeds meer pionnen, en niet steeds dezelfde stelling', () => {
    const spel = minispelMet('hongerig-paardje')!
    const stellingen = new Set<string>()
    for (let i = 0; i < 60; i++) {
      const niveau = 1 + (i % 6)
      const o = spel.maakOpgave(niveau)
      if (o.kind !== 'captureAll') throw new Error(o.kind)
      expect((o.fen.match(/p/g) ?? []).length).toBe(Math.min(1 + niveau, 6))
      stellingen.add(o.fen)
    }
    expect(stellingen.size).toBeGreaterThan(30)
  })
})
