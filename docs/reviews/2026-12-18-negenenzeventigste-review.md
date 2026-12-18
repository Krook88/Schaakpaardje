# 79e review: het kind kiest zelf de stem, in de stal (18 december 2026)

Op verzoek van Kaj: de stemkeuze (vrouw / man, sinds de 78e review) ook voor kinderen,
in de stal, zonder lezen te bedienen. Commit c1e908b, afgehandeld in de commit erna.

Gekeken door de layout-reviewer en de codebase-reviewer. De schaakmeester en de
conversie-reviewer zijn niet ingezet: er is geen schaakinhoud veranderd (één nieuwe zin,
"Hoi! Zo praat ik nu."), en de weg naar de eerste les is niet geraakt (de kiezer staat
alleen in de stal, en alleen met een profiel).

**Oordeel: GO.** Niets blokkerends. Na afhandeling: `npm run check` groen (825 tests),
doorloop 116/116.

## Codebase

| # | Ernst | Bevinding | Afhandeling |
|---|---|---|---|
| B1 | belangrijk | Het voorbeeld kan in de vrouwenstem klinken als die zin bij Berend nog ontbreekt | De keuze verschijnt pas als het voorbeeld in elke stem bestaat (`heeftOpname`). De doorloop controleert dat het voorbeeld uit `/audio/berend/` komt. Publiceren spreekt beide stemmen in (zie de PR) |
| K1 | klein | Zonder actief profiel loopt de stem uit de pas met wat er bewaard is | Zonder profiel geen kiezer, en `kies` doet dan niets |
| K2 | klein | Dezelfde handeling op twee plekken; het ouderscherm had een ander voorbeeld | Eén hook `useStemKeuze()` (`src/progress/stemKeuze.ts`) voor de stal en het ouderscherm |
| K3 | klein | "Geen kiezer" slaagde ook als de stal niet laadde | De doorloop controleert eerst dat "De stal van Noor" in beeld is |
| K4 | klein | De doorloop controleerde niet in welke stem het voorbeeld klinkt | Het nep-manifest bevat het voorbeeld; de doorloop legt vast welke mp3 er gevraagd wordt |

## Layout

| # | Ernst | Bevinding | Afhandeling |
|---|---|---|---|
| 1 | belangrijk | De knoppen verschillen alleen in kleur | Elke stem een eigen Pip: sterretjes (juicht) en een hartje (moedigt). Meer verzadiging in donker |
| 2 | belangrijk | De kaart verschijnt na het laden en duwt de stal omlaag | De kiezer staat nu onderaan de stal; er schuift niets meer |
| 3 | klein | De kiezer stond tussen Pips opdracht en de verzameling | Onderaan, zie 2 |
| 4 | klein | "vrouw"/"man" erg klein | 0,95 rem |
| 5 | klein | Pip zegt het voorbeeld, maar de ballon bovenaan blijft de stalzin tonen | Bewust zo gelaten: de kiezer staat nu onderaan, ver van de ballon, en het voorbeeld hoort bij de knop die je net aanraakte. De ballon laten meeveranderen zou betekenen dat de Pip bovenaan het voorbeeld nog eens zelf uitspreekt |
| 6 | klein | Op de chromebook erg brede knoppen | `max-width: 480px` op de groep |
| 7 | klein | De focusring lijkt op de markering van de gekozen knop | Gestippelde ring in de tekstkleur, verder van de knop |
| 8 | klein | Schermlezer: kop dubbel aangekondigd, "Tik om te horen" klopt niet voor het toetsenbord, eigenlijk een keuze uit twee | `aria-labelledby` van de section af; label is nu alleen "Pip met een vrouwenstem / mannenstem"; `role="radiogroup"` met `role="radio"` en `aria-checked` |
