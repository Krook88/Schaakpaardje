'use client'

import { MetStukken } from '@/board/Stuk'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Icoon, lesIcoon } from '@/ui/beelden'
import Link from 'next/link'
import { Board, type BoardMarks } from '@/board/Board'
import { Confetti } from '@/ui/Confetti'
import { Kop } from '@/ui/Kop'
import { bijnaZinnen, klaarZinnen, pipZinnen } from '@/content/voice'
import { Teller } from '@/ui/Teller'
import { gebruikTip } from '@/ui/gebruikTip'
import { Pip, type PipStemming } from '@/ui/Pip'
import { sfx } from '@/audio/sfx'
import { kies, wachtTotUitgesproken } from '@/audio/voice'
import {
  HINT_GEGEVEN,
  OPFRISSER_KLAAR,
  OPFRISSER_LEEG,
  OPFRISSER_START,
  OPNIEUW_PROBEREN,
  WEET_JE_HET_NOG,
} from '@/content/voice'
import { type Square } from '@/engine/board'
import {
  antwoordQuiz,
  doelVelden,
  hadMeerdere,
  hint as geefHint,
  mogelijkeVelden,
  startOpgave,
  tik,
  type OpgaveStand,
  foutZin,
} from '@/lesson/runner'
import { kiesOpfrisopgaven, type Opfrisopgave } from '@/lesson/opfrisser'
import { useInstellingen, useModus, useProfielStore, useToestandGeladen, useVoortgang } from '@/progress/store'
import styles from './LessonPlayer.module.css'

/**
 * Pips opfrisser: drie oude opgaven, twee minuten, geen cijfer.
 *
 * Bewust géén lesscherm-met-fasen. Er zijn geen sterren te halen en geen sterren te
 * verliezen; een fout kost hier niets en de hint ook niet. Het is opwarmen. Wie
 * halverwege wegloopt heeft niets stukgemaakt — de lessen die aan de beurt kwamen
 * schuiven pas op als je ze echt gedaan hebt.
 */
