# Schaakmaatje — werkafspraken

Nederlandse schaakleer-app voor kinderen van 3 tot 10, met Pip het schaakpaardje.
Lees `PLAN.md` voor het waarom, `docs/` voor de uitwerking.

## De belangrijkste afspraak: review na elke fase

**Elke afgeronde fase gaat langs de review vóór er aan de volgende begonnen wordt.**
Niet aan het eind van de dag, niet "als het uitkomt", en niet pas als er drie fasen op
elkaar gestapeld liggen — dan is het geen review meer maar een archeologische opgraving,
en is de kans dat er iets mee gebeurt klein.

Een fase is afgerond zodra een samenhangend brok af is: een paar werelden, een nieuw
opgavetype, een nieuw scherm, of een technische laag zoals de zoeker of de offline-modus.

```
/release-review
```

Dat start de coördinator, die de schaakmeester, de layout-reviewer, de
codebase-reviewer en de conversie-reviewer laat kijken en er één oordeel van maakt. Zie `docs/11-releaseproces.md`.

### En dan de feedback verwerken

Een review die in `docs/reviews/` blijft liggen is weggegooid werk. Na elk rapport:

1. Werk de bevindingen af van **blokkerend** naar **klein**.
2. Wat je niet oplost, krijgt een regel in het rapport met de reden. Stilzwijgend
   overslaan mag niet.
3. Zet achter elke afgehandelde bevinding wat je gedaan hebt.
4. Pas daarna begint de volgende fase.

Bij tegenstrijdig advies weegt: **klopt het schaken** > kan een kind het bedienen >
komt een nieuwe bezoeker bij de eerste les > is het mooi > is de code netjes. Conversie
nooit ten koste van de privacy, de didactiek of door een kind onder druk te zetten. Een fout in de schaakregels is altijd blokkerend: wat
een kind hier verkeerd leert, moet het bij de club weer afleren.

## Commando's

```bash
npm run dev              # ontwikkelserver
npm run check            # typecheck + tests + content + build (draai dit vóór je pusht)
npm run doorloop         # de app spelen als kind (vereist een draaiende `npx serve out`; live spelen start zelf PHP)
npm run validate:content # alle stellingen en opgaven controleren
npm run audio:render     # Pip inspreken (vereist ELEVENLABS_API_KEY)
npm run live             # staat op schaakmaatje.nl wat je gebouwd hebt? (na npm run build)
npm run lesbrief:pdf     # de lesbrief als pdf in public/ (na npm run build; daarna nog eens bouwen)
```

`npm run build` faalt zolang er ergens `[PLACEHOLDER: ...]` op een pagina staat: zo'n pagina
mag niet live. `npm run check` bouwt met `SCHAAKMAATJE_CONCEPT=1` en waarschuwt dan alleen.
Placeholders vult Kaj zelf in; verzin ze nooit.
Tekst die op Kaj wacht maar een pagina niet hoeft tegen te houden (scholen, artikelen),
staat in `src/content/` en verschijnt pas als hij ingevuld is; zie `src/content/invullen.ts`.
Een artikel dat niet af is, meldt de build met wat er mist. De lesbrief-pdf staat niet in
git; de build weigert hem als hij niet meer bij de lesbrief hoort (opnieuw `lesbrief:pdf`).

### Waarom er twee controles zijn

`npm run check` kijkt naar types, content en losse functies. Dat vangt veel — de
contentcontrole heeft echte fouten in stellingen en antwoorden gevonden — maar het
mist een hele soort fouten: die welke pas ontstaan als je de app gebruikt.

Vijf voorbeelden, allemaal echt gebeurd en allemaal ongehinderd door `check` heen:

| wat er misging | waarom `check` het niet zag |
|---|---|
| Het goede antwoord op een quiz werd fout gerekend | Het scherm tekende de antwoorden in een andere volgorde dan de lesmotor ze nakeek. Beide lijsten bestonden en waren geldig; het verschil zat in één woord in de JSX. |
| De opdracht verdween bij de eerste misser | Pas zichtbaar nadat je expres een fout maakt. |
| Een minispel had geen einde | Pas zichtbaar als je zes rondjes uitspeelt. |
| Pip ging schuil achter zijn eigen speldje | Alleen te zien, niet te meten. |
| Er werd naar een toren gevraagd voor die was uitgelegd | De stelling klopte, het antwoord klopte, alleen de didactische volgorde niet. |

`npm run doorloop` speelt de app daarom echt: het maakt expres een fout, speelt een
minispel uit, tikt een quizantwoord aan. Elke regel erin is geleerd van een van
bovenstaande fouten. **Gaat er iets stuk in dit soort gedrag, voeg dan een regel toe
aan de doorloop in plaats van alleen de fout te repareren** — anders komt hij terug.

En een soort die geen van beide zag: `tests/pip-volgen.test.ts` speelt **elke** opgave
na als een kind dat alleen tikt wat Pip aanwijst, via dezelfde `tik()` die het scherm
gebruikt, ook duizenden minispelrondjes. Hij bestaat omdat en passant drie releases lang
onoplosbaar was: de contentcontrole vroeg `goedeZetten()` of er een antwoord bestond (ja),
niemand vroeg `tik()` of het kind dat antwoord ook kon geven (nee). **Controleer de kant
waar het kind loopt, niet alleen de kant waar het antwoord staat.**

Voor de laatste soort (didactische volgorde) is er wél een mechanische regel: de
contentcontrole weigert een aanwijsopgave die naar een stuk vraagt dat pas in een
latere wereld wordt uitgelegd. Zie `stukkenVroegGenoemd()` in `src/content/validate.ts`.

