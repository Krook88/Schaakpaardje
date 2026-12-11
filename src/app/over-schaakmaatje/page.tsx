import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import Link from 'next/link'
import { ALLE_LESSEN } from '@/content'
import { SITE, deelkaart } from '@/seo'
import { MAKER, makerKlaar } from '@/content/maker'
import s from '../over/Over.module.css'
import { Voet } from '@/ui/Voet'

/**
 * Over Schaakmaatje: wie maakt het, en waarom. Gevraagd door Kaj (december 2026), om
 * vertrouwen bij ouders en leerkrachten. /over/ blijft de uitleg voor ouders over hoe de
 * app werkt; deze pagina gaat over de maker.
 *
 * Alles wat over de maker gaat, levert Kaj zelf aan in `src/content/maker.ts`. Tot die
 * tijd toont de pagina alleen wat vaststaat, en staat hij op noindex, buiten de voet en
 * buiten de sitemap (73e review: er stonden zichtbare placeholders).
 */

const OMSCHRIJVING =
  'Wie maakt Schaakmaatje, en waarom? Een gratis Nederlandse schaakapp voor kinderen van 3 tot 10, zonder reclame en zonder account.'

export const metadata: Metadata = {
  // absolute: anders zette het sjabloon de merknaam er nog eens achter (73e review).
  title: { absolute: 'Over Schaakmaatje: wie maakt het en waarom' },
  ...(makerKlaar() ? {} : { robots: { index: false, follow: true } }),
  description: OMSCHRIJVING,
  alternates: { canonical: `${SITE}/over-schaakmaatje/` },
  ...deelkaart({
    titel: 'Over Schaakmaatje: wie maakt het en waarom',
    omschrijving: OMSCHRIJVING,
    url: `${SITE}/over-schaakmaatje/`,
  }),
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

export default function OverSchaakmaatje() {
  const klaar = makerKlaar()
  return (
    <>
    <main className={s.pagina}>
      <p style={{ margin: 0 }}>
        <Link href="/" className={s.terug}>
          ← Naar de app
        </Link>
      </p>

      <section>
        <p className={s.oogje}>Over Schaakmaatje</p>
        <h1 style={{ fontSize: 'clamp(1.9rem, 6.2vw, 3rem)', lineHeight: 1.05 }}>
          Wie maakt Schaakmaatje?
        </h1>
        <p className={s.lead} style={{ maxWidth: '46ch' }}>
          Schaakmaatje wordt door één persoon gemaakt, in de avonduren.
          {klaar && <> {MAKER.kort}</>}
        </p>
        {klaar && MAKER.foto && (
          <figure className={s.scherm} style={{ margin: '22px 0 0' }}>
            {/* eslint-disable-next-line @next/next/no-img-element -- statische export */}
            <img src={MAKER.foto.pad} alt={MAKER.foto.alt} />
          </figure>
        )}
      </section>

      {klaar && (
        <section>
          <Kop stuk="♘">Waarom Schaakmaatje?</Kop>
          <div className={s.tekst}>
            {MAKER.verhaal.map((alinea) => (
              <p key={alinea}>{alinea}</p>
            ))}
          </div>
        </section>
      )}

      <section>
        <Kop stuk="♔">Wat zeker zo blijft</Kop>
        <div className={s.tekst}>
          <ul>
            <li>Er komt geen reclame in de app.</li>
            <li>Je hebt geen account nodig, en er valt in de app niets te kopen.</li>
            <li>
              Naam, leeftijd en voortgang van je kind blijven op het apparaat. Lees op de{' '}
              <Link href="/privacy/">privacypagina</Link> precies wat er wel en niet naar
              internet gaat.
            </li>
          </ul>
          <p>
            Op dit moment is Schaakmaatje gratis. Het wordt betaald uit eigen zak, en de stem
            van Pip kost geld per ingesproken zin.
          </p>
        </div>
      </section>

      <section>
        <Kop stuk="♖">Een vraag of een idee?</Kop>
        <div className={s.tekst}>
          <p>
            Elk bericht wordt gelezen. Stuur er een via de{' '}
            <Link href="/contact/">contactpagina</Link> of mail naar{' '}
            <a href="mailto:info@schaakmaatje.nl">info@schaakmaatje.nl</a>. Wil je weten hoe
            de lessen werken? Dat staat op de pagina <Link href="/over/">voor ouders</Link>.
          </p>
        </div>
        <div className={s.knoppen}>
          <Link href={`/les/${ALLE_LESSEN[0].id}/`} className="btn btn--primary btn--big">
            <span aria-hidden="true">▶︎</span> Probeer de eerste les
          </Link>
        </div>
      </section>
    </main>
    <Voet />
    </>
  )
}
