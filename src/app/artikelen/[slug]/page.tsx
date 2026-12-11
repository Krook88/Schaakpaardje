import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ALLE_LESSEN } from '@/content'
import { ARTIKELEN, artikelKlaar } from '@/content/artikelen'
import { concept } from '@/content/invullen'
import { SCHAAKREGELS } from '@/content/schaakregels'
import { MINISPELLEN } from '@/play/minispellen'
import { ORGANISATIE, SITE, deelkaart, kruimels } from '@/seo'
import { Gegevens } from '@/ui/Gegevens'
import { Voet } from '@/ui/Voet'
import s from '../../over/Over.module.css'

/**
 * Het sjabloon voor een artikel (fase 3, december 2026). De tekst staat in
 * src/content/artikelen.ts.
 *
 * Een artikel dat nog niet klaar is (placeholder of geen datum), toont in een gewone
 * build alleen "komt binnenkort", op noindex: geen placeholder live, en de rest van de
 * site wacht er niet op. In de conceptbuild staat het hele artikel er, ook op noindex.
 */

type Props = { params: Promise<{ slug: string }> }

export function generateStaticParams() {
  return ARTIKELEN.map((a) => ({ slug: a.slug }))
}
export const dynamicParams = false

const EERSTE_LES = `/les/${ALLE_LESSEN[0].id}/`

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const a = ARTIKELEN.find((x) => x.slug === slug)
  if (!a) return {}
  const url = `${SITE}/artikelen/${a.slug}/`
  if (!artikelKlaar(a)) {
    // Geen placeholder in de kop van de pagina: die ziet niemand, maar de build wel.
    return { title: { absolute: `${a.titel} | Schaakmaatje` }, robots: { index: false, follow: true } }
  }
  return {
    title: { absolute: `${a.titel} | Schaakmaatje` },
    description: a.omschrijving,
    alternates: { canonical: url },
    ...deelkaart({ titel: `${a.titel} | Schaakmaatje`, omschrijving: a.omschrijving, url }),
  }
}

/** Tekstvariant van een schaakstuk, zodat iOS er geen emoji van maakt. */
const T = '︎'
const STUKKEN = ['♙', '♔', '♘', '♗', '♖', '♕']
/** De sectie waar de lijst met spelletjes uit de app onder komt. */
const SPELKOP = 'Spelletjes in Schaakmaatje'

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

function datumTekst(iso: string) {
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric' })
}

