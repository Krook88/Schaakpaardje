# 88e review — waar wordt op gespeeld? (31 december 2026)

Kleine fase: de anonieme telling `Toestel` (telefoon, tablet of computer, het systeem, app of
browser), met een sectie "Waar spelen ze op?" op het dashboard. Gevraagd door Kaj. Alleen de
codebase-reviewer gekeken: geen scherm voor kinderen en geen schaakinhoud. Op /privacy/ is
alleen de beschrijving van de tellingen bijgewerkt.

**Oordeel: go**, na het oplossen van bevinding 1.

| # | Ernst | Bevinding | Afhandeling |
|---|---|---|---|
| 1 | belangrijk | De telling ging met scherm mee en stond in het dagbestand vlak onder `Les af`: het toestel was zo naast een les te leggen, tegen de belofte op /privacy/ in | Opgelost: geen scherm meer mee, en de teller bewaart alleen dagtotalen (`toestel-<dag>.json`), ook 400 dagen. Vastgelegd in `toestel.test.ts` en `teller-php.test.ts` |
| 2 | klein | /privacy/ noemde niet dat het scherm bij elke telling meegaat (bestond al) | Opgelost |
| 3 | klein | Af % is de eerste weken wat te hoog: een les van vóór deze versie telt wel bij af, niet bij gespeeld | Uitgelegd op het dashboard |
| 4 | klein | "Telt sinds" was een vaste datum en klopte niet bij een latere uitrol | Opgelost: de dag van het eerste totaal |
| 5 | klein | Een telefoon met "computerversie van site" telt als tablet | Bewust zo: zeldzaam, en niet te onderscheiden zonder schermmaat |
| 6 | klein | De teller nam een getal aan bij een eigenschap met vaste keuzes (bestond al, gevonden door de nieuwe test) | Opgelost |

**Voor Kaj:** de zin op /privacy/ dat twee tellingen niet aan elkaar te koppelen zijn, is voor
de andere tellingen ruim gesteld. `Les begonnen` en `pageview` van één bezoek staan op een
rustig uur onder elkaar. Een kind is er niet uit te halen. Op verzoek van Kaj is
de zin afgezwakt.
