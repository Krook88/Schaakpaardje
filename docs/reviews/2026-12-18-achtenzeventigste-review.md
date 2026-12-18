# 78e review: tweede stem (Berend) en Pip naar Eleven v4 (18 december 2026)

Op verzoek van Kaj: een mannenstem naast Pip, zodat kinderen kunnen kiezen, en beide
stemmen op Eleven v4. Commits d83b925, c47e37b, 962a349 en 21e4476 (`776f918..21e4476`).
Een proefrun van zes zinnen per stem met v4 is gelukt (Site bouwen, run 50318519775).

Gekeken door de schaakmeester, de layout-reviewer, de codebase-reviewer en de
conversie-reviewer. De releasecoördinator kon in deze sessie geen subagents starten; de
hoofdsessie heeft de vier reviewers daarom zelf gestart en dit rapport gebundeld.

**Oordeel: NO-GO tot B1 is opgelost.** Na afhandeling: B1 opgelost, doorloop 114/114, `npm run check` groen (825 tests) → **GO**. De doorloop staat rood. Geen fout in de
schaakregels zelf, wel vijf zinnen die een kind verkeerd kan begrijpen. Die horen
aangepast vóór het volledig inspreken, want daarna kost elke wijziging opnieuw credits.

Niet opgenomen in de oorspronkelijke opdracht maar wel in de commits: `publiceren.yml`
(Berend inspreken met een eigen budget) en de 404-tak in `scripts/tts-render.ts`. Beide
zijn meegereviewd.

## Codebase

| # | Ernst | Bevinding | Afhandeling |
|---|---|---|---|
| B1 | blokkerend | Doorloop rood: 404 op `/audio/berend/manifest.json` valt niet onder `VERWACHTE_404` | Regex dekt nu `audio/<stem>/manifest.json`. Nieuwe doorloopregels: zonder Berend geen keuze; met Berend blijft "man" staan na een tik op de tekst en na "Standaard voor …". Doorloop 114/114 |
| I1 | belangrijk | `.gitignore` negeert `public/audio/berend/` niet | `public/audio/**/*.mp3` en `public/audio/**/manifest.json`; nagekeken met `git check-ignore` |
| I2 | belangrijk | Een tijdelijke 404 voor Berend kan het online manifest uitdunnen | Bij een 404 eerst een HEAD op de eerste proefzin van die stem; staat die online, dan stopt het script (`magLeegBeginnen`) |
| I3 | belangrijk | Opnieuw inspreken van Pip verdringt zinnen die nog helemaal geen opname hebben; melding "worden overgeslagen" klopt niet meer | `plan()` zet zinnen zonder opname vóór zinnen met een ander model; beide aantallen apart gemeld; misleidende melding weg |
| I4 | belangrijk | Geen test voor de beslislogica van het renderscript | Logica naar `scripts/tts-plan.ts`; `tests/tts-plan.test.ts` dekt de vier genoemde gevallen (10 tests) |
| K1 | klein | Manifesten na elkaar geladen; een mislukte fetch blijft de hele sessie `null` | Tegelijk geladen; een netwerkfout wordt niet onthouden (een 404 wel) |
| K2 | klein | `live-check` ziet Berend en de nieuwe bestandsnamen niet | Telt Berend apart (404 is geen fout) en doet een steekproef van vijf bestanden per manifest |
| K3 | klein | `hosting-klaar` behandelt manifestmappen niet apart | Elke stemmap apart, diepste eerst; een lege `audio/` laat `audio/berend/` staan |
| K4 | klein | Type `Stem` dubbel; onbekende opgeslagen stem niet teruggezet | Store gebruikt `Stem` uit voice.ts; `instellingenVan` zet een onbekende stem terug op `pip` |
| K5 | klein | "Webmap eerst leeg" geldt nu ook voor `audio/berend/` | Waarschuwing toegevoegd aan de samenvatting van Site bouwen |

## Schaakmeester