export default async function ArtikelPagina({ params }: Props) {
  const { slug } = await params
  const a = ARTIKELEN.find((x) => x.slug === slug)
  if (!a) notFound()
  const klaar = artikelKlaar(a)
  const url = `${SITE}/artikelen/${a.slug}/`

  if (!klaar && !concept()) {
    return (
      <>
        <main className={s.pagina}>
          <p style={{ margin: 0 }}>
            <Link href="/" className={s.terug}>
              ← Naar de app
            </Link>
          </p>
          <section className={s.slot}>
            <h1 style={{ fontSize: 'clamp(1.6rem, 5vw, 2.4rem)', lineHeight: 1.1 }}>{a.titel}</h1>
            <p style={{ margin: 0 }}>Dit artikel komt binnenkort.</p>
            <Link href={EERSTE_LES} className="btn btn--primary btn--big">
              <span aria-hidden="true">▶︎</span> Probeer de eerste les
            </Link>
          </section>
        </main>
        <Voet />
      </>
    )
  }

  const lessen = a.lessen.map((id) => ALLE_LESSEN.find((l) => l.id === id)).filter((l) => l !== undefined)
  const regels = a.regels.map((slug) => SCHAAKREGELS.find((o) => o.slug === slug)).filter((o) => o !== undefined)
  const spellen = (a.minispellen ?? []).map((id) => MINISPELLEN.find((m) => m.id === id)).filter((m) => m !== undefined)

  const spelLijst = (
    <ul className={s.tegels}>
      {spellen.map((m) => (
        <li key={m.id} className={s.band}>
          <Link href={`/spel/${m.id}/`}>
            <strong>
              <span aria-hidden="true">{m.emoji}</span> {m.naam}
            </strong>
          </Link>
          <span className={s.klein}>{m.uitleg}</span>
        </li>
      ))}
    </ul>
  )

  return (
    <>
      <main className={s.pagina}>
        <Gegevens
          data={{
            '@context': 'https://schema.org',
            '@graph': [
              kruimels([
                { naam: 'Schaakmaatje', url: `${SITE}/` },
                { naam: 'Artikelen', url: `${SITE}/artikelen/` },
                { naam: a.titel, url },
              ]),
              // Alleen als het artikel echt af is: een Article met een placeholder als
              // beschrijving zou niemand helpen.
              ...(klaar
                ? [
                    {
                      '@type': 'Article',
                      headline: a.titel,
                      description: a.omschrijving,
                      datePublished: a.datum,
                      inLanguage: 'nl-NL',
                      mainEntityOfPage: url,
                      image: `${SITE}/og.png`,
                      author: { '@id': ORGANISATIE['@id'] },
                      publisher: { '@id': ORGANISATIE['@id'] },
                    },
                  ]
                : []),
            ],
          }}
        />
        <p style={{ margin: 0 }}>
          <Link href="/artikelen/" className={s.terug}>
            ← Alle artikelen
          </Link>
        </p>

        <article style={{ display: 'flex', flexDirection: 'column', gap: 'clamp(32px, 6vw, 56px)' }}>
          <header>
            <p className={s.oogje}>Voor ouders{a.datum && <> · {datumTekst(a.datum)}</>}</p>
            <h1 style={{ fontSize: 'clamp(1.9rem, 6.2vw, 3rem)', lineHeight: 1.05 }}>{a.titel}</h1>
            <p className={s.lead} style={{ maxWidth: '52ch' }}>
              {a.intro}
            </p>
            {/* Vroeg op de pagina: wie via Google binnenkomt, kent de app nog niet. */}
            <div className={s.knoppen}>
              <Link href={EERSTE_LES} className="btn btn--primary btn--big">
                <span aria-hidden="true">▶︎</span> Probeer de eerste les, gratis
              </Link>
            </div>
          </header>

          {a.secties.map((sectie, i) => (
            <section key={sectie.kop}>
              <Kop stuk={STUKKEN[i % STUKKEN.length]}>{sectie.kop}</Kop>
              <div className={s.tekst}>
                {sectie.tekst.map((t) => (
                  <p key={t}>{t}</p>
                ))}
              </div>
              {/* De spelletjes uit de app zelf, in de sectie die erover gaat. */}
              {sectie.kop === SPELKOP && spellen.length > 0 && <div style={{ marginTop: 18 }}>{spelLijst}</div>}
            </section>
          ))}

          {/* Geen sectie met die kop? Dan krijgt de lijst een eigen sectie. */}
          {spellen.length > 0 && !a.secties.some((x) => x.kop === SPELKOP) && (
            <section>
              <Kop stuk="♖">{SPELKOP}</Kop>
              {spelLijst}
            </section>
          )}

          <section>
            <Kop stuk="♕">Verder lezen en oefenen</Kop>
            <div className={s.tekst}>
              {lessen.length > 0 && (
                <>
                  <p style={{ margin: 0 }}>Lessen die hierbij passen:</p>
                  <ul style={{ margin: 0, paddingLeft: 22 }}>
                    {lessen.map((l) => (
                      <li key={l.id}>
                        <Link href={`/les/${l.id}/`}>{l.titel}</Link>
                      </li>
                    ))}
                  </ul>
                </>
              )}
              {regels.length > 0 && (
                <>
                  <p style={{ margin: 0 }}>Schaakregels uitgelegd:</p>
                  <ul style={{ margin: 0, paddingLeft: 22 }}>
                    {regels.map((o) => (
                      <li key={o.slug}>
                        <Link href={`/schaakregels/${o.slug}/`}>{o.vraag}</Link>
                      </li>
                    ))}
                  </ul>
                </>
              )}
              <p style={{ margin: 0 }}>
                Voor school of BSO: <Link href="/scholen/">Schaken op school en de BSO</Link>.
              </p>
            </div>
          </section>
        </article>

        <section className={s.slot}>
          <h2>Zin om te beginnen?</h2>
          <p style={{ maxWidth: '40ch', margin: 0 }}>
            Gratis, zonder account en zonder reclame. Pip leest alles voor.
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
