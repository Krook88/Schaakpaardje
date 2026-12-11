import type { Metadata } from 'next'
import Link from 'next/link'
import { ALLE_LESSEN, WERELDEN } from '@/content'
import { SCHOLEN } from '@/content/scholen'
import { tonen } from '@/content/invullen'
import { SITE, deelkaart, kruimels } from '@/seo'
import { Gegevens } from '@/ui/Gegevens'
import { Voet } from '@/ui/Voet'
import { PrintKnop } from './PrintKnop'
import s from './Lesbrief.module.css'

/**
 * De lesbrief voor scholen en BSO (fase 3, december 2026): op het scherm te lezen, op A4
 * te printen, en met `npm run lesbrief:pdf` als pdf in public/ te zetten.
 *
 * De opbouw per wereld komt uit de content: een nieuwe les staat er vanzelf in. De tips
 * voor de klas en de lesduur levert Kaj (src/content/scholen.ts); zolang die nog een
 * placeholder zijn, staan ze er niet (zie invullen.ts).
 */

const TITEL = 'Lesbrief schaken voor de basisschool en BSO'
const OMSCHRIJVING =
  'Lesbrief bij Schaakmaatje: per wereld wat kinderen leren en welke lessen erbij horen, en hoe je begint op het digibord. Gratis, om te printen.'

export const metadata: Metadata = {
  title: { absolute: `${TITEL} | Schaakmaatje` },
  description: OMSCHRIJVING,
  alternates: { canonical: `${SITE}/scholen/lesbrief/` },
  ...deelkaart({ titel: `${TITEL} | Schaakmaatje`, omschrijving: OMSCHRIJVING, url: `${SITE}/scholen/lesbrief/` }),
}

export default function Lesbrief() {
  const tips = SCHOLEN.klastips.filter((t) => tonen(t))
  return (
    <>
      <main className={s.blad}>
        <Gegevens
          data={{
            '@context': 'https://schema.org',
            ...kruimels([
              { naam: 'Schaakmaatje', url: `${SITE}/` },
              { naam: 'Voor scholen en BSO', url: `${SITE}/scholen/` },
              { naam: 'Lesbrief', url: `${SITE}/scholen/lesbrief/` },
            ]),
          }}
        />
        <div className={`${s.kopregel} ${s.scherm}`}>
          <Link href="/scholen/" style={{ display: 'inline-block', paddingBlock: 12 }}>
            ← Voor scholen en BSO
          </Link>
          <PrintKnop />
        </div>

        <header>
          <p style={{ margin: 0, fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase', fontSize: '0.85rem' }}>
            Schaakmaatje · lesbrief
          </p>
          <h1 style={{ margin: '6px 0 0' }}>Schaken leren met Pip</h1>
          <p style={{ margin: '10px 0 0', maxWidth: '62ch' }}>
            Een gratis schaakapp voor kinderen van 3 tot 10, in de browser op schaakmaatje.nl. Geen account,
            geen reclame, en Pip leest alles voor. {WERELDEN.length} werelden, {ALLE_LESSEN.length} lessen.
            Elke les gaat in vier stappen: kijken, samen doen, zelf doen en een kleine toets.
          </p>
        </header>

        <section>
          <h2>Zo begin je</h2>
          <ol className={s.stappen}>
            <li>Open schaakmaatje.nl in de browser van het digibord of de tablet.</li>
            <li>Tik op &ldquo;Probeer de eerste les&rdquo;. Een naam kiezen kan ook later.</li>
            <li>Laat Pip voorlezen en de kinderen om de beurt een veld aanwijzen.</li>
            <li>Op een tablet geef je elk kind een eigen profiel, met een eigen naam en maatje.</li>
            {tonen(SCHOLEN.lesduur) && <li>{SCHOLEN.lesduur}</li>}
          </ol>
        </section>

        <section>
          <h2>Wat er in elke wereld geleerd wordt</h2>
          <table className={s.tabel}>
            <thead>
              <tr>
                <th scope="col">Wereld</th>
                <th scope="col">Wat een kind leert</th>
                <th scope="col">Lessen</th>
              </tr>
            </thead>
            <tbody>
              {WERELDEN.map((w) => (
                <tr key={w.id}>
                  <th scope="row">
                    <span className={s.nr}>{w.nummer}.</span> {w.naam}
                  </th>
                  <td>{w.kunnen}</td>
                  <td>
                    <ul>
                      {w.lessen.map((l) => (
                        <li key={l.id}>{l.titel}</li>
                      ))}
                    </ul>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        {tips.length > 0 && (
          <section>
            <h2>Tips voor de klas</h2>
            <ul className={s.stappen}>
              {tips.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </section>
        )}

        <p className={s.voetregel}>
          schaakmaatje.nl · gratis, zonder account en zonder reclame · vragen: info@schaakmaatje.nl
        </p>
      </main>
      <div className={s.scherm}>
        <Voet breedte={824} />
      </div>
    </>
  )
}
