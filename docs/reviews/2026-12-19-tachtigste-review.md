# 80e review — stemkeuze op het tellerdashboard (19 december 2026)

Kleine fase: de anonieme telling `Stem` krijgt `stemkeuze` (vrouw/man), zodat het dashboard
laat zien welke stem aan staat. Gevraagd door Kaj. Alleen de codebase-reviewer gekeken:
geen scherm voor kinderen, geen schaakinhoud, geen pagina voor bezoekers.

`npm run check` groen (826 tests), doorloop 116/116.

**Oordeel: GO.** Privacy in orde: één losse instelling met twee vaste waarden, in beide vaste
lijsten, en de uitleg op de privacypagina is bijgewerkt.

| # | Ernst | Bevinding | Afhandeling |
|---|---|---|---|
| 1 | klein | `berend ? man : vrouw` zet een toekomstige stem stil op vrouw | Opgelost: `Record<Stem, 'vrouw' \| 'man'>` in `Tellingen.tsx`; de typecheck klaagt bij een nieuwe stem. |
| 2 | klein | De telling is de ingestelde stem, niet wat er klonk (ontbrekende zin bij Berend → Pip) | Opgelost: commentaar in `dashboard.php`; de kop zegt al "stond aan". |
| 3 | klein | `OUDE_STEM_TOT` (2027-01-31) is een tweede overgangsregel naast `OUDE_LES_TOT` | Niet nu: de regel moet blijven tot de datum. Na 31 januari 2027 opruimen, samen met de `OUDE_LES_TOT`-regel; de test gaat dan vanzelf 400 verwachten. |
