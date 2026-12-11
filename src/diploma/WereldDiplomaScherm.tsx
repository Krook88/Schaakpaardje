'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { WereldWapen, lesIcoon, pipBeeld, wapenBeeld } from '@/ui/beelden'
import { Confetti } from '@/ui/Confetti'
import { Kop } from '@/ui/Kop'
import { WERELDEN } from '@/content'
import { DEELTEKST } from '@/ui/DeelKnop'
import { SITE } from '@/seo'
import { useModus, useProfiel, useToestandGeladen, useVoortgang, volgendeOpenLes, wereldIsAf } from '@/progress/store'
import { tel } from '@/progress/tellen'
import { ADRES, bestandsnaam, tekenDiploma } from './tekenDiploma'
import styles from './Diploma.module.css'

/**
 * Het diploma van één wereld (fase 2, december 2026): printbaar op A4, en als afbeelding
 * te bewaren of te delen. Naast de drie hoefijzers, die de grote mijlpalen blijven.
 *
 * Alles gebeurt op het apparaat. De afbeelding wordt hier getekend (tekenDiploma.ts) en
 * gaat alleen weg als een ouder hem zelf bewaart of via het deelmenu verstuurt. Dat er
 * dan een naam op staat, is een besluit van Kaj (december 2026): wie deelt kiest de
 * ontvanger in het deelmenu van het apparaat, de app stuurt zelf niets. Ook een kind
 * kan hier op "Delen" tikken; Kaj koos bewust voor geen rekenslot (74e review).
 */
