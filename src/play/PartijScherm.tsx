'use client'

import { botBeeld, type BotStemming } from '@/ui/beelden'
import { Maatje } from '@/ui/Maatje'
import { Stuk } from '@/board/Stuk'
import { botBegroeting } from '@/content/botzinnen'
import styles from './PartijScherm.module.css'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { Board, type BoardMarks } from '@/board/Board'
import { Kop } from '@/ui/Kop'
import { Pip, type PipStemming } from '@/ui/Pip'
import { sfx } from '@/audio/sfx'
import { kies, speak } from '@/audio/voice'
import {
  BLUNDER_AFGEWEND,
  BLUNDER_WAARSCHUWING,
  PIONNENSPEL_GEWONNEN,
  PIONNENSPEL_VERLOREN,
  PARTIJ_GEWONNEN,
  PARTIJ_REMISE,
  PARTIJ_START,
  ZO_ZET_JE_PARTIJ,
  PROMOTIE_ANDERS,
  PROMOTIE_KIES,
  SAMEN_KIES,
  SAMEN_SPELEN,
  SAMEN_WIT_BEURT,
  SAMEN_WIT_WINT,
  SAMEN_ZWART_BEURT,
  SAMEN_ZWART_WINT,
  SCHAAK_TEGEN_JOU,
  SCHAAK_VAN_JOU,
  ZET_TERUGGENOMEN,
  pipZinnen,
  BOT_DENKT_NA,
  BOT_HEEFT_GEZET,
  BOT_SLOEG,
  TERUGBLIK_GEMIST,
  TERUGBLIK_MOOI,
} from '@/content/voice'
import { PIECE_NAME, type PieceType, type Square } from '@/engine/board'
import { Game, blunderRisico, isPromotie, materialBalance } from '@/engine/game'
import { getBot, KidBot } from '@/engine/bots'
import { useInstellingen, useModus, useProfielStore, heeftPartijGespeeld } from '@/progress/store'
import { OPSTELLING } from './opstellingen'
import { SamenKiezer, type Speler } from './SamenKiezer'
import { PromotieKiezer } from './PromotieKiezer'
import { gebruikTip } from '@/ui/gebruikTip'
import { tel } from '@/progress/tellen'
import { nabespreking, type Moment } from '@/engine/nabespreking'
import { terugblikStappen } from './terugblik'
import { Animatiebord } from '@/uitleg/Animatiebord'
import { bouwBeelden } from '@/uitleg/beelden'

type Uitslag = 'gewonnen' | 'verloren' | 'remise' | null

/** Zo lang blijft een zet bij samen spelen staan voor het bord draait, met het bord op slot. */
const BEURTWISSEL_MS = 900

/** Wie er aan de beurt is, staat na elke zet in de ballon, maar Pip zegt het niet hardop. */
const STIL = new Set<string>([BOT_DENKT_NA, SAMEN_WIT_BEURT, SAMEN_ZWART_BEURT])
const samenBeurt = (kleur: 'w' | 'b') => (kleur === 'w' ? SAMEN_WIT_BEURT : SAMEN_ZWART_BEURT)


/** Hoe Pip de stukken noemt in een waarschuwing. Een pion telt niet: die is geen 3 waard. */
const STUK_NAAM = { q: 'dame', r: 'toren', b: 'loper', n: 'paard' } as const

