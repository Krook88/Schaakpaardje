import type { Metadata } from 'next'
import Link from 'next/link'
import { Icoon, lesIcoon } from '@/ui/beelden'
import { notFound } from 'next/navigation'
import { ALLE_LESSEN, lesMet, wereldMet } from '@/content'
import { SCHAAKREGELS, onderwerpMet } from '@/content/schaakregels'
import { SITE, VOOR_KINDEREN, deelkaart, kruimels } from '@/seo'
import { Gegevens } from '@/ui/Gegevens'
import { Animatiebord } from '@/uitleg/Animatiebord'
import { bouwBeelden } from '@/uitleg/beelden'
import { Beeldmerk } from '../Beeldmerk'
import s from '../Schaakregels.module.css'
import { OefenKnop } from './OefenKnop'
import { Voet } from '@/ui/Voet'
import { klareArtikelen } from '@/content/artikelen'

/**
 * Eén schaakregel, uitgelegd met een bord dat het voordoet.
 *
 * Een server-component: de tekst, de vragen en alle stappen van de animaties staan in de
 * gebouwde HTML. Alleen het bord zelf wordt in de browser levend.
 */

export function generateStaticParams() {
  return SCHAAKREGELS.map((o) => ({ onderwerp: o.slug }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ onderwerp: string }>
}): Promise<Metadata> {
  const o = onderwerpMet((await params).onderwerp)
  if (!o) return {}
  const url = `${SITE}/schaakregels/${o.slug}/`
  return {
    title: o.zoektitel,
    description: o.omschrijving,
    alternates: { canonical: url },
    ...deelkaart({
      titel: o.vraag,
      omschrijving: o.omschrijving,
      url,
      beeld: { pad: `/og/regel-${o.slug}.png`, alt: o.vraag },
    }),
  }
}

