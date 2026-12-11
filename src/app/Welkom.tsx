import Link from 'next/link'
import styles from './Welkom.module.css'
import { ALLE_LESSEN, WERELDEN } from '@/content'
import { SCHAAKREGELS, onderwerpMet } from '@/content/schaakregels'
import { Animatiebord } from '@/uitleg/Animatiebord'
import { bouwBeelden } from '@/uitleg/beelden'
import { HeldSpel } from './HeldSpel'
import { Beginscherm } from '@/ui/Beginscherm'
import { Icoon, type IcoonNaam } from '@/ui/beelden'
import { echteErvaringen } from '@/content/ervaringen'
import { BELOFTE } from '@/ui/Voet'

/** Dezelfde basis als de rest van de app, voor als hij ooit in een submap staat. */
const BASIS = process.env.NEXT_PUBLIC_BASE_PATH ?? ''

/**
 * De landingspagina: wat is dit, en hoe ziet het eruit.
 *
 * Hier stond niets. Wie via Google of via een tip van iemand anders binnenkwam, kreeg
 * meteen "Hoe heet je?" en moest dus de naam en de leeftijd van zijn kind invullen om
 * erachter te komen wat de app doet. Er was geen enkel beeld van de app zelf, en dat
 * is precies waar een ouder naar zoekt: hoe ziet het eruit, en wat gaat mijn kind doen.
 *
 * Twee dingen maken dit een server-component en geen stuk van het gewone scherm:
 *
 * 1. Het staat hierdoor in de geëxporteerde index.html. De hele app is client-side, en
 *    daardoor bevatte de startpagina bij het bouwen 195 tekens tekst. Alles wat ik hier
 *    vanochtend aan uitleg toevoegde was voor een zoekmachine onzichtbaar, want het
 *    verscheen pas na hydratie.
 * 2. Het scheelt het kind niets. `Thuis` geeft dit door als `welkom` en toont het
 *    alleen zolang er geen profiel is. Een kind dat de app al gebruikt komt hier nooit.
 *
 * De schermafbeeldingen zijn echt: gemaakt met Playwright op de gebouwde app, niet
 * nagetekend. Ze verouderen dus zichtbaar, en dat is de bedoeling.
 */

const SCHERMEN: { bron: string; titel: string; uitleg: string; alt: string }[] = [
  {
    bron: `${BASIS}/schermen/les.png`,
    titel: 'Pip legt uit, jij doet mee',
    alt: 'Schermafbeelding van de eerste les: op een leeg bord zijn twee donkere velden onderaan aangetikt en krijgen een vinkje. Pip zegt: Ja! Precies die.',
    uitleg: 'Hij vertelt wat je moet doen en het bord laat het zien. Goed? Dan zegt hij het.',
  },
  {
    bron: `${BASIS}/schermen/kaart.png`,
    titel: 'Een pad met halteplaatsen',
    alt: 'Schermafbeelding van de kaart bij wereld 0, De Weide: een pad met een rondje voor elke les. Pip staat bij de eerste les, Licht en donker, met de knop Begin hier.',
    uitleg: 'Elke bol is een les. Je ziet altijd waar je bent en wat er hierna komt.',
  },
  {
    bron: `${BASIS}/schermen/partij.png`,
    titel: 'Echte partijtjes',
    alt: 'Schermafbeelding van een partij tegen Mila de Muis: een bord met alleen pionnen en koningen. Pip zegt: Kijk goed wat je tegenstander doet.',
    uitleg: 'Tegen zeven maatjes, van eentje die maar wat doet tot eentje die goed nadenkt.',
  },
]

const PUNTEN: [IcoonNaam, string, string][] = [
  ['punt-voorlezen', 'Lezen hoeft nog niet', 'Pip spreekt elke opdracht uit. Elke knop heeft een plaatje.'],
  ['punt-begint-bij-nul', 'Begint bij nul', 'De eerste wereld gaat nog niet over schaken, maar over het bord.'],
  ['punt-niet-verliezen', 'Je kunt niet verliezen', 'Geen levens, geen game-over, geen klok. Fout? Dan volgt een tip.'],
]

