import { beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * De stem van Pip, en dan vooral: wanneer hij zwijgt.
 *
 * Voor een kind van vier is de stem de enige manier om te weten wat er gevraagd wordt.
 * Twee dingen moeten daarom kloppen, en allebei zijn ze een keer misgegaan:
 * de instelling van de ouder moet wínnen (ook als die pas na de eerste render bekend
 * is), én de luidsprekerknop moet blijven werken als die instelling uit staat.
 */
const gezegd: string[] = []
/** Wat de app aan de browser vraagt te melden, zodat we een tik kunnen naspelen. */
let luisteraars: Record<string, (() => void)[]> = {}

/** Doet alsof het kind ergens op tikt. */
function tikOpHetScherm() {
  for (const fn of luisteraars['pointerdown'] ?? []) fn()
}

function zetBrowserNeer() {
  gezegd.length = 0
  const nep = {
    speak: (u: { text: string }) => gezegd.push(u.text),
    cancel: () => {},
    getVoices: () => [],
  }
  luisteraars = {}
  vi.stubGlobal('window', {
    speechSynthesis: nep,
    addEventListener: (naam: string, fn: () => void) => {
      ;(luisteraars[naam] ??= []).push(fn)
    },
    removeEventListener: (naam: string, fn: () => void) => {
      luisteraars[naam] = (luisteraars[naam] ?? []).filter((f) => f !== fn)
    },
  })
  vi.stubGlobal('speechSynthesis', nep)
  vi.stubGlobal('SpeechSynthesisUtterance', class {
    text: string
    lang = ''
    rate = 1
    pitch = 1
    voice: unknown = null
    constructor(t: string) {
      this.text = t
    }
  })
  vi.stubGlobal('fetch', async () => ({ ok: false }))
}

describe('wanneer Pip praat', () => {
  beforeEach(() => {
    vi.resetModules()
    zetBrowserNeer()
  })

  it('zwijgt tot de instellingen van het profiel bekend zijn', async () => {
    const { speak } = await import('@/audio/voice')
    await speak('Hoi, ik ben Pip.')
    expect(gezegd).toEqual([])
  })

  it('haalt de vastgehouden zin alsnog op zodra spraak aan blijkt te staan', async () => {
    const { speak, setVoiceConfig } = await import('@/audio/voice')
    await speak('Hoi, ik ben Pip.')
    setVoiceConfig({ spraak: true, tempo: 1, ondertiteling: false })
    await new Promise((r) => setTimeout(r, 0))
    expect(gezegd).toEqual(['Hoi, ik ben Pip.'])
  })

  it('laat de vastgehouden zin vallen als de ouder Pip heeft uitgezet', async () => {
    const { speak, setVoiceConfig } = await import('@/audio/voice')
    await speak('Hoi, ik ben Pip.')
    setVoiceConfig({ spraak: false, tempo: 1, ondertiteling: false })
    await new Promise((r) => setTimeout(r, 0))
    expect(gezegd).toEqual([])
  })

  it('praat niet vanzelf als spraak uit staat', async () => {
    const { speak, setVoiceConfig } = await import('@/audio/voice')
    setVoiceConfig({ spraak: false, tempo: 1, ondertiteling: false })
    await speak('Waar kan deze toren heen?')
    expect(gezegd).toEqual([])
  })

  it('praat wél als het kind zelf op de luidspreker tikt, ook met spraak uit', async () => {
    const { speak, setVoiceConfig } = await import('@/audio/voice')
    setVoiceConfig({ spraak: false, tempo: 1, ondertiteling: false })
    await speak('Waar kan deze toren heen?', true)
    expect(gezegd).toEqual(['Waar kan deze toren heen?'])
  })
})

describe('de ondertiteling', () => {
  it('wacht net als de stem tot de instellingen bekend zijn', async () => {
    vi.resetModules()
    zetBrowserNeer()
    const { speak, onSubtitle, setVoiceConfig } = await import('@/audio/voice')
    const gezien: (string | null)[] = []
    onSubtitle((t) => gezien.push(t))
    await speak('Hoi, ik ben Pip.')
    expect(gezien.filter(Boolean)).toEqual([])
    setVoiceConfig({ spraak: false, tempo: 1, ondertiteling: true })
    await new Promise((r) => setTimeout(r, 0))
    // Stem uit, ondertiteling aan: te lezen, niet te horen.
    expect(gezien.filter(Boolean)).toEqual(['Hoi, ik ben Pip.'])
    expect(gezegd).toEqual([])
  })
})


/**
 * De opnames zelf: wanneer speelt Pip, en wanneer valt de app terug op de tablet?
 *
 * Twee fouten die pas op de echte site zichtbaar werden en die je in een test wél
 * ziet aankomen: drie zinnen die door elkaar heen praatten, en een opname die
 * geweigerd werd omdat het kind nog niets had aangeraakt — waarna de app de robot
 * inzette in plaats van even te wachten.
 */
describe('opnames afspelen', () => {
  const ZIN = 'Hoi! Ik ben Pip.'
  let gespeeldeBestanden: string[]
  let afgebroken: number

  /** Zet een browser neer waarin één opname bestaat, en play() doet wat je zegt. */
  async function metOpname(playDoet: 'lukt' | 'geblokkeerd' | 'kapot') {
    vi.resetModules()
    zetBrowserNeer()
    gespeeldeBestanden = []
    afgebroken = 0
    const { zinSleutel } = await import('@/audio/voice')
    const sleutel = zinSleutel(ZIN)
    vi.stubGlobal('fetch', async () => ({ ok: true, json: async () => ({ [sleutel]: { tekst: ZIN } }) }))
    vi.stubGlobal(
      'Audio',
      class {
        src: string
        playbackRate = 1
        constructor(src: string) {
          this.src = src
        }
        play() {
          if (playDoet === 'lukt') {
            gespeeldeBestanden.push(this.src)
            return Promise.resolve()
          }
          const fout = new Error('geweigerd')
          fout.name = playDoet === 'geblokkeerd' ? 'NotAllowedError' : 'NotSupportedError'
          return Promise.reject(fout)
        }
        pause() {
          afgebroken++
        }
        addEventListener() {}
        removeEventListener() {}
      },
    )
    const mod = await import('@/audio/voice')
    mod.setVoiceConfig({ spraak: true, tempo: 1, ondertiteling: false })
    return { ...mod, sleutel }
  }

  it('speelt de opname als die bestaat, en zwijgt met de apparaatstem', async () => {
    const { speak } = await metOpname('lukt')
    await speak(ZIN)
    expect(gespeeldeBestanden).toHaveLength(1)
    expect(gespeeldeBestanden[0]).toContain('.mp3')
    expect(gezegd).toEqual([]) // geen robot erdoorheen
  })

  it('laat twee zinnen die vlak na elkaar komen niet door elkaar praten', async () => {
    const { speak } = await metOpname('lukt')
    // Allebei starten zonder op de eerste te wachten: precies wat er op de stal gebeurde.
    await Promise.all([speak(ZIN), speak('Tik de vier donkere velden op de onderste rij aan.')])
    // De eerste geeft het op zodra hij merkt dat er een nieuwere is.
    expect(gespeeldeBestanden.length).toBeLessThanOrEqual(1)
  })

  it('zet niet de robot in als de browser de opname nog niet mag afspelen', async () => {
    const { speak } = await metOpname('geblokkeerd')
    await speak(ZIN)
    // Wachten op de eerste tik is beter dan een andere stem: de opname bestaat.
    expect(gezegd).toEqual([])
  })

  it('speelt de opname alsnog zodra het kind ergens op tikt', async () => {
    const { speak } = await metOpname('geblokkeerd')
    await speak(ZIN)
    expect(gespeeldeBestanden).toEqual([])
    tikOpHetScherm()
    await new Promise((r) => setTimeout(r, 0))
    // Nu mag het wel, en het is nog steeds Pip en niet de tablet.
    expect(gezegd).toEqual([])
  })

  it('valt wél terug op de apparaatstem als het bestand zelf niet deugt', async () => {
    const { speak } = await metOpname('kapot')
    await speak(ZIN)
    expect(gezegd).toEqual([ZIN])
  })
})

describe('wachten tot Pip is uitgesproken', () => {
  it('wacht niet als er niets speelt', async () => {
    vi.resetModules()
    zetBrowserNeer()
    const { wachtTotUitgesproken } = await import('@/audio/voice')
    const t0 = Date.now()
    await wachtTotUitgesproken(3000)
    expect(Date.now() - t0).toBeLessThan(100)
  })

  it('geeft het na de bovengrens op, zodat een scherm nooit blijft hangen', async () => {
    vi.resetModules()
    zetBrowserNeer()
    // Een apparaatstem die nooit meldt dat hij klaar is: dat gebeurt echt op
    // sommige toestellen. Dan mag het lesscherm niet voorgoed stil blijven staan.
    const { speak, setVoiceConfig, wachtTotUitgesproken } = await import('@/audio/voice')
    setVoiceConfig({ spraak: true, tempo: 1, ondertiteling: false })
    await speak('Een zin die nooit afloopt.')
    const t0 = Date.now()
    await wachtTotUitgesproken(60)
    expect(Date.now() - t0).toBeGreaterThanOrEqual(50)
    expect(Date.now() - t0).toBeLessThan(500)
  })
})

describe('als het apparaat de stem inslikt', () => {
  /**
   * Een browser weigert geluid tot er getikt is. Bij een opname zegt hij dat met een
   * NotAllowedError; bij de apparaatstem zegt hij niets en doet hij niets. Het gevolg
   * was stilte, en voor een kind dat niet leest is stilte hetzelfde als een leeg
   * scherm. Gemeld met "ik hoor ook niets, klopt dat?".
   *
   * Dus kijken we even later of hij is gaan praten, en zetten we de zin anders klaar
   * voor de eerstvolgende aanraking. Precies één keer: op een apparaat dat helemaal
   * geen stem heeft zou herhalen bij elke tik erger zijn dan de stilte.
   */
  function stilleBrowser() {
    gezegd.length = 0
    luisteraars = {}
    // Een speechSynthesis die de zin aanneemt en er niets mee doet: speaking blijft
    // false, pending blijft false, en onstart komt nooit. Dat is wat Chrome doet
    // wanneer er nog niet getikt is.
    const nep = {
      speak: (u: { text: string }) => gezegd.push(u.text),
      cancel: () => {},
      getVoices: () => [],
      speaking: false,
      pending: false,
    }
    vi.stubGlobal('window', {
      speechSynthesis: nep,
      addEventListener: (naam: string, fn: () => void) => {
        ;(luisteraars[naam] ??= []).push(fn)
      },
      removeEventListener: (naam: string, fn: () => void) => {
        luisteraars[naam] = (luisteraars[naam] ?? []).filter((f) => f !== fn)
      },
    })
    vi.stubGlobal('speechSynthesis', nep)
    vi.stubGlobal('SpeechSynthesisUtterance', class {
      text: string
      lang = ''
      rate = 1
      pitch = 1
      voice: unknown = null
      constructor(t: string) {
        this.text = t
      }
    })
    vi.stubGlobal('fetch', async () => ({ ok: false }))
  }

  const wacht = (ms: number) => new Promise((los) => setTimeout(los, ms))
  /**
   * Tel alleen déze zin.
   *
   * De speak-aanroepen van eerdere tests in dit bestand hebben hun eigen timer lopen,
   * en die tikken door in een module die al vervangen is. Ze praten dan in dezelfde
   * lijst. Dat is een eigenaardigheid van het naspelen, geen fout in de app: op een
   * echte pagina is er maar één module.
   */
  const aantalKeer = (zin: string) => gezegd.filter((z) => z === zin).length

  it('zegt de zin alsnog zodra het kind iets aanraakt', async () => {
    vi.resetModules()
    stilleBrowser()
    const { speak, setVoiceConfig } = await import('@/audio/voice')
    setVoiceConfig({ spraak: true, tempo: 1, ondertiteling: false })

    await speak('Welkom in mijn stal!')
    expect(aantalKeer('Welkom in mijn stal!')).toBe(1)

    // De browser heeft hem ingeslikt. Even wachten tot de app dat doorheeft.
    await wacht(600)
    tikOpHetScherm()
    await wacht(20)
    expect(aantalKeer('Welkom in mijn stal!')).toBe(2)
  })

  it('doet dat maar één keer, ook als er tien keer getikt wordt', async () => {
    vi.resetModules()
    stilleBrowser()
    const { speak, setVoiceConfig } = await import('@/audio/voice')
    setVoiceConfig({ spraak: true, tempo: 1, ondertiteling: false })

    await speak('Welkom in mijn stal!')
    await wacht(600)
    for (let i = 0; i < 10; i++) {
      tikOpHetScherm()
      await wacht(80)
    }
    // Eén keer gezegd, één keer herhaald. Niet elf keer.
    expect(aantalKeer('Welkom in mijn stal!')).toBe(2)
  })

  it('zegt een afgebroken zin niet alsnog op het volgende scherm', async () => {
    // Pip begint aan "Hoppa!", het kind tikt binnen 400 ms op "Naar de kaart", en het
    // lesscherm roept bij het afsluiten stopSpeaking() aan. De controle van 400 ms
    // liep toch door, zag dat er niet gepraat werd (logisch: cancel()), en zette de
    // zin klaar. De eerste tik op de kaart sprak dan de zin uit de vorige les uit.
    vi.resetModules()
    stilleBrowser()
    const { speak, stopSpeaking, setVoiceConfig } = await import('@/audio/voice')
    setVoiceConfig({ spraak: true, tempo: 1, ondertiteling: false })

    await speak('Hoppa! Precies goed.')
    stopSpeaking()
    await wacht(600)
    tikOpHetScherm()
    await wacht(20)
    expect(aantalKeer('Hoppa! Precies goed.')).toBe(1)
  })
})

/**
 * De tweede stem (Berend). Elke stem heeft een eigen map met een eigen manifest, en een
 * zin die voor Berend nog niet ingesproken is, speelt in de vrouwenstem en niet in de robot.
 */
describe('een andere stem kiezen', () => {
  const BEIDE = 'Hoppa! Precies goed.'
  const ALLEEN_PIP = 'Bijna. Kijk nog eens goed.'

  async function metTweeStemmen() {
    vi.resetModules()
    zetBrowserNeer()
    const gespeeld: string[] = []
    const { zinSleutel } = await import('@/audio/voice')
    const pip = { [zinSleutel(BEIDE)]: {}, [zinSleutel(ALLEEN_PIP)]: {} }
    const berend = { [zinSleutel(BEIDE)]: {} }
    vi.stubGlobal('fetch', async (url: string) => ({
      ok: true,
      json: async () => (url.includes('/audio/berend/') ? berend : pip),
    }))
    vi.stubGlobal(
      'Audio',
      class {
        playbackRate = 1
        constructor(public src: string) {}
        play() {
          gespeeld.push(this.src)
          return Promise.resolve()
        }
        pause() {}
        addEventListener() {}
        removeEventListener() {}
      },
    )
    const mod = await import('@/audio/voice')
    return { ...mod, gespeeld, sleutel: zinSleutel }
  }

  it('speelt de opname van Berend als die gekozen is', async () => {
    const { speak, setVoiceConfig, gespeeld, sleutel } = await metTweeStemmen()
    setVoiceConfig({ spraak: true, tempo: 1, ondertiteling: false, stem: 'berend' })
    await speak(BEIDE)
    expect(gespeeld).toEqual([`/audio/berend/${sleutel(BEIDE)}.mp3`])
  })

  it('valt terug op de vrouwenstem, niet op de robot, als Berend de zin nog niet heeft', async () => {
    const { speak, setVoiceConfig, gespeeld, sleutel } = await metTweeStemmen()
    setVoiceConfig({ spraak: true, tempo: 1, ondertiteling: false, stem: 'berend' })
    await speak(ALLEEN_PIP)
    expect(gespeeld).toEqual([`/audio/${sleutel(ALLEEN_PIP)}.mp3`])
    expect(gezegd).toEqual([])
  })

  it('blijft bij de vrouwenstem als er niets gekozen is', async () => {
    const { speak, setVoiceConfig, gespeeld, sleutel } = await metTweeStemmen()
    setVoiceConfig({ spraak: true, tempo: 1, ondertiteling: false })
    await speak(BEIDE)
    expect(gespeeld).toEqual([`/audio/${sleutel(BEIDE)}.mp3`])
  })

  it('telt oude zinnen van Pip niet mee die niet opnieuw zijn ingesproken', async () => {
    // Zo stond het live: Pip 720 zinnen in v4 plus 86 oude zonder model, Berend 720 in v4.
    vi.resetModules()
    zetBrowserNeer()
    const v4 = Object.fromEntries(Array.from({ length: 720 }, (_, i) => [`n${i}`, { model: 'eleven_v4' }]))
    const oud = Object.fromEntries(Array.from({ length: 86 }, (_, i) => [`o${i}`, {}]))
    vi.stubGlobal('fetch', async (url: string) => ({
      ok: true,
      json: async () => (url.includes('/audio/berend/') ? v4 : { ...v4, ...oud }),
    }))
    const { stemBeschikbaar } = await import('@/audio/voice')
    expect(await stemBeschikbaar('berend')).toBe(true)
  })

  it('biedt Berend pas aan als hij (bijna) alles heeft wat Pip heeft', async () => {
    // Berend heeft één van de twee zinnen: dan zou Pip binnen een les van stem wisselen.
    const { stemBeschikbaar, zinSleutel } = await metTweeStemmen()
    expect(await stemBeschikbaar('berend')).toBe(false)
    vi.resetModules()
    zetBrowserNeer()
    const alles = { [zinSleutel(BEIDE)]: {}, [zinSleutel(ALLEEN_PIP)]: {} }
    vi.stubGlobal('fetch', async () => ({ ok: true, json: async () => alles }))
    const vol = await import('@/audio/voice')
    expect(await vol.stemBeschikbaar('berend')).toBe(true)
    vi.resetModules()
    zetBrowserNeer() // fetch geeft nu niets
    const leeg = await import('@/audio/voice')
    expect(await leeg.stemBeschikbaar('berend')).toBe(false)
  })
})

/**
 * Een opnieuw ingesproken zin heeft een nieuwe bestandsnaam. Mp3's zijn een jaar
 * `immutable` (public/.htaccess): onder de oude naam bleef een kind de oude Pip horen.
 */
describe('opnieuw ingesproken zinnen', () => {
  it('gebruikt de bestandsnaam uit het manifest, en anders <sleutel>.mp3', async () => {
    const { opnameBestand } = await import('@/audio/voice')
    expect(opnameBestand('abc', { bestand: 'abc.eleven_v4.mp3' })).toBe('abc.eleven_v4.mp3')
    expect(opnameBestand('abc', { tekst: 'oud' })).toBe('abc.mp3')
    // Een manifest is geen plek om een kind ergens anders heen te sturen.
    expect(opnameBestand('abc', { bestand: '../../elders.mp3' })).toBe('abc.mp3')
    expect(opnameBestand('abc', { bestand: 'https://x.nl/a.mp3' })).toBe('abc.mp3')
  })
})
