# 8. Privacy, veiligheid en juridisch

Kinder-apps worden strenger beoordeeld dan welke andere categorie ook. Dit is geen
bijzaak maar een ontwerpuitgangspunt.

## 8.1 Uitgangspunten
- **Geen persoonsgegevens van het kind.** Alleen een voornaam of bijnaam en een
  leeftijdsgroep, lokaal opgeslagen. Geen e-mail, geboortedatum, foto of locatie.
- **Lokaal tenzij.** De app draait volledig op het apparaat. Een **ouderaccount** met sync
  en mail is optioneel en op initiatief van de ouder, op de eigen hosting bij TransIP
  (PHP + MySQL, Nederland). Zie `docs/13-ouderaccount.md` (besloten door Kaj, december
  2026). Zonder account blijft alles lokaal.
- **Geen advertenties, geen third-party trackers, geen SDK's van sociale media.**
- **Geen chat, geen open multiplayer.** Alleen bots, samen-op-één-tablet, op afstand
  per link en live met een vriendje via een link die een ouder deelt. Geen lobby, geen
  zoeken naar tegenstanders, geen tekst tussen spelers. Dit sluit de grootste
  veiligheidsrisico's structureel uit.
- **Live met een vriendje** (`/spelen/live/`, besloten door Kaj, oktober 2026): een ouder
  maakt achter het rekenslot één speellink. `public/live/index.php` op de eigen hosting
  bewaart per partij de zetten, twee plaatjes uit de vaste lijst, een sleutel per kant
  en wanneer elke kant voor het laatst keek. Geen naam, geen profiel, geen IP-adres,
  geen cookie. De code staat achter het hekje van de link, dus niet in de toegangslogs.
  Na 24 uur zonder zet of bezoek wordt de partij gewist. Wie de link heeft maar geen
  sleutel, kijkt alleen mee. Twee kanttekeningen. De sleutel is een willekeurige ID per
  partij (niet per kind) die bij elk verzoek meegaat; hij staat alleen op dat apparaat en
  vervalt met de partij. En de hosting houdt zelf, zoals bij de teller, toegangslogs met
  IP-adressen en tijden bij. De code van de partij staat daar niet in (die gaat in de
  body mee), maar dat er gespeeld werd wel. Tegen misbruik telt de server per uur hoeveel
  partijen een afzender maakt, onder een hash van het IP-adres met een dagelijks nieuw
  zout (zoals het contactformulier); die hash is na twee uur weg.
- **Cookieloze, anonieme tellingen** naar de eigen teller (`public/teller/`), zonder id per
  kind en zonder IP-adres: alleen de telling, het pad en het uur. Een ouder zet het uit op
  het ouderscherm. Let op: de hosting (TransIP) houdt zelf, zoals elke webserver,
  toegangslogs met IP-adressen bij; die bewaart de teller niet, maar ze bestaan wel.
- **Contactformulier** op /contact/ (voor ouders, gelinkt onderaan de startpagina):
  `public/teller/bericht.php` mailt naar info@schaakmaatje.nl en bewaart het bericht
  voor het dashboard. Een e-mailadres alleen als de ouder antwoord wil; op de site worden
  berichten na een jaar gewist. De kopie in de mailbox van info@ bewaart Kaj zelf; gooi
  die ook weg als het gesprek klaar is. Tegen misbruik wordt per uur een hash van het
  IP-adres met een dagelijks nieuw zout bijgehouden; het IP-adres zelf niet, en de hash is
  na twee uur weg.

## 8.2 Regelgeving om aan te voldoen
- **AVG/GDPR** + het Nederlandse **Code voor Kinderrechten** en de Britse **Age
  Appropriate Design Code** (leidend, ook buiten VK).
- **COPPA** zodra de app in de VS beschikbaar is (< 13 jaar: ouderlijke toestemming).
- **Apple App Store Kids Category** en **Google Play Families**: verplichte ouderpoort,
  geen gedragsadvertenties, privacyverklaring in kindertaal + volwassen versie.
- **DSA/EAA**: vanaf juni 2025 gelden Europese toegankelijkheidseisen voor
  consumentendiensten — zie hoofdstuk 7.

## 8.3 Auteursrecht en content
- Alle lesteksten, opgaven, posities en illustraties **zelf maken**. Geen materiaal uit
  de Stappenmethode-werkboeken overnemen.
- Naam en merk: de app heet **Schaakpaardje** en refereert aan "de Nederlandse
  stappen-didactiek", niet aan het merk Stappenmethode.
- Puzzels uit de **Lichess-puzzeldatabase (CC0)** mogen vrij gebruikt worden — controleer
  de licentie bij download en vermeld de bron netjes.
- **Stockfish is GPLv3.** Dat betekent: als we de engine meeleveren, moeten we de
  Stockfish-broncode + licentie beschikbaar stellen en mag onze eigen code niet met de
  engine tot één werk versmelten. **Oplossing:** Stockfish draait als losstaande
  WASM-worker (aparte bundel, aparte licentievermelding, downloadlink naar de bron).
  Dit is de gangbare praktijk, maar laat het vóór commerciële release juridisch toetsen.
- Stemlicentie: bij TTS de commerciële voorwaarden vastleggen; bij een stemacteur een
  buy-out voor app + marketing.

## 8.4 Verdienmodel (privacyvriendelijke opties)
1. **Gratis werelden 0–4**, eenmalige aankoop (~€19,99) of abonnement (~€4,99/mnd)
   voor de rest. Eenmalig verkoopt bij ouders beter dan een abonnement.
2. **Gezinslicentie** (tot 4 profielen) en **schoollicentie** per klas (€/leerling/jaar).
3. Nooit: advertenties, in-game valuta, of "koop een hint".