| # | Ernst | Bevinding | Afhandeling |
|---|---|---|---|
| 1 | belangrijk | w10-mat:75, :217 noemen velden (f7, g7…) vóór wereld 12 | Herschreven zonder veldnamen, zoals voorgesteld |
| 2 | belangrijk | w11-rokade:44, 71, 123, 149 idem (e1, g1, c1, f1) | Herschreven zonder veldnamen, zoals voorgesteld |
| 3 | belangrijk | w6-pion:152 "Bij alle andere stukken is dat hetzelfde" is dubbelzinnig | "…gaan lopen en pakken precies hetzelfde" (pakken, zoals de rest van de zin) |
| 4 | belangrijk | w5-koning:104 "Dan mag hij het pakken": niet als het gedekt is | "Dan mag hij het meestal pakken. Wanneer niet, dat leer je later." Een zin in wereld 9 over aangevallen velden is niet toegevoegd: dat is nieuwe lesstof, hoort bij een contentronde |
| 5 | belangrijk | w6-pion:222 "mag een ander stuk worden": promotie is verplicht | "Dan wordt hij een ander stuk, en jij kiest welk." |
| 6 | belangrijk | Notatiezinnen wereld 12 (Pf3, Ld3…) eerst als proef met v4 afluisteren | Vier zinnen toegevoegd aan `PROEFZINNEN` (ook "Ja hoor! Volgende."); eerst een proefrun, Kaj luistert, dan alles |
| 7 | klein | "NIET" in hoofdletters (w9:253, w11:221) | "níet" |
| 8 | klein | "Yes! Volgende." | "Ja hoor! Volgende." |
| 9 | klein | w7-waarde:149 "dekt" vóór wereld 8 | "En niemand kan die loper terugpakken." |
| 10 | klein | w14-eindspel:108, :117 veldnamen zonder coördinaten | `toonCoordinaten: true` op eindspel-2 |
| 11 | klein | w10-mat:136 "achterste rij" tegen "bovenste rij" elders | "bovenste rij" |
| 12 | klein | w6-pion:290 en passant "ver vooruit" vaag | "drie stappen van zijn startplek" |
| 13 | klein | w8-aanval "Wereld 7" in plaats van de naam | "De Waardevallei, weet je nog?" |
| 14 | klein | w9 "opeten" in plaats van "slaan" | "slaan" |
| 15 | klein | w4-paard "naar acht velden tegelijk" | "Zo kan ik kiezen uit acht velden." |
| 16 | klein | w8-aanval: drie manieren laat tussenzetten weg | Niet aangepast: volgens de schaakmeester een aanvaardbare versimpeling, en een vierde manier is nieuwe lesstof |
| 17 | klein | Ongebruikte zinnen in `src/content/voice.ts` kosten credits | Vijf ongebruikte constanten verwijderd (ook `HINT_KIJK_HIER`, waarvan de eerste zin gelijk is aan `HINT_GEGEVEN`) |
| 18 | klein | Minispel "Zoek het veld" blijft de apparaatstem | Niet aangepast: geldt voor beide stemmen en was al bekend (`audio-dekking`); hoort bij een eigen ronde |

## Layout

| # | Ernst | Bevinding | Afhandeling |
|---|---|---|---|
| 1 | belangrijk | `<label>` om de knoppen: schermlezer noemt de verkeerde knop (ook bij Spreektempo) | Beide rijen zijn nu een `role="group"` met `aria-labelledby` (helper `keuzeRij`) |
| 2 | belangrijk | Tik op de labeltekst zet de stem stil terug op vrouw | Opgelost met dezelfde groep; vastgelegd in de doorloop |
| 3 | belangrijk | "Standaard voor …" zet ook de stem terug | `herstelInstellingen` houdt de stem; vastgelegd in de doorloop |
| 4 | klein | Geen voorproefje bij het kiezen | Bij het kiezen zegt Pip meteen "Hoppa! Precies goed." in de gekozen stem |
| 5 | klein | Rij verschijnt al bij één ingesproken zin | Pas zichtbaar als Berend minstens 90% heeft van wat Pip heeft |
| 6 | klein | Op de telefoon breken de twee rijen verschillend af | Label boven de knoppen bij beide rijen |
| 7 | klein | Gekozen knop alleen aan de rand te herkennen | Gekozen knop krijgt ook `--accent-soft` als vulling, zoals de modusknoppen |
| – | advies | Kinderen zelf laten kiezen: in de stal, door op Pip te tikken, zonder lezen | Nog niet gebouwd: een nieuw scherm-element voor kinderen is een eigen fase met een eigen review |

## Conversie

Niets blokkerends of belangrijks. De weg naar de eerste les is niet geraakt: het
manifest van Berend wordt alleen op het ouderscherm opgehaald. De stemkeuze hoort niet
in titels of zoektekst; hooguit later één bijzin op /over/.
