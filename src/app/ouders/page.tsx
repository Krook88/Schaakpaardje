'use client'

import { Maatje } from '@/ui/Maatje'
import { Beginscherm } from '@/ui/Beginscherm'
import { useEffect, useRef, useState } from 'react'
import { setVoiceConfig, speak, stemBeschikbaar } from '@/audio/voice'
import { PRIJS } from '@/content/voice'
import { WereldWapen } from '@/ui/beelden'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Kop } from '@/ui/Kop'
import { Rekenslot } from '@/ui/Rekenslot'
import { Sterren } from '@/ui/Sterren'
import { KOFFIE } from '@/seo'
import { browserZegtNee, tel, tellenAan, zetTellen } from '@/progress/tellen'
import { WERELDEN } from '@/content'
import { DIPLOMAS, wereldDiplomaPad } from '@/content/diplomas'
import styles from './Ouders.module.css'
import {
  useGespeeld,
  useOefendagen,
  useLaatstGeoefend,
  useInstellingen,
  useProfiel,
  useProfielStore,
  useVoortgang,
  modusVoorLeeftijd,
  overzichtVan,
  type Instellingen,
  type LesResultaat,
  type Modus,
} from '@/progress/store'

/**
 * Ouderscherm achter een rekenslot. Dat is geen beveiliging maar een drempel: het
 * voorkomt dat een kind per ongeluk instellingen omzet, en het is wat Apple en Google
 * van een kinder-app verwachten.
 */
const MODI: { id: Modus; naam: string; uitleg: string }[] = [
  {
    id: 'pip',
    naam: 'Pip · 3-5',
    uitleg:
      'Begint bij de eerste les en werkt het pad af. Drie tegenstanders in beeld, Pip praat rustig en waarschuwt voor een blunder.',
  },
  {
    id: 'ontdekker',
    naam: 'Ontdekker · 6-7',
    uitleg:
      'De Weide, Torenburcht en Loperbos staan meteen open, dus wachten hoeft niet. Vijf tegenstanders in beeld.',
  },
  {
    id: 'schaker',
    naam: 'Schaker · 8-10',
    uitleg:
      'Alle werelden tot en met Waardevallei staan meteen open. Alle tegenstanders in beeld, velden krijgen hun naam (a1, e4), geen blunderwaarschuwing, en Pip praat wat volwassener.',
  },
]

export default function Ouders() {
  const [open, setOpen] = useState(false)
  if (!open) {
    return (
      <main className="page">
        <Kop titel="Voor ouders" terug="/" />
        <Rekenslot onOpen={() => setOpen(true)} />
      </main>
    )
  }

  return <OuderPaneel />
}

