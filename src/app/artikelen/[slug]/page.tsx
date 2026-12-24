import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ALLE_LESSEN, EERSTE_LES } from '@/content'
import { ARTIKELEN, artikelKlaar } from '@/content/artikelen'
import { concept } from '@/content/invullen'
import { SCHAAKREGELS } from '@/content/schaakregels'
import { MINISPELLEN } from '@/play/minispellen'
import { ORGANISATIE, SITE, deelkaart, kruimels } from '@/seo'
import { Gegevens } from '@/ui/Gegevens'
import { Voet } from '@/ui/Voet'
import { MetStukken } from '@/board/Stuk'
import { StukKop } from '@/ui/StukKop'
import { allePaginas } from '@/vindbaar'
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

/** Een alinea, met een vette aanloop als hij met **zo** begint (layoutreview december 2026). */
function Alinea({ tekst }: { tekst: string }) {
  const m = /^\*\*(.+?)\*\*\s*(.*)$/s.exec(tekst)
  if (!m) return <p>{tekst}</p>
  return (
    <p>
      <strong>{m[1]}</strong> {m[2]}
    </p>
  )
}

export function generateStaticParams() {
  return ARTIKELEN.map((a) => ({ slug: a.slug }))
}
export const dynamicParams = false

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

const STUKKEN = ['♙', '♔', '♘', '♗', '♖', '♕']
/** De sectie waar de lijst met spelletjes uit de app onder komt. */
const SPELKOP = 'Spelletjes in Schaakmaatje'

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

  const lessen = a.lessen.map((id) => ALLE_LESSEN.find((l) => l.id === id)).filter((l) => l !== undefined)
  const regels = a.regels.map((slug) => SCHAAKREGELS.find((o) => o.slug === slug)).filter((o) => o !== undefined)
  const paginas = allePaginas()
  const verder = (a.verder ?? []).map((pad) => paginas.find((v) => v.pad === pad)).filter((v) => v !== undefined)
  const spellen = (a.minispellen ?? []).map((id) => MINISPELLEN.find((m) => m.id === id)).filter((m) => m !== undefined)

  const eigenSpelSectie = spellen.length > 0 && !a.secties.some((x) => x.kop === SPELKOP)

  const spelLijst = (
    <ul className={s.tegels}>
      {spellen.map((m) => (
        <li key={m.id} className={`${s.band} ${s.heelTik}`}>
          <Link href={`/spel/${m.id}/`}>
            <strong>
              <span aria-hidden="true"><MetStukken tekst={m.emoji} /></span> {m.naam}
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
            <p className={s.oogje}>{a.voor}{a.datum && <> · {datumTekst(a.datum)}</>}</p>
            <h1 style={{ fontSize: 'clamp(1.9rem, 6.2vw, 3rem)', lineHeight: 1.05 }}>{a.titel}</h1>
            <p className={s.lead} style={{ maxWidth: '52ch' }}>
              {a.intro}
            </p>
            {/* Vroeg op de pagina: wie via Google binnenkomt, kent de app nog niet. */}
            <div className={s.knoppen}>
              <Link href={EERSTE_LES} className="btn btn--primary btn--big">
                <span>
                  <span className={s.samen}>
                    <span aria-hidden="true">▶︎</span> Probeer
                  </span>{' '}
                  de eerste les, gratis
                </span>
              </Link>
            </div>
          </header>

          {a.secties.map((sectie, i) => (
            <section key={i}>
              <StukKop stuk={STUKKEN[i % STUKKEN.length]}>{sectie.kop}</StukKop>
              <div className={s.tekst}>
                {sectie.tekst.map((t, j) => (
                  <Alinea key={j} tekst={t} />
                ))}
              </div>
              {/* De spelletjes uit de app zelf, in de sectie die erover gaat. */}
              {sectie.kop === SPELKOP && spellen.length > 0 && <div style={{ marginTop: 18 }}>{spelLijst}</div>}
            </section>
          ))}

          {/* Geen sectie met die kop? Dan krijgt de lijst een eigen sectie. */}
          {eigenSpelSectie && (
            <section>
              <StukKop stuk={STUKKEN[a.secties.length % STUKKEN.length]}>{SPELKOP}</StukKop>
              {spelLijst}
            </section>
          )}

          <section>
            {/* Het volgende stuk uit de rij, zodat twee koppen na elkaar nooit hetzelfde stuk hebben. */}
            <StukKop stuk={STUKKEN[(a.secties.length + (eigenSpelSectie ? 1 : 0)) % STUKKEN.length]}>
              Verder lezen en oefenen
            </StukKop>
            <div className={s.tekst}>
              {lessen.length > 0 && (
                <>
                  <p style={{ margin: 0 }}>Lessen die hierbij passen:</p>
                  <ul className={s.lijstLinks}>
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
                  <ul className={s.lijstLinks}>
                    {regels.map((o) => (
                      <li key={o.slug}>
                        <Link href={`/schaakregels/${o.slug}/`}>{o.vraag}</Link>
                      </li>
                    ))}
                  </ul>
                </>
              )}
              {verder.length > 0 && (
                <ul className={s.lijstLinks}>
                  {verder.map((v) => (
                    <li key={v.pad}>
                      <Link href={v.pad}>{v.naam}</Link>
                    </li>
                  ))}
                </ul>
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
