# 87e review — Pip legt de knoppen uit (24 december 2026)

Aanleiding (Kaj): het scherm zelf werd niet uitgelegd. Na "Hoi! Ik ben Pip" moest een kind
dat niet leest zelf raden dat het op Verder moest drukken.

Pip wijst een knop nu aan op het moment dat een kind hem voor het eerst nodig heeft
(`src/lesson/wegwijzer.ts`), met een ring om de knop. Geen rondleiding vooraf, en geen kleur
in de zin: die verschilt per thema. Het stopt zodra er een les met twee sterren is.

Gekeken: de codebase-reviewer en de layout-reviewer. Niet gekeken: de schaakmeester en de
conversie-reviewer (geen schaakinhoud, en de weg naar de eerste les is gelijk gebleven).
**Oordeel: GO na verwerking.**

| # | Ernst | Bevinding | Afhandeling |
|---|---|---|---|
| C1 | belangrijk | De knopzin verving de les-zin, ook met de stem uit | Opgelost: de luidspreker zegt de les-zin; zonder stem alleen de ring. |
| C2 | belangrijk | Wie op de luidspreker drukte, hoorde "druk op de luidspreker" | Opgelost: dan klinkt de opdracht. Regel in de doorloop. |
| C3 | belangrijk | Na terugkijken tijdens een tip bleef de opdracht weg | Opgelost, regel in de doorloop. |
| C4 | belangrijk | De aanwijzing kon door Pip heen praten | Opgelost. |
| C5 | klein | Lange zin afgekapt; één ster telde als "kent de knoppen"; weggelegde tablet | Opgelost. |
| B1 | belangrijk | Het lampje stond op telefoons onder de rand | Opgelost: het schuift in beeld. Regel in de doorloop. |
| B2 | belangrijk | "Verder" stond op een staande tablet onder de rand | Opgelost, idem. |
| B3 | belangrijk | Het bord versprong als de zin wisselde | Opgelost vanaf 375 px. Op 320 px schuift het nog 20 px bij de luidsprekerzin: nog meer vaste ruimte zou daar het bord uit beeld duwen. |
| K1-K3, K5 | klein | Ring te zwak, te breed en over de tekst; schaduw viel weg | Opgelost. |
| K4 | klein | De les-zin komt niet terug in de ballon | Deels: de luidspreker zegt hem wel. Terugzetten zou de uitleg van de knop weer weghalen. |

Nieuw in te spreken: 7 zinnen per stem.
