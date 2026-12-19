# 83e review — Pip begroet bij naam bij terugkomst (19 december 2026)

Gevraagd door Kaj: Pip zegt niet alleen na een nieuw profiel "Hoi Maartje!", maar ook bij
terugkomst, één keer per bezoek, voor zijn welkom op het beginscherm. `speak(tekst,
opVerzoek, naam)` houdt in het geheugen bij wie dit bezoek al begroet is; de Pip van het
beginscherm geeft de naam van het profiel mee. Er wordt niets nieuws ingesproken.

Gekeken: de codebase-reviewer. Niet gekeken: de schaakmeester (geen schaakinhoud), de
layout-reviewer (niets aan het scherm veranderd) en de conversie-reviewer (geen nieuwe
pagina; de privacytekst is bijgewerkt).

Check groen (845 tests), doorloop 119/119 (nieuwe regel: de naam klinkt op de eerste tik
en daarna niet nog eens). **Oordeel: GO.**

| # | Ernst | Bevinding | Afhandeling |
|---|---|---|---|
| 1 | belangrijk | Weigerde de browser de opname eerst, dan klonk na de tik alleen het welkom, zonder naam | Opgelost: de naam wacht mee met de zin op de eerste tik (`geblokkeerdeNaam`). Test in `tests/naam.test.ts`. |
| 2 | klein | Een pakketje dat niet binnen 2,5 s binnenkwam, telde als begroet | Opgelost: alleen een naam die niet is ingesproken telt als begroet; bij te laat probeert de volgende zin het opnieuw. |
| 3 | klein | Commentaar zei "op de eerste tik", maar wie direct een les opent hoort de naam pas bij terugkomst | Opgelost: commentaar zegt nu "de eerste keer dat Pip hier het welkom zegt". Zo is het bedoeld: één keer per bezoek. |

Privacy: ongewijzigd. Alleen het pakketje van de beginletter; de privacypagina zegt nu
"Na Beginnen, en één keer per bezoek op het beginscherm".
