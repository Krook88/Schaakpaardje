import type { Metadata } from 'next'
import Link from 'next/link'
import { ALLE_LESSEN, EERSTE_LES, WERELDEN } from '@/content'
import { SCHOLEN } from '@/content/scholen'
import { tonen } from '@/content/invullen'
import { SITE, deelkaart, kruimels } from '@/seo'
import { Gegevens } from '@/ui/Gegevens'
import { vierStappen } from '@/lesson/fasen'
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
          <Link href="/scholen/" style={{ display: 'inline-block', paddingBlock: 12, minHeight: 48 }}>
            ← Voor scholen en BSO
          </Link>
          {/* Eerst de weg naar de les, dan printen (75e review: wie hier via Google
              binnenkwam, had geen knop naar de app). Alleen op het scherm. */}
          <div className={s.knoppen}>
            <Link href={EERSTE_LES} className="btn btn--primary btn--big">
              {/* Eén blok tekst in de knop, zodat het pijltje op 320 niet los blijft staan. */}
              <span>
                <span className={s.samen}>
                  <span aria-hidden="true">▶︎</span> Probeer
                </span>{' '}
                de eerste les
              </span>
            </Link>
            <PrintKnop />
          </div>
        </div>

        <header>
          <p style={{ margin: 0, fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase', fontSize: '0.85rem' }}>
            Schaakmaatje · lesbrief
          </p>
          <h1 style={{ margin: '6px 0 0' }}>Lesbrief schaken voor basisschool en BSO</h1>
          <p style={{ margin: '4px 0 0', fontWeight: 700 }}>Schaken leren met Pip</p>
          <p style={{ margin: '10px 0 0', maxWidth: '62ch' }}>
            Een gratis schaakapp voor kinderen van 3 tot 10, in de browser op schaakmaatje.nl. Geen account,
            geen reclame, en Pip leest alles voor. {WERELDEN.length} werelden, {ALLE_LESSEN.length} lessen.
            Elke les gaat in vier stappen: {vierStappen()}. Die laatste is een kleine toets.
          </p>
        </header>

        <section>
          <h2>Zo begin je</h2>
          <ol className={s.stappen}>
            <li>Open schaakmaatje.nl in de browser van het digibord of de tablet.</li>
            <li>
              Tik op &ldquo;Probeer de eerste les&rdquo;
              <span className={s.scherm}>
                {' '}
                (<Link href={EERSTE_LES}>hier</Link>)
              </span>
              . Een naam kiezen kan ook later.
            </li>
            <li>Laat Pip voorlezen en de kinderen om de beurt een veld aanwijzen.</li>
            <li>Op een tablet geef je elk kind een eigen profiel, met een eigen naam en maatje.</li>
            {tonen(SCHOLEN.lesduur) && <li>{SCHOLEN.lesduur}</li>}
          </ol>
        </section>

        <section>
          <h2>Wat er in elke wereld geleerd wordt</h2>
          <p style={{ margin: '0 0 10px', maxWidth: '62ch' }}>
            &ldquo;Vanaf&rdquo; is de leeftijd waarvoor de app een wereld bedoelt. Jongere kinderen
            stoppen dus eerder: voor een kleuter zijn de eerste werelden genoeg.
          </p>
          {/* De rollen expliciet: op smal scherm wordt de tabel blokken onder elkaar
              (display: block), en dan laat Safari de tabelsemantiek anders vallen. */}
          <table className={s.tabel} role="table">
            <thead role="rowgroup">
              <tr role="row">
                <th scope="col" role="columnheader">
                  Wereld
                </th>
                <th scope="col" role="columnheader">
                  Vanaf
                </th>
                <th scope="col" role="columnheader">
                  Wat een kind leert
                </th>
                <th scope="col" role="columnheader">
                  Lessen
                </th>
              </tr>
            </thead>
            <tbody role="rowgroup">
              {WERELDEN.map((w) => (
                <tr key={w.id} role="row">
                  <th scope="row" role="rowheader">
                    <span className={s.nr}>{w.nummer}.</span> {w.naam}
                  </th>
                  {/* Uit de content (minLeeftijd), niet overgetypt. */}
                  <td role="cell" className={s.vanaf}>
                    <span className={s.smalLabel}>vanaf </span>
                    {w.minLeeftijd} jaar
                  </td>
                  <td role="cell">{w.kunnen}</td>
                  <td role="cell">
                    <ul>
                      {w.lessen.map((l) => (
                        <li key={l.id}>
                          <Link href={`/les/${l.id}/`}>{l.titel}</Link>
                        </li>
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
              {tips.map((t, i) => (
                <li key={i}>{t}</li>
              ))}
            </ul>
          </section>
        )}

        <div className={`${s.scherm} ${s.knoppen}`}>
          <Link href={EERSTE_LES} className="btn btn--primary btn--big">
            {/* Eén blok tekst in de knop, zodat het pijltje op 320 niet los blijft staan. */}
            <span>
              <span className={s.samen}>
                <span aria-hidden="true">▶︎</span> Probeer
              </span>{' '}
              de eerste les
            </span>
          </Link>
        </div>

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
