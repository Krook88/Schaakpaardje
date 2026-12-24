import { describe, expect, it } from 'vitest'
import { BIJNA, BIJNA_LOOP, BIJNA_VELD, PARTIJ_START, PIONNENSPEL_VERLOREN, PRIJS_LAATSTE, bijnaZinnen, klaarZinnen } from '../src/content/voice'
import { hadMeerdere, startOpgave, tik } from '../src/lesson/runner'

/** Kaj las "Kijk goed wat je tegenstander doet" terwijl hij zelf moest beginnen (december 2026). */
describe('Pip zegt wat bij het moment past', () => {
  it('bij de start van een partij wacht niemand op de tegenstander', () => {
    for (const z of PARTIJ_START) expect(z).not.toMatch(/tegenstander|de ander/i)
  })

  it('"de laatste" en "allemaal" alleen als er meer te vinden waren', () => {
    for (const ouder of [false, true])
      for (const z of klaarZinnen(ouder, false)) expect(z).not.toMatch(/laatste|allemaal|alles/i)
    expect(klaarZinnen(false, true)).toBe(PRIJS_LAATSTE)
  })

  it('één goede zet is niet "allemaal", twee geslagen pionnen wel', () => {
    const zet = startOpgave({ kind: 'move', fen: '8/8/8/8/r2Q4/8/8/8', from: 'd4', goed: ['a4'], vraag: 'x' })
    expect(hadMeerdere(tik(tik(zet, 'd4').stand, 'a4').stand)).toBe(false)
    let sla = startOpgave({ kind: 'captureAll', fen: '8/8/8/8/p2R3p/8/8/8', from: 'd4', vraag: 'x' })
    for (const v of ['d4', 'a4', 'a4', 'h4'] as const) sla = tik(sla, v).stand
    expect(sla.klaar).toBe(true)
    expect(hadMeerdere(sla)).toBe(true)
    let omweg = startOpgave({ kind: 'captureAll', fen: '8/8/8/8/p2R4/8/8/8', from: 'd4', vraag: 'x' })
    for (const v of ['d4', 'd5', 'd5', 'a5', 'a5', 'a4'] as const) omweg = tik(omweg, v).stand
    expect(omweg.klaar).toBe(true)
    expect(hadMeerdere(omweg)).toBe(false)
  })

  it('"die kan niet" alleen als het stuk daar echt niet heen kan', () => {
    for (const soort of ['quiz', 'move', 'regelZet', 'captureAll', 'tapSquares'])
      for (const ouder of [false, true])
        for (const z of bijnaZinnen(ouder, soort)) expect(z, soort).not.toMatch(/kan niet/)
    expect(bijnaZinnen(false, 'quiz')).toBe(BIJNA)
    expect(bijnaZinnen(false, 'tapSquares')).toContain(BIJNA_VELD[0])
    expect(bijnaZinnen(false, 'tapMoves')).toContain(BIJNA_LOOP[0])
  })

  it('geen "hij" voor Mila en Kiki', () => {
    expect(PIONNENSPEL_VERLOREN).not.toMatch(/\b(hij|zijn)\b/i)
  })
})
