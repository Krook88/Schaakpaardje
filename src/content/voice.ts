/**
 * Wat Pip zegt buiten de lessen om: prijzen, aanmoedigen, hints, uitslagen.
 *
 * Per categorie staan meerdere varianten. Dat is geen luxe: kinderen spelen dezelfde
 * les tien keer, en één vaste zin gaat na drie keer irriteren. De speler kiest nooit
 * twee keer achter elkaar dezelfde variant.
 */

export const PIP = 'Pip'

export const PRIJS = [
  'Hoppa! Precies goed.',
  'Ja! Precies die.',
  'Goed hoor. Je ziet het.',
  'Helemaal goed, dat deed je knap.',
  'Ja hoor! Volgende.',
] as const

/** De allereerste goede opgave van een les: een eigen zin, "Netjes!" was te lauw voor
 *  dat moment (wow-meting traject 4). */
export const EERSTE_GOED = 'Gelukt! Dat heb je helemaal zelf gedaan.'
export const PRIJS_LAATSTE = [
  'Top! Je hebt ze allemaal.',
  'Klaar! En alles goed.',
  'Dat was de laatste. Netjes!',
] as const

/**
 * Past bij elke misser, ook bij een quiz of een zet die wel mag maar niet de beste is.
 * Iets over een veld of over hoe het stuk loopt staat apart: "Hm, die kan niet" bij een
 * zet die gewoon mag, leert een kind iets verkeerds. Kiezen gaat via `bijnaZinnen`.
 */
export const BIJNA = [
  'Bijna. Kijk nog eens goed.',
  'Nee joh, niet erg. Nog een keer.',
] as const
/** Alleen als er een veld of stuk aangewezen moet worden. */
export const BIJNA_VELD = ['Nog niet. Probeer eens een ander veld.'] as const
/** Alleen als het stuk daar echt niet heen kan. */
export const BIJNA_LOOP = ['Hm, die kan niet. Kijk waar het stuk heen mag.'] as const

export const AANMOEDIGING = [
  'Je kunt dit.',
  'Rustig kijken, dan zie je het.',
  'Neem de tijd hoor.',
] as const

export const STER1 = ['Je hebt een ster! Nog eentje proberen?'] as const
export const STER2 = ['Twee sterren! De volgende les staat open.'] as const
export const STER3 = ['Drie sterren! Je krijgt er een sticker bij.'] as const

export const WERELD_AF = [
  'Deze hele wereld is af! Wat ben jij goed bezig.',
  // Hier stond ook "Klaar met deze wereld. Hoefijzer verdiend!", maar een hoefijzer
  // krijg je pas na wereld 6, 12 en 14. Na De Weide zocht een kind er een dat er niet
  // was (28e review). Een nieuwe zin vraagt een nieuwe opname; tot dan deze ene.
] as const

export const PARTIJ_START = [
  'Veel plezier. Denk eerst even na, dan pas zetten.',
  // Het kind heeft altijd wit. Hier stond "Kijk goed wat je tegenstander doet", en dan
  // wacht een kind op een zet die niet komt (Kaj, december 2026).
  'Daar gaan we. Jij mag beginnen!',
] as const

export const PARTIJ_GEWONNEN = [
  'Gewonnen! Mooi gespeeld.',
  'Je hebt gewonnen. Zullen we er nog een doen?',
] as const

/** Het pionnenspel is afgelopen zodra iemand de overkant haalt. */
export const PIONNENSPEL_GEWONNEN = 'Je pion is dame geworden. Gewonnen!'
// "De ander", geen "hij": Mila en Kiki, de twee van het pionnenspel, zijn meisjes.
export const PIONNENSPEL_VERLOREN = 'De ander was het eerst aan de overkant. Volgende keer jij!'

export const PARTIJ_VERLOREN = [
  'Deze ging naar de ander. Volgende keer pak jij hem.',
  'Verloren, maar je hebt goede zetten gedaan.',
] as const

