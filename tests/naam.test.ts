import { beforeEach, describe, expect, it, vi } from 'vitest'
import { EERST, NAMEN } from '@/content/namen'
import { naamLetter, naamSleutel } from '@/audio/naam'
import { namenPerSleutel } from '../scripts/namen-render'

/**
 * Pip zegt de naam van het kind ("Hoi Maartje!"). Besloten door Kaj, december 2026.
 *
 * Het belangrijkste hier is wat er NIET gebeurt: de naam gaat nooit over de lijn. De app
 * haalt het pakketje van de beginletter op en zoekt zelf. Elke test die fetch nadoet,
 * kijkt daarom ook naar de adressen die gevraagd zijn.
 */
describe('de namenlijst', () => {
  it('heeft geen dubbelen, en elke naam begint met a tot en met z', () => {
    expect(() => namenPerSleutel(NAMEN)).not.toThrow()
    expect(NAMEN.length).toBeGreaterThanOrEqual(1000)
  })

  it('kent de namen waar Kaj naar vroeg', () => {
    for (const naam of ['Maartje', 'Nova', 'Tygo']) expect(NAMEN).toContain(naam)
    // En die gaan voor bij het inspreken.
    expect([...EERST].sort()).toEqual(['Maartje', 'Nova', 'Tygo'])
    for (const naam of EERST) expect(NAMEN).toContain(naam)
  })

  it('schrijft namen met een hoofdletter, zoals op een kaartje', () => {
    for (const naam of NAMEN) expect(naam).toMatch(/^\p{Lu}[\p{L}-]+$/u)
  })

  it('zoekt zonder hoofdletters en accenten', () => {
    expect(naamSleutel('  ZOË ')).toBe('zoe')
    expect(naamSleutel('Loïs')).toBe('lois')
    expect(naamLetter('emile')).toBe('e')
    expect(naamLetter('1abc')).toBeNull()
  })
})

const NOVA = { model: 'eleven_v4', mp3: 'Tk9WQQ==' }

describe('de naam opzoeken', () => {
  let gevraagd: string[]
  beforeEach(() => {
    vi.resetModules()
    gevraagd = []
    vi.stubGlobal('fetch', async (url: string) => {
      gevraagd.push(url)
      return { ok: url.endsWith('/n.json'), json: async () => ({ nova: NOVA }) }
    })
  })

  it('vindt de naam in het pakketje van zijn beginletter', async () => {
    const { naamOpname } = await import('@/audio/naam')
    expect(await naamOpname('/audio', 'nova')).toBe(`data:audio/mpeg;base64,${NOVA.mp3}`)
    expect(gevraagd).toEqual(['/audio/namen/n.json'])
  })

  it('vindt de voornaam ook met een achternaam erachter, zonder een tweede letter te vragen', async () => {
    const { naamOpname } = await import('@/audio/naam')
    expect(await naamOpname('/audio/berend', 'Nova de Vries')).not.toBeNull()
    expect(gevraagd).toEqual(['/audio/berend/namen/n.json'])
  })

  it('geeft niets voor een naam die niet is ingesproken', async () => {
    const { naamOpname } = await import('@/audio/naam')
    expect(await naamOpname('/audio', 'Noortje')).toBeNull()
    expect(await naamOpname('/audio', '123')).toBeNull()
  })

  it('stuurt de naam nooit mee, ook niet in een adres', async () => {
    const { naamOpname } = await import('@/audio/naam')
    await naamOpname('/audio', 'Nova')
    await naamOpname('/audio', 'nova')
    for (const url of gevraagd) expect(url.toLowerCase()).not.toContain('nova')
    // En maar één keer: het pakketje wordt bewaard.
    expect(gevraagd).toHaveLength(1)
  })
})

