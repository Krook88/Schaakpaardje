/**
 * De naam van het kind, door Pip zelf uitgesproken ("Hoi Maartje!"), zonder dat de naam
 * het apparaat verlaat. Besloten door Kaj, december 2026.
 *
 * Een vaste lijst van zo'n duizend voornamen is vooraf ingesproken (src/content/namen.ts,
 * scripts/namen-render.ts). Per beginletter staan alle opnames in één pakketje:
 * /audio/namen/m.json, en voor Berend /audio/berend/namen/m.json. De app haalt het hele
 * pakketje van die letter op en zoekt de naam er zelf in. De server ziet dus hoogstens de
 * "m", nooit "Maartje"; ook geen hash van de naam, want die is met de lijst terug te
 * rekenen.
 *
 * Een naam die niet in de lijst staat, zegt Pip niet. Nooit via de stem van het apparaat:
 * die kan in Chrome via Google lopen, en dan ging de naam alsnog naar buiten.
 */

/** "Zoë", "zoe " en "ZOE" worden allemaal "zoe". Ook gebruikt door het inspreekscript. */
export function naamSleutel(naam: string): string {
  return naam
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
}

/** De letter van het pakketje, of null als de naam niet met a tot en met z begint. */
export function naamLetter(sleutel: string): string | null {
  const l = sleutel.charAt(0)
  return /^[a-z]$/.test(l) ? l : null
}

/** Wat Pip zegt. Eén zin, zodat de naam klinkt als een begroeting en niet als een los woord. */
export function naamBegroeting(naam: string): string {
  return `Hoi ${naam}!`
}

export type NaamPakket = Record<string, { model?: string; mp3: string }>

/** Per map en letter de lopende ophaalactie, zoals bij de manifesten in voice.ts. */
const pakketten = new Map<string, Promise<NaamPakket | null>>()

function laadPakket(map: string, letter: string): Promise<NaamPakket | null> {
  const adres = `${map}/namen/${letter}.json`
  const lopend = pakketten.get(adres)
  if (lopend) return lopend
  const belofte = (async () => {
    try {
      const res = await fetch(adres, { cache: 'no-cache' })
      return res.ok ? ((await res.json()) as NaamPakket) : null
    } catch {
      // Offline of wifi weg: de volgende keer opnieuw proberen.
      pakketten.delete(adres)
      return null
    }
  })()
  pakketten.set(adres, belofte)
  return belofte
}

/**
 * De opname van deze naam als data-adres, of null. Eerst de hele naam ("Anne-Sophie"),
 * anders het eerste woord ("Nova de Vries" wordt "Nova").
 */
export async function naamOpname(map: string, naam: string): Promise<string | null> {
  const heel = naamSleutel(naam)
  const kandidaten = [...new Set([heel, heel.split(' ')[0]])].filter(Boolean)
  for (const sleutel of kandidaten) {
    const letter = naamLetter(sleutel)
    if (!letter) continue
    const pakket = await laadPakket(map, letter)
    const regel = pakket?.[sleutel]
    if (regel && typeof regel.mp3 === 'string' && /^[A-Za-z0-9+/=]+$/.test(regel.mp3)) {
      return `data:audio/mpeg;base64,${regel.mp3}`
    }
  }
  return null
}

/** Alleen ophalen, zodat het pakketje er al is als het kind op "Beginnen" tikt. */
export function haalNaamVooruit(map: string, naam: string): void {
  const letter = naamLetter(naamSleutel(naam))
  if (letter) void laadPakket(map, letter)
}
