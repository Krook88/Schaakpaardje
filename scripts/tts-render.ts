/**
 * Spreekt alle zinnen van Pip in met ElevenLabs.
 *
 *   ELEVENLABS_API_KEY=... npm run audio:render
 *   npm run audio:render -- --dry          # alleen laten zien wat er zou gebeuren
 *   npm run audio:render -- --proef        # een handvol zinnen, om de stem te keuren
 *   npm run audio:render -- --budget 9500  # stop voor je meer dan 9500 credits uitgeeft
 *   npm run audio:render -- --limit 20     # hoogstens twintig zinnen
 *   npm run audio:render -- --force        # alles opnieuw, ook wat er al staat
 *   npm run audio:render -- --stem berend  # de mannenstem, in public/audio/berend/
 *
 * De volgorde is niet willekeurig, en dat is de kern van dit script als je budget krap
 * is. Voorop staan de zinnen die élk kind hoort, hoe ver het ook komt: Pips reacties op
 * goed en fout, de begroetingen, de knoppen. Drieënvijftig zinnen, geen tweeduizend
 * tekens, en samen goed voor het overgrote deel van alles wat er op een dag klinkt.
 * Daarna komen de werelden op volgorde, want een kind begint nu eenmaal bij wereld 0.
 *
 * Zo levert de eerste tienduizend credits een app op waarin alles wat een kind het
 * eerste half jaar tegenkomt is ingesproken, en pas de verre werelden nog niet.
 *
 * Alleen nieuwe of gewijzigde zinnen worden gerenderd: de bestandsnaam is een hash van
 * de zin zelf, dus wie een zin aanpast krijgt automatisch een nieuw bestand en de oude
 * blijft ongebruikt achter (opruimen doet --prune).
 *
 * De gerenderde mp3's staan bewust NIET in git (zie .gitignore): ze horen bij de
 * release, niet bij de broncode. Zet ze bij het deployen in public/audio/.
 */
import {
  mkdirSync,
  readFileSync,
  writeFileSync,
  existsSync,
  readdirSync,
  statSync,
  unlinkSync,
} from 'node:fs'
import { join } from 'node:path'
import { alleZinnen } from '../src/content/validate'
import { vertelTekst } from '../src/content/types'
import { WERELDEN } from '../src/content'
import { STEMMEN, stemMap, zinSleutel, type Stem } from '../src/audio/voice'
import { bestandsnaam as naamVoorModel, huidigModel, magLeegBeginnen, opruimen, plan, type Regel } from './tts-plan'
import * as pip from '../src/content/voice'

/**
 * De sleutel uit `.env.local` halen als hij niet al in de omgeving staat.
 *
 * De foutmelding verderop verwees hier al naar, maar niets las dat bestand ooit — wie
 * de sleutel er netjes in zette kreeg gewoon "zet ELEVENLABS_API_KEY in de omgeving".
 *
 * Het is bovendien de veiligere van de twee manieren. `export ELEVENLABS_API_KEY=sk_...`
 * belandt in je shell-geschiedenis en blijft daar staan; een bestand dat in .gitignore
 * staat niet. Handmatig ingelezen, want één regel eigen code is hier minder gedoe dan
 * een pakket erbij.
 */