function OuderPaneel() {
  const profiel = useProfiel()
  const voortgang = useVoortgang()
  const instellingen = useInstellingen()
  const zetInstelling = useProfielStore((s) => s.zetInstelling)
  const zetModus = useProfielStore((s) => s.zetModus)
  const zetLeeftijd = useProfielStore((s) => s.zetLeeftijd)
  const herstelInstellingen = useProfielStore((s) => s.herstelInstellingen)
  const verwijderProfiel = useProfielStore((s) => s.verwijderProfiel)
  const profielen = useProfielStore((s) => s.profielen)
  const alleVoortgang = useProfielStore((s) => s.voortgang)
  const kiesProfiel = useProfielStore((s) => s.kiesProfiel)
  const [gewisseld, setGewisseld] = useState('')
  const kopKind = useRef<HTMLHeadingElement>(null)
  const router = useRouter()
  const gespeeld = useGespeeld()
  const oefendagen = useOefendagen()
  const laatst = useLaatstGeoefend()
  // De mannenstem pas aanbieden als er iets van ingesproken is: anders kiest een ouder
  // hem en hoort er niets van.
  const [berendKlaar, setBerendKlaar] = useState(false)
  const VOORPROEF = PRIJS[0]
  useEffect(() => {
    let weg = false
    void stemBeschikbaar('berend').then((ja) => !weg && setBerendKlaar(ja))
    return () => {
      weg = true
    }
  }, [])

  const gedaan = Object.keys(voortgang).length
  const totaal = WERELDEN.flatMap((w) => w.lessen).length

  const schakel = (sleutel: keyof Instellingen, label: string, uitleg?: string) => (
    <label className="row" style={{ justifyContent: 'space-between', gap: 16 }}>
      <span style={{ flex: 1 }}>
        {label}
        {uitleg && (
          <>
            <br />
            <small className="muted" id={`uitleg-${sleutel}`}>{uitleg}</small>
          </>
        )}
      </span>
      <input
        type="checkbox"
        aria-label={label}
        aria-describedby={uitleg ? `uitleg-${sleutel}` : undefined}
        checked={Boolean(instellingen[sleutel])}
        onChange={(e) => {
          zetInstelling(sleutel, e.target.checked as never)
          // Zet een ouder Pip uit? Zie GeluidKnop: alleen aan of uit, en wie.
          if (sleutel === 'spraak') tel('Geluid', { aan: e.target.checked ? 'ja' : 'nee', door: 'ouder' })
        }}
        style={{ width: 44, height: 44, flexShrink: 0 }}
      />
    </label>
  )

  /**
   * Een rij knoppen waarvan er één gekozen is (tempo, stem).
   *
   * Een groep en geen <label>: een label om knoppen heen gaf de eerste knop de hele
   * labeltekst als naam ("Stem van Pip man" voor de knop vrouw), en een tik op de tekst
   * drukte stilletjes de eerste knop in (78e review). Het label staat erboven, zodat de
   * rijen op een telefoon allemaal hetzelfde afbreken.
   */
  const keuzeRij = (label: string, keuzes: { naam: string; gekozen: boolean; kies: () => void }[]) => {
    const id = `keuze-${label.replace(/\W+/g, '-').toLowerCase()}`
    return (
      <div role="group" aria-labelledby={id} className="stack" style={{ gap: 8 }}>
        <span id={id}>{label}</span>
        <span className="row" style={{ flexWrap: 'wrap' }}>
          {keuzes.map((k) => (
            <button
              key={k.naam}
              type="button"
              className="btn"
              onClick={k.kies}
              aria-pressed={k.gekozen}
              style={{
                minHeight: 44,
                padding: '0 14px',
                borderColor: k.gekozen ? 'var(--accent)' : undefined,
                background: k.gekozen ? 'var(--accent-soft)' : undefined,
              }}
            >
              {k.naam}
            </button>
          ))}
        </span>
      </div>
    )
  }

  // Nog geen enkel kind op dit apparaat. Hier stond dan het hele paneel, met een leeftijd
  // en schuifjes die stil niets deden: er is niemand om ze voor te bewaren.
  if (!profiel) {
    return (
      <main className="page">
        <Kop titel="Voor ouders" terug="/" />
        <div className="stack">
          <section className="card stack">
            <h2>Nog geen kind</h2>
            <p className="muted" style={{ margin: 0 }}>
              Op dit apparaat is nog geen profiel. Maak er een op de startpagina; daarna
              staan hier de voortgang en de instellingen.
            </p>
            <Link href="/" className="btn btn--primary btn--big">
              Naar de startpagina
            </Link>
          </section>
          {/* Op het beginscherm: voor de ouder, niet voor het kind (geen knop op het kindscherm). */}
          <Beginscherm kaart />
          <section className="card stack">
            <h2>Privacy</h2>
            <TellenSchakel />
          </section>
        </div>
      </main>
    )
  }

  return (
    <main className="page">
      <Kop titel="Voor ouders" terug="/" />
      <div className="stack">
        {/* Bovenaan, want alles hieronder hoort bij één kind, en met twee kinderen zag je
            nergens bij wie. En hier, niet op het kindscherm: een kind van vier dat op een
            plusje tikt, heeft zo vijf profielen. */}
        <section className="card stack">
          <h2>Kinderen op dit apparaat</h2>
          {/* Per kind een korte stand, zodat een ouder met twee kinderen niet hoeft te
              wisselen om te zien waar elk kind is. Wisselen kán, maar dan speelt dat kind
              ook: de knop zei eerst "Bekijk" en zette stil een ander kind aan het spel
              (74e review). Daarom zegt de knop nu wat hij doet, en meldt het scherm het. */}
          <ul className={styles.kinderen}>
            {profielen.map((p) => {
              const o = overzichtVan(alleVoortgang[p.id] ?? {}, p.modus)
              const speelt = p.id === profiel.id
              return (
                <li key={p.id} className="stack" style={{ gap: 4 }} data-kind={p.naam}>
                  <strong>
                    <Maatje emoji={p.avatar} maat={24} /> {p.naam}
                    {speelt && profielen.length > 1 && <span className="muted"> · speelt nu</span>}
                  </strong>
                  <span className="muted">
                    {o.wereldenAf} van {o.werelden} werelden af, {o.lessenAf} van {o.lessen} lessen
                  </span>
                  <span className="muted">
                    {o.allesAf ? (
                      'Alles gehaald.'
                    ) : speelt ? (
                      <>
                        Volgende les:{' '}
                        <Link href={`/les/${o.volgendeLes.id}/`}>{o.volgendeLes.titel}</Link> ({o.nuBij.naam})
                      </>
                    ) : (
                      <>Volgende les: {o.volgendeLes.titel} ({o.nuBij.naam})</>
                    )}
                  </span>
                  {!speelt && (
                    <button
                      type="button"
                      className="btn"
                      onClick={() => {
                        kiesProfiel(p.id)
                        setGewisseld(p.naam)
                        requestAnimationFrame(() => kopKind.current?.focus())
                      }}
                    >
                      Laat {p.naam} spelen
                    </button>
                  )}
                </li>
              )
            })}
          </ul>
          <p role="status" className="muted" style={{ margin: 0 }}>
            {gewisseld && `${gewisseld} speelt nu. Alles hieronder is van ${gewisseld}.`}
          </p>
          {/* Het huidige kind blijft actief tot het nieuwe er is. Zo kan niemand een les
              spelen terwijl er geen kind is om de sterren voor te bewaren. */}
          <button type="button" className="btn" onClick={() => router.push('/#nieuw-kind')}>
            + Profiel voor nog een kind
          </button>
        </section>

        <section className="card stack">
          <h2 ref={kopKind} tabIndex={-1}>Wat kan {profiel.naam} nu?</h2>
          {/* Elk deel een eigen lijstje-regel die niet afbreekt: in één zin brak "· 6" los
              van "partijen". En voor de ouder ook wanneer er laatst geoefend is; dat
              staat bewust niet bij het kind, zodat het geen druk wordt. */}
          <ul className="muted" style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 2 }}>
            <li style={{ whiteSpace: 'nowrap' }}>{gedaan} van de {totaal} lessen gedaan</li>
            {gespeeld && (
              <li style={{ whiteSpace: 'nowrap' }}>
                {gespeeld.gewonnen + gespeeld.verloren + gespeeld.remise} partijen gespeeld
              </li>
            )}
            {oefendagen > 0 && (
              <li>
                Op {oefendagen} {oefendagen === 1 ? 'dag' : 'dagen'} geoefend
                {laatst && <>, laatst {laatsteDag(laatst)}</>}
              </li>
            )}
          </ul>
          <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 10 }}>
            {WERELDEN.map((wereld) => {
              const lessen = wereld.lessen.filter((l) => voortgang[l.id])
              if (!lessen.length) return null
              return (
                <li key={wereld.id}>
                  <strong>
                    <WereldWapen id={wereld.id} maat={22} /> {wereld.naam}
                  </strong>
                  <ul style={{ listStyle: 'none', margin: '6px 0 0', padding: 0, display: 'grid', gap: 4 }}>
                    {lessen.map((l) => (
                      <li key={l.id} className="row" style={{ justifyContent: 'space-between' }}>
                        <span style={{ flex: 1 }}>
                          <small>{l.doel}</small>
                        </span>
                        <Sterren aantal={voortgang[l.id].sterren} />
                      </li>
                    ))}
                  </ul>
                </li>
              )
            })}
            {gedaan === 0 && <li className="muted">Nog niets gedaan. De eerste les staat klaar.</li>}
          </ul>
          <DiplomaLinks voortgang={voortgang} modus={profiel.modus} />
        </section>

        {/* De leeftijdsmodus doet nu iets, dus hoort hij hier te staan.
            Hij werd bij het aanmaken van het profiel uit de leeftijd berekend en daarna
            nooit meer gelezen: een driejarige en een tienjarige kregen letterlijk
            hetzelfde scherm. Nu bepaalt hij drie dingen, en dus moet een ouder hem
            kunnen verzetten — een achtjarige die nog nooit geschaakt heeft is hier
            beter af op Ontdekker. */}
        <section className="card stack">
          <h2>Leeftijd</h2>
          <p className="muted" style={{ margin: 0 }}>
            Bepaalt waar {profiel?.naam ?? 'je kind'} mag beginnen op de kaart, hoeveel
            tegenstanders er meteen te zien zijn, en hoe Pip praat. Het verandert niets aan de
            lessen zelf, en niets aan wat er al gehaald is.
          </p>
          {/* De leeftijd werd één keer gevraagd bij het aanmaken en daarna nooit meer:
              een kind dat jarig was bleef voorgoed vijf. Verzetten schuift de modus mee,
              want daar is de leeftijd voor — en wie het daar niet mee eens is, kiest
              hieronder gewoon iets anders. */}
          <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
            {[3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
              <button
                key={n}
                type="button"
                className="btn"
                onClick={() => zetLeeftijd(n)}
                aria-pressed={profiel?.leeftijd === n}
                aria-label={`${n} jaar`}
                style={{
                  minHeight: 52,
                  minWidth: 52,
                  padding: '0 12px',
                  borderColor: profiel?.leeftijd === n ? 'var(--accent)' : undefined,
                  background: profiel?.leeftijd === n ? 'var(--accent-soft)' : undefined,
                }}
              >
                {n}
              </button>
            ))}
          </div>

          <p className="muted" style={{ margin: 0, fontSize: '0.9rem' }}>
            Bij {profiel?.leeftijd ?? 6} jaar hoort{' '}
            <strong>{MODI.find((m) => m.id === modusVoorLeeftijd(profiel?.leeftijd ?? 6))?.naam}</strong>.
            Klopt dat niet voor jouw kind, kies dan zelf:
          </p>
          <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
            {MODI.map((m) => (
              <button
                key={m.id}
                type="button"
                className="btn"
                onClick={() => zetModus(m.id)}
                aria-pressed={profiel?.modus === m.id}
                style={{
                  minHeight: 56,
                  padding: '0 16px',
                  borderColor: profiel?.modus === m.id ? 'var(--accent)' : undefined,
                  background: profiel?.modus === m.id ? 'var(--accent-soft)' : undefined,
                }}
              >
                {m.naam}
              </button>
            ))}
          </div>
          <small className="muted">{MODI.find((m) => m.id === profiel?.modus)?.uitleg}</small>
        </section>

        <section className="card stack">
          <div className="row" style={{ justifyContent: 'space-between', gap: 12 }}>
            <h2 style={{ margin: 0 }}>Instellingen</h2>
            {/* Van modus wisselen laat deze schuifjes expres staan — het kunnen jouw
                keuzes zijn. Maar dan moet er wel een weg terug zijn. */}
            <button
              type="button"
              className="btn btn--ghost"
              onClick={herstelInstellingen}
              style={{ minHeight: 44, fontSize: '0.9rem' }}
            >
              ↺ Standaard voor {MODI.find((m) => m.id === profiel?.modus)?.naam.split(' ·')[0]}
            </button>
          </div>
          {schakel(
            'spraak',
            'Pip praat vanzelf',
            'Zet uit als je in de trein zit. De luidsprekerknop bij Pip blijft het doen. Een kind dat nog niet leest heeft die nodig.',
          )}
          {schakel('ondertiteling', 'Ondertiteling', 'Laat zien wat Pip zegt.')}
          {schakel('effecten', 'Geluidjes')}
          {schakel('coordinaten', 'Velden benoemen (a1, e4)', 'Handig vanaf een jaar of acht.')}
          {schakel('blunderWaarschuwing', 'Waarschuwen voor een blunder', 'Pip vraagt of je het zeker weet.')}
          {keuzeRij(
            'Spreektempo',
            ([[0.8, 'rustig'], [1, 'gewoon'], [1.2, 'vlot']] as const).map(([t, naam]) => ({
              naam,
              gekozen: instellingen.tempo === t,
              kies: () => zetInstelling('tempo', t),
            })),
          )}
          {(berendKlaar || instellingen.stem === 'berend') &&
            keuzeRij(
              'Stem van Pip',
              ([['pip', 'vrouw'], ['berend', 'man']] as const).map(([stem, naam]) => ({
                naam,
                gekozen: instellingen.stem === stem,
                kies: () => {
                  zetInstelling('stem', stem)
                  // Meteen horen hoe het klinkt; anders merkt een ouder pas in de les iets.
                  setVoiceConfig({ stem })
                  void speak(VOORPROEF, true)
                },
              })),
            )}
        </section>

        <Beginscherm kaart />

        <section className="card stack">
          <h2>Privacy</h2>
          <p className="muted">
            Alles staat op dit apparaat: een voornaam, een leeftijd en de voortgang. Daarvan
            gaat niets naar internet. Er zijn geen advertenties, geen chat en geen account.
            Speelt je kind live met een vriendje, dan staan alleen de zetten en twee plaatjes
            een dag op onze eigen server, zonder naam.{' '}
            <Link href="/privacy/">Alles over privacy</Link>.
          </p>
          <TellenSchakel />
          {/* Achter het rekenslot, dus geen kind komt hier per ongeluk. Een regel tekst
              en geen knop: wie hem zoekt vindt hem, wie hem niet zoekt ziet hem amper. */}
          <p className="muted" style={{ margin: 0 }}>
            Schaakmaatje wordt in de avonduren gemaakt en betaald uit eigen zak.{' '}
            <a href={KOFFIE} target="_blank" rel="noopener noreferrer">
              Een kop koffie trakteren
            </a>{' '}
            mag, maar hoeft niet. Het levert je niets extra's op.
          </p>
          <p className="muted" style={{ margin: 0 }}>
            Wil je alles van dit kind wissen? Dat kan hier.
          </p>
          <button
            type="button"
            className="btn"
            onClick={() => {
              if (profiel && confirm(`Alle gegevens van ${profiel.naam} wissen?`)) {
                verwijderProfiel(profiel.id)
              }
            }}
          >
            Profiel wissen
          </button>
        </section>

        {/* De uitleg voor ouders: hoe de app werkt, hoe lang per dag, tips voor thuis.
            Alleen hier en op de landingspagina, niet op het kindscherm: op /over/ staat
            de koffielink, en die hoort achter het rekenslot te blijven. */}
        <section className="card stack">
          <h2>Meer weten?</h2>
          <p className="muted" style={{ margin: 0 }}>
            Hoe een les werkt, hoe lang per dag genoeg is, tips om thuis aan een echt bord
            mee te doen, en hoe de app zich verhoudt tot de Stappenmethode.
          </p>
          <Link href="/contact/" className="btn">
            Contact
          </Link>
          <Link href="/over/" className="btn">
            Zo werkt Schaakmaatje
          </Link>
          <Link href="/privacy/" className="btn">
            Privacy
          </Link>
        </section>

        <Link href="/" className="btn btn--primary btn--big">
          Terug naar het spel
        </Link>
      </div>
    </main>
  )
}

