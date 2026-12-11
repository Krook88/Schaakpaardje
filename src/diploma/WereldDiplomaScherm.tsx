'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { WereldWapen, pipBeeld, wapenBeeld } from '@/ui/beelden'
import { Confetti } from '@/ui/Confetti'
import { Kop } from '@/ui/Kop'
import { WERELDEN } from '@/content'
import { DEELTEKST } from '@/ui/DeelKnop'
import { SITE } from '@/seo'
import { useProfiel, useToestandGeladen, useVoortgang, wereldIsAf } from '@/progress/store'
import { bestandsnaam, tekenDiploma } from './tekenDiploma'
import styles from './Diploma.module.css'

/**
 * Het diploma van één wereld (fase 2, december 2026): printbaar op A4, en als afbeelding
 * te bewaren of te delen. Naast de drie hoefijzers, die de grote mijlpalen blijven.
 *
 * Alles gebeurt op het apparaat. De afbeelding wordt hier getekend (tekenDiploma.ts) en
 * gaat alleen weg als een ouder hem zelf bewaart of via het deelmenu verstuurt. Dat er
 * dan een naam op staat, is een besluit van Kaj (december 2026): de ouder kiest de
 * ontvanger, de app stuurt zelf niets.
 */
export function WereldDiplomaScherm({ wereldId }: { wereldId: string }) {
  const profiel = useProfiel()
  const voortgang = useVoortgang()
  const geladen = useToestandGeladen()
  const wereld = WERELDEN.find((w) => w.id === wereldId)!
  const behaald = wereldIsAf(wereld.id, voortgang)
  const naam = profiel?.naam ?? 'een dappere schaker'

  // De datum van het kijken, niet van het bouwen (zie DiplomaScherm).
  const [datum, setDatum] = useState('')
  useEffect(() => {
    setDatum(new Date().toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric' }))
  }, [])

  // Vooraf tekenen, zodra het diploma er is: Safari weigert share() als er tussen de tik
  // en de deelvraag nog getekend moet worden (zelfde reden als in DeelKnop).
  const [bestand, setBestand] = useState<File | null>(null)
  const [kanDelen, setKanDelen] = useState(false)
  useEffect(() => {
    if (!geladen || !behaald || !datum) return
    let weg = false
    tekenDiploma({ wereldNaam: wereld.naam, kunnen: wereld.kunnen, naam, datum, wapen: wapenBeeld(wereld.id), pip: pipBeeld('trots') }).then(
      (blob) => {
        if (!blob || weg) return
        const f = new File([blob], bestandsnaam(wereld.naam), { type: 'image/png' })
        setBestand(f)
        setKanDelen(typeof navigator.share === 'function' && navigator.canShare?.({ files: [f] }) === true)
      },
    )
    return () => {
      weg = true
    }
  }, [geladen, behaald, datum, naam, wereld])

  function bewaar() {
    if (!bestand) return
    const url = URL.createObjectURL(bestand)
    const a = document.createElement('a')
    a.href = url
    a.download = bestand.name
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 10_000)
  }

  async function deel() {
    if (!bestand) return
    try {
      await navigator.share({ title: `Diploma ${wereld.naam}`, text: `${DEELTEKST} ${SITE}/`, files: [bestand] })
    } catch {
      // Weggetikt of geweigerd: dan gebeurt er niets, en dat is goed.
    }
  }

  if (!geladen) {
    return (
      <main className="page">
        <Kop titel={`Diploma ${wereld.naam}`} terug="/kaart/" />
      </main>
    )
  }

  const oorkonde = (wazig: boolean) => (
    <article
      className={`${styles.oorkonde} ${styles.wereldOorkonde} ${wazig ? styles.wazig : ''}`}
      aria-hidden={wazig || undefined}
      style={{ position: 'relative' }}
    >
      {!wazig && <Confetti />}
      <p className={styles.klein}>Schaakmaatje</p>
      <p className={styles.medaille} aria-hidden="true">
        <WereldWapen id={wereld.id} maat={120} />
      </p>
      {wazig ? <p className={styles.titel}>Diploma {wereld.naam}</p> : <h1 className={styles.titel}>Diploma {wereld.naam}</h1>}
      <p className={styles.uitgereikt}>is uitgereikt aan</p>
      <p className={styles.naam}>{naam}</p>
      <p className={styles.wat}>Geleerd: {wereld.kunnen}</p>
      {!wazig && <p className={styles.datum}>{datum}</p>}
      <p className={styles.handtekening}>
        {/* eslint-disable-next-line @next/next/no-img-element -- statische export, SVG */}
        <img src={pipBeeld('trots')} alt="" width={40} height={40} style={{ verticalAlign: 'middle' }} /> Pip het schaakpaardje
      </p>
    </article>
  )

  if (!behaald) {
    const lessenAf = wereld.lessen.filter((l) => (voortgang[l.id]?.sterren ?? 0) >= 2).length
    return (
      <main className="page">
        <Kop titel={`Diploma ${wereld.naam}`} terug="/kaart/" />
        <div className={styles.voorproef}>
          {oorkonde(true)}
          <div className={`card stack center ${styles.slot}`}>
            <h2>Nog even doorzetten</h2>
            <p className="muted" style={{ margin: 0 }}>
              Dit diploma krijg je als alle lessen van <strong>{wereld.naam}</strong> twee sterren of meer
              hebben. Nu {lessenAf} van de {wereld.lessen.length}.
            </p>
            <Link href="/kaart/" className="btn btn--primary btn--big">
              Naar de kaart
            </Link>
          </div>
        </div>
      </main>
    )
  }

  return (
    <main className="page">
      <div className={styles.verbergBijPrinten}>
        <Kop titel={`Diploma ${wereld.naam}`} terug="/kaart/" kop="p" />
      </div>
      {oorkonde(false)}
      <div className={`${styles.knoppen} ${styles.verbergBijPrinten}`}>
        <button type="button" className="btn btn--primary btn--big" onClick={() => window.print()}>
          🖨️ Printen
        </button>
        <button type="button" className="btn" onClick={bewaar} disabled={!bestand}>
          Bewaar als afbeelding
        </button>
        {kanDelen && (
          <button type="button" className="btn" onClick={deel}>
            Delen
          </button>
        )}
        <Link href="/kaart/" className="btn">
          Terug naar de kaart
        </Link>
      </div>
    </main>
  )
}