export const PARTIJ_REMISE = ['Gelijkspel! Niemand wint, allebei goed gespeeld.'] as const

/**
 * Pip kijkt terug na een partij (engine/nabespreking.ts). Vast en dus in te spreken; wát
 * er op het bord gebeurt, staat eronder en speelt het bord zelf voor. Geen woord over
 * fouten: het is een kans die er was, of iets wat het kind goed deed.
 */
export const TERUGBLIK_GEMIST = 'Kijk eens wat ik zag. Hier kon jij een stuk pakken!'
export const TERUGBLIK_MOOI = 'Kijk eens wat jij deed. Daar pakte je een stuk. Knap!'

/**
 * Pip waarschuwt voor een zet die een stuk kost, en noemt het stuk dat de ander dan pakt.
 * Eén zin per stuk, zodat ze vast zijn en ingesproken kunnen worden. "De ander", niet
 * "hij": bij samen spelen kan het andere kind net zo goed een meisje zijn.
 * Vervangt "Dan staat je stuk te pakken", dat niet zei welk stuk (Kaj, december 2026).
 */
export const BLUNDER_WAARSCHUWING = {
  q: 'Wacht even! Als je dat doet, kan de ander je dame pakken.',
  r: 'Wacht even! Als je dat doet, kan de ander je toren pakken.',
  b: 'Wacht even! Als je dat doet, kan de ander je loper pakken.',
  n: 'Wacht even! Als je dat doet, kan de ander je paard pakken.',
  stuk: 'Wacht even! Als je dat doet, kan de ander een stuk van je pakken.',
} as const

export const SCHAAK_TEGEN_JOU = [
  'Schaak! Je koning wordt aangevallen.',
  'Pas op, schaak! Los het eerst op.',
] as const

export const SCHAAK_VAN_JOU = [
  'Schaak! Jij valt de koning aan.',
  'Mooi, schaak! De ander moet nu iets doen.',
] as const
/** Na de zet van de bot, als er niets bijzonders is: anders bleef een oude zin staan
 *  ("Mooi, schaak!" terwijl de bot net de dame sloeg, wow-meting traject 2). */
// Zonder "hij": Mila, Kiki en Fien zijn meisjes (57e review).
export const BOT_HEEFT_GEZET = 'Jouw beurt!'
/** Zodra het kind gezet heeft. Anders bleef "Jouw beurt!" of een waarschuwing staan
 *  terwijl de tegenstander nadenkt. Alleen in de ballon, Pip zegt het niet hardop. */
export const BOT_DENKT_NA = 'Nu is de ander aan de beurt.'
/** Na een botzet die een stuk van het kind sloeg: niet lachen, wel bemoedigen. */
export const BOT_SLOEG = 'Er is een stuk van je weg. Jouw beurt!'

/** Wordt gebruikt als er geen specifieke fout-tip in de opgave staat. */
export function foutTipVoorStuk(stuk: string): string {
  const tips: Record<string, string> = {
    toren: 'De toren loopt kaarsrecht. Nooit schuin.',
    loper: 'De loper loopt alleen schuin. Nooit recht.',
    dame: 'De dame mag recht en schuin. Maar niet met een knik.',
    paard: 'Het paard springt in een L: twee vooruit en één opzij.',
    koning: 'De koning zet maar één stapje tegelijk.',
    pion: 'De pion loopt recht vooruit, maar slaat schuin.',
  }
  return tips[stuk] ?? 'Kijk nog eens hoe dit stuk loopt.'
}


/* ---------------------------------------------------------------------------
 * Zinnen die in een scherm thuishoorden maar niet in de content stonden.
 *
 * Ze werden wél uitgesproken en dus niet ingesproken: precies die zinnen kwamen er
 * straks in de stem van de tablet uit, tussen alle andere zinnen die Pip zelf zegt.
 * Dat hoor je meteen. `npm run audio:dekking` vindt ze nu voordat er credits doorheen
 * gaan, en alles wat hier staat wordt automatisch meegenomen bij het inspreken.
 * ------------------------------------------------------------------------- */