describe('Pip begroet bij naam', () => {
  const ZIN = 'Welkom in mijn stal! Druk op de grote knop, dan gaan we samen beginnen.'
  let gespeeld: string[]
  let gezegd: string[]

  let tikken: (() => void)[] = []
  let weigerTot = 0
  async function opzetten(naamBestaat: boolean, eerstGeweigerd = 0) {
    tikken = []
    weigerTot = eerstGeweigerd
    vi.resetModules()
    gespeeld = []
    gezegd = []
    vi.stubGlobal('window', { speechSynthesis: { speak: (u: { text: string }) => gezegd.push(u.text), cancel() {}, getVoices: () => [] }, addEventListener: (naam: string, fn: () => void) => naam === 'pointerdown' && tikken.push(fn), removeEventListener() {} })
    vi.stubGlobal('speechSynthesis', { speak: (u: { text: string }) => gezegd.push(u.text), cancel() {}, getVoices: () => [] })
    const { zinSleutel } = await import('@/audio/voice')
    vi.stubGlobal('fetch', async (url: string) => ({
      ok: true,
      json: async () => (url.includes('/namen/') ? (naamBestaat ? { maartje: NOVA } : {}) : { [zinSleutel(ZIN)]: { tekst: ZIN } }),
    }))
    vi.stubGlobal(
      'Audio',
      class {
        playbackRate = 1
        ended = false
        luisteraars: Record<string, (() => void)[]> = {}
        constructor(public src: string) {}
        play() {
          if (weigerTot > 0) {
            weigerTot--
            const fout = new Error('nog niet getikt')
            fout.name = 'NotAllowedError'
            return Promise.reject(fout)
          }
          gespeeld.push(this.src.startsWith('data:') ? 'naam' : 'zin')
          // Na een tel klaar, zoals een echte korte opname.
          setTimeout(() => {
            this.ended = true
            this.luisteraars.ended?.forEach((f) => f())
          }, 0)
          return Promise.resolve()
        }
        pause() {
          this.luisteraars.pause?.forEach((f) => f())
        }
        addEventListener(naam: string, fn: () => void) {
          ;(this.luisteraars[naam] ??= []).push(fn)
        }
        removeEventListener() {}
      },
    )
    const mod = await import('@/audio/voice')
    mod.setVoiceConfig({ spraak: true, tempo: 1, ondertiteling: false })
    return mod
  }

  it('zegt eerst de naam en dan de zin', async () => {
    const { begroetMetNaam, speak } = await opzetten(true)
    begroetMetNaam('Maartje')
    await speak(ZIN)
    expect(gespeeld).toEqual(['naam', 'zin'])
  })

  it('zegt de naam maar één keer', async () => {
    const { begroetMetNaam, speak } = await opzetten(true)
    begroetMetNaam('Maartje')
    await speak(ZIN)
    await speak(ZIN)
    expect(gespeeld).toEqual(['naam', 'zin', 'zin'])
  })

  it('zegt een naam die niet is ingesproken niet, ook niet met de stem van het apparaat', async () => {
    const { begroetMetNaam, speak } = await opzetten(false)
    begroetMetNaam('Maartje')
    await speak(ZIN)
    expect(gespeeld).toEqual(['zin'])
    expect(gezegd.join(' ')).not.toContain('Maartje')
  })

  it('bewaart de naam voor de volgende zin als de eerste wordt afgebroken', async () => {
    const { begroetMetNaam, speak } = await opzetten(true)
    begroetMetNaam('Maartje')
    // Pip op het beginscherm begint vanzelf terwijl de eerste nog laadt.
    await Promise.all([speak(ZIN), speak(ZIN)])
    expect(gespeeld.filter((g) => g === 'naam')).toHaveLength(1)
    expect(gespeeld.at(-1)).toBe('zin')
  })

  it('zegt de zin niet meer als er tijdens de naam gestopt wordt', async () => {
    const { begroetMetNaam, speak, stopSpeaking } = await opzetten(true)
    begroetMetNaam('Maartje')
    const bezig = speak(ZIN)
    // Het kind tikt weg terwijl "Hoi Maartje!" nog klinkt.
    await new Promise((r) => setTimeout(r, 0))
    stopSpeaking()
    await bezig
    await new Promise((r) => setTimeout(r, 5))
    expect(gespeeld).not.toContain('zin')
    expect(gezegd).toEqual([])
  })

  it('zegt de zin niet als er gestopt wordt terwijl het pakketje nog laadt', async () => {
    const { begroetMetNaam, speak, stopSpeaking } = await opzetten(true)
    begroetMetNaam('Maartje')
    const bezig = speak(ZIN)
    stopSpeaking()
    await bezig
    expect(gespeeld).toEqual([])
  })

  it('begroet bij terugkomst één keer per bezoek, niet bij elke zin', async () => {
    const { speak } = await opzetten(true)
    await speak(ZIN, true, 'Maartje')
    await speak(ZIN, true, 'Maartje')
    expect(gespeeld).toEqual(['naam', 'zin', 'zin'])
  })

  it('begroet na een nieuw profiel niet nog eens bij terugkomst op het beginscherm', async () => {
    const { begroetMetNaam, speak } = await opzetten(true)
    begroetMetNaam('Maartje')
    await speak(ZIN, false, 'Maartje')
    await speak(ZIN, false, 'Maartje')
    expect(gespeeld.filter((g) => g === 'naam')).toHaveLength(1)
  })

  it('zegt de naam alsnog als de browser eerst weigerde en het kind dan tikt', async () => {
    // Naam en zin allebei geweigerd: de zin wacht op de eerste tik, en de naam hoort erbij.
    const { speak } = await opzetten(true, 2)
    await speak(ZIN, false, 'Maartje')
    expect(gespeeld).toEqual([])
    tikken.forEach((f) => f())
    await new Promise((r) => setTimeout(r, 20))
    expect(gespeeld).toEqual(['naam', 'zin'])
  })
})