export function OpfrisScherm() {
  const geladen = useToestandGeladen()
  const voortgang = useVoortgang()
  const instellingen = useInstellingen()
  const modus = useModus()
  const zinnen = pipZinnen(modus === 'schaker')
  const bewaarOpfrissing = useProfielStore((s) => s.bewaarOpfrissing)
  const bewaarOefendag = useProfielStore((s) => s.bewaarOefendag)

  // Eén keer kiezen, bij binnenkomst. Zou dit elke hertekening opnieuw gebeuren, dan
  // wisselde de opgave onder de handen van het kind zodra een les opschuift.
  const [ronde, setRonde] = useState<Opfrisopgave[] | null>(null)
  useEffect(() => {
    if (!geladen || ronde) return
    setRonde(kiesOpfrisopgaven(voortgang))
  }, [geladen, ronde, voortgang])

  const [index, setIndex] = useState(0)
  const [stand, setStand] = useState<OpgaveStand | null>(null)
  const [zin, setZin] = useState<string>(OPFRISSER_START)
  const [stemming, setStemming] = useState<PipStemming>('blij')
  const [hintVelden, setHintVelden] = useState<Square[]>([])
  const [shake, setShake] = useState<Square | null>(null)
  const [klaar, setKlaar] = useState(false)
  const [quizFout, setQuizFout] = useState<number | null>(null)
  const [quizGoed, setQuizGoed] = useState<number | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const huidig = ronde?.[index]
  const { zegTip, afbreken: tipAfbreken } = gebruikTip(setZin)
  /** De opdracht van de opgave die nu op het scherm staat, om na een tip te herstellen. */
  const opdracht = huidig && 'vraag' in huidig.opgave ? huidig.opgave.vraag : WEET_JE_HET_NOG

  useEffect(() => {
    if (!huidig) return
    // Een tip van de vorige opgave mag de nieuwe vraag niet meer overschrijven.
    tipAfbreken()
    setStand(startOpgave(huidig.opgave))
    setZin('vraag' in huidig.opgave ? huidig.opgave.vraag : WEET_JE_HET_NOG)
    setStemming('denkt')
    setHintVelden([])
    setQuizFout(null)
    setQuizGoed(null)
  }, [huidig, tipAfbreken])

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current)
  }, [])

  /** Gaat omhoog bij elke stap: een oude wachttijd mag niet nog eens verder gaan. */
  const beurt = useRef(0)
  const verder = useCallback(() => {
    if (!ronde) return
    // Anders kwam de oude vraag nog over het eindscherm heen, of ging hij twee keer verder.
    tipAfbreken()
    if (timer.current) clearTimeout(timer.current)
    beurt.current++
    // De les schuift terug in de rij: hij is net weer opgehaald.
    if (ronde[index]) bewaarOpfrissing(ronde[index].lesId)
    if (index + 1 < ronde.length) setIndex(index + 1)
    else {
      setKlaar(true)
      // Pas een hele ronde telt als oefendag, niet elke losse opgave.
      bewaarOefendag()
      setZin(OPFRISSER_KLAAR)
      setStemming('trots')
      if (instellingen.effecten) sfx.diploma()
    }
  }, [ronde, index, bewaarOpfrissing, bewaarOefendag, instellingen.effecten])

  const gelukt = useCallback((meerdere: boolean) => {
    tipAfbreken()
    if (instellingen.effecten) sfx.goed()
    setStemming('blij')
    setZin(kies(klaarZinnen(modus === 'schaker', meerdere), 'prijs'))
    if (timer.current) clearTimeout(timer.current)
    // Eerst Pip laten uitpraten, dan pas de volgende opgave.
    const mijn = ++beurt.current
    timer.current = setTimeout(
      () => void wachtTotUitgesproken().then(() => {
        if (mijn === beurt.current) verder()
      }),
      700,
    )
  }, [instellingen.effecten, verder])

  const opVeld = useCallback(
    (veld: Square) => {
      if (!stand || stand.klaar) return
      const r = tik(stand, veld)
      setStand(r.stand)
      setHintVelden([])
      switch (r.uit) {
        case 'geselecteerd':
          if (instellingen.effecten) sfx.tik()
          break
        case 'goed':
          if (instellingen.effecten) sfx.goed()
          zegTip(kies(zinnen.PRIJS, 'prijs'), opdracht)
          setStemming('juicht')
          break
        case 'zet':
          if (instellingen.effecten) sfx.zet()
          break
        case 'sla':
          if (instellingen.effecten) sfx.slaan()
          break
        case 'klaar':
          gelukt(hadMeerdere(r.stand))
          break
        case 'opnieuw':
          if (instellingen.effecten) sfx.fout()
          zegTip(kies(OPNIEUW_PROBEREN, 'opnieuw'), opdracht)
          setStemming('moedigt')
          break
        case 'fout': {
          if (instellingen.effecten) sfx.fout()
          setShake(null)
          setTimeout(() => setShake(veld), 0)
          zegTip(foutZin(r.stand, r.reden) ?? kies(bijnaZinnen(modus === 'schaker', r.stand.opgave.kind), 'bijna'), opdracht)
          setStemming('moedigt')
          break
        }
      }
    },
    [stand, instellingen.effecten, gelukt],
  )

  const opQuiz = useCallback(
    (i: number) => {
      if (!stand) return
      const r = antwoordQuiz(stand, i)
      setStand(r.stand)
      if (r.goed) {
        setQuizGoed(i)
        setQuizFout(null)
        gelukt(false)
      } else {
        setQuizFout(null)
        setTimeout(() => setQuizFout(i), 0)
        if (instellingen.effecten) sfx.fout()
        const tip = 'foutTip' in r.stand.opgave ? r.stand.opgave.foutTip : undefined
        zegTip(tip ?? kies(bijnaZinnen(modus === 'schaker', r.stand.opgave.kind), 'bijna'), opdracht)
        setStemming('moedigt')
      }
    },
    [stand, gelukt, instellingen.effecten],
  )

  const marks: BoardMarks = useMemo(() => {
    if (!stand) return {}
    const m: BoardMarks = { good: stand.gevonden, glow: hintVelden, last: stand.laatsteZet ?? undefined }
    if (stand.misser) m.bad = [stand.misser]
    if (stand.geselecteerd) m.targets = mogelijkeVelden(stand, stand.geselecteerd)
    if (stand.opgave.kind === 'reach') m.goals = [stand.opgave.doel]
    return m
  }, [stand, hintVelden])

  // Tot het laden alvast de bovenbalk: dan heeft ook de geëxporteerde HTML een h1.
  if (!geladen || !ronde)
    return (
      <main className="page">
        <Kop titel="Opfrissen" terug="/" />
      </main>
    )

  if (!ronde.length || klaar) {
    return (
      <main className="page">
        <Kop titel="Opfrissen" terug="/" />
        <div className="stack center">
          <Pip zegt={ronde.length ? zin : OPFRISSER_LEEG} stemming="trots" />
          <div className="card stack center" style={{ position: 'relative', overflow: 'hidden' }}>
            {ronde.length > 0 && <Confetti />}
            <span style={{ fontSize: 64 }} aria-hidden="true">
              {ronde.length ? '🎉' : '🌱'}
            </span>
            <Link href="/" className="btn btn--primary btn--big">
              <span aria-hidden="true" style={{ fontSize: 30 }}>
                🏠
              </span>{' '}
              Terug naar de stal
            </Link>
          </div>
        </div>
      </main>
    )
  }

  if (!stand || !huidig) return <main className="page" />
  const opgave = stand.opgave
  const totaalTeVinden = opgave.kind === 'tapSquares' || opgave.kind === 'tapMoves' ? doelVelden(opgave).length : 0

  return (
    <main className="page">
      <Kop titel="Opfrissen" terug="/" />
      <div className="stack">
        {/* Welke opgave van de drie, zonder te hoeven lezen. */}
        <div className="row" style={{ justifyContent: 'center', gap: 10 }} aria-label={`Opgave ${index + 1} van ${ronde.length}`}>
          {ronde.map((o, i) => (
            <span
              key={o.lesId}
              aria-hidden="true"
              style={{
                fontSize: i === index ? 28 : 22,
                width: 44, height: 44, borderRadius: '50%',
                display: 'grid', placeItems: 'center',
                background: i === index ? 'var(--accent-soft)' : 'transparent',
                border: i === index ? '2px solid var(--accent)' : '2px solid transparent',
                filter: i <= index ? 'none' : 'grayscale(1)',
                opacity: i <= index ? 1 : 0.45,
              }}
            >
              <Icoon src={lesIcoon(o.lesId)} maat={i === index ? 36 : 30} />
            </span>
          ))}
        </div>

        <Pip zegt={zin} stemming={stemming} klein />

        {opgave.kind === 'quiz' ? (
          <div className={styles.quiz}>
            {opgave.opties.map((optie, i) => (
              <button
                key={optie.label}
                type="button"
                className={`btn btn--big ${styles.quizKnop} ${
                  quizGoed === i ? styles.quizJuist : quizFout === i ? styles.quizMis : ''
                }`}
                onClick={() => opQuiz(i)}
                disabled={stand.klaar}
              >
                {optie.emoji && (
                  <span className={styles.quizBeeld} aria-hidden="true">
                    <MetStukken tekst={optie.emoji} />
                  </span>
                )}
                <span className={styles.quizTekst}>{optie.label}</span>
              </button>
            ))}
          </div>
        ) : (
          <div className={styles.bord}>
            <Board
              position={stand.board}
              selected={stand.geselecteerd}
              marks={marks}
              shake={shake}
              onSquare={opVeld}
              disabled={stand.klaar}
              showCoordinates={instellingen.coordinaten}
              label={'vraag' in opgave ? opgave.vraag : huidig.lesTitel}
            />
          </div>
        )}

        <div className={`row ${styles.kolom}`} style={{ justifyContent: 'space-between' }}>
          {opgave.kind !== 'quiz' && (
            <button
              type="button"
              className="btn"
              style={{ minHeight: 60 }}
              disabled={stand.klaar}
              onClick={() => {
                const r = geefHint(stand)
                setStand(r.stand)
                setHintVelden(r.velden)
                setStemming('denkt')
                zegTip(HINT_GEGEVEN, opdracht)
              }}
            >
              <Icoon naam="hint" maat={32} />{' '}
              Help me even
            </button>
          )}
          {totaalTeVinden > 0 && <Teller gevonden={stand.gevonden.length} totaal={totaalTeVinden} />}
          {/* Overslaan mag: dit is opwarmen. Wie een opgave niet ziet zitten hoeft
              niet vast te lopen op iets wat vandaag toch geen cijfer oplevert. */}
          <button type="button" className="btn btn--ghost" onClick={verder}>
            <span aria-hidden="true" style={{ fontSize: 26 }}>
              ⏭️
            </span>{' '}
            Volgende
          </button>
        </div>
      </div>
    </main>
  )
}
