/**
 * De beslissingen van het renderscript, los van ElevenLabs en het bestandssysteem.
 *
 * Hier kunnen opnames en credits stil verloren gaan: wat opnieuw moet, wat mag blijven,
 * wat opgeruimd wordt. Daarom staat het apart en heeft het een eigen test
 * (tests/tts-plan.test.ts, 78e review).
 */
import { opnameBestand, zinSleutel, type Stem } from '../src/audio/voice'

/** Het model van opnames zonder `model` in het manifest: alles van vóór december 2026. */
export const OUD_MODEL = 'eleven_multilingual_v2'

export type Regel = { tekst: string; bytes: number; model?: string; bestand?: string }
export type Manifest = Record<string, Regel>

/**
 * De naam waaronder een model een zin opslaat. Het oude model houdt `<sleutel>.mp3`,
 * elk ander model krijgt zijn naam erbij, zodat een opnieuw ingesproken zin nooit de
 * oude naam hergebruikt (mp3's zijn een jaar `immutable`, zie opnameBestand in voice.ts).
 */
export function bestandsnaam(sleutel: string, model: string): string {
  return model === OUD_MODEL ? `${sleutel}.mp3` : `${sleutel}.${model}.mp3`
}

/** Is deze opname met dit model gemaakt? */
export function huidigModel(regel: Regel | undefined, model: string): boolean {
  return !!regel && (regel.model ?? OUD_MODEL) === model
}

/**
 * Wat er ingesproken moet worden, in twee groepen.
 *
 * Eerst wat nog helemaal geen opname heeft: daar hoort een kind nu de robot. Pas daarna
 * wat met een ander model is ingesproken: dat klinkt al als Pip, alleen minder mooi.
 * Andersom wachtte een nieuwe zin tot de hele ronde v2 → v4 erlangs was (78e review).
 *
 * Een zin met een ander model blijft in het manifest staan tot de nieuwe er is, zodat het
 * kind tot dan de oude opname hoort.
 */
export function plan(
  teksten: string[],
  manifest: Manifest,
  opties: { model: string; online: Set<string>; bestaat: (bestand: string) => boolean; force?: boolean },
): { ontbreekt: string[]; anderModel: string[] } {
  if (opties.force) return { ontbreekt: [...teksten], anderModel: [] }
  const ontbreekt: string[] = []
  const anderModel: string[] = []
  for (const tekst of teksten) {
    const sleutel = zinSleutel(tekst)
    const regel = manifest[sleutel]
    if (!regel) ontbreekt.push(tekst)
    else if (!huidigModel(regel, opties.model)) anderModel.push(tekst)
    // In het manifest, maar niet online en niet hier: het bestand is kwijt.
    else if (!opties.online.has(sleutel) && !opties.bestaat(opnameBestand(sleutel, regel))) ontbreekt.push(tekst)
  }
  return { ontbreekt, anderModel }
}

/**
 * Wat --prune weggooit. `vervangen`: een oude opname van een zin die inmiddels onder
 * een andere naam staat; de regel in het manifest blijft. `opgeruimd`: een zin die niet
 * meer in de content staat; die regel gaat ook uit het manifest.
 */
export function opruimen(
  bestanden: string[],
  geldig: Set<string>,
  manifest: Manifest,
): { vervangen: string[]; opgeruimd: string[] } {
  const vervangen: string[] = []
  const opgeruimd: string[] = []
  for (const bestand of bestanden) {
    if (!bestand.endsWith('.mp3')) continue
    const sleutel = bestand.split('.')[0]
    if (!geldig.has(sleutel)) opgeruimd.push(bestand)
    else if (manifest[sleutel] && opnameBestand(sleutel, manifest[sleutel]) !== bestand) vervangen.push(bestand)
  }
  return { vervangen, opgeruimd }
}

/**
 * Mag een stem bij een 404 op zijn online manifest leeg beginnen?
 *
 * Alleen een nieuwe stem, en alleen als er echt niets van hem online staat. Een 404 door
 * een verkeerde .htaccess of een verhuisde map zou anders een leeg manifest opleveren dat
 * bij de upload over het echte heen gaat (78e review). Pip nooit: dat is alles opnieuw.
 */
export function magLeegBeginnen(status: number, stem: Stem, proefOpnameOnline: boolean): boolean {
  return status === 404 && stem !== 'pip' && !proefOpnameOnline
}