function laadEnvLocal() {
  const pad = join(process.cwd(), '.env.local')
  if (!existsSync(pad)) return
  for (const regel of readFileSync(pad, 'utf8').split('\n')) {
    const schoon = regel.trim()
    if (!schoon || schoon.startsWith('#')) continue
    const isGelijk = schoon.indexOf('=')
    if (isGelijk < 1) continue
    const naam = schoon.slice(0, isGelijk).trim()
    // Aanhalingstekens eromheen zijn gebruikelijk en horen er niet bij te blijven.
    const waarde = schoon.slice(isGelijk + 1).trim().replace(/^["']|["']$/g, '')
    // Wat al in de omgeving staat wint: een expliciete export moet altijd voorgaan.
    if (!process.env[naam]) process.env[naam] = waarde
  }
}

laadEnvLocal()

/**
 * Pips stem: een vrouwenstem, ontworpen voor deze app — warm, rustig, en enthousiast
 * zonder schril te worden. Vervangen? Zet ELEVENLABS_VOICE_ID in de omgeving.
 *
 * Een stem-ID is geen geheim: zonder de bijbehorende API-sleutel kun je er niets mee.
 * Hij staat hier zodat het script zonder verdere instellingen het juiste doet.
 */
const STEM_IDS: Record<Stem, string> = {
  pip: 'qU0HFuyMEybbemwxshYP',
  /** Berend: de mannenstem (Voice Library, "Deep & down to earth"), gekozen door Kaj. */
  berend: 'pb6qe8wKy786fK6M05tq',
}

const args = process.argv.slice(2)

/**
 * Welke stem je inspreekt: `--stem berend`. Zonder vlag is het Pip, de vrouwenstem.
 * Elke andere stem krijgt een eigen map (public/audio/<stem>/) met een eigen manifest,
 * zodat hij de opnames van Pip nooit overschrijft. De app zoekt hem daar ook.
 */
const stemVlag = args.indexOf('--stem') >= 0 ? args[args.indexOf('--stem') + 1] : 'pip'
if (!(STEMMEN as readonly string[]).includes(stemVlag)) {
  console.error(`Onbekende stem "${stemVlag}". Kies uit: ${STEMMEN.join(', ')}.`)
  process.exit(1)
}
const STEM = stemVlag as Stem
const VOICE_ID = process.env.ELEVENLABS_VOICE_ID ?? STEM_IDS[STEM]
/**
 * Het model per stem. Allebei Eleven v4 (december 2026, gekozen door Kaj). Pip stond
 * eerder op eleven_multilingual_v2: wie een model wisselt, spreekt alles opnieuw in
 * (--force), anders klinken oude en nieuwe zinnen door elkaar.
 */
const STEM_MODELLEN: Record<Stem, string> = {
  pip: 'eleven_v4',
  berend: 'eleven_v4',
}
const MODEL = process.env.ELEVENLABS_MODEL ?? STEM_MODELLEN[STEM]
const UITVOER = join(process.cwd(), 'public', ...stemMap(STEM).split('/').filter(Boolean))
const MANIFEST = join(UITVOER, 'manifest.json')
const MAPNAAM = `public${stemMap(STEM)}/`

/** De naam waaronder het huidige model een zin opslaat; zie scripts/tts-plan.ts. */
const bestandsnaam = (sleutel: string) => naamVoorModel(sleutel, MODEL)

const dry = args.includes('--dry')
const force = args.includes('--force')
const prune = args.includes('--prune')
const proef = args.includes('--proef')
const getal = (vlag: string) => {
  const i = args.indexOf(vlag)
  const n = i >= 0 ? Number(args[i + 1]) : NaN
  return Number.isFinite(n) && n > 0 ? n : null
}
const limiet = getal('--limit')
/** Hoogstens zoveel tekens deze ronde. Eén teken is ongeveer één credit. */
const budget = getal('--budget')
/** Zie hieronder: het manifest van de draaiende site als startpunt. */
const tekst = (vlag: string) => {
  const i = args.indexOf(vlag)
  return i >= 0 ? args[i + 1] : null
}
const vanaf = tekst('--vanaf')

/**
 * De proefzinnen: een dwarsdoorsnede van wat Pip de hele dag zegt.
 *
 * Alles inspreken kost ruim dertigduizend credits, en dat wil je niet uitgeven aan een
 * stem die pas bij de vijftigste "bijna!" blijkt te irriteren. Deze zes dekken het
 * bereik: begroeten, uitleggen, opdracht geven, prijzen, corrigeren, belonen. Het zijn
 * echte zinnen uit de app, dus wat je hier rendert hoef je straks niet nog eens te doen.
 *
 * De corrigerende zin is de belangrijkste van de zes. Klinkt die teleurgesteld, dan
 * deugt de stem niet — hoe mooi de rest ook is.
 */
const PROEFZINNEN = [
  'Hoi! Ik ben Pip, het schaakpaardje. Hoe heet jij?',
  'Dit is het schaakbord. Kijk: een licht veld, een donker veld, een licht veld. Steeds om en om.',
  'Tik de hele onderste rij aan. Acht velden opzij.',
  'Hoppa! Precies goed.',
  'Bijna. Kijk nog eens goed.',
  'Drie sterren! Je krijgt er een sticker bij.',
  // Waar een nieuw model het eerst misgaat: korte zinnen (raadt hij de taal goed?) en
  // notatie, die hij Engels kan uitspreken ("pee-ef three"). Eerst horen, dan alles (78e review).
  'Ja hoor! Volgende.',
  'De toren is T, het paard P, de loper L, de dame D en de koning K.',
  'Speel Pf3: het paard naar f3.',
  'Wat betekent Ld3?',
]

type Blok = { naam: string; zinnen: string[] }

/**
 * Alles wat Pip kan zeggen, gegroepeerd en op volgorde van belang.
 *
 * Eerst zijn reacties: die klinken bij elke opgave, in elke wereld, elke dag opnieuw.
 * Daarna de werelden zoals een kind ze tegenkomt. Een zin die in twee werelden staat
 * hoort bij de eerste — die komt immers eerder langs.
 */
function blokken(): Blok[] {
  const gezien = new Set<string>()
  const nieuw = (zinnen: Iterable<string>) =>
    [...zinnen].filter((z) => {
      const schoon = z?.trim()
      if (!schoon || schoon.length < 2 || gezien.has(schoon)) return false
      gezien.add(schoon)
      return true
    })

  // De zinnen voor de oudste groep apart houden, en ná de gewone. Een kind hoort er
  // maar één van de twee sets, en welke hangt van de modus af — wie een budget opgeeft
  // moet dus eerst de set krijgen die iederéén hoort. In het overzicht hieronder zie je
  // meteen wat de tweede toon kost.
  const isOuder = (sleutel: string) => sleutel.endsWith('_OUDER')

  const verzamel = (kies: (sleutel: string) => boolean) => {
    const uit = new Set<string>()
    for (const [sleutel, waarde] of Object.entries(pip)) {
      if (!kies(sleutel)) continue
      if (typeof waarde === 'string') uit.add(waarde)
      // Een lijst of een vaste set per soort (BLUNDER_WAARSCHUWING: één zin per stuk).
    else if (waarde && typeof waarde === 'object') Object.values(waarde).forEach((z) => typeof z === 'string' && uit.add(z))
    }
    uit.delete('Pip')
    return uit
  }

  const uit: Blok[] = [
    { naam: 'Pips reacties en schermzinnen', zinnen: nieuw(verzamel((k) => !isOuder(k))) },
    { naam: 'Pip tegen de oudste groep (8-10)', zinnen: nieuw(verzamel(isOuder)) },
  ]

  for (const wereld of WERELDEN) {
    const zinnen = new Set<string>([wereld.belofte])
    for (const les of wereld.lessen) {
      les.vertel.forEach((z) => zinnen.add(vertelTekst(z)))
      for (const o of [...les.meedoen, ...les.zelf, ...les.toets]) {
        if ('vraag' in o) zinnen.add(o.vraag)
        if ('foutTip' in o && o.foutTip) zinnen.add(o.foutTip)
      }
    }
    uit.push({ naam: `wereld ${wereld.nummer} — ${wereld.naam}`, zinnen: nieuw(zinnen) })
  }

  // Vangnet: staat er ergens nog een zin die alleZinnen() wel kent maar wij niet,
  // dan hoort hij er alsnog bij. Liever achteraan dan vergeten.
  const rest = nieuw(alleZinnen())
  if (rest.length) uit.push({ naam: 'overig', zinnen: rest })
  return uit
}

function alleTeksten(): string[] {
  return blokken().flatMap((b) => b.zinnen)
}

/**
 * Wat er al op de site staat, als startpunt.
 *
 * Dit is verreweg de grootste besparing die dit script kent, en de reden is saai: de
 * mp3's staan met opzet niet in git, dus op een verse kloon is `public/audio/` leeg.
 * Het script kijkt naar dat lege mapje, concludeert dat er niets is ingesproken, en
 * rendert vrolijk alles opnieuw — inclusief de zinnen waar je de vorige keer al voor
 * betaald hebt. Bij deze app is dat bijna tienduizend credits die je twee keer uitgeeft.
 *
 * Met `--vanaf https://schaakmaatje.nl` haalt hij eerst het manifest van de draaiende
 * site op en behandelt alles wat daarin staat als klaar. Er wordt dan alleen
 * ingesproken wat nieuw of veranderd is.
 *
 * De bestanden zelf hoeven daarvoor niet lokaal te staan: het manifest is een lijst van
 * hashes, en de app zoekt de mp3 op de server. Wat dit script schrijft is dus precies
 * de aanvulling — de nieuwe mp3's plus een manifest waar oud én nieuw in staat. Dat
 * mapje zet je erbij op de server; je gooit er niets voor weg.
 */
async function haalOnline(basis: string): Promise<Record<string, Regel>> {
  const url = `${basis.replace(/\/+$/, '')}${stemMap(STEM)}/manifest.json`
  try {
    const res = await fetch(url)
    // Een nieuwe stem staat nog niet online: dan is er niets over te slaan en begint hij
    // gewoon leeg. Alleen een echte 404, en nooit voor Pip, want een kwijtgeraakt
    // manifest van Pip zou hier betekenen: alles opnieuw betalen.
    if (res.status === 404 && STEM !== 'pip') {
      // Staat er toch een opname van hem online, dan is het manifest zoek en niet de stem.
      const proef = zinSleutel(PROEFZINNEN[0])
      const map = `${basis.replace(/\/+$/, '')}${stemMap(STEM)}`
      const kandidaten = [`${map}/${bestandsnaam(proef)}`, `${map}/${proef}.mp3`]
      const online = (
        await Promise.all(kandidaten.map((u) => fetch(u, { method: 'HEAD' }).then((r) => r.ok, () => false)))
      ).some(Boolean)
      if (magLeegBeginnen(res.status, STEM, online)) {
        console.log(`${url} bestaat nog niet: ${STEM} begint vanaf nul.`)
        return {}
      }
      console.error(
        `${url} geeft 404, maar er staan wel opnames van ${STEM} online. Het manifest is zoek; ` +
          `zet het terug voor je verder inspreekt, anders gaat het bij de upload verloren.`,
      )
      process.exit(1)
    }
    if (!res.ok) {
      console.error(`Kon ${url} niet ophalen (${res.status}). Draai zonder --vanaf, of controleer het adres.`)
      process.exit(1)
    }
    const inhoud = (await res.json()) as Record<string, Regel>
    const aantal = Object.keys(inhoud).length
    if (!aantal && STEM === 'pip') {
      console.error(`${url} is leeg. Dan valt er niets over te slaan — draai zonder --vanaf.`)
      process.exit(1)
    }
    return inhoud
  } catch (e) {
    console.error(`Kon ${url} niet ophalen: ${(e as Error).message}`)
    process.exit(1)
  }
}

async function rendeer(tekst: string, sleutel: string, apiKey: string): Promise<number> {
  const res = await fetch(
    `https://api.elevenlabs.io/v1/text-to-speech/${VOICE_ID}?output_format=mp3_44100_128`,
    {
      method: 'POST',
      headers: {
        'xi-api-key': apiKey,
        'Content-Type': 'application/json',
        accept: 'audio/mpeg',
      },
      body: JSON.stringify({
        text: tekst,
        model_id: MODEL,
        // Rustig en warm: kinderstemmen mogen niet schril of gehaast klinken.
        voice_settings: { stability: 0.45, similarity_boost: 0.8, style: 0.35, use_speaker_boost: true },
      }),
    },
  )
  if (!res.ok) {
    throw new Error(`ElevenLabs gaf ${res.status}: ${(await res.text()).slice(0, 200)}`)
  }
  const buffer = Buffer.from(await res.arrayBuffer())
  writeFileSync(join(UITVOER, bestandsnaam(sleutel)), buffer)
  return buffer.byteLength
}

async function main() {
  const teksten = alleTeksten()
  mkdirSync(UITVOER, { recursive: true })

  const manifest: Record<string, Regel> =
    existsSync(MANIFEST) && !force ? JSON.parse(readFileSync(MANIFEST, 'utf8')) : {}

  /*
   * Eerst kijken wat er gewoon op schijf ligt.
   *
   * De bestandsnaam ís de hash van de zin, dus een mp3 in dit mapje is het bewijs dat
   * die zin al ingesproken is — het manifest is daar niet voor nodig. Dat is maar goed
   * ook, want `public/audio/manifest.json` stond in git als leeg `{}` en werd bij elke
   * `git pull` over de echte heen gezet. Wie daarna dit script draaide had tweehonderd
   * opnames op schijf staan en sprak ze toch allemaal opnieuw in.
   *
   * Nu wordt het manifest hersteld uit wat er ligt. Het bestand blijft leidend, het
   * manifest is een afgeleide.
   */
  let hersteld = 0
  for (const tekst of teksten) {
    const sleutel = zinSleutel(tekst)
    if (manifest[sleutel]) continue
    // Eerst een opname met het huidige model, anders een oude: die speelt tot hij vervangen is.
    const nieuw = join(UITVOER, bestandsnaam(sleutel))
    const oud = join(UITVOER, `${sleutel}.mp3`)
    if (existsSync(nieuw)) {
      manifest[sleutel] = { tekst, bytes: statSync(nieuw).size, model: MODEL, bestand: bestandsnaam(sleutel) }
    } else if (existsSync(oud)) {
      manifest[sleutel] = { tekst, bytes: statSync(oud).size }
    } else continue
    hersteld++
  }
  if (hersteld) {
    console.log(`${hersteld} opnames teruggevonden in ${MAPNAAM} en weer in het manifest gezet.`)
    writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2))
  }

  /** Sleutels die op de server staan maar niet in dit mapje. */
  const online = new Set<string>()
  if (vanaf && !force) {
    const alDaar = await haalOnline(vanaf)
    for (const [sleutel, waarde] of Object.entries(alDaar)) {
      online.add(sleutel)
      manifest[sleutel] ??= waarde
    }
    console.log(`${online.size} zinnen staan al op ${vanaf}.`)
  }

  const groepen = plan(teksten, manifest, {
    model: MODEL,
    online,
    bestaat: (bestand) => existsSync(join(UITVOER, bestand)),
    force,
  })
  console.log(
    `${groepen.ontbreekt.length} zinnen zonder opname (eerst), ` +
      `${groepen.anderModel.length} met een ander model dan ${MODEL} (daarna).`,
  )
  let teDoen = [...groepen.ontbreekt, ...groepen.anderModel]

  if (proef) {
    const ontbreekt = PROEFZINNEN.filter((z) => !teksten.includes(z))
    if (ontbreekt.length) {
      console.error('Deze proefzinnen staan niet meer in de content:')
      ontbreekt.forEach((z) => console.error(`  · ${z}`))
      console.error('Pas PROEFZINNEN in dit script aan, anders spreek je iets in dat de app nooit opvraagt.')
      process.exit(1)
    }
    teDoen = PROEFZINNEN.filter((z) => force || teDoen.includes(z))
  }
  if (limiet !== null) teDoen = teDoen.slice(0, limiet)

  // Het budget snijdt af op de zinsgrens: liever negenhonderd credits over dan
  // halverwege stuklopen op een quotum en niet weten wat er wel en niet staat.
  let afgesneden = 0
  if (budget !== null) {
    const past: string[] = []
    let loop = 0
    for (const tekst of teDoen) {
      if (loop + tekst.length > budget) break
      past.push(tekst)
      loop += tekst.length
    }
    afgesneden = teDoen.length - past.length
    teDoen = past
  }

  const tekens = teDoen.reduce((n, t) => n + t.length, 0)
  const alles = teksten.reduce((n, t) => n + t.length, 0)
  console.log(`Stem: ${STEM} (${VOICE_ID}, ${MODEL}) → ${MAPNAAM}`)
  console.log(`${teksten.length} zinnen in de content (${alles} tekens in totaal).`)
  console.log(`Nu aan de beurt: ${teDoen.length} zinnen, ${tekens} tekens.`)
  console.log(`Dat kost ongeveer ${tekens} credits bij ElevenLabs.`)
  if (proef) console.log(`Proefmodus: alleen de ${PROEFZINNEN.length} keurzinnen.`)
  if (limiet !== null) console.log(`Begrensd op ${limiet} zinnen.`)
  if (budget !== null) {
    console.log(`Budget: ${budget} credits — ${afgesneden} zinnen blijven voor een volgende keer.`)
  }

  // Waar de grens valt, per blok. Handig als het budget krap is: dan zie je precies
  // tot welke wereld je komt en wat de volgende ronde kost.
  if (dry) {
    console.log()
    let loop = 0
    // Alleen wat er nog te doen is. Stond hier `new Set(teksten)`, dan telde de tabel
    // ook de zinnen mee die al ingesproken zijn — en dan lees je dat wereld 1 nog
    // 1483 credits kost terwijl hij allang op de server staat.
    const nogTeDoen = new Set(teDoen)
    for (const blok of blokken()) {
      const open = blok.zinnen.filter((z) => nogTeDoen.has(z))
      const tekens = open.reduce((n, z) => n + z.length, 0)
      loop += tekens
      const merk = budget !== null && loop > budget ? '  ← valt buiten het budget' : ''
      console.log(`  ${blok.naam.padEnd(32)} ${String(tekens).padStart(5)} tekens, samen ${String(loop).padStart(6)}${merk}`)
    }
  }
  if (dry) {
    console.log()
    teDoen.slice(0, 6).forEach((t) => console.log(`  · ${t}`))
    if (teDoen.length > 6) console.log(`  … en nog ${teDoen.length - 6}`)
    return
  }

  const apiKey = process.env.ELEVENLABS_API_KEY
  if (!apiKey) {
    console.error('Geen ELEVENLABS_API_KEY gevonden.')
    console.error('Zet hem in .env.local naast package.json:')
    console.error('  ELEVENLABS_API_KEY=sk_jouwsleutel')
    console.error('Of eenmalig in de omgeving: export ELEVENLABS_API_KEY=sk_jouwsleutel')
    process.exit(1)
  }

  let klaar = 0
  for (const tekst of teDoen) {
    const sleutel = zinSleutel(tekst)
    try {
      const bytes = await rendeer(tekst, sleutel, apiKey)
      manifest[sleutel] = { tekst, bytes, model: MODEL, bestand: bestandsnaam(sleutel) }
      klaar++
      console.log(`  ✓ ${sleutel}  ${tekst.slice(0, 60)}`)
    } catch (e) {
      console.error(`  ✗ ${tekst.slice(0, 60)}: ${(e as Error).message}`)
      break // bij een fout (quotum, sleutel) heeft doorgaan geen zin
    }
    writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2))
  }

  if (prune && vanaf) {
    // Opruimen kijkt naar de bestanden die hier liggen, en met --vanaf is dat maar een
    // deel van de waarheid: de rest staat op de server. Dan zou hij het manifest
    // leegvegen voor zinnen die het prima doen.
    console.error('--prune en --vanaf gaan niet samen: opruimen kan alleen met alle bestanden erbij.')
    process.exit(1)
  }
  if (prune && !proef && limiet === null) {
    const geldig = new Set(teksten.map(zinSleutel))
    const weg = opruimen(readdirSync(UITVOER), geldig, manifest)
    for (const bestand of weg.vervangen) {
      unlinkSync(join(UITVOER, bestand))
      console.log(`  – vervangen: ${bestand}`)
    }
    for (const bestand of weg.opgeruimd) {
      unlinkSync(join(UITVOER, bestand))
      delete manifest[bestand.split('.')[0]]
      console.log(`  – opgeruimd: ${bestand}`)
    }
    writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2))
  }

  const nog = teksten.filter((t) => !huidigModel(manifest[zinSleutel(t)], MODEL))
  const over = nog.length
  console.log(`Klaar. ${klaar} zinnen ingesproken, manifest bijgewerkt.`)
  if (vanaf) {
    console.log(
      `In ${MAPNAAM} staan nu alleen de nieuwe opnames plus een manifest waar oud én ` +
        `nieuw in staat. Zet die map erbij op de server — niets weggooien.`,
    )
  }
  if (over) {
    const tekens = nog.reduce((n, t) => n + t.length, 0)
    console.log(`Nog ${over} zinnen te gaan (${tekens} credits). Draai dit script opnieuw wanneer je wilt.`)
  }
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
