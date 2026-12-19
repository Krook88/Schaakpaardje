# 81e review — Pip zegt de naam van een nieuw kind (19 december 2026)

Nieuwe fase, gevraagd door Kaj: na "Beginnen" zegt Pip "Hoi Maartje!" uit een vooraf
ingesproken lijst van 1000 voornamen (`src/content/namen.ts`), per stem in pakketjes per
beginletter. Kaj koos deze vorm boven een live koppeling met ElevenLabs, zodat geen naam
het apparaat verlaat. Maartje, Nova en Tygo staan erin.

Gekeken: codebase-reviewer en conversie-reviewer. Niet gekeken: de schaakmeester (geen
schaakinhoud, lessen of stellingen veranderd) en de layout-reviewer (geen scherm of stijl
veranderd, alleen één zin onder het naamveld).

Na de verwerking: `npm run check` groen (840 tests), doorloop 117/117.

**Oordeel: GO** na de verwerking hieronder. Niets blokkerends.

## Codebase

| # | Ernst | Bevinding | Afhandeling |
|---|---|---|---|
| 1 | belangrijk | Stoppen tijdens de naam (of terwijl het pakketje laadt) liet de zin daarna alsnog klinken, op het volgende scherm | Opgelost: `stopSpeaking()` verhoogt nu de beurt; `speak` stopt eerst en neemt dan zijn nummer. Twee tests in `tests/naam.test.ts`. |
| 2 | belangrijk | Ophalen tijdens het typen: de server zag elke beginletter, ook gewiste; de zin onder het naamveld klopte niet meer | Opgelost: pas ophalen als Pip na "Beginnen" echt praat. Doorloopregel controleert dat typen niets ophaalt. Zin onder het naamveld en privacypagina aangepast; besluit staat in CLAUDE.md. |
| 3 | belangrijk | De naam bleef 60 s klaarstaan, ook na een profielwissel; bij een tweede kind met `vanzelf` begon Pip niet opnieuw | Opgelost: 15 s, gewist bij elke profielkeuze, en Pip heeft `key={profiel.id}` zodat hij bij een nieuw profiel opnieuw begint. |
| 4 | klein | iOS: een tweede `new Audio()` na het wachten valt mogelijk buiten de tik | Opgelost: naam en zin gebruiken hetzelfde element (`src` wisselen). Op een echte iPhone nog niet getest: kan hier niet. |
| 5 | klein | `wachtTotUitgesproken` loste op tussen naam en zin | Opgelost: `beginTeSpreken()` één keer per zin. |
| 6 | klein | Mislukt Berend in de workflow, dan gaat de upload van Pips betaalde namen verloren | Opgelost: een mislukte stem geeft een waarschuwing, de stap gaat door en de upload volgt. |
| 7 | klein | Cache in orde; `^[a-z]\.json$` geldt sitebreed | Geen actie: er staat geen ander bestand met zo'n naam. |

## Conversie

| # | Ernst | Bevinding | Afhandeling |
|---|---|---|---|
| 1 | belangrijk | "Er gaat niets over je kind naar internet" sprak de privacypagina tegen | Opgelost: "Alles blijft op dit apparaat. Pip kent veel namen uit zijn hoofd, dus ook je naam gaat nergens heen. Een account is niet nodig." |
| 2 | belangrijk | Een ouder kan schrikken van "Hoi Nova!" | Opgelost met dezelfde zin: die zegt vooraf dat Pip de namen al kent. |
| 3 | belangrijk | Op een trage lijn wacht het welkom op het pakketje | Opgelost: hooguit 2,5 s wachten, daarna het welkom zonder naam. |
| 4 | klein | Ophalen bij geluid uit of na wissen | Opgelost met codebase 2: er wordt alleen opgehaald als Pip een opname gaat spelen. |
| 5 | klein | Privacy-alinea zegt niet wanneer en hoeveel | Opgelost: "Na Beginnen", "tot ongeveer een megabyte". |

Niet aangepast: de omschrijving van /over/ ("niets over je kind online"). Er gaat geen naam
heen en er wordt niets bewaard, alleen een beginletter wordt opgevraagd; dat laat ik aan Kaj.

## Na de review (Kaj, 19 december 2026)

De namenlijst komt nu uit de Nederlandse Voornamenbank van het Meertens Instituut (657 van
de 1000 namen, op populariteit; zie de kop van `src/content/namen.ts`), aangevuld uit de
vorige lijst. De lijst staat in inspreekvolgorde; Maartje, Tygo en Nova gaan voor (`EERST`).
Alleen data en de volgorde in het script; geen nieuwe review nodig. Check groen (840).