/** Het allereerste wat een kind ooit hoort. */
export const WELKOM = 'Hoi! Ik ben Pip, het schaakpaardje. Hoe heet jij?'

/**
 * Vroeger stond hier de naam van het kind in. Een zin die per kind verschilt kan nooit
 * ingesproken worden — de tekst staat pas vast op het moment zelf — dus die viel altijd
 * terug op de apparaatstem. De naam staat toch al groot boven aan het scherm.
 */
export const WELKOM_TERUG = [
  'Leuk dat je er bent! Zullen we verder gaan waar je gebleven was?',
  'Daar ben je weer. Zullen we verder?',
] as const

/**
 * Wat Pip zegt als je voor het eerst binnenkomt.
 *
 * Zonder dit stond een kind na "Beginnen" ineens voor een scherm met vier knoppen en
 * een lege stal, zonder dat iemand vertelde wat het was. Gemeld met "ik val zo plots in
 * het spel zonder enige uitleg". De zin wijst één ding aan, de grote knop, en verder
 * niets: wie voor het eerst ergens is, kan één opdracht onthouden, geen drie.
 *
 * En geen kleur erbij. Hier stond "de grote oranje knop", en dat is hij alleen in het
 * donkere thema: --accent is daar #e2903f, maar in het lichte thema #b35c14, en dat
 * leest als bruin. Een kleurwoord kan hier dus per definitie niet kloppen. Groot is
 * hij in allebei, en er is er maar één.
 */
export const EERSTE_KEER =
  'Welkom in mijn stal! Druk op de grote knop, dan gaan we samen beginnen.'

/**
 * Welke knop een kind moet indrukken, op het moment dat het hem voor het eerst nodig heeft
 * (src/lesson/wegwijzer.ts). Het plaatje noemen, nooit de kleur: die verschilt per thema.
 */
export const KNOP_VERDER = 'Druk op het driehoekje, dan gaan we verder.'
export const KNOP_PROBEREN = 'Druk op de knop met de handjes.'
export const KNOP_LUISTER = 'Nog eens horen? Druk op de luidspreker.'
export const KNOP_TIPJE = 'Weet je het niet? Druk op het lampje, dan help ik je.'
export const KNOP_VOLGENDE_LES = 'Druk op de grote knop voor de volgende les.'
export const ZO_ZET_JE = 'Tik eerst op het stuk. Tik daarna op een stip.'
export const ZO_ZET_JE_PARTIJ = 'Jij mag beginnen. Tik op een stuk, en daarna op een stip.'

/** Bij een partijtje samen op één tablet, als er geen tegenstander gekozen is. */
export const SAMEN_SPELEN = 'Samen spelen! Wit begint.'
/** Na elke zet bij samen spelen: anders bleef "Wit begint" of "Pas op, schaak!" staan. */
export const SAMEN_WIT_BEURT = 'Nu is wit aan de beurt.'
export const SAMEN_ZWART_BEURT = 'Nu is zwart aan de beurt.'
/** Uitslag bij samen spelen. Geen namen: die verschillen per kind en kunnen niet ingesproken worden. */
export const SAMEN_WIT_WINT = 'Wit heeft gewonnen! Knap gespeeld, allebei.'
export const SAMEN_ZWART_WINT = 'Zwart heeft gewonnen! Knap gespeeld, allebei.'
export const SAMEN_KIES = 'Met wie speel je? Kies wie er met zwart speelt.'

