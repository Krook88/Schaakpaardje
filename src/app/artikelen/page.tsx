import type { Metadata } from 'next'
import Link from 'next/link'
import { EERSTE_LES } from '@/content'
import { ARTIKELEN, artikelKlaar, klareArtikelen } from '@/content/artikelen'
import { concept } from '@/content/invullen'
import { SITE, deelkaart, kruimels } from '@/seo'
import { Gegevens } from '@/ui/Gegevens'
import { Voet } from '@/ui/Voet'
import s from '../over/Over.module.css'

/**
 * Alle artikelen voor ouders (fase 3). Alleen artikelen die af zijn; zolang er geen is,
 * staat deze pagina op noindex en nergens gelinkt (zie vindbaar.ts). In de conceptbuild
 * staan ook de onaffe erbij, gemarkeerd.
 */

const TITEL = 'Artikelen over schaken met kinderen'
const OMSCHRIJVING = 'Voor ouders: vanaf welke leeftijd een kind kan schaken, hoe je begint met een kleuter, en spelletjes om mee te oefenen.'

export const metadata: Metadata = {
  title: { absolute: `${TITEL} | Schaakmaatje` },
  description: OMSCHRIJVING,
  alternates: { canonical: `${SITE}/artikelen/` },
  ...(klareArtikelen().length ? {} : { robots: { index: false, follow: true } }),
  ...deelkaart({ titel: `${TITEL} | Schaakmaatje`, omschrijving: OMSCHRIJVING, url: `${SITE}/artikelen/` }),
}

export default function Artikelen() {
  const lijst = concept() ? ARTIKELEN : klareArtikelen()
  return (
    <>
      <main className={s.pagina}>
        <Gegevens
          data={{
            '@context': 'https://schema.org',
            ...kruimels([
              { naam: 'Schaakmaatje', url: `${SITE}/` },
              { naam: 'Artikelen', url: `${SITE}/artikelen/` },
            ]),
          }}
        />
        <p style={{ margin: 0 }}>
          <Link href="/" className={s.terug}>
            ← Naar de app
          </Link>
        </p>
        <section>
          <p className={s.oogje}>Voor ouders</p>
          <h1 style={{ fontSize: 'clamp(1.9rem, 6.2vw, 3rem)', lineHeight: 1.05 }}>{TITEL}</h1>
          {/* Ook een binnenkomst via Google: de app boven de vouw (conversiereview december 2026). */}
          <div className={s.knoppen}>
            <Link href={EERSTE_LES} className="btn">
              Of probeer meteen de eerste les
            </Link>
          </div>
          {lijst.length ? (
            <ul className={s.tegels} style={{ marginTop: 22 }}>
              {lijst.map((a) => (
                <li key={a.slug} className={`${s.band} ${s.heelTik}`}>
                  <Link href={`/artikelen/${a.slug}/`}>
                    <strong>{a.titel}</strong>
                  </Link>
                  {artikelKlaar(a) ? <span className={s.klein}>{a.omschrijving}</span> : <span className={s.klein}>Concept, nog niet live.</span>}
                </li>
              ))}
            </ul>
          ) : (
            <p className={s.lead}>Hier komen binnenkort artikelen voor ouders.</p>
          )}
        </section>
        <section className={s.slot}>
          <h2>Liever meteen beginnen?</h2>
          <Link href={EERSTE_LES} className="btn btn--primary btn--big">
            <span>
              <span className={s.samen}>
                <span aria-hidden="true">▶︎</span> Probeer
              </span>{' '}
              de eerste les
            </span>
          </Link>
        </section>
      </main>
      <Voet />
    </>
  )
}
