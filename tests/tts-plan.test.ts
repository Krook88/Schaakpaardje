import { describe, expect, it } from 'vitest'
import { zinSleutel } from '@/audio/voice'
import { bestandsnaam, magLeegBeginnen, opruimen, plan, type Manifest } from '../scripts/tts-plan'

/**
 * De beslissingen van het renderscript. Hier kunnen opnames en credits stil verloren
 * gaan, dus elk geval dat de 78e review noemde staat hier vast.
 */
const V4 = 'eleven_v4'
const NIEUW = 'Een zin zonder opname.'
const OUD = 'Een zin met een v2-opname.'
const KLAAR = 'Een zin die al in v4 bestaat.'
const k = zinSleutel

function manifest(): Manifest {
  return {
    [k(OUD)]: { tekst: OUD, bytes: 1 },
    [k(KLAAR)]: { tekst: KLAAR, bytes: 1, model: V4, bestand: bestandsnaam(k(KLAAR), V4) },
  }
}

describe('wat er ingesproken wordt', () => {
  const opties = { model: V4, online: new Set([k(OUD), k(KLAAR)]), bestaat: () => false }

  it('eerst zinnen zonder opname, dan zinnen met een ander model; wat klaar is niet', () => {
    // De v2-zin staat vóór de nieuwe in de content, en moet toch achteraan.
    const p = plan([OUD, NIEUW, KLAAR], manifest(), opties)
    expect(p.ontbreekt).toEqual([NIEUW])
    expect(p.anderModel).toEqual([OUD])
  })

  it('laat een v2-regel in het manifest staan tot hij vervangen is', () => {
    const m = manifest()
    plan([OUD], m, opties)
    expect(m[k(OUD)]).toEqual({ tekst: OUD, bytes: 1 })
  })

  it('spreekt een zin opnieuw in als hij in het manifest staat maar nergens als bestand', () => {
    const p = plan([KLAAR], manifest(), { ...opties, online: new Set() })
    expect(p.ontbreekt).toEqual([KLAAR])
  })

  it('met --force alles, in de volgorde van de content', () => {
    expect(plan([OUD, NIEUW, KLAAR], manifest(), { ...opties, force: true }).ontbreekt).toEqual([OUD, NIEUW, KLAAR])
  })
})

describe('opruimen', () => {
  it('gooit alleen de oude opname weg als het manifest naar de nieuwe wijst', () => {
    const geldig = new Set([k(OUD), k(KLAAR)])
    const weg = opruimen([`${k(KLAAR)}.mp3`, bestandsnaam(k(KLAAR), V4), `${k(OUD)}.mp3`, 'manifest.json'], geldig, manifest())
    expect(weg.vervangen).toEqual([`${k(KLAAR)}.mp3`])
    expect(weg.opgeruimd).toEqual([])
  })

  it('ruimt een zin op die niet meer in de content staat', () => {
    const weg = opruimen(['deadbeef.mp3', `deadbeef.${V4}.mp3`], new Set(), {})
    expect(weg.opgeruimd).toEqual(['deadbeef.mp3', `deadbeef.${V4}.mp3`])
  })
})

describe('een 404 op het online manifest', () => {
  it('een nieuwe stem zonder opnames online mag leeg beginnen', () => {
    expect(magLeegBeginnen(404, 'berend', false)).toBe(true)
  })
  it('maar niet als er wel opnames van hem online staan: dan is het manifest zoek', () => {
    expect(magLeegBeginnen(404, 'berend', true)).toBe(false)
  })
  it('niet bij een andere fout dan 404', () => {
    expect(magLeegBeginnen(500, 'berend', false)).toBe(false)
  })
  it('en Pip nooit', () => {
    expect(magLeegBeginnen(404, 'pip', false)).toBe(false)
  })
})
