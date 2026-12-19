# 82e review — blunderwaarschuwing noemt het juiste stuk (19 december 2026)

Gemeld door Kaj met een schermafbeelding: in zijn partij (FEN
`1rb2k2/1ppp1pp1/3b4/p2P4/4B1Q1/8/PPP2PPP/R1B2RK1 w - - 0 18`) zei de app bij Dg4-g3 of
Dg4-f4 "kan Bas de Hond je toren pakken". Er stond geen toren op het spel: de loper van d6
slaat de dame en wit slaat terug. Het scherm raadde het stuk uit het netto verlies (9 − 3 = 6,
dus "toren"). Ook Pips zin "Dan staat je stuk te pakken" zei niet welk stuk.

Wat er veranderd is:
- `blunderRisico` (`src/engine/game.ts`) geeft naast het verlies het stuk dat de ander pakt.
- Pip zegt een vaste zin per stuk (`BLUNDER_WAARSCHUWING` in `src/content/voice.ts`):
  "Wacht even! Als je dat doet, kan de ander je dame pakken." (en toren, loper, paard, of
  "een stuk van je"). De inspreek- en controlescripts lezen nu ook zo'n vaste set per soort.
- Het scherm zegt "Als je dat doet, kan Bas de Hond je dame pakken."
- Test met Kaj's stelling (`tests/samen.test.ts`) en een doorloopregel die het in een echte
  partij naspeelt.

Gekeken: de schaakmeester (het gaat om schaakinhoud). Niet gekeken: layout, codebase en
conversie: één zin op een bestaand scherm, en geen nieuwe pagina of laag.

Check groen (842 tests), doorloop 118/118. **Oordeel: GO.**

| # | Ernst | Bevinding | Afhandeling |
|---|---|---|---|
| 1 | klein | Slaat de ander met promotie, dan noemt Pip het geslagen stuk en niet de nieuwe dame | Opgelost: bij een slagzet met promotie de algemene zin "een stuk van je". |
| 2 | klein | Als het bedreigde stuk niet het stuk is dat bewoog, moet het kind het zelf zoeken | Niet nu: een markering op het bord is een nieuw stukje gedrag. Kaj kan het later vragen. |
| 3 | klein | Bij twee even erge lijnen wordt de eerste genoemd | Geen actie: wat genoemd wordt, klopt altijd. |

De nieuwe zinnen zijn nog niet ingesproken: tot de volgende release met inspreken leest het
apparaat ze voor. Samen ongeveer 300 tekens per stem.
