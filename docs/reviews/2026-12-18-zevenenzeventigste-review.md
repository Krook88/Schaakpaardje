# 77e review: artikelen en scholenteksten ingevuld (18 december 2026)

Op verzoek van Kaj zijn de drie artikelen en de teksten voor /scholen/ en de lesbrief
opgesteld (commit 50d4779). Privacy, over de maker en ervaringen blijven op Kaj wachten.
De ervaring van een school blijft leeg: een letterlijk citaat met toestemming kan niet
verzonnen worden, en zonder citaat verschijnt het blok niet.

Gekeken door de schaakmeester, de layout-reviewer en de conversie-reviewer. De
codebase-reviewer is niet ingezet: de commit was alleen tekst. De kleine codewijzigingen
uit de afhandeling (vette aanloop, `verder`-links) zijn gedekt door `npm run check` en de
doorloop, met een nieuwe test voor beide.

**Oordeel: GO.** Niets blokkerends. Geen fout in de schaakregels; mat pas bij 8 jaar,
net als wereld 10.

## Schaakmeester

| # | Ernst | Bevinding | Afhandeling |
|---|---|---|---|
| 1 | belangrijk | Hongerig paardje aan het bord had een andere regel dan in de app | Regel gelijkgetrokken: elke sprong moet raak zijn |
| 2 | belangrijk | Pionnenspel: niet gezegd wat er gebeurt als je vastzit | Toegevoegd: niet meer kunnen zetten of geen pionnen meer is verloren; en passant mag eerst weg |
| 3 | belangrijk | Dame tegen pionnen niet speelbaar beschreven | Beginplek, wie begint, pionnen mogen de dame slaan, wie wint, en "begin met vier pionnen" |
| 4 | klein | "pakken" in plaats van "slaan" | Overal "slaan"; "opeten" alleen als beeld bij het paardje |
| 5 | klein | Toren "tot er iets in de weg staat" botst met torenjacht | "Is dat een stuk van de ander, dan mag hij het slaan" |
| 6 | klein | "jij een zet, je kind een zet" past niet bij spelletjes zonder tegenstander | "eerst lost je kind het op, daarna jij" |
| 7 | klein | "een paar stukken" klopt niet bij het pionnenspel | "met maar één of twee soorten stukken" |
| 8 | klein | Schaakbond niet bij naam | KNSB genoemd |

## Layout

| # | Ernst | Bevinding | Afhandeling |
|---|---|---|---|
| 1 | belangrijk | Lesbrief werd 3 A4 met een bijna leeg derde blad | Printtabel krapper (10pt, padding 3px); doorloop eist nu twee A4 (gemeten: 2) |
| 2 | belangrijk | Lesduur en kerndoelen onder de digibordkop | Kerndoelen onder "Wat leren de kinderen?", lesduur onder een eigen kop "Hoe lang duurt een schaakmoment?" |
| 3 | belangrijk | Lijstachtige alinea's lezen als losse brokstukken | Alinea mag beginnen met `**vette aanloop**`; "Wat je beter niet doet" herschreven tot echte waarschuwingen; test op vergeten `**` |
| 4 | klein | Spelletjeslijst niet te scannen | Namen vet, zelfde oplossing |
| 5 | klein | Namen verschillen tussen artikel en app | "Vind het veld" en de regel van het paardje gelijk aan de app |
| 6 | klein | Verwijzingen in de tekst zijn geen link | Nieuw veld `verder`: kleuterartikel en /schaakclub/ onder het leeftijdsartikel, /scholen/lesbrief/ onder groep 3; getest dat ze bestaan |
| 7 | klein | Pionnen-emoji bijna onzichtbaar in donker | Niet opgelost: het emoji is dat van de app zelf en staat ook op de spelkaarten in de app. Een ander teken kiezen hoort bij een ronde over de spelkaarten, niet bij deze teksten |
| 8 | klein | /scholen/ toont in concept de placeholder voor een ervaring | Bewust; in de gewone build verborgen via `tonen()` |

## Conversie

| # | Ernst | Bevinding | Afhandeling |
|---|---|---|---|
| 1 | belangrijk | Lesbrief-pdf moet opnieuw voor de release | Staat op de lijst voor de upload: `npm run build`, `npm run lesbrief:pdf`, opnieuw bouwen. De build weigert een oude pdf al |
| 2 | klein | "Zoek het veld" is in de app het notatiespel | "Vind het veld" |
| 3 | klein | Geen link naar /schaakclub/ | Via `verder` |
| 4 | klein | Geen link naar de lesbrief vanuit de klastekst | Via `verder` |
| 5 | klein | /artikelen/ zonder knop naar de app boven de vouw | Knop "Of probeer meteen de eerste les" onder de kop |
| 6 | info | Kerndoelen-zin staat niet in de lesbrief | Zo gelaten; de lesbrief gaat over het lesgeven |

## Gecontroleerd

- `npm run check`: groen, 810 tests.
- Doorloop op de conceptbuild: 112 van de 112 in orde, lesbrief op twee A4.
- In de gebouwde HTML: vette aanloop als `<strong>`, geen losse `**`.

Niet gecontroleerd: echt printen, VoiceOver, de echte hosting.

## Live zonder de privacygegevens (18 december 2026)

Kaj besloot de site live te zetten voordat de vier privacygegevens ingevuld zijn
(verantwoordelijke, aanbieder van de mailbox, bewaartermijn van mail, serverlogs van
TransIP). Die staan nu in `src/content/privacy.ts` en verschijnen, net als bij scholen,
pas als ze ingevuld zijn. Op /privacy/ staat tot dan geen naam van de verantwoordelijke;
de AVG vraagt die wel, dus dit is tijdelijk.

Ook gevonden bij het publiceren: de publicatie-workflow uploadde de conceptbuild van
`npm run check`. Hij bouwt nu daarna de gewone site, die elke placeholder weigert.

Gecontroleerd: `npm run check` groen (810 tests), `npm run build` slaagt zonder
placeholders, doorloop op de gewone build 112 van de 112.