/** "vandaag", "gisteren" of "dinsdag 7 oktober", voor de ouder. */
function laatsteDag(iso: string): string {
  const [j, m, d] = iso.split('-').map(Number)
  const dag = new Date(j, m - 1, d)
  const nu = new Date()
  const vandaag = new Date(nu.getFullYear(), nu.getMonth(), nu.getDate())
  const verschil = Math.round((vandaag.getTime() - dag.getTime()) / 86_400_000)
  if (verschil === 0) return 'vandaag'
  if (verschil === 1) return 'gisteren'
  return dag.toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' })
}

/**
 * Anonieme tellingen aan of uit, voor het hele apparaat. Staat los van de instellingen
 * per kind: het gaat om dit apparaat, niet om een profiel.
 */
function TellenSchakel() {
  const [aan, setAan] = useState(tellenAan)
  // De browser vraagt om niet gevolgd te worden: dan telt er niets, en dat zeggen we eerlijk
  // in plaats van een schakelaar te tonen die niets doet (fase 4, december 2026).
  const [browserNee] = useState(browserZegtNee)
  return (
    <label className="row" style={{ justifyContent: 'space-between', gap: 16 }}>
      <span style={{ flex: 1 }}>
        Anoniem meetellen
        {/* Direct onder de kop, niet onderaan de lange opsomming: daar stond hij op 320 px
            een half scherm van het vakje af. En "Uit" in woorden: het uitgeschakelde vakje is
            in het lichte thema bijna niet te zien (76e review). */}
        {browserNee && (
          <>
            <br />
            <strong>
              Uit: je browser vraagt om niet gevolgd te worden. Daarom telt Schaakmaatje in deze
              browser niet mee.
            </strong>
          </>
        )}
        <br />
        <small className="muted" id="uitleg-tellen">
          <strong>Niets over je kind:</strong> geen naam, leeftijd, cookie of ID. Elke telling
          staat los, zodat de maker ziet bij welke les kinderen stoppen.
          <br />
          Geteld wordt: welk scherm, welke les begonnen (en of er op dit apparaat al eens
          geoefend is, en of de les het eerste scherm was), af (met sterren) of gestopt, waar
          een opgave lastig was, de uitslag van een partij (en of er daarna op &lsquo;Wat zag Pip?&rsquo; getikt werd), en speelduur en geoefende dagen in
          grove klassen. En over Pip: of hij met de ingesproken stem of die van het apparaat
          klonk, of kinderen zijn uitleg uitluisteren (niet per kind), en of het geluid aan of
          uit werd gezet. En of iemand van een pagina met schaakregels doorklikt naar een les, en
          of een diploma gedeeld of bewaard werd.
        </small>
      </span>
      <input
        type="checkbox"
        aria-label="Anoniem meetellen"
        aria-describedby="uitleg-tellen"
        // tellenAan() neemt het privacysignaal van de browser al mee: `aan` is dan false.
        checked={aan}
        disabled={browserNee}
        onChange={(e) => {
          zetTellen(e.target.checked)
          setAan(e.target.checked)
        }}
        style={{ width: 44, height: 44, flexShrink: 0 }}
      />
    </label>
  )
}

/** De diploma's van het getoonde kind, om te printen of te bewaren. */
function DiplomaLinks({ voortgang, modus }: { voortgang: Record<string, LesResultaat>; modus: Modus }) {
  const o = overzichtVan(voortgang, modus)
  const links = [
    ...WERELDEN.filter((w) => o.wereldDiplomas.includes(w.id)).map((w) => ({ href: wereldDiplomaPad(w.id), naam: `Diploma ${w.naam}` })),
    ...DIPLOMAS.filter((d) => o.hoefijzers.includes(d.soort)).map((d) => ({ href: `/diploma/${d.soort}/`, naam: d.naam })),
  ]
  if (!links.length) return null
  return (
    <>
      <h3 style={{ margin: 0 }}>Diploma&apos;s</h3>
      <p className="muted" style={{ margin: 0 }}>
        Om te printen of te bewaren. Ze worden op dit apparaat gemaakt.
      </p>
      <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="btn">{l.naam}</Link>
          </li>
        ))}
      </ul>
    </>
  )
}