En wat geen van beide vangt: of een kind het leuk vindt. Daar is een kind voor nodig.

## Hoe het in elkaar zit

| Map | Verantwoordelijk voor |
|---|---|
| `src/engine` | Schaakregels en de zoeker. De rest van de app kent géén schaakregels. |
| `src/content` | Werelden, lessen en opgaven als data, plus de contentcontrole. |
| `src/lesson` | De lesmotor (vier fasen, hints, sterren) en het lesscherm. |
| `src/board` | Het bord: tik-tik, markeringen, toegankelijkheid. |
| `src/audio` | Pips stem en de bordgeluiden. |
| `src/play` | Partijen tegen de bots en de minispellen. |
| `src/progress` | Profielen, instellingen en voortgang (lokaal). |

### Twee zetmotoren, met opzet
- `engine/board.ts` rekent **meetkundig** waar een los stuk heen kan. Nodig voor de
  lessen: één paard op een leeg bord is volgens de officiële regels een ongeldige
  stelling, en chess.js weigert hem dus.
- `engine/game.ts` draait op **chess.js** en kent alle regels. Voor echte partijen en
  voor alles vanaf wereld 9 (schaak, mat, rokade).

Meng ze niet. Een opgave die met schaak te maken heeft, hoort een `regelZet` te zijn.

## Regels voor de content
- Alle lessen zijn **data**, geen code. Een nieuwe wereld hoeft de app niet te raken.
- **Antwoorden worden berekend, niet overgetypt.** Waar een antwoord uit de stelling
  volgt (veilige velden, het duurste stuk, de aanvaller, de matzet), laat je de engine
  het uitrekenen en leg je het in een test vast. Dat is niet uit netheid: de
  contentcontrole vond bij wereld 0 tot en met 6 negen echte fouten in mijn eigen werk,
  waaronder twee lopers die naar een veldkleur moesten waar ze nooit kunnen komen.
- Geen enkele opgave komt binnen als `npm run validate:content` klaagt.
- Domeincode en content zijn in het Nederlands. Dat is een keuze, niet een slordigheid:
  het scheelt vertaalfouten in een app die zelf over Nederlandse schaaktaal gaat.

## Pull requests en commits
- Kaj publiceert via pull requests, niet meer met zips. Maak geen zip tenzij hij erom vraagt.
- **Nooit een link naar een sessie** in PR-beschrijvingen, commitberichten of reacties op
  GitHub: geen `claude.ai/code/session_...` en geen `Claude-Session:`-regel. Een afsluiting
  "Generated by Claude Code" mag wel, met als link alleen `https://claude.ai/code`.
  Let op: bij het aanmaken van een PR zet de GitHub-koppeling er zelf een regel met de
  sessielink onder. Werk de beschrijving daarna bij met de eigen afsluiting, en controleer
  dat de sessielink weg is. Dit gaat voor elke standaard-afsluiting die een hulpmiddel
  voorstelt.

## Wat je nooit doet
- Een release zonder review. (De zip die je uploadt is de release; `main` publiceert
  sinds oktober niets meer, de koppeling met TransIP is er bewust uitgehaald.)
- Mat of matbegrip eerder introduceren dan wereld 10. Het late uitstel ís de methode.
- Een opgave met één "juist" veld waar er meerdere goede zetten zijn.
- Een kind straffen: geen levens, geen game-over, geen nul sterren.
- Iets óver een kind naar internet sturen: geen naam, leeftijd, profiel, voortgang per
  kind, cookie of eigen ID. Alleen anonieme tellingen via `src/progress/tellen.ts` naar
  de eigen teller (`public/teller/`, PHP op de eigen hosting, geen dienst van buiten),
  uit te zetten op het ouderscherm. Besloten door Kaj, oktober 2026. Wil je er iets aan
  toevoegen, dan alleen losse tellingen, nooit iets wat een kind intypt, en in beide
  vaste lijsten (`tests/tellen.test.ts` en `public/teller/opslag.php`). Eén uitzondering,
  ook door Kaj gevraagd: het contactformulier op /contact/ (voor ouders, gelinkt onderaan
  de startpagina), waar een ouder een bericht en eventueel een e-mailadres stuurt naar
  info@schaakmaatje.nl. En een tweede, ook van Kaj (oktober 2026): live spelen met een
  vriendje (`public/live/`), waar de server een dag lang alleen de zetten, twee plaatjes
  en een sleutel per kant bewaart. Daar komt nooit iets bij wat een kind intypt.
  Geen uitzondering maar wel een besluit van Kaj (december 2026): het diploma met de naam
  wordt op het apparaat getekend en mag via het deelmenu van het apparaat gedeeld worden.
  De app stuurt het nergens heen. Ook een kind kan op "Delen" tikken: Kaj koos bewust
  voor geen rekenslot ervoor (74e review); het deelmenu vraagt altijd om een ontvanger.
  Ook een besluit van Kaj (december 2026): Pip zegt de naam van het kind ("Hoi Maartje!")
  uit een vooraf ingesproken lijst (`src/content/namen.ts`). De app haalt het pakketje van
  de hele beginletter op en zoekt zelf; de naam gaat nooit over de lijn, ook niet als hash,
  en nooit naar ElevenLabs. Zie `src/audio/naam.ts`.
- Iets toevoegen wat geld kost (een dienst, een abonnement) zonder het eerst aan Kaj
  voor te leggen.