export default async function Onderwerp({ params }: { params: Promise<{ onderwerp: string }> }) {
  const o = onderwerpMet((await params).onderwerp)
  if (!o) notFound()
  const url = `${SITE}/schaakregels/${o.slug}/`
  const lessen = o.lessen.flatMap((id) => lesMet(id) ?? [])
  const i = SCHAAKREGELS.indexOf(o)
  // Na het laatste onderwerp niet terug naar het opzetten van het bord, maar naar het overzicht.
  const volgende = SCHAAKREGELS[i + 1]
  const oefen = lesMet(o.oefenEerst ?? o.lessen[0])
  // Een les uit een wereld voor oudere kinderen (vork, penning, notatie): wie via Google
  // met een kind van vijf komt, kreeg daar een opgave die het paard al kent. Dan ook de
  // weg naar het begin (zevenenzestigste review, conversie B1). Vanaf 7: schaak-1 (wereld 9)
  // begint met "Weet je nog van de Aanvalsberg?" (zeventigste review).
  const voorGevorderden = (wereldMet(oefen?.wereldId ?? '')?.minLeeftijd ?? 0) >= 7
  const beginBijHetBegin = voorGevorderden && (
    <p className={s.beginNog}>
      Voor kinderen die de stukken al kennen. Nog nooit geschaakt?{' '}
      <OefenKnop href={`/les/${ALLE_LESSEN[0].id}/`} onderwerp={o.slug} plek="begin">
        Begin bij de eerste les
      </OefenKnop>
    </p>
  )

  const gegevens = {
    '@context': 'https://schema.org',
    '@graph': [
      kruimels([
        { naam: 'Schaakmaatje', url: `${SITE}/` },
        { naam: 'Schaakregels', url: `${SITE}/schaakregels/` },
        { naam: o.vraag, url },
      ]),
      {
        '@type': 'LearningResource',
        '@id': `${url}#uitleg`,
        name: o.vraag,
        headline: o.vraag,
        description: o.omschrijving,
        url,
        learningResourceType: 'Uitleg',
        ...VOOR_KINDEREN,
      },
      {
        '@type': 'FAQPage',
        mainEntity: o.vragen.map(([vraag, antwoord]) => ({
          '@type': 'Question',
          name: vraag,
          acceptedAnswer: { '@type': 'Answer', text: antwoord },
        })),
      },
    ],
  }

  return (
    <>
    <main className={s.pagina}>
      <Gegevens data={gegevens} />
      <nav className={s.kruimels} aria-label="Kruimelpad">
        <Link href="/">Schaakmaatje</Link> › <Link href="/schaakregels/">Schaakregels</Link> ›{' '}
        <span aria-current="page">{o.vraag}</span>
      </nav>

      <header className={s.held}>
        <Beeldmerk onderwerp={o} groot />
        <div className={s.heldTekst}>
          <h1>{o.vraag}</h1>
          <p className={s.antwoord}>{o.antwoord}</p>
          {/* Wie via Google op deze vraag landt, zag de weg naar de app pas na 4700 px.
              Nu staat hij direct onder het antwoord, en hij gaat rechtstreeks naar de
              les: een les speelt ook zonder profiel. */}
          {lessen[0] && (
            <OefenKnop href={`/les/${o.oefenEerst ?? lessen[0].id}/`} onderwerp={o.slug} plek="boven" className="btn btn--primary" style={{ marginTop: 12 }}>
              <span aria-hidden="true">▶︎</span> Oefen dit met Pip, gratis
            </OefenKnop>
          )}
          {beginBijHetBegin}
        </div>
      </header>

      {o.delen.map((d) => (
        <section key={d.kop} className={s.deel}>
          <h2>{d.kop}</h2>
          <div className={s.tekst}>
            {d.tekst.map((t) => (
              <p key={t}>{t}</p>
            ))}
          </div>
          {d.animatie && (
            <div className={s.bordvak}>
              <Animatiebord
                id={d.animatie.id}
                titel={d.animatie.titel}
                beschrijving={d.animatie.beschrijving}
                beelden={bouwBeelden(d.animatie)}
              />
            </div>
          )}
        </section>
      ))}

      <section className={s.thuis}>
        <h2>Thuis oefenen, aan een echt bord</h2>
        <p>{o.thuis}</p>
      </section>

      <section className={s.deel}>
        <h2>Vaak gevraagd</h2>
        <div className={s.vragen}>
          {o.vragen.map(([vraag, antwoord]) => (
            <details key={vraag}>
              <summary>{vraag}</summary>
              <p>{antwoord}</p>
            </details>
          ))}
        </div>
      </section>

      <section className={s.deel}>
        <h2>Zelf oefenen met Pip</h2>
        <p className={s.tekst}>
          In Schaakmaatje oefent je kind dit in korte lessen. Pip leest alles voor, dus lezen
          hoeft nog niet. Gratis en zonder account.
        </p>
        <ul className={s.lessen}>
          {lessen.map((les) => (
            <li key={les.id}>
              <Link href={`/les/${les.id}/`}>
                <span aria-hidden="true" className={s.icoon}>
                  <Icoon src={lesIcoon(les.id)} maat={40} />
                </span>
                <span>
                  <strong>{les.titel}</strong>
                  <span className={s.doel}>{les.doel}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <p>
          <OefenKnop href={`/les/${o.oefenEerst ?? (lessen[0] ?? ALLE_LESSEN[0]).id}/`} onderwerp={o.slug} plek="onder" className="btn btn--primary btn--big">
            {voorGevorderden ? 'Oefen dit met Pip →' : 'Begin met Schaakmaatje →'}
          </OefenKnop>
        </p>
        {beginBijHetBegin}
      </section>

      <section className={s.deel}>
        <h2>Meer over schaken</h2>
        <p>
          {volgende ? (
            <>
              Hierna: <Link href={`/schaakregels/${volgende.slug}/`}>{volgende.vraag}</Link>
            </>
          ) : (
            <Link href="/schaakregels/">Alle schaakregels op een rij</Link>
          )}
        </p>
        <ul className={s.chips}>
          {SCHAAKREGELS.filter((x) => x !== o).map((x) => (
            <li key={x.slug}>
              <Link href={`/schaakregels/${x.slug}/`}>{x.vraag}</Link>
            </li>
          ))}
        </ul>
        {/* Artikelen die deze regel noemen, zodra ze af zijn (fase 3). */}
        {klareArtikelen().some((a) => a.regels.includes(o.slug)) && (
          <p>
            Lees ook:{' '}
            {klareArtikelen()
              .filter((a) => a.regels.includes(o.slug))
              .map((a, i) => (
                <span key={a.slug}>
                  {i > 0 && ' · '}
                  <Link href={`/artikelen/${a.slug}/`}>{a.titel}</Link>
                </span>
              ))}
          </p>
        )}
      </section>
    </main>
    <Voet />
    </>
  )
}
