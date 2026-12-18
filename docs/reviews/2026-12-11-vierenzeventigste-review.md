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

Keuzes van Kaj: B11 geen rekenslot, tekst eerlijk maken. B12 tellen met de bestaande
telling Gedeeld, geen nieuwe telling voor de installknop. B9 "mat met dame en met toren",
en "Kan nu:" in plaats van "Geleerd:".

Na afhandeling: `npm run check` groen (788 tests), doorloop 103/103.

### Belangrijk
- **B1** Gedaan. De knop heet "Laat {naam} spelen", het actieve kind krijgt "speelt nu", een
  statusregel meldt de wissel en de focus gaat naar "Wat kan {naam} nu?". Doorloopregel.
  Geen lokale kijkkeuze: alle instellingen hieronder werken op het actieve profiel, en een
  tweede "getoond kind" ernaast zou die stil van een ander kind maken.
- **B2** Gedaan. Diploma en hoefijzer staan onder de sterrenbalk, buiten de uitklap, niet
  breder dan nodig. Doorloopregel controleert nu `isVisible()`.
- **B3** Gedaan. `diploma/wereld-<id>/` van wereld 0–2 zit in de offline-voorraad. De
  offline-doorloop opent het diploma zonder internet.
- **B4** Gedaan. `replace` op de diplomaknop van het feestscherm. Doorloopregel: terug
  vanaf het diploma is niet de les.
- **B5** Gedaan. Bij printen staat het getekende plaatje op de hele A4; lukt tekenen niet,
  dan print de oorkonde zoals eerst. Doorloop: nog steeds één pagina.
- **B6** Gedaan. De knop staat in de rij van "Volgende les" en "Naar de kaart". Geen apart
  oorkonde-pictogram: dat bestaat niet in de iconenset, en het wereldwapen is precies het
  beeld dat groot op het diploma staat.
- **B7** Gedaan. "schaakmaatje.nl" onderaan op het plaatje en de oorkonde.
- **B8** Gedaan. Zonder profiel en zonder voortgang: "Een diploma van Schaakmaatje", één zin
  wat het is, en "Probeer de eerste les". Met voortgang: "Naar de volgende les"
  (`volgendeOpenLes`), de kaart als tweede knop. Doorloopregel.
- **B9** Gedaan. Wereld 14: "mat met dame en met toren".
- **B10** Gedaan. Elk plaatje los in `try`, `toBlob` in `try`, het effect met `catch`. Lukt het
  niet, dan verdwijnt de bewaarknop en zegt het scherm dat printen wel kan. Niet getest in
  Firefox en Safari zelf: geen van beide draait hier.
- **B11** Gedaan volgens Kaj. CLAUDE.md, de privacypagina en het commentaar zeggen nu dat ook
  een kind op Delen kan tikken, en dat het deelmenu altijd om een ontvanger vraagt.
- **B12** Gedaan volgens Kaj. Delen telt `Gedeeld {hoe: gedeeld, waar: diploma}`, bewaren
  `{hoe: bewaard, waar: diploma}`. Geen nieuwe telling of eigenschap; uitleg in
  `TELLING_UITLEG` bijgewerkt; PHP-test stuurt de nieuwe waarde.

### Klein
1. Gedaan: "Kan nu:" op het plaatje en de oorkonde.
2. Gedaan: "schaak geven en uit schaak komen".
3. Gedaan: "lessen af" telt nu vanaf twee sterren; "nu bij" is weg, de wereld staat tussen
   haakjes achter de volgende les.
4. Gedaan: de balk boven het behaalde diploma zegt "Je diploma"; `hyphens: auto` in de Kop.
5. Gedaan: installknop los niet breder dan 360 px, iOS-stappen links uitgelijnd, dubbele
   zin op /over/ weg.
6. Gedaan: lesbolletjes op het vergrendelde diploma.
7. Gedaan: lijn tussen de kinderen.
8. Gedaan: alles 50 px hoger, adres onderaan.
9. Gedaan: emoji in `aria-hidden`.
10. Gedaan: zie B2.
11. Gedaan: pad vastgelegd in `tests/tellen.test.ts` en `tests/teller-php.test.ts`.
12. Gedaan: `document.fonts.load` voor gewicht 700 en 800.
13. Deels. De IIFE is een component `DiplomaLinks` geworden. Een gedeelde `Oorkonde` met
    DiplomaScherm niet: de twee verschillen in voortgangsblok, rand en knoppen, en een
    gedeelde component zou nu vooral uitzonderingen krijgen. Opnieuw bekijken als er een
    derde soort diploma komt.
14. Gedaan: beide commentaren.
15. Gedaan: één zin onder de iOS-stappen.
16. Gedaan: "Zet de naam van je kind op het diploma" voor een gast, naar het formulier.
17. Gedaan voor het kind dat speelt. Bij een ander kind geen link: de les zou dan op het
    profiel van het spelende kind gespeeld worden.
18. Niet gedaan in deze fase: bestond al vóór fase 2 (kaart op 320, schakelaars 44 px).
    Komt in de volgende layoutronde.

Lighthouse vóór de afhandeling: diploma 96 (contrast in de wazige, aria-hidden voorproef,
zoals bij het hoefijzerdiploma). Niet aangepast: het is decoratie die schermlezers overslaan,
en scherp maken haalt het "nog niet"-gevoel weg.
