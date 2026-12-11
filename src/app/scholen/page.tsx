import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import Link from 'next/link'
import { ALLE_LESSEN, WERELDEN } from '@/content'
import { SCHOLEN } from '@/content/scholen'
import { tonen } from '@/content/invullen'
import { SITE, deelkaart, kruimels } from '@/seo'
import { Gegevens } from '@/ui/Gegevens'
import s from '../over/Over.module.css'
import { Voet } from '@/ui/Voet'

/**
 * Voor scholen en BSO (fase 3, december 2026).
 *
 * Alles hier volgt uit de app zelf: gratis, geen account, wat er op het apparaat blijft,
 * hoeveel werelden en lessen, wat een kind daarna kan. Wat alleen Kaj weet (lesduur,
 * kerndoelen, een ervaring, een contactpersoon) staat in src/content/scholen.ts en
 * verschijnt pas als het ingevuld is. Zo kan deze pagina live, ook voordat dat er is.
 *
 * Geen claims over de AVG: we zeggen wat er gebeurt (niets over een kind naar internet),
 * niet wat een school daar juridisch mee moet.
 */

const EERSTE_LES = `/les/${ALLE_LESSEN[0].id}/`
/** De pdf bestaat pas na `npm run lesbrief:pdf`, en alleen als de lesbrief af is. */
const PDF = existsSync(join(process.cwd(), 'public', 'lesbrief.pdf'))

const TITEL = 'Schaken op school en de BSO, gratis met Pip'
const OMSCHRIJVING =
  'Gratis schaaklessen voor kinderen van 3 tot 10, op het digibord of de tablet. Geen account, geen reclame, niets over leerlingen online. Met lesbrief.'

export const metadata: Metadata = {
  title: { absolute: `${TITEL} | Schaakmaatje` },
  description: OMSCHRIJVING,
  alternates: { canonical: `${SITE}/scholen/` },
  ...deelkaart({ titel: `${TITEL} | Schaakmaatje`, omschrijving: OMSCHRIJVING, url: `${SITE}/scholen/` }),
}

/** Tekstvariant van een schaakstuk, zodat iOS er geen emoji van maakt. */
const T = '︎'

function Kop({ stuk, children }: { stuk: string; children: ReactNode }) {
  return (
    <div className={s.kop}>
      <span aria-hidden="true" className={s.stuk}>
        {stuk}
        {T}
      </span>
      <h2>{children}</h2>
    </div>
  )
}

