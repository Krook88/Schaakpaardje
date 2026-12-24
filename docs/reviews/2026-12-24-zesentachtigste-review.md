# 86e review — Past wat Pip zegt bij het moment? (24 december 2026)

Aanleiding (Kaj): bij de start van een partij stond "Kijk goed wat je tegenstander doet",
terwijl het kind zelf moet beginnen. Daarna zijn alle zinnen van Pip nagelopen.

Gekeken: de codebase-reviewer (de wijziging) en de schaakmeester (alle lesteksten naast hun
stelling). Niet gekeken: de layout- en conversie-reviewer; er is geen indeling veranderd.
**Oordeel: GO na verwerking.**

## Zelf gevonden en opgelost

- De startzin; "Jouw beurt!" en "Pas op, schaak!" die bleven staan terwijl de ander dacht.
- "Dat was de laatste" en "Je hebt ze allemaal" na één goed antwoord.
- "Hm, die kan niet" bij een quiz of bij een zet die wel mag.
- "Zijn pion ... wint hij" bij Mila en Kiki.
- Na een tipje kwam de opdracht niet terug; op afstand en live bleven oude zinnen staan.
- Terugnemen terwijl de tegenstander dacht, of na eigen mat, liet zwart aan zet: bord vast.

## Codebase-reviewer

| # | Ernst | Bevinding | Afhandeling |
|---|---|---|---|
| 1 | blokkerend | Na een tik op de luidspreker hield de ballon een oude zin vast | Opgelost in `Pip.tsx`, regel in de doorloop. |
| 2 | belangrijk | Lange tips en de begroeting werden na 3 s afgekapt | Opgelost in `gebruikTip.ts`. |
| 3 | belangrijk | Opfrissen: oude vraag over het eindscherm, einde kon dubbel tellen | Opgelost. |
| 4 | belangrijk | Promotie na "Toch doen" liet de waarschuwing staan | Opgelost. |
| 5 | belangrijk | "Nog een keer" met een open waarschuwing zette het bord op slot | Opgelost. |
| 6 | belangrijk | Live: "Je vriendje heeft gezet" zonder zet | Opgelost. |
| 7 | klein | Na een deelantwoord kwam de opdracht niet terug | Opgelost. |
| 8 | klein | `hadMeerdere` telde zetten in plaats van stukken | Opgelost, met test. |
| 9 | klein | Live: "denkt na" terwijl het vriendje weg is | Opgelost. |
| 10 | klein | Terugnemen na de uitslag noemde schaak niet | Opgelost. |

## Schaakmeester

| # | Ernst | Bevinding | Afhandeling |
|---|---|---|---|
| A1 | blokkerend | Hongerig paardje gaf altijd dezelfde stelling met één pion | Opgelost: 2 tot 6 pionnen, met test. |
| A2 | blokkerend | De partij tegen Rens was na Txa8 meteen mat | Opgelost: een pion voor elke toren, met test. |
| B1-B7 | belangrijk | Zeven onduidelijke of onjuiste zinnen in rokade, aanval en mat | Alle zeven aangepast. |
| B8 | klein | Kiki pakt niet alleen wat gratis is | Aangepast. |
| C1 | belangrijk | "Breng deze pion": niet te zien welke | De pion licht op. |
| C2 | belangrijk | "Zie je de ster?" zonder ster | De ster staat er. |
| C3, C4 | klein | Diagonaal zonder aanwijzing; c5 ontbrak bij de koning | Opgelost. |

Nieuw in te spreken: 15 zinnen, 654 tekens per stem.