export function WereldDiplomaScherm({ wereldId }: { wereldId: string }) {
  const profiel = useProfiel()
  const voortgang = useVoortgang()
  const geladen = useToestandGeladen()
  const modus = useModus()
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
  const [mislukt, setMislukt] = useState(false)
  // Hetzelfde plaatje op papier: de oorkonde in HTML hield op A4 de schermmaten en stond
  // als klein blokje midden op het vel (74e review).
  const [printUrl, setPrintUrl] = useState('')
  useEffect(() => {
    if (!geladen || !behaald || !datum) return
    let weg = false
    let url = ''
    tekenDiploma({ wereldNaam: wereld.naam, kunnen: wereld.kunnen, naam, datum, wapen: wapenBeeld(wereld.id), pip: pipBeeld('trots') })
      .then((blob) => {
        if (weg) return
        // Lukt tekenen niet, dan zegt het scherm dat, in plaats van een knop die dicht
        // blijft zonder uitleg (74e review). Printen kan dan nog met de oorkonde.
        if (!blob) return setMislukt(true)
        const f = new File([blob], bestandsnaam(wereld.naam), { type: 'image/png' })
        url = URL.createObjectURL(blob)
        setPrintUrl(url)
        setBestand(f)
        setKanDelen(typeof navigator.share === 'function' && navigator.canShare?.({ files: [f] }) === true)
      })
      .catch(() => !weg && setMislukt(true))
    return () => {
      weg = true
      if (url) URL.revokeObjectURL(url)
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
    tel('Gedeeld', { hoe: 'bewaard', waar: 'diploma' })
  }

  async function deel() {
    if (!bestand) return
    try {
      await navigator.share({ title: `Diploma ${wereld.naam}`, text: `${DEELTEKST} ${SITE}/`, files: [bestand] })
      tel('Gedeeld', { hoe: 'gedeeld', waar: 'diploma' })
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
      <p className={styles.wat}>Kan nu: {wereld.kunnen}</p>
      {!wazig && <p className={styles.datum}>{datum}</p>}
      <p className={styles.handtekening}>
        {/* eslint-disable-next-line @next/next/no-img-element -- statische export, SVG */}
        <img src={pipBeeld('trots')} alt="" width={40} height={40} style={{ verticalAlign: 'middle' }} /> Pip het schaakpaardje
      </p>
      {!wazig && <p className={styles.adres}>{ADRES}</p>}
    </article>
  )

  if (!behaald) {
    const lessenAf = wereld.lessen.filter((l) => (voortgang[l.id]?.sterren ?? 0) >= 2).length
    const nieuw = !profiel && Object.keys(voortgang).length === 0
    const volgende = volgendeOpenLes(voortgang, modus)
    return (
      <main className="page">
        <Kop titel={`Diploma ${wereld.naam}`} terug="/kaart/" />
        <div className={styles.voorproef}>
          {oorkonde(true)}
          <div className={`card stack center ${styles.slot}`}>
            {nieuw ? (
              <>
                {/* Wie een gedeelde link opent, is meestal geen kind dat al bezig is
                    (74e review): zeg eerst wat dit is, en wijs naar de eerste les. */}
                <h2>Een diploma van Schaakmaatje</h2>
                <p className="muted" style={{ margin: 0 }}>
                  Hier leren kinderen van 3 tot 10 schaken met Pip het schaakpaardje. Gratis, zonder
                  account. Elke wereld heeft een eigen diploma.
                </p>
              </>
            ) : (
              <>
                <h2>Nog even doorzetten</h2>
                {/* De lessen als bolletjes: een kind dat niet leest ziet zo hoe ver het is. */}
                <div className={styles.stappen} aria-label={`${lessenAf} van de ${wereld.lessen.length} lessen af`}>
                  {wereld.lessen.map((l) => (
                    <span key={l.id} className={`${styles.stap} ${(voortgang[l.id]?.sterren ?? 0) >= 2 ? styles.stapAf : ''}`} aria-hidden="true">
                      {/* eslint-disable-next-line @next/next/no-img-element -- statische export, SVG */}
                      <img src={lesIcoon(l.id)} alt="" width={26} height={26} />
                    </span>
                  ))}
                </div>
                <p className="muted" style={{ margin: 0 }}>
                  Dit diploma krijg je als alle lessen van <strong>{wereld.naam}</strong> twee sterren of meer
                  hebben. Nu {lessenAf} van de {wereld.lessen.length}.
                </p>
              </>
            )}
            <Link href={`/les/${volgende.id}/`} className="btn btn--primary btn--big">
              {nieuw ? 'Probeer de eerste les' : 'Naar de volgende les'}
            </Link>
            <Link href="/kaart/" className="btn">
              Naar de kaart
            </Link>
          </div>
        </div>
      </main>
    )
  }

  return (
    <main className={`page ${printUrl ? styles.heeftPrintBeeld : ''}`}>
      <div className={styles.verbergBijPrinten}>
        {/* Kort: de naam van de wereld staat groot op de oorkonde, en in de balk brak hij
            op 320 midden in het woord (74e review). */}
        <Kop titel="Je diploma" terug="/kaart/" kop="p" />
      </div>
      {oorkonde(false)}
      {/* eslint-disable-next-line @next/next/no-img-element -- een blob-URL, alleen op papier */}
      {printUrl && <img src={printUrl} alt="" className={styles.printBeeld} />}
      {!profiel && (
        // Een gast krijgt "een dappere schaker"; met een naam komt die erop. Die naam
        // blijft op dit apparaat (74e review).
        <p className={`center ${styles.verbergBijPrinten}`} style={{ margin: 0 }}>
          <Link href="/#beginnen" className={styles.naamLink}>Zet de naam van je kind op het diploma</Link>
        </p>
      )}
      {mislukt && (
        <p role="status" className={`muted center ${styles.verbergBijPrinten}`} style={{ margin: 0 }}>
          Een afbeelding maken lukt in deze browser niet. Printen kan wel.
        </p>
      )}
      <div className={`${styles.knoppen} ${styles.verbergBijPrinten}`}>
        <button type="button" className="btn btn--primary btn--big" onClick={() => window.print()}>
          <span aria-hidden="true">🖨️</span> Printen
        </button>
        <button type="button" className="btn" onClick={bewaar} disabled={!bestand} hidden={mislukt}>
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