export default function Scholen() {
  // Uit de content, niet overgetypt: verschuift er een wereld, dan klopt de tekst nog.
  const mat = WERELDEN.findIndex((w) => w.id === 'mat')
  const offline = WERELDEN.filter((w) => w.nummer <= 2)
  const ervaring = tonen(SCHOLEN.ervaring.tekst, SCHOLEN.ervaring.wie)

  return (
    <>
      <main className={s.pagina}>
        <Gegevens
          data={{
            '@context': 'https://schema.org',
            ...kruimels([
              { naam: 'Schaakmaatje', url: `${SITE}/` },
              { naam: 'Voor scholen en BSO', url: `${SITE}/scholen/` },
            ]),
          }}
        />
        <p style={{ margin: 0 }}>
          <Link href="/" className={s.terug}>
            ← Naar de app
          </Link>
        </p>

        <section>
          <p className={s.oogje}>Voor scholen en BSO</p>
          <h1 style={{ fontSize: 'clamp(1.9rem, 6.2vw, 3rem)', lineHeight: 1.05 }}>Schaken op school en de BSO</h1>
          <p className={s.lead} style={{ maxWidth: '46ch' }}>
            Schaakmaatje is een gratis schaakapp voor kinderen van 3 tot 10. Zonder account en zonder
            reclame, en Pip leest alles voor. Kinderen die nog niet lezen, kunnen dus gewoon meedoen.
          </p>
          <div className={s.knoppen}>
            <Link href={EERSTE_LES} className="btn btn--primary btn--big">
              <span aria-hidden="true">▶︎</span> Probeer de eerste les
            </Link>
            <Link href="/scholen/lesbrief/" className="btn btn--big">
              Bekijk de lesbrief
            </Link>
          </div>
        </section>

        <section>
          <Kop stuk="♙">Wat leren de kinderen?</Kop>
          <div className={s.tekst}>
            <p>
              Er zijn {WERELDEN.length} werelden met samen {ALLE_LESSEN.length} lessen. Eerst het bord, dan
              één voor één de stukken, daarna slaan, aanvallen en schaak. Mat komt pas in wereld {mat},{' '}
              {WERELDEN[mat].naam}, als de kinderen de rest goed kennen.
            </p>
            <p>
              Elke les heeft dezelfde vier stappen: kijken, samen doen, zelf doen en een kleine toets. Een
              fout kost niets; Pip geeft een tip en het kind probeert het nog eens. Wie een wereld af
              heeft, krijgt een diploma om te printen.
            </p>
            <p>
              <Link href="/lessen/">Alle lessen op een rij</Link>
            </p>
          </div>
        </section>

        <section>
          <Kop stuk="♔">Geen account, niets over leerlingen online</Kop>
          <div className={s.tekst}>
            <p>
              Je maakt geen account aan en voert geen gegevens van leerlingen in bij ons. Een kind kiest een
              voornaam of bijnaam en een maatje; dat blijft in de browser op het apparaat. Er is geen
              reclame en er zijn geen aankopen in de app.
            </p>
            <p>
              Wel tellen we anoniem hoe vaak lessen begonnen en afgemaakt worden, zonder naam, profiel of
              eigen nummer. Dat kun je uitzetten op het ouderscherm.{' '}
              <Link href="/privacy/">Zo gaan we om met privacy</Link>.
            </p>
          </div>
        </section>

        <section>
          <Kop stuk="♘">Op het digibord en de tablet</Kop>
          <div className={s.tekst}>
            <p>
              Schaakmaatje draait in de browser: open schaakmaatje.nl op het digibord en doe een les
              klassikaal, of laat kinderen in tweetallen op een tablet werken. Op één apparaat kun je
              meerdere kinderen een eigen profiel geven, elk met eigen sterren.
            </p>
            <p>
              Op een tablet kun je Schaakmaatje op het beginscherm zetten. De lessen van{' '}
              {offline.map((w) => w.naam).join(', ').replace(/, ([^,]*)$/, ' en $1')} werken daarna ook zonder
              internet, als de site één keer geopend is.
            </p>
            <p>
              Op het ouderscherm stel je per kind de leeftijd in: Pip (3 tot 5), Ontdekker (6 tot 8) of
              Schaker (8 tot 10). Dat bepaalt waar een kind mag beginnen en hoe Pip praat.
            </p>
            {tonen(SCHOLEN.lesduur) && <p>{SCHOLEN.lesduur}</p>}
            {tonen(SCHOLEN.kerndoelen) && <p>{SCHOLEN.kerndoelen}</p>}
          </div>
        </section>

        <section>
          <Kop stuk="♗">De lesbrief</Kop>
          <div className={s.tekst}>
            <p>
              Op één plek: wat er in elke wereld geleerd wordt, welke lessen erbij horen, en hoe je begint op
              het digibord. Om te printen of als pdf te bewaren.
            </p>
            <div className={s.knoppen} style={{ marginTop: 0 }}>
              <Link href="/scholen/lesbrief/" className="btn">
                Lesbrief bekijken en printen
              </Link>
              {PDF && (
                <a href="/lesbrief.pdf" className="btn" download>
                  Lesbrief als pdf
                </a>
              )}
            </div>
          </div>
        </section>

        {ervaring && (
          <section>
            <figure style={{ margin: 0 }}>
              <blockquote className={s.uitspraak} style={{ margin: 0 }}>
                {SCHOLEN.ervaring.tekst}
              </blockquote>
              <figcaption className={s.klein} style={{ marginTop: 8 }}>
                {SCHOLEN.ervaring.wie}
              </figcaption>
            </figure>
          </section>
        )}

        <section className={s.slot}>
          <h2>Vragen?</h2>
          <p style={{ maxWidth: '40ch', margin: 0 }}>
            {tonen(SCHOLEN.contactpersoon) && <>{SCHOLEN.contactpersoon} </>}
            Mail naar <a href="mailto:info@schaakmaatje.nl">info@schaakmaatje.nl</a> of gebruik het{' '}
            <Link href="/contact/">contactformulier</Link>.
          </p>
          <Link href={EERSTE_LES} className="btn btn--primary btn--big">
            <span aria-hidden="true">▶︎</span> Probeer de eerste les
          </Link>
        </section>
      </main>
      <Voet />
    </>
  )
}
