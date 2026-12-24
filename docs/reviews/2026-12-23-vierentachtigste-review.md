# 84e review — Getekende schaakstukken in de stijl van Pip (23 december 2026)

Gevraagd door Kaj: de schaakstukken beter laten passen bij de website. De stukken waren
tekens uit een lettertype; nu zijn het eigen tekeningen (`src/board/pieces.ts`,
`src/board/Stuk.tsx`) met de bruine lijn, het crème randje en de platte kleuren van Pip.
De vormen blijven gewoon Staunton, zodat een kind ze bij de club herkent.

Gekeken: de layout-reviewer en de codebase-reviewer. Niet gekeken: de schaakmeester
(geen regel, stelling of tekst veranderd) en de conversie-reviewer (geen pagina of knop
veranderd). **Oordeel: GO na verwerking.**

Doorloop 120/120, 846 van de 846 tests groen.
`tests/teller-php.test.ts` ("het dashboard vraagt een wachtwoord") faalde ook zonder deze
wijziging: hij leunde op de datum van vandaag. Opgelost in dezelfde PR; het dashboard zelf
klopte.

| # | Ernst | Bevinding | Afhandeling |
|---|---|---|---|
| 1 | belangrijk | De slagring versmolt met een zwart stuk | Opgelost: ring langs de rand van het veld, stuk erin kleiner (72%). |
| 2 | belangrijk | De eigen pion was in titels en quizantwoorden zwart | Opgelost: wit in de minispellen, Thuis en de quizzen van w6, w12 en w14. Zwart blijft waar het de pion van de ander of een losse pion is (w3, w7, w13). |
| 3 | klein | Zwarte stukken vielen weg op donkere vlakken in de stal en bij koppen | Opgelost: daar nu witte stukken. |
| 4 | klein | 15 geslagen stukken staken op 320 px 8 px uit | Opgelost: onder 360 px iets kleiner. De overlap blijft; anders passen ze niet op één regel. |
| 5 | klein | Doorloop gaf een exception in plaats van een melding als de promotie mislukt | Opgelost. |
| 6 | klein | Deelplaatjes van de schaakregels toonden de oude stukken | Opgelost: opnieuw gemaakt, alleen `regel-*`. |
| 7 | klein | Dode CSS, fonts-tak in `sw.js`, docs over een dierenthema | Opgelost. |
| 8 | klein | Niets bewaakte dat er geen schaakteken als letter op het scherm komt | Opgelost: nieuwe regel in de doorloop. |
