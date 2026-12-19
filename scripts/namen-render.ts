/**
 * Spreekt de voornamen uit src/content/namen.ts in ("Hoi Maartje!"), per stem, en zet ze in
 * pakketjes per beginletter: public/audio/namen/m.json, public/audio/berend/namen/m.json.
 * Waarom pakketjes en geen losse mp3's: zie src/audio/naam.ts. Kort: dan ziet de server
 * alleen de beginletter, nooit de naam.
 *
 *   npx tsx scripts/namen-render.ts --stem pip --vanaf https://schaakmaatje.nl --budget 12000
 *   npx tsx scripts/namen-render.ts --stem berend --vanaf https://schaakmaatje.nl --dry
 *
 * Met --vanaf haalt hij eerst de pakketjes van de site op: wat daar al met hetzelfde model
 * in staat, wordt niet opnieuw betaald. Een naam die uit de lijst is gehaald, valt uit het
 * pakketje. Er worden altijd alle 26 pakketjes geschreven, zodat de upload ze compleet
 * vervangt.
 */
import { mkdirSync, writeFileSync, existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { EERST, NAMEN } from '../src/content/namen'
import { naamBegroeting, naamLetter, naamSleutel, type NaamPakket } from '../src/audio/naam'
import { STEMMEN, stemMap, type Stem } from '../src/audio/voice'

const args = process.argv.slice(2)
const waarde = (vlag: string) => (args.indexOf(vlag) >= 0 ? args[args.indexOf(vlag) + 1] : null)

const stemVlag = waarde('--stem') ?? 'pip'
if (!(STEMMEN as readonly string[]).includes(stemVlag)) {
  console.error(`Onbekende stem "${stemVlag}". Kies uit: ${STEMMEN.join(', ')}.`)
  process.exit(1)
}
const STEM = stemVlag as Stem
/** Dezelfde stemmen en hetzelfde model als scripts/tts-render.ts. */
const STEM_IDS: Record<Stem, string> = { pip: 'qU0HFuyMEybbemwxshYP', berend: 'pb6qe8wKy786fK6M05tq' }
const MODEL = 'eleven_v4'
/**
 * 64 kbit/s in plaats van 128: een naam is een seconde, en het pakketje van de M telt er
 * zo'n zestig. Zo blijft het onder een megabyte, ook op een telefoon met een trage lijn.
 */
const FORMAAT = 'mp3_44100_64'
const dry = args.includes('--dry')
const vanaf = waarde('--vanaf')
const budgetTekst = waarde('--budget')
const budget = budgetTekst !== null && Number(budgetTekst) > 0 ? Number(budgetTekst) : null
const UITVOER = join(process.cwd(), 'public', ...stemMap(STEM).split('/').filter(Boolean), 'namen')
const LETTERS = 'abcdefghijklmnopqrstuvwxyz'.split('')

/** Sleutel → naam zoals hij op het kaartje staat. Dubbelen zijn een fout in de lijst. */
export function namenPerSleutel(namen: readonly string[]): Map<string, string> {
  const uit = new Map<string, string>()
  for (const naam of namen) {
    const sleutel = naamSleutel(naam)
    if (!naamLetter(sleutel)) throw new Error(`"${naam}" begint niet met a tot en met z.`)
    if (uit.has(sleutel)) throw new Error(`"${naam}" staat dubbel in de lijst (als "${uit.get(sleutel)}").`)
    uit.set(sleutel, naam)
  }
  return uit
}

async function haalPakket(letter: string): Promise<NaamPakket> {
  const lokaal = join(UITVOER, `${letter}.json`)
  if (!vanaf) return existsSync(lokaal) ? (JSON.parse(readFileSync(lokaal, 'utf8')) as NaamPakket) : {}
  const url = `${vanaf.replace(/\/+$/, '')}${stemMap(STEM)}/namen/${letter}.json`
  const res = await fetch(url)
  // Nog nooit ingesproken: dan begint deze letter leeg.
  if (res.status === 404) return {}
  if (!res.ok) {
    console.error(`Kon ${url} niet ophalen (${res.status}). Er is niets ingesproken.`)
    process.exit(1)
  }
  return (await res.json()) as NaamPakket
}

async function rendeer(tekst: string, apiKey: string): Promise<string> {
  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${STEM_IDS[STEM]}?output_format=${FORMAAT}`, {
    method: 'POST',
    headers: { 'xi-api-key': apiKey, 'Content-Type': 'application/json', accept: 'audio/mpeg' },
    body: JSON.stringify({
      text: tekst,
      model_id: MODEL,
      voice_settings: { stability: 0.45, similarity_boost: 0.8, style: 0.35, use_speaker_boost: true },
    }),
  })
  if (!res.ok) throw new Error(`ElevenLabs gaf ${res.status}: ${(await res.text()).slice(0, 200)}`)
  return Buffer.from(await res.arrayBuffer()).toString('base64')
}

async function main() {
  // Eerst de namen waar Kaj om vroeg, dan de lijst in zijn eigen volgorde (populairste eerst):
  // met een krap budget komen zo de namen aan de beurt die de meeste kinderen hebben.
  const namen = namenPerSleutel([...EERST, ...NAMEN.filter((n) => !EERST.includes(n))])
  const pakketten = new Map<string, NaamPakket>()
  for (const letter of LETTERS) {
    const oud = await haalPakket(letter)
    const nieuw: NaamPakket = {}
    // Alleen wat nog in de lijst staat en met dit model is ingesproken.
    for (const [sleutel, regel] of Object.entries(oud)) {
      if (namen.has(sleutel) && regel?.model === MODEL && typeof regel.mp3 === 'string') nieuw[sleutel] = regel
    }
    pakketten.set(letter, nieuw)
  }

  const open = [...namen].filter(([sleutel]) => !pakketten.get(naamLetter(sleutel)!)![sleutel])
  let teDoen = open
  if (budget !== null) {
    let loop = 0
    teDoen = []
    for (const regel of open) {
      const lengte = naamBegroeting(regel[1]).length
      if (loop + lengte > budget) break
      loop += lengte
      teDoen.push(regel)
    }
  }
  const tekens = teDoen.reduce((n, [, naam]) => n + naamBegroeting(naam).length, 0)
  console.log(`Stem: ${STEM} (${STEM_IDS[STEM]}, ${MODEL}, ${FORMAAT})`)
  console.log(`${namen.size} namen in de lijst, ${namen.size - open.length} al ingesproken, ${open.length} nog niet.`)
  console.log(`Nu aan de beurt: ${teDoen.length} namen, ${tekens} tekens (ongeveer ${tekens} credits).`)
  if (teDoen.length < open.length) console.log(`${open.length - teDoen.length} namen blijven voor een volgende keer (budget).`)
  if (dry) {
    teDoen.slice(0, 8).forEach(([, naam]) => console.log(`  · ${naamBegroeting(naam)}`))
    return
  }

  const apiKey = process.env.ELEVENLABS_API_KEY
  if (teDoen.length && !apiKey) {
    console.error('Geen ELEVENLABS_API_KEY gevonden.')
    process.exit(1)
  }
  let klaar = 0
  for (const [sleutel, naam] of teDoen) {
    try {
      const mp3 = await rendeer(naamBegroeting(naam), apiKey!)
      pakketten.get(naamLetter(sleutel)!)![sleutel] = { model: MODEL, mp3 }
      klaar++
    } catch (e) {
      console.error(`  ✗ ${naam}: ${(e as Error).message}`)
      break // quotum of sleutel: doorgaan heeft geen zin; wat er is, wordt wel bewaard
    }
  }

  mkdirSync(UITVOER, { recursive: true })
  let bytes = 0
  for (const [letter, pakket] of pakketten) {
    const inhoud = JSON.stringify(pakket)
    bytes = Math.max(bytes, inhoud.length)
    writeFileSync(join(UITVOER, `${letter}.json`), inhoud)
  }
  console.log(`Klaar. ${klaar} namen ingesproken; 26 pakketjes in public${stemMap(STEM)}/namen/ (grootste ${Math.round(bytes / 1024)} kB).`)
}

if (process.argv[1]?.endsWith('namen-render.ts')) {
  main().catch((e) => {
    console.error(e)
    process.exit(1)
  })
}
