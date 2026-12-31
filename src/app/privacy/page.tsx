import type { Metadata } from 'next'
import Link from 'next/link'
import { ALLE_LESSEN } from '@/content'
import { TELLING_UITLEG } from '@/content/tellingen'
import { tonen } from '@/content/invullen'
import { PRIVACY } from '@/content/privacy'
import { KOFFIE, SITE, deelkaart, kruimels } from '@/seo'
import { Gegevens } from '@/ui/Gegevens'
import { BELOFTE, Voet } from '@/ui/Voet'
import s from '../over/Over.module.css'
import { StukKop } from '@/ui/StukKop'

/**
 * Privacy: wat Schaakmaatje bewaart, waar, en wat er het apparaat verlaat.
 *
 * Geschreven vanuit de code, niet vanuit de belofte (december 2026), en in de 73e review
 * regel voor regel nagelopen. Elke zin hier moet terug te vinden zijn in de bron:
 * - op het apparaat: `src/progress/store.ts` (sleutel schaakmaatje-v1), `tellen.ts`,
 *   `play/live.ts`, `play/AfstandScherm.tsx`, `play/LiveScherm.tsx` en `public/sw.js`;
 * - tellingen: `src/progress/tellen.ts` en `public/teller/opslag.php` (400 dagen, per
 *   dag een bestand, per telling het uur); de uitleg per telling in `content/tellingen.ts`;
 * - contact: `public/teller/bericht.php` (maandbestanden, weg na de maand van elf
 *   maanden terug; IP-code met dagzout, opgeruimd bij een volgend bericht);
 * - live spelen: `public/live/index.php` (24 uur zonder zet of bezoek);
 * - de stem: `src/audio/voice.ts` (eerst een stem van het apparaat zelf).
 * Verandert daar iets, dan verandert deze pagina mee.
 *
 * De drie placeholders hieronder kan alleen Kaj invullen. Zolang ze er staan, faalt
 * `npm run build` (scripts/hosting-klaar.ts): deze pagina mag zo niet live.
 */

const OMSCHRIJVING =
  'Wat Schaakmaatje op je apparaat bewaart, wat er naar de eigen website gaat, en wat nooit. Zonder account, zonder cookies, zonder reclame.'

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

/** Wat het apparaat verlaat: wat, waarheen, hoe lang. */
const NAAR_SERVER: [string, string, string, string][] = [
  [
    'Anonieme tellingen',
    'Losse tellingen, zoals "les toren-1 is begonnen", met het uur en de dag waarop ze binnenkwamen. Hieronder staat precies welke.',
    'De teller op schaakmaatje.nl',
    '400 dagen',
  ],
  [
    'Een bericht via het contactformulier',
    'Je bericht, wat voor bericht het is (een fout, een idee, een vraag of iets anders) en, alleen als je antwoord wilt, je e-mailadres.',
    'Op schaakmaatje.nl, en per mail naar info@schaakmaatje.nl',
    'Op de website tot ongeveer een jaar' + (tonen(PRIVACY.mailboxBewaren) ? `. In de mailbox: ${PRIVACY.mailboxBewaren}` : ''),
  ],
  [
    'Live spelen met een vriendje',
    'De zetten, ook van de vorige partij, de twee plaatjes van de maatjes, een geheime sleutel per kant, en wanneer elke kant voor het laatst keek. Geen naam.',
    'Op schaakmaatje.nl',
    'Gewist als er 24 uur niemand meer keek, zodra er een nieuwe partij begint',
  ],
]