export function Welkom() {
  const lessen = ALLE_LESSEN.length
  const werelden = WERELDEN.length
  const paard = onderwerpMet('paard')!.delen[0].animatie!
  const ervaringen = echteErvaringen()

  return (
    <div className="stack" style={{ gap: 22 }}>
      {/* De held. Eerst stond hier een emoji, een kop en een alinea: rustig, maar er
          bewoog niets en er was niets te zien van wat je kind gaat doen (27e review:
          6 en 7 van 10). Nu springt het paard meteen in beeld, zwaait Pip, en staat
          de belofte als vier labels in plaats van in een zin onderaan de pagina. */}
      <div className={styles.held}>
      <header className={`stack ${styles.heldTekst}`}>
        {/* De kop draagt de zoekterm ("schaken leren voor kinderen"); op "Pip" zoekt
            niemand. clamp, want op een smalle telefoon raakte de kop de rand. */}
        <p className="muted" style={{ margin: 0, fontWeight: 600 }}>Met Pip het schaakpaardje</p>
        <h1 className={styles.kop}>Schaken leren voor kinderen</h1>
        <p style={{ fontSize: '1.15rem', margin: 0, maxWidth: 460 }}>
          Een Nederlandse schaakapp voor kinderen van 3 tot 10 jaar. Van het bord
          leren kennen tot je eerste echte partij, in {werelden} werelden en {lessen}{' '}
          lessen.
        </p>
        <ul className={styles.beloftes} aria-label="Wat je krijgt">
          {/* Een vinkje in plaats van 🚫 en 🔐: die lazen als "verboden" en "slot". */}
          {['Gratis', 'Geen reclame', 'Geen account', 'Pip leest voor'].map((b) => (
            <li key={b}>
              <span aria-hidden="true" className={styles.vink}>
                ✓
              </span>{' '}
              {b}
            </li>
          ))}
        </ul>
        {/* Meteen spelen, zonder formulier. Op 45 bezoeken van de startpagina begonnen
            er 24 aan een les: de weg liep via een sprong van 2500 px naar een formulier
            met naam, leeftijd en maatje. Een les speelt ook zonder profiel, en wat het
            kind haalt wordt bewaard tot het een naam kiest (zie GAST in de store). */}
        <Link href={`/les/${ALLE_LESSEN[0].id}/`} className="btn btn--primary btn--big" style={{ marginTop: 4 }}>
          <span aria-hidden="true">▶︎</span> Probeer de eerste les
        </Link>
        {/* Een gewone ankerlink naar het formulier. Hier stond "Of maak eerst een
            profiel voor je kind", en "profiel" las naast "Geen account" als een account
            (december 2026). Het is een voornaam, en die blijft hier. Komt de tik vóór
            het formulier er staat, dan springt Thuis er alsnog heen. */}
        <p style={{ margin: 0 }}>
          <a href="#beginnen" style={{ fontSize: '1rem', display: 'inline-block', padding: '12px 6px', minHeight: 48 }}>
            Of kies eerst een naam voor je kind
          </a>
          <span className="muted" style={{ display: 'block', fontSize: '0.92rem', paddingLeft: 6, marginTop: -6 }}>
            De naam blijft op dit apparaat.
          </span>
        </p>
      </header>
      <div className={styles.heldBord}>
        {/* Zelf proberen in plaats van kijken: zie HeldSpel. */}
        <HeldSpel eersteLes={ALLE_LESSEN[0].id} />
      </div>
      </div>

      {/* Zien wat je krijgt, vóór je de naam van je kind invult. Op een telefoon
          schuiven ze opzij; vanaf een tablet staan ze naast elkaar. */}
      <ul className={styles.schermen}>
        {SCHERMEN.map((s) => (
          <li key={s.bron} className="stack" style={{ gap: 10 }}>
            <img
              src={s.bron}
              alt={s.alt}
              width={400}
              height={640}
              // Lui: sinds de held met het speelbord staan ze ver onder de vouw, en met
              // fetchPriority high concurreerde de eerste op 4G met CSS en JS (37e review).
              loading="lazy"
              className={styles.plaatje}
            />
            <div>
              <strong style={{ display: 'block' }}>{s.titel}</strong>
              <span className="muted" style={{ fontSize: '0.92rem' }}>
                {s.uitleg}
              </span>
            </div>
          </li>
        ))}
      </ul>

      <ul className={styles.punten}>
        {PUNTEN.map(([teken, kop, uitleg]) => (
          <li key={kop} className={styles.punt}>
            <span aria-hidden="true" className={styles.teken}>
              <Icoon naam={teken} maat={40} />
            </span>
            <span>
              <strong style={{ display: 'block' }}>{kop}</strong>
              <span className="muted">{uitleg}</span>
            </span>
          </li>
        ))}
      </ul>

      {/* Ervaringen van ouders en scholen. Alleen als er echte zijn: zie ervaringen.ts. */}
      {ervaringen.length > 0 && (
        <section className="stack" style={{ gap: 12 }} aria-labelledby="ervaringen-kop">
          <h2 id="ervaringen-kop" style={{ margin: 0, fontSize: '1.35rem' }}>
            Wat ouders en scholen zeggen
          </h2>
          <ul className={styles.ervaringen}>
            {ervaringen.map((e) => (
              <li key={e.tekst} className="card">
                <blockquote style={{ margin: 0 }}>
                  <p style={{ margin: 0 }}>&ldquo;{e.tekst}&rdquo;</p>
                  <footer className="muted" style={{ marginTop: 8, fontSize: '0.92rem' }}>
                    {e.wie}
                  </footer>
                </blockquote>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Onder de beloftes, niet in het eerste scherm: daar gaan de les en het bord voor.
          Verschijnt alleen waar het kan (Android, Chrome, Edge; iPhone met uitleg). */}
      <Beginscherm kaart />

      {/* Eén bewegend bord laat beter zien wat je kind gaat doen dan een alinea. Het is
          hetzelfde bord als op de schaakregelpagina's, en het verwijst ernaar door. */}
      <section className={`stack ${styles.uitleg}`} style={{ gap: 14 }}>
        <h2 style={{ margin: 0, fontSize: '1.35rem' }}>Schaken leren, stap voor stap</h2>
        <p style={{ margin: 0 }}>
          Kinderen leren schaken het best met één stuk tegelijk. Daarom begint Schaakmaatje
          bij het bord, en krijgt daarna elk stuk een eigen wereld: eerst de toren en de
          loper, dan de dame, het paard, de koning en de pion. Pas als alle stukken zitten,
          komen schaak, mat en rokade. Ook het paard dat bovenaan springt, krijgt zijn
          eigen wereld, na de dame. Zo legt het bord het uit:
        </p>
        <Animatiebord
          id="welkom-paard"
          titel="Het paard springt in een L"
          beschrijving={paard.beschrijving}
          beelden={bouwBeelden(paard)}
          kort
          beginStap={1}
        />
        <p style={{ margin: 0 }}>
          Alle schaakregels staan zo op een bewegend bord, om zelf even op te frissen of
          samen te bekijken:
        </p>
        {/* Alleen de zes stukken; de rest staat één tik verder. Twaalf links onder elkaar
            duwden het aanmeldformulier op een telefoon twee schermen naar beneden. */}
        <ul className={styles.regels}>
          {SCHAAKREGELS.filter((o) => o.stuk).map((o) => (
            <li key={o.slug}>
              <Link href={`/schaakregels/${o.slug}/`}>{o.vraag.replace('Hoe loopt ', '').replace('?', '')}</Link>
            </li>
          ))}
          <li>
            <Link href="/schaakregels/">Alle schaakregels →</Link>
          </li>
        </ul>
      </section>

      <p className="muted" style={{ margin: 0, fontSize: '0.95rem' }}>
        Geen reclame, geen account, geen aankopen in de app. {BELOFTE}{' '}
        <Link href="/privacy/">Zo gaan we om met privacy</Link>. Na het eerste bezoek kun je de eerste lessen ook zonder
        internet spelen, bijvoorbeeld in de auto.{' '}
        <Link href="/over/">Lees meer voor ouders</Link> of bekijk{' '}
        <Link href="/lessen/">alle {lessen} lessen</Link>. Klaar voor het echte bord?{' '}
        <Link href="/schaakclub/">Zo vind je een schaakclub</Link>, of bekijk{' '}
        <Link href="/sitemap/">alle pagina&apos;s</Link>.
      </p>

    </div>
  )
}