/** Schaken op afstand: zie src/play/afstand.ts. */
/** Promoveren met keuze, alleen voor de oudste groep. Jongere kinderen krijgen altijd een dame. */
export const PROMOTIE_KIES = 'Je pion is aan de overkant! Wat wordt hij? Meestal kies je de dame.'
export const PROMOTIE_ANDERS = 'Goed, kies maar een andere zet.'
export const PROMOTIE_GEKOZEN = 'Goed gekozen!'

export const AFSTAND_BEGIN = 'Schaken met een vriendje dat ergens anders is! Jij speelt wit. Doe je eerste zet.'
export const AFSTAND_JOUW_BEURT = 'Je vriendje heeft gezet. Nu jij!'
/** Het vriendje promoveerde tot iets anders dan een dame: een jonger kind kent dat niet. */
export const AFSTAND_ONDERPROMOTIE = [
  'De pion van je vriendje is een toren geworden. Dat mag ook! Nu jij.',
  'De pion van je vriendje is een loper geworden. Dat mag ook! Nu jij.',
  'De pion van je vriendje is een paard geworden. Dat mag ook! Nu jij.',
] as const
/** Onderpromotie met schaak: juist dan neemt iemand een paard, en dan moet het kind het eerst oplossen. */
export const ONDERPROMOTIE_SCHAAK = [
  'De pion van je vriendje is een toren geworden, en die toren geeft schaak! Los dat eerst op.',
  'De pion van je vriendje is een loper geworden, en die loper geeft schaak! Los dat eerst op.',
  'De pion van je vriendje is een paard geworden, en dat paard geeft schaak! Los dat eerst op.',
] as const
export const AFSTAND_JIJ_ZWART = 'Je vriendje begon met wit. Jij speelt zwart. Nu jij!'
export const AFSTAND_VERSTUREN = 'Goed zo. Vraag papa of mama om je zet te versturen.'
export const AFSTAND_WACHTEN = 'Verstuurd! Nu is je vriendje aan de beurt. Even wachten maar.'
export const AFSTAND_KAPOT = 'Deze link werkt niet. Vraag of je vriendje hem nog eens stuurt.'
export const AFSTAND_GEWONNEN = 'Gewonnen! Stuur de zet, dan ziet je vriendje het ook.'
export const AFSTAND_VRIENDJE_WINT = 'Je vriendje heeft gewonnen. Knap gespeeld, allebei!'

/** Live spelen met een vriendje, elk op een eigen scherm: zie src/play/live.ts. */
export const LIVE_BEGIN = 'Speel tegen een vriendje, ieder op je eigen scherm! Vraag papa of mama om een speellink te maken.'
export const LIVE_WACHT_OP_VRIENDJE = 'Stuur de link onder het bord naar je vriendje. Zodra het er is, mag jij beginnen.'
export const LIVE_VRIENDJE_ER = 'Je vriendje is er! Jij speelt wit. Doe je eerste zet.'
export const LIVE_JIJ_ZWART = 'Je speelt tegen je vriendje. Jij speelt zwart. Wit begint, dus kijk even mee.'
export const LIVE_DENKT_NA = 'Goed zo! Nu denkt je vriendje na.'
export const LIVE_WEG = 'Je vriendje is even weg. Misschien komt het zo terug.'
export const LIVE_VRIENDJE_TERUG = 'Je vriendje is er weer en denkt na.'
export const LIVE_VOL = 'Hier spelen al twee kinderen. Je mag meekijken, of zelf een nieuwe partij beginnen.'
export const LIVE_KAPOT = 'Deze speellink werkt niet meer. Maak samen een nieuwe.'
export const LIVE_GEEN_VERBINDING = 'Ik kan je vriendje nu niet bereiken. Ik blijf het proberen.'
export const LIVE_GEEN_INTERNET = 'Er is nu geen internet. Tik op opnieuw proberen.'
export const LIVE_LINK_MISLUKT = 'Het lukte niet om een speellink te maken. Is er internet? Tik op opnieuw proberen.'
export const LIVE_VERDER = 'Je partij is er nog! Tik op verder spelen.'
export const LIVE_KIJK_NIEUW = 'Ze beginnen een nieuwe partij. Kijk maar mee!'
export const LIVE_DRUK = 'Het lukt nu even niet om een speellink te maken. Probeer het straks nog eens.'
/** Het vriendje begon halverwege een nieuwe partij. Niemand heeft verloren. */
export const LIVE_VRIENDJE_BEGINT_OPNIEUW = [
  'Je vriendje begint een nieuwe partij. Nu speel jij wit. Doe je eerste zet.',
  'Je vriendje begint een nieuwe partij. Nu speel jij zwart. Je vriendje begint.',
] as const
export const LIVE_OPNIEUW = [
  'Nog een partij! Nu speel jij wit. Doe je eerste zet.',
  'Nog een partij! Nu speel jij zwart. Je vriendje begint.',
] as const