export function PartijScherm({ botId }: { botId: string }) {
  const bot = useMemo(() => (botId === 'samen' ? null : (getBot(botId) ?? null)), [botId])
  const opzet = OPSTELLING[bot?.id ?? 'samen']
  const instellingen = useInstellingen()
  const modus = useModus()
  const zinnen = pipZinnen(modus === 'schaker')
  /** Een pionzet naar de overkant die wacht op de keuze van het stuk (alleen modus schaker). */
  const [promotieVraag, setPromotieVraag] = useState<{ van: Square; naar: Square } | null>(null)
  const bewaarPartij = useProfielStore((s) => s.bewaarPartij)
  const bewaarOverwinning = useProfielStore((s) => s.bewaarOverwinning)

  const gameRef = useRef(new Game(opzet?.fen))
  const [fen, setFen] = useState(gameRef.current.fen)
  const [geselecteerd, setGeselecteerd] = useState<Square | null>(null)
  const [laatsteZet, setLaatsteZet] = useState<[Square, Square] | null>(null)
  // Geen willekeurige zin in de eerste render: dat verschilt tussen de
  // voorgerenderde HTML en de browser, en dan klaagt React over hydratie.
  const [zin, zetZin] = useState<string>(bot ? botBegroeting(bot) : SAMEN_KIES)
  const { zegTip, afbreken } = gebruikTip(zetZin)
  /** Elke nieuwe zin breekt de begroeting af, anders kwam "Jij mag beginnen!" er later overheen. */
  const setZin = useCallback(
    (z: string) => {
      afbreken()
      zetZin(z)
    },
    [afbreken],
  )
  const [stemming, setStemming] = useState<PipStemming>('blij')
  const [uitslag, setUitslag] = useState<Uitslag>(null)
  const [botDenkt, setBotDenkt] = useState(false)
  // Het gezicht van de tegenstander: denkt tijdens zijn beurt, verrast als het kind iets
  // sloeg, anders blij. Nooit boos of uitlachend.
  const [botVerrast, setBotVerrast] = useState(false)
  const verrastTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => { if (verrastTimer.current) clearTimeout(verrastTimer.current) }, [])
  // Verrast gaat voor denkt: de bot begint meteen na de slag te denken, anders zag je het nooit.
  const botStemming: BotStemming = botVerrast ? 'verrast' : botDenkt ? 'denkt' : 'blij'
  const [twijfel, setTwijfel] = useState<{
    van: Square
    naar: Square
    stuk: keyof typeof STUK_NAAM | null
    promotie: PieceType
  } | null>(null)
  const [zetten, setZetten] = useState(0)
  const [samenWinnaar, setSamenWinnaar] = useState<'w' | 'b' | null>(null)
  /** Wat Pip terugzag in de partij: berekend na de uitslag, getoond op een tik. */
  const [terugblik, setTerugblik] = useState<Moment | null>(null)
  const [terugblikOpen, setTerugblikOpen] = useState(false)
  const uitslagKaart = useRef<HTMLDivElement>(null)

  // Nieuwe KidBot per partij: het genadebudget hoort bij één partij, niet bij de sessie.
  const [partijNr, setPartijNr] = useState(0)
  const kidBot = useMemo(() => (bot ? new KidBot(bot, 2) : null), [bot, partijNr])
  const samen = !bot
  /** Bij samen spelen: wie er wit en zwart is. Null tot het tweede kind gekozen heeft. */
  const [spelers, setSpelers] = useState<{ w: Speler; b: Speler } | null>(null)
  /** Bij samen spelen draait het bord naar wie er aan zet is. Uit te zetten. */
  const [draaien, setDraaien] = useState(true)
  /**
   * Welke kant er bij samen spelen onderaan staat, en of het bord even op slot zit.
   *
   * Het bord draaide meteen na een zet. Een kind dat dacht dat het niet lukte, tikte
   * dezelfde plekken nog eens, en deed zo op het gedraaide bord de zet van het andere
   * kind. Nu blijft de zet eerst even staan, met het bord op slot, en draait het daarna.
   */
  const [kantInBeeld, setKantInBeeld] = useState<'w' | 'b'>('w')
  const [beurtWissel, setBeurtWissel] = useState(false)
  const wisselTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => {
    if (wisselTimer.current) clearTimeout(wisselTimer.current)
  }, [])
  const denkTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  /**
   * Voor welke partij de uitslag al bewaard is. Na mat kan een kind "Terugnemen"
   * tikken en anders verder spelen; zonder deze grendel telde dat als een tweede
   * partij, bij samen spelen zelfs voor twee kinderen tegelijk.
   */
  const bewaardVoor = useRef<number | null>(null)

  const stopDenken = useCallback(() => {
    if (denkTimer.current) clearTimeout(denkTimer.current)
    denkTimer.current = null
    setBotDenkt(false)
  }, [])

  useEffect(() => () => stopDenken(), [stopDenken])

  const eindig = useCallback(
    (nieuw: Uitslag, tekst: string) => {
      setUitslag(nieuw)
      setZin(tekst)
      setStemming(nieuw === 'gewonnen' ? 'trots' : 'moedigt')
      if (nieuw && bewaardVoor.current !== partijNr) {
        bewaardVoor.current = partijNr
        bewaarPartij(nieuw)
        if (bot) tel('Partij', { tegen: bot.id, uitslag: nieuw })
      }
      // Winnen van een tegenstander levert zijn maatje op voor de stal. Eén keer is
      // genoeg: het is een verzameling, geen scorebord, dus je kunt hem niet kwijtraken
      // door daarna te verliezen.
      if (nieuw === 'gewonnen' && bot) bewaarOverwinning(bot.id)
      if (instellingen.effecten) sfx.diploma()
    },
    [bewaarPartij, bewaarOverwinning, bot, instellingen.effecten, partijNr],
  )

  /**
   * Einde van een samen-partij. De uitslag hoort bij een kleur, niet bij "jij": eerst
   * kreeg het kind van dit profiel "verloren" te horen als zwart won, ook als het
   * zelf zwart speelde. Beide kinderen met een eigen profiel krijgen hun eigen uitslag.
   */
  const eindigSamen = useCallback(
    (winnaar: 'w' | 'b' | null) => {
      setUitslag(winnaar === null ? 'remise' : 'gewonnen')
      setSamenWinnaar(winnaar)
      setZin(winnaar === 'w' ? SAMEN_WIT_WINT : winnaar === 'b' ? SAMEN_ZWART_WINT : kies(PARTIJ_REMISE, 'einde'))
      setStemming('trots')
      const alBewaard = bewaardVoor.current === partijNr
      bewaardVoor.current = partijNr
      if (!alBewaard) tel('Partij', { tegen: 'samen', uitslag: winnaar === null ? 'remise' : 'gewonnen' })
      for (const kleur of ['w', 'b'] as const) {
        const id = spelers?.[kleur].profielId
        if (!id || alBewaard) continue
        bewaarPartij(winnaar === null ? 'remise' : winnaar === kleur ? 'gewonnen' : 'verloren', id)
      }
      if (instellingen.effecten) sfx.diploma()
    },
    [bewaarPartij, instellingen.effecten, spelers, partijNr],
  )

  /** Kijkt of de partij voorbij is en vertelt dat. */
  const controleerEinde = useCallback(
    (game: Game): boolean => {
      const status = game.status()
      if (!status.over) {
        if (status.check) {
          if (instellingen.effecten) sfx.schaak()
          // Wie aan zet is, staat schaak. Is dat het kind zelf, dan is het een
          // waarschuwing; is het de tegenstander, dan is het juist goed nieuws. Eén
          // zin voor allebei zou de helft van de meldingen omdraaien — precies het
          // begrip dat wereld 9 net heeft aangeleerd.
          const tegenHetKind = samen || status.turn === 'w'
          setZin(kies(tegenHetKind ? SCHAAK_TEGEN_JOU : SCHAAK_VAN_JOU, 'schaak'))
          setStemming('verrast')
        }
        return false
      }
      if (samen) {
        eindigSamen(status.reason === 'mat' ? (status.winner ?? null) : null)
        return true
      }
      if (status.reason === 'mat') {
        const jijWint = status.winner === 'w'
        eindig(jijWint ? 'gewonnen' : 'verloren', kies(jijWint ? PARTIJ_GEWONNEN : zinnen.PARTIJ_VERLOREN, 'einde'))
      } else {
        eindig('remise', kies(PARTIJ_REMISE, 'einde'))
      }
      return true
    },
    [eindig, eindigSamen, instellingen.effecten, samen],
  )


  const botAanZet = useCallback(() => {
    if (!kidBot || !bot) return
    setBotDenkt(true)
    if (denkTimer.current) clearTimeout(denkTimer.current)
    denkTimer.current = setTimeout(() => {
      const game = gameRef.current
      const zet = kidBot.kies(game)
      let gedaanDoorBot: ReturnType<Game['move']> = null
      if (zet) {
        gedaanDoorBot = game.move(zet.from, zet.to)
        if (gedaanDoorBot && instellingen.effecten) {
          ;(gedaanDoorBot.isCapture ? sfx.slaan : sfx.zet)()
        }
        setLaatsteZet([zet.from, zet.to])
        setFen(game.fen)
      }
      denkTimer.current = null
      setBotDenkt(false)
      // Eerst de gewone zin; controleerEinde zet er een schaak- of eindzin overheen.
      if (gedaanDoorBot) {
        setZin(gedaanDoorBot.isCapture ? BOT_SLOEG : BOT_HEEFT_GEZET)
        setStemming(gedaanDoorBot.isCapture ? 'moedigt' : 'blij')
      }
      if (controleerEinde(game)) return
      // Het pionnenspel geldt beide kanten op: haalt de bot als eerste de overkant,
      // dan heeft hij gewonnen. Zonder dit werkte de winregel maar één kant op.
      if (opzet?.winBijPromotie && gedaanDoorBot?.promotion) {
        eindig('verloren', PIONNENSPEL_VERLOREN)
      }
    }, bot.denktijd)
  }, [kidBot, bot, controleerEinde, eindig, instellingen.effecten, opzet?.winBijPromotie])

  const voerUit = useCallback(
    (van: Square, naar: Square, promotie: PieceType = 'q') => {
      const game = gameRef.current
      const gedaan = game.move(van, naar, promotie)
      if (!gedaan) return
      if (instellingen.effecten) (gedaan.isCapture ? sfx.slaan : sfx.zet)()
      if (gedaan.promotion && instellingen.effecten) sfx.promotie()
      setLaatsteZet([van, naar])
      setFen(game.fen)
      setGeselecteerd(null)
      setZetten((n) => n + 1)
      // Schaak en de uitslag gaan hier in controleerEinde nog overheen.
      setZin(samen ? samenBeurt(game.turn) : BOT_DENKT_NA)
      setStemming('blij')
      // De tegenstander kijkt verrast als het kind iets slaat; nooit boos.
      // Minstens 1,4 s, los van hoe snel de bot zet: na een halve seconde zag niemand het
      // (56e review).
      if (gedaan.isCapture) {
        setBotVerrast(true)
        if (verrastTimer.current) clearTimeout(verrastTimer.current)
        verrastTimer.current = setTimeout(() => setBotVerrast(false), 1400)
      }

      // Pionnenspel: wie het eerst promoveert, wint.
      if (opzet?.winBijPromotie && gedaan.promotion) {
        eindig('gewonnen', PIONNENSPEL_GEWONNEN)
        return
      }
      if (controleerEinde(game)) return
      if (!samen) {
        // Terwijl de bot "nadenkt": alvast de nabespreking rekenen voor deze zet. De
        // motor onthoudt het, zodat er bij de uitslag niets meer te rekenen valt.
        const rekenen = () => nabespreking(game.verloop, 'w')
        if ('requestIdleCallback' in window) window.requestIdleCallback(rekenen, { timeout: 400 })
        else setTimeout(rekenen, 0)
        botAanZet()
      }
      else {
        // Even laten zien wat er gebeurde, dan pas draaien. Ondertussen op slot.
        setBeurtWissel(true)
        if (wisselTimer.current) clearTimeout(wisselTimer.current)
        wisselTimer.current = setTimeout(() => {
          setKantInBeeld(game.turn)
          setBeurtWissel(false)
          wisselTimer.current = null
        }, BEURTWISSEL_MS)
      }
    },
    [botAanZet, controleerEinde, eindig, instellingen.effecten, opzet?.winBijPromotie, samen, setZin],
  )

  /** De zet doen, of eerst waarschuwen als hij een stuk kost. */
  const probeer = useCallback(
    (van: Square, naar: Square, promotie: PieceType = 'q') => {
      const risico = instellingen.blunderWaarschuwing
        ? blunderRisico(gameRef.current, van, naar, promotie)
        : { verlies: 0, stuk: null }
      if (risico.verlies >= 3) {
        const stuk = risico.stuk && risico.stuk in STUK_NAAM ? (risico.stuk as keyof typeof STUK_NAAM) : null
        setTwijfel({ van, naar, stuk, promotie })
        setZin(BLUNDER_WAARSCHUWING[stuk ?? 'stuk'])
        setStemming('verrast')
        return
      }
      voerUit(van, naar, promotie)
    },
    [instellingen.blunderWaarschuwing, samen, voerUit],
  )

  const opVeld = useCallback(
    (veld: Square) => {
      if (uitslag || botDenkt || twijfel || beurtWissel || promotieVraag) return
      const game = gameRef.current
      const aanZet = game.turn
      if (!samen && aanZet !== 'w') return

      if (geselecteerd) {
        if (veld === geselecteerd) {
          setGeselecteerd(null)
          return
        }
        const kan = game.destinations(geselecteerd).includes(veld)
        if (kan) {
          // De oudste groep kiest zelf waar de pion in verandert; de rest krijgt een dame.
          // Eerst kiezen, dan pas waarschuwen: anders gaf "Toch doen" zonder vragen een
          // dame, net als de keuze ertoe deed. In het pionnenspel niet: wie de overkant
          // haalt, wint meteen, en dan zegt de keuze niets.
          if (modus === 'schaker' && !opzet?.winBijPromotie && isPromotie(game, geselecteerd, veld)) {
            setPromotieVraag({ van: geselecteerd, naar: veld })
            setZin(PROMOTIE_KIES)
            setStemming('denkt')
            return
          }
          probeer(geselecteerd, veld)
          return
        }
      }
      // Nieuw stuk kiezen.
      if (game.destinations(veld).length) {
        setGeselecteerd(veld)
        if (instellingen.effecten) sfx.tik()
      } else {
        setGeselecteerd(null)
      }
    },
    [beurtWissel, botDenkt, geselecteerd, instellingen, modus, opzet?.winBijPromotie, probeer, promotieVraag, samen, twijfel, uitslag],
  )

  const neemTerug = useCallback(() => {
    stopDenken()
    const game = gameRef.current
    game.undo()
    // Tot het kind weer aan zet is. Twee keer blind terugnemen liet zwart aan zet achter
    // als de tegenstander nog dacht of het kind net mat gaf, en dan zat het bord vast.
    if (!samen && game.turn !== 'w') game.undo()
    setPromotieVraag(null)
    // Een open waarschuwing hoort bij de oude stand, en hield het bord op slot.
    setTwijfel(null)
    if (wisselTimer.current) clearTimeout(wisselTimer.current)
    setBeurtWissel(false)
    setKantInBeeld(game.turn)
    setFen(game.fen)
    setLaatsteZet(null)
    setGeselecteerd(null)
    setUitslag(null)
    setSamenWinnaar(null)
    setZetten((n) => Math.max(0, n - 1))
    // Na een uitslag is terugnemen geen troost waard: dan troostte Pip de winnaar, alsof
    // winnen een fout was. Herreview negende review.
    const stand = game.status()
    setZin(
      !stand.over && stand.check
        ? kies(SCHAAK_TEGEN_JOU, 'schaak')
        : uitslag
          ? samen
            ? samenBeurt(game.turn)
            : BOT_HEEFT_GEZET
          : ZET_TERUGGENOMEN,
    )
    // Geen verrast gezicht over een slag die er niet meer is (codebase-review traject 2).
    if (verrastTimer.current) clearTimeout(verrastTimer.current)
    setBotVerrast(false)
    setStemming(uitslag ? 'blij' : 'moedigt')
  }, [samen, setZin, stopDenken, uitslag])

  // Na de uitslag even laten rekenen, zodat de uitslag eerst in beeld is. Alleen tegen
  // een bot: bij samen spelen zijn het twee kinderen, en wiens fout zou Pip aanwijzen?
  useEffect(() => {
    setTerugblikOpen(false)
    if (!uitslag || samen) {
      setTerugblik(null)
      return
    }
    const t = setTimeout(() => setTerugblik(nabespreking(gameRef.current.verloop, 'w')), 60)
    return () => clearTimeout(t)
  }, [uitslag, samen])

  // Na de tik: het bord in beeld, met "Nog een partijtje" eronder ook in beeld, en de
  // focus op het bord (de knop waar hij stond is weg). Zonder dit schoof de volgende stap
  // op een staande telefoon onder de rand (achtenzestigste review, layout 2 en 6).
  useEffect(() => {
    if (!terugblikOpen) return
    const id = requestAnimationFrame(() => {
      const rustig = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      const bord = document.getElementById('terugblik')
      bord?.focus({ preventScroll: true })
      const gedrag = rustig ? 'auto' : 'smooth'
      // Dwars op een telefoon is het scrolvak te laag voor bord én knop: dan het bord.
      // Anders de onderkant van de kaart, zodat "Nog een partijtje" ook in beeld staat.
      if (window.innerHeight < 500) bord?.scrollIntoView({ block: 'start', behavior: gedrag })
      else uitslagKaart.current?.scrollIntoView({ block: 'end', behavior: gedrag })
    })
    return () => cancelAnimationFrame(id)
  }, [terugblikOpen])

  const terugblikBeelden = useMemo(
    () =>
      terugblik
        ? bouwBeelden({
            id: 'terugblik',
            titel: 'Wat Pip zag',
            beschrijving: '',
            fen: terugblik.fen,
            regels: 'echt',
            stappen: terugblikStappen(terugblik, bot?.roepnaam),
          })
        : [],
    [terugblik, bot?.roepnaam],
  )

  const opnieuw = useCallback(() => {
    // Zonder dit bleef de oude denk-timer lopen: die deed daarna een zet op de nieuwe
    // partij, en dan begint een kind zijn potje met een zet die de app deed.
    stopDenken()
    setPartijNr((n) => n + 1)
    gameRef.current = new Game(opzet?.fen)
    setPromotieVraag(null)
    // Een open waarschuwing hoort bij de oude stand, en hield het bord op slot.
    setTwijfel(null)
    if (wisselTimer.current) clearTimeout(wisselTimer.current)
    setBeurtWissel(false)
    setKantInBeeld('w')
    setFen(gameRef.current.fen)
    setGeselecteerd(null)
    setLaatsteZet(null)
    setUitslag(null)
    setSamenWinnaar(null)
    setZetten(0)
    setZin(samen ? SAMEN_SPELEN : kies(PARTIJ_START, 'start'))
    // Geen verrast gezicht over een slag die er niet meer is (codebase-review traject 2).
    if (verrastTimer.current) clearTimeout(verrastTimer.current)
    setBotVerrast(false)
    setStemming('blij')
  }, [opzet?.fen, samen, setZin, stopDenken])

  useEffect(() => {
    // Eerst wie de tegenstander is, dan dat het kind mag beginnen. De ballon toont wat Pip
    // zegt: eerst stond er een andere zin dan je hoorde, en kapte die de begroeting soms af.
    // Bij de allereerste partij ook hoe je zet.
    if (bot) zegTip(botBegroeting(bot), !heeftPartijGespeeld() ? ZO_ZET_JE_PARTIJ : kies(PARTIJ_START, 'start'))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const marks: BoardMarks = useMemo(() => {
    const m: BoardMarks = { last: laatsteZet ?? undefined }
    if (geselecteerd) m.targets = gameRef.current.destinations(geselecteerd)
    return m
  }, [geselecteerd, laatsteZet, fen])

  const balans = materialBalance(fen)
  // Wat er van elke kant van het bord af is, als stukjes naast de stand: een slag zag je
  // eerst nergens, alleen "Je staat 1 achter" (wow-meting na ronde 41).
  // Uit de zetten zelf (Game.geslagen), niet uit de stelling: promotie is geen slag.
  // eslint-disable-next-line react-hooks/exhaustive-deps -- fen verandert bij elke zet
  const geslagen = useMemo(() => {
    const g = gameRef.current.geslagen
    return { vanZwart: g.b, vanWit: g.w }
  }, [fen])
  const aanZet = gameRef.current.turn
  const wie = spelers?.[aanZet]

  // Samen spelen: eerst kiezen wie er met zwart speelt.
  if (samen && !spelers) {
    return (
      <main className="page">
        <Kop titel="👨‍👩‍👧 Samen spelen" terug="/spelen/" />
        <div className="stack">
          <Pip zegt={zin} stemming="blij" klein />
          <SamenKiezer
            onKies={(w, b) => {
              setSpelers({ w, b })
              setZin(SAMEN_SPELEN)
              void speak(SAMEN_SPELEN)
            }}
          />
        </div>
      </main>
    )
  }

  /** Revanche met de kleuren omgedraaid: wie zwart had, mag nu beginnen. */
  const andersom = () => {
    setSpelers((s) => (s ? { w: s.b, b: s.w } : s))
    opnieuw()
    setZin(SAMEN_SPELEN)
    void speak(SAMEN_SPELEN)
  }

  return (
    <main className={`page ${styles.pagina}`}>
      <Kop titel={bot ? bot.naam : '👨‍👩‍👧 Samen spelen'} terug="/spelen/" />
      <div className={`stack ${styles.vlak}`}>
        {/* Drie blokken: boven (Pip), het bord, onder (status, kaarten, knoppen). Dwars
            staat het bord links en de blokken rechts; geen rij-truc meer (codebase-review). */}
        <div className={`stack ${styles.boven}`}>
        <Pip
          zegt={zin}
          stemming={stemming}
          klein
          // "Jouw beurt!" alleen de eerste keer hardop, anders zegt Pip het na elke zet.
          vanzelf={!STIL.has(zin) && !(zin === BOT_HEEFT_GEZET && zetten > 1)}
        />

        {/* Bord plus kop, Pip, status en knoppen in één scherm: op 1440×900 vielen de
            knoppen eronder weg bij 70vh (45e review). Op lage liggende schermen blijft
            70vh de ondergrens; daar is een eigen indeling nodig (scorebord). */}
        {/* De tegenstander aan zijn eigen kant van het bord: "mijn kind speelt tegen Bas de
            Hond", niet tegen een kaal bord (wow 4 na ronde 22). Alleen de tekening en de naam
            uit de vaste lijst, niets van het kind. */}
        {bot && (
          <div className={styles.tegenstander} aria-hidden="true">
            <img src={botBeeld(bot.id, botStemming)} alt="" width={56} height={56} className={styles.tegenstanderGezicht} draggable={false} />
            <span>{bot.naam}</span>
          </div>
        )}
        </div>
        {/* Het grote bord met de eindstand wijkt terug zolang Pip een ander moment laat zien:
            twee borden in dezelfde kleuren lijken anders bij elkaar te horen. */}
        <div className={`${styles.bord} ${terugblikOpen ? styles.terug : ''}`}>
          <Board
            position={fen}
            // Bij samen spelen draait het bord naar wie er aan zet is, zodat elk kind
            // zijn eigen stukken onderaan heeft, maar pas na een korte pauze (zie
            // `kantInBeeld`). Na de laatste zet draait het niet meer: bij mat ziet de
            // winnaar zijn matbeeld.
            orientation={samen && draaien ? kantInBeeld : 'w'}
            selected={geselecteerd}
            marks={marks}
            onSquare={opVeld}
            disabled={Boolean(uitslag) || botDenkt || beurtWissel || Boolean(promotieVraag)}
            showCoordinates={instellingen.coordinaten}
            label="Partij"
          />
        </div>
        <div className={`stack ${styles.onder}`}>
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <span className="muted" aria-live="polite">
            {uitslag && samen
              ? samenWinnaar && spelers
                ? `🏆 ${spelers[samenWinnaar].naam} wint!`
                : 'Gelijkspel'
              : uitslag
              ? uitslag === 'gewonnen'
                ? '🏆 Gewonnen!'
                : uitslag === 'verloren'
                  ? 'Verloren'
                  : 'Gelijkspel'
              : botDenkt
                ? `${bot?.naam ?? 'De ander'} denkt na…`
                : wie
                  ? <><Maatje emoji={wie.avatar} maat={24} /> {wie.naam} is aan zet ({aanZet === 'w' ? 'wit' : 'zwart'})</>
                  : `Jij bent aan zet · zet ${zetten + 1}`}
          </span>
          <span className="muted" hidden={Boolean(uitslag)}>
            {samen
              ? balans > 0
                ? `Wit staat ${balans} voor`
                : balans < 0
                  ? `Zwart staat ${-balans} voor`
                  : 'Gelijk'
              : balans > 0
                ? `Jij staat ${balans} voor`
                : balans < 0
                  ? `Je staat ${-balans} achter`
                  : 'Gelijk'}
          </span>
        </div>
        {/* Geslagen stukken op een eigen regel, met wie ze heeft: los in de statusregel
            was niet te zien van wie ze waren (58e review). */}
        {!samen && !uitslag && (geslagen.vanZwart.length > 0 || geslagen.vanWit.length > 0) && (
          <div className={`row ${styles.geslagen}`}>
            <span>
              {geslagen.vanZwart.length > 0 && <>Jij pakte <span className={styles.geslagenZwart} aria-hidden="true">{geslagen.vanZwart.map((t, i) => <Stuk key={i} stuk={t} kleur="b" maat="1em" />)}</span><span className="visually-hidden">{geslagen.vanZwart.map((t) => PIECE_NAME[t]).join(', ')}</span></>}
            </span>
            <span>
              {geslagen.vanWit.length > 0 && <>Kwijt <span className={styles.geslagenWit} aria-hidden="true">{geslagen.vanWit.map((t, i) => <Stuk key={i} stuk={t} kleur="w" maat="1em" />)}</span><span className="visually-hidden">{geslagen.vanWit.map((t) => PIECE_NAME[t]).join(', ')}</span></>}
            </span>
          </div>
        )}

        {promotieVraag && (
          <PromotieKiezer
            kleur={gameRef.current.turn}
            onKies={(stuk) => {
              const v = promotieVraag
              setPromotieVraag(null)
              setStemming('blij')
              probeer(v.van, v.naar, stuk)
            }}
            onAnnuleer={() => {
              setPromotieVraag(null)
              setGeselecteerd(null)
              setZin(PROMOTIE_ANDERS)
              setStemming('moedigt')
            }}
          />
        )}

        {twijfel && (
          <div className="card stack" role="alertdialog" aria-label="Weet je het zeker?">
            <p>
              {/* Het stuk dat de ander pakt, uitgerekend; niet geraden uit het verlies, want
                  een dame voor een loper (9 min 3) heette dan "toren" (Kaj, december 2026). */}
              Als je dat doet, kan {bot?.naam ?? 'de ander'}{' '}
              {twijfel.stuk ? `je ${STUK_NAAM[twijfel.stuk]}` : 'een stuk van je'} pakken.
            </p>
            <div className="row">
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => {
                  const t = twijfel
                  setTwijfel(null)
                  voerUit(t.van, t.naar, t.promotie)
                }}
              >
                Toch doen
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => {
                  setTwijfel(null)
                  setGeselecteerd(null)
                  setZin(BLUNDER_AFGEWEND)
                  setStemming('blij')
                }}
              >
                Andere zet zoeken
              </button>
            </div>
          </div>
        )}

        {uitslag && samen && spelers && (
          <div className="card stack center">
            <h2>
              {samenWinnaar ? (
                <>
                  <Maatje emoji={spelers[samenWinnaar].avatar} maat={28} /> {spelers[samenWinnaar].naam} wint! 🏆
                </>
              ) : (
                'Gelijkspel'
              )}
            </h2>
            {/* Geen "N zetten": op het notatieformulier is een zet wit en zwart samen,
                en dan klopte het getal niet met wat wereld 12 leert. */}
            <p className="muted">Knap gespeeld, allebei.</p>
            <div className="row" style={{ justifyContent: 'center' }}>
              <button type="button" className="btn btn--primary btn--big" onClick={andersom}>
                Nog een keer, andersom
              </button>
            </div>
          </div>
        )}

        {uitslag && !samen && (
          <div className="card stack center" ref={uitslagKaart}>
            {/* De tegenstander geeft je een hand: bij elke uitslag, nooit uitlachen. */}
            {bot && <img src={botBeeld(bot.id)} alt="" width={64} height={64} aria-hidden="true" draggable={false} className={styles.uitslagBot} />}
            <h2>{uitslag === 'gewonnen' ? 'Gewonnen! 🏆' : uitslag === 'verloren' ? 'Deze ging verloren' : 'Gelijkspel'}</h2>
            <p className="muted">
              Je deed {zetten} zetten. {laatsteZet && `De laatste ging naar ${laatsteZet[1]}.`}
            </p>
            {terugblik && !terugblikOpen && (
              <button
                type="button"
                className="btn btn--big"
                onClick={() => {
                  setTerugblikOpen(true)
                  setZin(terugblik.soort === 'gemist' ? TERUGBLIK_GEMIST : TERUGBLIK_MOOI)
                  setStemming(terugblik.soort === 'gemist' ? 'moedigt' : 'blij')
                  tel('Terugblik', { soort: terugblik.soort })
                }}
              >
                <span aria-hidden="true">👀</span> Wat zag Pip?
              </button>
            )}
            {terugblik && terugblikOpen && (
              <Animatiebord
                id="terugblik"
                kort
                kind
                titel="Wat Pip zag"
                beschrijving={terugblikStappen(terugblik, bot?.roepnaam).map((st) => st.tekst).join(' ')}
                beelden={terugblikBeelden}
              />
            )}
            <div className="row" style={{ justifyContent: 'center' }}>
              <button type="button" className="btn btn--primary btn--big" onClick={opnieuw}>
                Nog een partijtje
              </button>
            </div>
          </div>
        )}

        {/* De knoppen onder de uitslag: anders viel de uitslag op een telefoon onder de vouw. */}
        <div className={`row ${styles.knoppen}`} style={{ justifyContent: 'center' }}>
          <button type="button" className="btn" onClick={neemTerug} disabled={zetten === 0}>
            ↩︎ Terugnemen
          </button>
          {/* Na een samen-partij staat "andersom" al in de uitslag; twee knoppen voor
              opnieuw beginnen met ander gedrag kan een kind niet uit elkaar houden. */}
          {!(samen && uitslag) && (
            <button type="button" className="btn" onClick={opnieuw}>
              ↺ Nog een keer
            </button>
          )}
          {samen && (
            <button
              type="button"
              className="btn"
              onClick={() => setDraaien((d) => !d)}
              aria-pressed={draaien}
            >
              🔄 Bord draait {draaien ? 'mee' : 'niet'}
            </button>
          )}
          <Link href="/spelen/" className="btn btn--ghost">
            {samen ? 'Terug naar spelen' : 'Andere tegenstander'}
          </Link>
        </div>
        </div>
      </div>
    </main>
  )
}

/** Kleine hulp voor de schermlezer: "wit paard" in plaats van "N". */
export function stukNaam(letter: keyof typeof PIECE_NAME) {
  return PIECE_NAME[letter]
}