export default function Privacy() {
  const tellingen = Object.values(TELLING_UITLEG)
  return (
    <>
    <main className={s.pagina}>
      <Gegevens data={{ '@context': 'https://schema.org', ...kruimels([{ naam: 'Schaakmaatje', url: `${SITE}/` }, { naam: 'Privacy', url: `${SITE}/privacy/` }]) }} />
      <p style={{ margin: 0 }}>
        <Link href="/" className={s.terug}>
          ← Naar de app
        </Link>
      </p>

      <section>
        <p className={s.oogje}>Voor ouders</p>
        <h1 style={{ fontSize: 'clamp(1.9rem, 6.2vw, 3rem)', lineHeight: 1.05 }}>Privacy</h1>
        <p className={s.lead} style={{ maxWidth: '46ch' }}>
          {BELOFTE} Je hoeft geen account te maken. Er zijn geen cookies, geen reclame en geen
          diensten van andere bedrijven die meekijken.
        </p>
        <ul className={s.feiten}>
          <li>Geen account</li>
          <li>Geen cookies</li>
          <li>Geen reclame</li>
          <li>Niets over je kind online</li>
        </ul>
      </section>

      <section>
        <StukKop stuk="♔">Wat op dit apparaat blijft</StukKop>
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
            Diploma&apos;s met de naam van je kind worden op dit apparaat gemaakt, ook de
            afbeelding. Ze gaan alleen ergens heen als iemand ze bewaart of deelt via het
            deelmenu van het apparaat. Ook je kind kan op Delen tikken; het deelmenu vraagt
            dan altijd aan wie.
          </p>
          <p>
            Eén kind wissen kan op het ouderscherm, met de knop <strong>Profiel wissen</strong>.
            Alles wissen doe je door in je browser de gegevens van deze website te wissen. Wij
            hebben er geen kopie van, dus terughalen kan dan niet.
          </p>
        </div>
      </section>

      <section>
        <StukKop stuk="♘">Wat het apparaat verlaat</StukKop>
        <div className={s.tekst}>
          <p>
            Drie dingen gaan naar internet, alle drie naar de website van Schaakmaatje zelf.
            Die staat bij hostingbedrijf TransIP. Er kijkt geen ander bedrijf mee, en er gaat
            nooit iets mee waarmee het aan je kind te koppelen is.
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
        <StukKop stuk="♗">De anonieme tellingen</StukKop>
        <div className={s.tekst}>
          <p>
            Zo zie ik bij welke les kinderen stoppen, en kan ik die les beter maken. Er zit
            geen naam, leeftijd, cookie of ID bij, dus de teller weet niet van welk kind een
            telling komt. Op een rustig moment is soms wel te zien dat een paar tellingen
            waarschijnlijk bij hetzelfde bezoek horen, maar niet wie dat was. De teller bewaart geen IP-adres en weigert alles wat niet op een vaste lijst staat.
            Een zelf ingetypt adres wordt bijvoorbeeld niet bewaard.
          </p>
          <p>Dit is de hele lijst. Bij elke telling komen ook het uur, de dag en het
            scherm mee, behalve bij het toestel: daarvan bewaart de teller alleen dagtotalen.</p>
          <ul>
            {tellingen.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
          <p>
            De tellingen staan standaard aan. Je zet ze uit op het ouderscherm, bij{' '}
            <strong>Anoniem meetellen</strong>. Dat geldt dan voor deze browser op het apparaat.
          </p>
          <p>
            Vraagt je browser om niet gevolgd te worden (de instelling Global Privacy Control:
            standaard in Brave en DuckDuckGo, in Firefox als je hem aanzet), dan telt
            Schaakmaatje in die browser niet mee, wat er op het ouderscherm ook is ingesteld.
            Het contactformulier en live spelen werken dan gewoon: dat is geen meten.
          </p>
        </div>
      </section>

      <section>
        <StukKop stuk="♖">Het contactformulier</StukKop>
        <div className={s.tekst}>
          <p>
            Een e-mailadres is niet verplicht. Laat je het leeg, dan kan ik niet antwoorden,
            maar lees ik je bericht wel. Noem liever geen naam van je kind.
            {tonen(PRIVACY.mailboxAanbieder) && <> De mail komt binnen bij {PRIVACY.mailboxAanbieder}.</>}
          </p>
          <p>
            Tegen spam telt de server hoeveel berichten er van één afzender komen. Daarvoor
            maakt hij van je IP-adres een code, met een sleutel die elke dag wisselt. Het
            IP-adres zelf wordt niet bewaard. De code en de sleutel staan wel samen op de
            server, dus wie bij de server kan, kan het IP-adres terugrekenen. Ze worden
            weggegooid bij het eerstvolgende bericht dat minstens twee uur later komt.
          </p>
        </div>
      </section>

      <section>
        <StukKop stuk="♙">Spelen met een vriendje</StukKop>
        <div className={s.tekst}>
          <p>
            <strong>Live spelen</strong> gaat via de website. Die bewaart alleen wat in het
            overzicht hierboven staat. Heeft er 24 uur niemand meer naar de partij gekeken, dan
            wordt hij gewist zodra er een nieuwe partij begint. Wie de link heeft, kan
            meekijken. Ook hier maakt de server een code van het IP-adres, zodat niemand hem
            kan volgooien. Die code gaat weg bij de eerste nieuwe partij die minstens twee uur
            later begint.
          </p>
          <p>
            <strong>Spelen op afstand</strong> gaat helemaal zonder de website. De zetten en de
            twee plaatjes staan in de link die je zelf deelt, bijvoorbeeld via WhatsApp. Wie de
            link heeft, kan de partij zien.
          </p>
        </div>
      </section>

      <section>
        <StukKop stuk="♕">Wat je verder moet weten</StukKop>
        <div className={s.tekst}>
          <p>
            Schaakmaatje laadt niets van andere websites: geen lettertypen, geen scripts en
            geen filmpjes. De ingesproken stem van Pip komt van de eigen website. Heeft een zin
            nog geen opname, dan leest het apparaat hem voor. De app kiest dan eerst een stem
            die op het apparaat zelf draait. Heeft het apparaat die niet, dan kan de browser
            een stem via internet gebruiken, zoals die van Google in Chrome. Dan gaat de zin
            naar dat bedrijf. Dat zijn altijd vaste zinnen van Pip, nooit de naam van je kind.
          </p>
          <p>
            Na <strong>Beginnen</strong>, en één keer per bezoek op het beginscherm, zegt Pip de
            naam van je kind, als die in de lijst van
            zo&apos;n duizend ingesproken voornamen staat. Daarvoor haalt de app alle namen met
            dezelfde beginletter op van de eigen website (hooguit iets meer dan een megabyte), en zoekt de
            naam op het apparaat zelf op. De server ziet dus hoogstens de beginletter, nooit de
            naam. Staat de naam niet in de lijst, dan zegt Pip hem niet, ook niet met de stem
            van het apparaat.
          </p>
          <p>
            Zoals elke website ziet de server van TransIP je IP-adres als je de site opent.
            {tonen(PRIVACY.serverlogs) && <> {PRIVACY.serverlogs}</>}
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
            {tonen(PRIVACY.verantwoordelijke) && <>Verantwoordelijk voor deze site: {PRIVACY.verantwoordelijke}. </>}
            Vragen over privacy, of wil je weten wat er is opgeslagen? Mail naar{' '}
            <a href="mailto:info@schaakmaatje.nl">info@schaakmaatje.nl</a> of gebruik de{' '}
            <Link href="/contact/">contactpagina</Link>.
          </p>
          <p className="muted">Laatst bijgewerkt: december 2026.</p>
        </div>
      </section>

      {/* Een ouder die tot hier gelezen heeft, is klaar om te beginnen (73e review). */}
      <section className={s.slot}>
        <h2>Zin om te beginnen?</h2>
        <Link href={`/les/${ALLE_LESSEN[0].id}/`} className="btn btn--primary btn--big">
          <span aria-hidden="true">▶︎</span> Probeer de eerste les
        </Link>
      </section>
    </main>
    <Voet />
    </>
  )
}