/** Als de hele stal vol is. De tellerzin ernaast kan niet: daar staan getallen in. */
export const STAL_VOL = 'Je stal is helemaal vol. Alles verzameld!'

/**
 * Wat Pip zegt als een kind in de stal een stem kiest. In elke stem ingesproken, dus het
 * kind hoort meteen hoe Pip zo klinkt.
 */
export const STEM_PROEF = 'Hoi! Zo praat ik nu.'

export const TEGEN_WIE = 'Tegen wie wil je spelen? Begin gerust makkelijk hoor.'
export const HINT_GEGEVEN = 'Kijk eens naar het veld dat oplicht.'
export const OPNIEUW_PROBEREN = [
  'Dat lukte net niet binnen de zetten. We beginnen gewoon opnieuw.',
  'Net niet binnen de zetten. We proberen het nog een keer.',
] as const
/** Na een zet die volgens de regels niet bestaat. Zie `foutZin` in de lesmotor. */
export const NOG_STEEDS_SCHAAK = 'Dan sta je nog steeds schaak. Dat mag niet, probeer een andere zet.'
export const ZET_MAG_NIET = 'Die zet mag niet. Probeer een andere.'
export const STUK_KAN_NIET = 'Dit stuk kan nu nergens heen. Kies een ander stuk.'
export const ZET_TERUGGENOMEN = 'Geeft niet, we doen die zet gewoon nog een keer.'
export const BLUNDER_AFGEWEND = 'Goed gekeken. Zoek maar een andere zet.'
export const OPFRISSER_KLAAR = 'Alles nog paraat. Mooi zo!'
export const OPFRISSER_LEEG = 'Er is nog niets om op te frissen. Ga eerst maar lekker verder.'
export const OPFRISSER_START = 'Even kijken of je het nog weet.'
export const WEET_JE_HET_NOG = 'Weet je het nog?'


/* ---------------------------------------------------------------------------
 * Dezelfde zinnen, maar dan voor de oudste groep.
 *
 * "Hoppa! Precies goed." en "Nee joh, niet erg" zijn precies goed voor een vierjarige
 * en precies verkeerd voor een tienjarige: die hoort er iemand in die hem te jong
 * inschat, en dan telt het compliment niet meer. Warm blijven, alleen zonder
 * kleuterstem — geen "hoor", geen "joh", geen "hoppa".
 *
 * Alleen de categorieën die wringen krijgen een variant. De lesteksten zelf blijven één
 * versie: die gaan over het schaken, en daar verandert de leeftijd niets aan. Dat
 * scheelt ook driemaal inspreken van dertigduizend tekens.
 * ------------------------------------------------------------------------- */

export const PRIJS_OUDER = [
  'Goed gezien.',
  'Klopt precies.',
  'Ja, die is het.',
  'Netjes.',
  'Helemaal goed.',
] as const

export const PRIJS_LAATSTE_OUDER = [
  'Alles gevonden. Netjes.',
  'Compleet, en alles goed.',
  'Dat was de laatste.',
] as const

