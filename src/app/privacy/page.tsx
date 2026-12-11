import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import Link from 'next/link'
import { KOFFIE, SITE, deelkaart } from '@/seo'
import s from '../over/Over.module.css'
import { Voet } from '@/ui/Voet'

/**
 * Privacy: wat Schaakmaatje bewaart, waar, en wat er het apparaat verlaat.
 *
 * Geschreven vanuit de code, niet vanuit de belofte (december 2026). Elke zin hier moet
 * terug te vinden zijn in de bron:
 * - op het apparaat: `src/progress/store.ts` (sleutel schaakmaatje-v1), `tellen.ts`,
 *   `play/live.ts`, `play/AfstandScherm.tsx`, `play/LiveScherm.tsx` en `public/sw.js`;
 * - tellingen: `src/progress/tellen.ts` en `public/teller/opslag.php` (400 dagen);
 * - contact: `public/teller/bericht.php` (berichten elf maanden, IP-hash twee uur);
 * - live spelen: `public/live/index.php` (24 uur).
 * Verandert daar iets, dan verandert deze pagina mee.
 */

const OMSCHRIJVING =
  'Wat Schaakmaatje op je apparaat bewaart, wat er naar onze eigen server gaat, en wat nooit. Zonder account, zonder cookies, zonder reclame.'

