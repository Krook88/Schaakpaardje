# 85e review — Zinnen zonder opname in partij en stal (24 december 2026)

Gemeld door Kaj: tijdens een partijtje klonk een zin in de robotstem. Nagelopen: alle 723
vaste zinnen staan live voor Pip en Berend (Eleven v4, 1446 bestanden aanwezig en even
groot als in het manifest). Maar zinnen die een scherm zelf maakte, kende het
inspreekscript niet:

- de begroeting van alle zeven bots ("Je speelt tegen ...");
- alles wat Pip in de stal zegt (48 zinnen);
- het einde van het pionnenspel door promotie (2 zinnen, gevonden in de review).

Ze staan nu in de content (`src/content/botzinnen.ts`, `stal.ts`, `voice.ts`) en dus in de
inspreeklijst. Alleen het minispel `schrijf-de-zet` houdt de apparaatstem, met opzet: te
veel combinaties van veldnamen.

Gekeken: de codebase-reviewer. Niet gekeken: de schaakmeester, layout- en
conversie-reviewer (geen tekst, scherm of schaakinhoud veranderd).
**Oordeel: GO na verwerking.**

| # | Ernst | Bevinding | Afhandeling |
|---|---|---|---|
| 1 | belangrijk | Twee zinnen aan het eind van het pionnenspel hadden ook geen opname | Opgelost: constanten in `voice.ts`. |
| 2 | belangrijk | `audio:dekking` miste zinnen via `eindig` en `zegTip` en zinnen die op een variabele eindigen | Opgelost, en een samengestelde zin is nu een fout in plaats van een melding. Nagespeeld met de oude schermen: hij wijst de bots en de stal aan. |
| 3 | belangrijk | 57 nieuwe zinnen zijn 3.064 tekens; het standaardbudget van 3.000 laat er een liggen | Niet aangepast: het budget is een kostenrem. Publiceer eenmalig met `budget` 3500. |
| 4 | klein | `budget_berend` staat standaard op 0 | Idem: eenmalig 3500, anders klinken deze zinnen bij Berend in Pips stem. |
| 5 | klein | Achterhaald commentaar in `audio-dekking.ts` | Opgelost. |