export const BIJNA_OUDER = [
  'Nog niet. Kijk nog eens.',
  'Net niet. Nog een keer.',
] as const
export const BIJNA_VELD_OUDER = ['Net niet. Probeer een ander veld.'] as const
export const BIJNA_LOOP_OUDER = ['Die kan niet. Kijk waar het stuk heen mag.'] as const

export const AANMOEDIGING_OUDER = ['Rustig kijken.', 'Neem de tijd.', 'Je komt er wel.'] as const

export const STER1_OUDER = ['Eén ster. Nog een keer proberen?'] as const
export const STER2_OUDER = ['Twee sterren. De volgende les staat open.'] as const
export const STER3_OUDER = ['Drie sterren, en een sticker erbij.'] as const

export const WERELD_AF_OUDER = [
  'Deze wereld is uit. Goed bezig.',
  // Zie WERELD_AF: het hoefijzer komt pas na wereld 6, 12 en 14.
] as const

export const WELKOM_TERUG_OUDER = [
  'Daar ben je weer. Verder waar je gebleven was?',
  'Welkom terug. Zullen we verder?',
] as const

export const PARTIJ_VERLOREN_OUDER = [
  'Deze ging naar de ander. Kijk even terug waar het misging.',
  'Verloren. Er zaten wel goede zetten bij.',
] as const

/** Op het spelersscherm: de oudste groep hoeft niet aangemoedigd te worden om makkelijk te beginnen. */
export const TEGEN_WIE_OUDER = 'Tegen wie wil je spelen?'

/**
 * De zinnen die bij deze speler horen.
 *
 * `ouder` is waar in de schaker-modus (8-10). Bewust een boolean en niet de modus zelf:
 * de content weet niets van profielen, en dat moet zo blijven.
 */
export function pipZinnen(ouder: boolean) {
  return {
    PRIJS: ouder ? PRIJS_OUDER : PRIJS,
    PRIJS_LAATSTE: ouder ? PRIJS_LAATSTE_OUDER : PRIJS_LAATSTE,
    AANMOEDIGING: ouder ? AANMOEDIGING_OUDER : AANMOEDIGING,
    STER1: ouder ? STER1_OUDER : STER1,
    STER2: ouder ? STER2_OUDER : STER2,
    STER3: ouder ? STER3_OUDER : STER3,
    WERELD_AF: ouder ? WERELD_AF_OUDER : WERELD_AF,
    WELKOM_TERUG: ouder ? WELKOM_TERUG_OUDER : WELKOM_TERUG,
    PARTIJ_VERLOREN: ouder ? PARTIJ_VERLOREN_OUDER : PARTIJ_VERLOREN,
  } satisfies Record<string, readonly string[]>
}

/** De aanmoediging na een misser, passend bij wat er gevraagd werd. */
export function bijnaZinnen(ouder: boolean, soort: string): readonly string[] {
  const algemeen = ouder ? BIJNA_OUDER : BIJNA
  if (soort === 'tapSquares') return [...algemeen, ...(ouder ? BIJNA_VELD_OUDER : BIJNA_VELD)]
  if (soort === 'tapMoves' || soort === 'reach') return [...algemeen, ...(ouder ? BIJNA_LOOP_OUDER : BIJNA_LOOP)]
  return algemeen
}

/**
 * De lof als een opgave af is. "Je hebt ze allemaal" en "Dat was de laatste" alleen als er
 * echt meer te vinden waren: na één goed antwoord dacht een kind dat de les klaar was.
 */
export function klaarZinnen(ouder: boolean, meerdere: boolean): readonly string[] {
  const z = pipZinnen(ouder)
  return meerdere ? z.PRIJS_LAATSTE : z.PRIJS
}

/** Als een minispel na zes rondjes uit is. Zonder deze zin had het spel geen einde. */
export const SPEL_UIT = 'Alle rondjes gehaald! Wil je er nog een doen?'
