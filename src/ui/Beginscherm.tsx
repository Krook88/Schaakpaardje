'use client'

import { useEffect, useState } from 'react'

/**
 * "Zet Schaakmaatje op je beginscherm": de app als eigen icoon op telefoon of computer,
 * en openen zonder adresbalk (manifest: display standalone).
 *
 * - Chrome, Edge en Android geven een installatievraag (beforeinstallprompt). Die houden
 *   we vast en tonen hem pas als de ouder op de knop tikt.
 * - Safari op iPhone en iPad kent die vraag niet. Daar legt de knop in twee stappen uit
 *   hoe het moet: Deel, dan "Zet op beginscherm". Sinds iOS 16.4 kan dat ook in Chrome
 *   en Edge op iOS; daar zit Deel in de adresbalk, dus die krijgen hun eigen eerste stap.
 * - Draait de app al als webapp, of kan het in deze browser niet, dan staat er niets.
 *
 * Niets hiervan gaat naar internet: geen telling, geen cookie.
 */
type InstallVraag = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }

// De installatievraag komt één keer per paginalading, vaak vóór dit scherm er is (een
// ouder landt op / en gaat naar /ouders). Daarom op moduleniveau opvangen; dit bestand
// wordt via de startpagina, /over/ en het ouderscherm geladen (codebase-review).
let bewaard: InstallVraag | null = null
const luisteraars = new Set<(v: InstallVraag | null) => void>()
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    bewaard = e as InstallVraag
    luisteraars.forEach((f) => f(bewaard))
  })
}

/**
 * Welke iOS-browser uitleg krijgt: Safari, of Chrome en Edge (iOS 16.4 en later).
 * Chrome in desktopmodus meldt zich als Safari op een Mac en krijgt dus de Safari-uitleg;
 * alleen de plek van de Deel-knop klopt dan niet helemaal.
 * Firefox en andere browsers op iOS krijgen niets: daar weten we niet zeker dat het kan.
 */
export function iosBrowser(ua: string, aanraakpunten: number): 'safari' | 'chrome' | null {
  const isIos = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && aanraakpunten > 1)
  if (!isIos) return null
  if (/CriOS|EdgiOS/.test(ua)) return 'chrome'
  if (/FxiOS|OPiOS|GSA\//.test(ua)) return null
  return /Safari/.test(ua) ? 'safari' : null
}

export function Beginscherm({ tekst = 'Zet Pip op je beginscherm', kaart = false }: { tekst?: string; kaart?: boolean }) {
  const [vraag, setVraag] = useState<InstallVraag | null>(null)
  const [ios, setIos] = useState(false)
  const [iosChrome, setIosChrome] = useState(false)
  const [uitleg, setUitleg] = useState(false)
  const [klaar, setKlaar] = useState(false)

  useEffect(() => {
    const alsApp =
      window.matchMedia('(display-mode: standalone)').matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true
    if (alsApp) {
      setKlaar(true)
      return
    }
    // iPadOS meldt zich als Mac, maar heeft een touchscherm.
    const ios = iosBrowser(navigator.userAgent, navigator.maxTouchPoints)
    setIos(ios !== null)
    setIosChrome(ios === 'chrome')
    setVraag(bewaard)
    luisteraars.add(setVraag)
    const opGeinstalleerd = () => setKlaar(true)
    window.addEventListener('appinstalled', opGeinstalleerd)
    return () => {
      luisteraars.delete(setVraag)
      window.removeEventListener('appinstalled', opGeinstalleerd)
    }
  }, [])

  if (klaar || (!vraag && !ios)) return null

  // Los (op /over/): niet breder dan de hoofdknop erboven (74e review).
  const knop = (
    <div className="stack" style={{ gap: 8, ...(kaart ? {} : { alignSelf: 'center', maxWidth: 360 }) }}>
      <button
        type="button"
        className="btn"
        style={{ minHeight: 56, gap: 10 }}
        onClick={async () => {
          if (vraag) {
            // Eerst weg: een tweede tik zou prompt() nog eens aanroepen (InvalidStateError).
            const v = vraag
            bewaard = null
            setVraag(null)
            try {
              await v.prompt()
              if ((await v.userChoice).outcome === 'accepted') setKlaar(true)
            } catch {
              // De browser wilde niet; dan staat er gewoon geen knop meer.
            }
          } else {
            setUitleg((u) => !u)
          }
        }}
        aria-expanded={ios ? uitleg : undefined}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- statische export */}
        <img src={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/icon-192.png`} alt="" width={32} height={32} style={{ borderRadius: 8 }} />
        {tekst}
      </button>
      {ios && uitleg && (
        <ol style={{ margin: 0, paddingLeft: 22, lineHeight: 1.5, textAlign: 'left' }}>
          <li>
            {iosChrome ? (
              <>Tik op <strong>Deel</strong> (het vierkantje met het pijltje omhoog, rechts in de adresbalk).</>
            ) : (
              <>Tik op <strong>Deel</strong> (het vierkantje met het pijltje omhoog; op de iPhone onderaan, op de iPad bovenaan).</>
            )}
          </li>
          <li>
            Kies <strong>Zet op beginscherm</strong> en tik op <strong>Voeg toe</strong>.
          </li>
        </ol>
      )}
      {/* Op iOS heeft de app op het beginscherm een eigen opslag, los van de browser
          (74e review). Wie later installeert, begint daar opnieuw. */}
      {ios && uitleg && (
        <p className="muted" style={{ margin: 0, textAlign: 'left' }}>
          Wat je kind al in de browser deed, staat niet in de app op je beginscherm. Zet hem er
          dus het liefst op vóór de eerste les.
        </p>
      )}
    </div>
  )
  // Als kaart met kop en uitleg; staat er niets te doen, dan ook geen lege kaart.
  return kaart ? (
    <section className="card stack">
      <h2>Op je beginscherm</h2>
      <p className="muted" style={{ margin: 0 }}>Dan opent Schaakmaatje als een eigen app, met Pip als icoon.</p>
      {knop}
    </section>
  ) : (
    knop
  )
}