export const metadata: Metadata = {
  title: 'Privacy',
  description: OMSCHRIJVING,
  alternates: { canonical: `${SITE}/privacy/` },
  ...deelkaart({
    titel: 'Privacy | Schaakmaatje',
    omschrijving: OMSCHRIJVING,
    url: `${SITE}/privacy/`,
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

/** Wat het apparaat verlaat: wat, waarheen, hoe lang. */
const NAAR_SERVER: [string, string, string, string][] = [
  [
    'Anonieme tellingen',
    'Welk scherm open is. Welke les begint, stopt of af is (met sterren), en waar een opgave lastig was. Of er op dit apparaat al eerder geoefend is. De uitslag van een partij of minispel. Speelduur en geoefende dagen in grove klassen. Of er een kind bij kwam, en hoeveel lessen er toen al af waren. Hoe Pip klonk (opname of stem van het apparaat), of zijn uitleg werd uitgeluisterd, en of het geluid aan of uit ging. Of er iets gedeeld werd. En bij het eerste scherm de site waar je vandaan kwam, alleen de naam, zoals google.com.',
    'Onze eigen teller op schaakmaatje.nl',
    '400 dagen',
  ],
  [
    'Een bericht via het contactformulier',
    'Je bericht, het onderwerp en, alleen als je antwoord wilt, je e-mailadres.',
    'Per mail naar info@schaakmaatje.nl, en bewaard op onze eigen server',
    'Ongeveer elf maanden',
  ],
  [
    'Live spelen met een vriendje',
    'De zetten van de partij, de twee plaatjes van de maatjes en een geheime sleutel per kant. Geen naam.',
    'Onze eigen server op schaakmaatje.nl',
    'Weg na 24 uur zonder zet',
  ],
]

export default function Privacy() {
  return (
    <>
    <main className={s.pagina}>
      <p style={{ margin: 0 }}>
        <Link href="/" className={s.terug}>
          ← Naar de app
        </Link>
      </p>

      <section>
        <p className={s.oogje}>Voor ouders</p>
        <h1 style={{ fontSize: 'clamp(1.9rem, 6.2vw, 3rem)', lineHeight: 1.05 }}>Privacy</h1>
        <p className={s.lead} style={{ maxWidth: '46ch' }}>
          Wat je kind in Schaakmaatje doet, blijft op dit apparaat. Je hoeft geen account te
          maken. Er zijn geen cookies, geen reclame en geen diensten van andere bedrijven die
          meekijken.
        </p>
        <ul className={s.feiten}>
          <li>Geen account</li>
          <li>Geen cookies</li>
          <li>Geen reclame</li>
          <li>Niets over je kind online</li>
        </ul>
      </section>

      <section>
        <Kop stuk="♔">Wat op dit apparaat blijft</Kop>
        <div className={s.tekst}>
          <p>Dit staat in de opslag van je browser, op dit apparaat. Het gaat nergens heen:</p>
          <ul>
            <li>per kind: een voornaam (of bijnaam), een leeftijd en een maatje;</li>
            <li>de voortgang: welke lessen af zijn, met sterren, fouten en hints;</li>
            <li>stickers, gewonnen en verloren partijen en op hoeveel dagen er geoefend is;</li>
            <li>de instellingen, zoals geluid aan of uit;</li>
            <li>of je de anonieme tellingen hebt uitgezet;</li>
            <li>bij live spelen en spelen op afstand: welke partijen van jou zijn.</li>
          </ul>
          <p>
            Daarnaast bewaart de browser de lessen en de stem van Pip, zodat de app ook zonder
            internet werkt. Daar staat niets van je kind in.
          </p>
          <p>
            Wissen kan op het ouderscherm, met de knop <strong>Profiel wissen</strong>. Wis je
            de gegevens van deze website in je browser, dan is alles weg. Wij hebben er geen
            kopie van, dus terughalen kan dan ook niet.
          </p>
        </div>
      </section>

      <section>
        <Kop stuk="♘">Wat het apparaat verlaat</Kop>
        <div className={s.tekst}>
          <p>
            Drie dingen gaan naar internet. Alle drie naar onze eigen server op
            schaakmaatje.nl, niet naar een ander bedrijf. De app stuurt nooit de naam, de
            leeftijd of de voortgang van je kind mee.
          </p>
        </div>
        <ul className={s.tegels} style={{ marginTop: 18 }}>
          {NAAR_SERVER.map(([wat, inhoud, waar, hoeLang]) => (
            <li key={wat}>
              <strong>{wat}</strong>
              <p style={{ margin: '6px 0' }}>{inhoud}</p>
              <p className="muted" style={{ margin: 0, fontSize: '0.95rem' }}>
                Waar: {waar}. Hoe lang: {hoeLang}.
              </p>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <Kop stuk="♗">De anonieme tellingen</Kop>
        <div className={s.tekst}>
          <p>
            Zo zie ik bij welke les kinderen stoppen, en kan ik die les beter maken. Elke
            telling staat los. Er zit geen naam, leeftijd, cookie of ID bij. In wat de teller
            bewaart, zijn twee tellingen dus niet aan elkaar of aan een kind te koppelen. De teller bewaart geen
            IP-adres en weigert alles wat niet op een vaste lijst staat. Een zelf ingetypt
            adres wordt bijvoorbeeld niet bewaard.
          </p>
          <p>
            De tellingen staan standaard aan. Je zet ze uit op het ouderscherm, bij{' '}
            <strong>Anoniem meetellen</strong>. Dat geldt dan voor het hele apparaat.
          </p>
        </div>
      </section>

      <section>
        <Kop stuk="♖">Het contactformulier</Kop>
        <div className={s.tekst}>
          <p>
            Een e-mailadres is niet verplicht. Laat je het leeg, dan kan ik niet antwoorden,
            maar lees ik je bericht wel. Noem liever geen naam van je kind.
          </p>
          <p>
            Tegen spam telt de server hoeveel berichten er van één afzender komen. Daarvoor
            maakt hij van je IP-adres een onleesbare code met een sleutel die elke dag
            wisselt. Het IP-adres zelf wordt niet bewaard, en de code is na twee uur weg.
          </p>
        </div>
      </section>

      <section>
        <Kop stuk="♙">Spelen met een vriendje</Kop>
        <div className={s.tekst}>
          <p>
            <strong>Live spelen</strong> gaat via onze eigen server. Die bewaart alleen de
            zetten, de twee plaatjes en een sleutel per kant. Gebeurt er 24 uur niets, dan is
            de partij weg. Ook hier telt de server even met een onleesbare code van het
            IP-adres, zodat niemand de server kan volgooien. Die code is na twee uur weg.
          </p>
          <p>
            <strong>Spelen op afstand</strong> gaat helemaal zonder onze server. De zetten
            staan in de link die je zelf deelt, bijvoorbeeld via WhatsApp. Wie de link heeft,
            kan de partij zien.
          </p>
        </div>
      </section>

      <section>
        <Kop stuk="♕">Wat je verder moet weten</Kop>
        <div className={s.tekst}>
          <p>
            Schaakmaatje laadt niets van andere websites: geen lettertypen, geen scripts en
            geen filmpjes. De stem van Pip komt van onze eigen server.
          </p>
          <p>
            Zoals elke webserver ziet de server van onze hosting je IP-adres als je de site
            opent. [PLACEHOLDER: wat de hosting (TransIP) in haar serverlogboeken bewaart, en
            hoe lang.]
          </p>
          <p>
            Er zijn twee links naar buiten, en die openen alleen als je erop tikt: de
            clubzoeker van de schaakbond en een pagina om{' '}
            <a href={KOFFIE} target="_blank" rel="noopener noreferrer">
              een kop koffie te trakteren
            </a>{' '}
            (bunq). Daar gelden hun eigen regels. Er valt in de app niets te kopen.
          </p>
          <p>
            Verantwoordelijk voor deze site: [PLACEHOLDER: naam en eventueel vestigingsplaats
            van de maker]. Vragen over privacy, of wil je weten wat er is opgeslagen? Mail naar{' '}
            <a href="mailto:info@schaakmaatje.nl">info@schaakmaatje.nl</a> of gebruik de{' '}
            <Link href="/contact/">contactpagina</Link>.
          </p>
          <p className="muted">Laatst bijgewerkt: december 2026.</p>
        </div>
      </section>
    </main>
    <Voet />
    </>
  )
}
