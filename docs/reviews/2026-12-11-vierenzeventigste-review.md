# Vierenzeventigste review: fase 2, delen en terugkeer

Datum: 11 december 2026. Commit d862f41 op `claude/wonderful-tesla-sdfnex`.
Reviewers: schaakmeester, layout-reviewer, codebase-reviewer, conversie-reviewer.

## Oordeel: GO MITS

Niets blokkerends. Geen schaakfout, geen mat vóór wereld 10, niets over een kind naar
internet. Wel twee gedragsfouten die een kind of ouder raken (B1, B2) en een offline-gat
(B3). Die eerst.

Gedraaid: `npm run check` groen (787 tests), doorloop 100/100, Lighthouse a11y 100 op
/over/ en /ouders/, 96 op het diploma (contrast in de wazige, aria-hidden voorproef; het
hoefijzerdiploma had dit al met 91). SEO 66 op diploma en ouders komt van de bewuste noindex.

## Belangrijk

| # | Bevinding | Bron | Voorstel |
|---|---|---|---|
| B1 | "Bekijk Broertje" op het ouderscherm zet `actiefId`: daarna speelt Broertje, en Femkes sterren komen bij hem terecht. | layout, codebase | Lokale keuze op het ouderscherm, `actiefId` met rust laten. Doorloopregel. |
| B2 | De diplomaknop op de kaart zit in een dichtgeklapte wereld en is onzichtbaar. De doorloop telde alleen de DOM. | layout | Buiten de uitklap zetten; doorloopregel met `isVisible()`. |
| B3 | Diploma van wereld 0–2 werkt niet offline, terwijl die lessen dat wel doen. | codebase | Diplomapaden in de offline-voorraad; doorloopregel offline. |
| B4 | Terug met de browser vanaf het diploma start de net afgemaakte les opnieuw. | layout | Diploma vanaf het feestscherm openen met `router.replace`. |
| B5 | Print op A4 houdt schermmaten: klein blokje midden op het vel. | layout | Print toont het getekende plaatje op volle pagina. |
| B6 | Diplomaknop op het feestscherm staat onder de vouw. | layout | Direct onder "Naar de kaart". |
| B7 | Op plaatje en print staat geen adres; een doorgestuurde foto leidt nergens heen. | conversie | "schaakmaatje.nl" klein onderaan. |
| B8 | Diplomalink zonder profiel: "Nog even doorzetten" en een omweg via de kaart. | conversie | Hoofdknop naar de volgende open les; één zin wat Schaakmaatje is. |
| B9 | "Geleerd: het eindspel" belooft meer dan wereld 14 leert. | schaakmeester | "Geleerd: mat met dame en met toren" of iets dergelijks. Tekst: Kaj. |
| B10 | Mislukte tekening laat "Bewaar als afbeelding" zonder uitleg dicht (Firefox/Safari-risico, niet aangetoond). | codebase | `catch` per plaatje en op het geheel. |
| B11 | Delen en bewaren staan op een scherm dat het kind zelf bereikt. CLAUDE.md zegt "dat doet de ouder". | codebase | **Keuze Kaj**: achter het rekenslot, of tekst eerlijk maken. |
| B12 | Delen, bewaren en installknop worden niet geteld. | conversie | `Gedeeld {waar: 'diploma'}` hergebruiken; eventueel een nieuwe telling. **Keuze Kaj.** |

## Klein

1. "Geleerd: de toren" leest kaal; apart diplomazinnetje of "Kan nu:". (schaakmeester)
2. "schaak en uit schaak" → "schaak geven en uit schaak komen". (schaakmeester)
3. "nu bij" klopt niet als een ouder vooruit sprong; "lessen gedaan" telt ook 1 ster. (schaakmeester, codebase)
4. Titel breekt midden in "Schaakmeer" op 320. (layout)
5. Installknop op /over/ breder dan de hoofdknop; iOS-stappen gecentreerd; dubbele zin. (layout, conversie)
6. Vergrendeld diploma: voortgang alleen in tekst, bolletjes bestaan al in de CSS. (layout)
7. Ouderoverzicht: geen scheiding per kind. (layout)
8. PNG onderaan krap tegen de rand. (layout)
9. Emoji in de printknop wordt voorgelezen. (layout)
10. Diplomaknop op de kaart 864 px breed op 1280. (layout)
11. Teller-test pint `/diploma/wereld-x/` niet vast. (codebase)
12. Canvas wacht niet op lettergewicht 800. (codebase)
13. IIFE en dubbele `overzichtVan` op het ouderscherm; herhaling met DiplomaScherm. (codebase)
14. Verouderd commentaar in Beginscherm; Chrome-iOS desktopmodus krijgt Safari-uitleg. (codebase)
15. iOS: opslag van de beginscherm-app staat los van Safari; zeg dat in de uitleg. (conversie)
16. Gast krijgt diploma op "een dappere schaker"; link om een naam te kiezen. (conversie)
17. "Volgende les" op het ouderscherm als link. (conversie)
18. Al bestaand: kaart 320 kapt "Begin hier" af; schakelaars ouderscherm 44 px. (layout)

## Afhandeling

Volgt na akkoord van Kaj.
