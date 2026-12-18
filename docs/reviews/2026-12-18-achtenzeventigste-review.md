# 78e review: tweede stem (Berend) en Pip naar Eleven v4 (18 december 2026)

Op verzoek van Kaj: een mannenstem naast Pip, zodat kinderen kunnen kiezen, en beide
stemmen op Eleven v4. Commits d83b925, c47e37b, 962a349 en 21e4476 (`776f918..21e4476`).
Een proefrun van zes zinnen per stem met v4 is gelukt (Site bouwen, run 50318519775).

Gekeken door de schaakmeester, de layout-reviewer, de codebase-reviewer en de
conversie-reviewer. De releasecoördinator kon in deze sessie geen subagents starten; de
hoofdsessie heeft de vier reviewers daarom zelf gestart en dit rapport gebundeld.

**Oordeel: NO-GO tot B1 is opgelost.** De doorloop staat rood. Geen fout in de
schaakregels zelf, wel vijf zinnen die een kind verkeerd kan begrijpen. Die horen
aangepast vóór het volledig inspreken, want daarna kost elke wijziging opnieuw credits.

Niet opgenomen in de oorspronkelijke opdracht maar wel in de commits: `publiceren.yml`
(Berend inspreken met een eigen budget) en de 404-tak in `scripts/tts-render.ts`. Beide
zijn meegereviewd.

## Codebase

| # | Ernst | Bevinding | Afhandeling |
|---|---|---|---|
| B1 | blokkerend | Doorloop rood: 404 op `/audio/berend/manifest.json` valt niet onder `VERWACHTE_404` | |
| I1 | belangrijk | `.gitignore` negeert `public/audio/berend/` niet | |
| I2 | belangrijk | Een tijdelijke 404 voor Berend kan het online manifest uitdunnen | |
| I3 | belangrijk | Opnieuw inspreken van Pip verdringt zinnen die nog helemaal geen opname hebben; melding "worden overgeslagen" klopt niet meer | |
| I4 | belangrijk | Geen test voor de beslislogica van het renderscript | |
| K1 | klein | Manifesten na elkaar geladen; een mislukte fetch blijft de hele sessie `null` | |
| K2 | klein | `live-check` ziet Berend en de nieuwe bestandsnamen niet | |
| K3 | klein | `hosting-klaar` behandelt manifestmappen niet apart | |
| K4 | klein | Type `Stem` dubbel; onbekende opgeslagen stem niet teruggezet | |
| K5 | klein | "Webmap eerst leeg" geldt nu ook voor `audio/berend/` | |

## Schaakmeester

| # | Ernst | Bevinding | Afhandeling |
|---|---|---|---|
| 1 | belangrijk | w10-mat:75, :217 noemen velden (f7, g7…) vóór wereld 12 | |
| 2 | belangrijk | w11-rokade:44, 71, 123, 149 idem (e1, g1, c1, f1) | |
| 3 | belangrijk | w6-pion:152 "Bij alle andere stukken is dat hetzelfde" is dubbelzinnig | |
| 4 | belangrijk | w5-koning:104 "Dan mag hij het pakken": niet als het gedekt is | |
| 5 | belangrijk | w6-pion:222 "mag een ander stuk worden": promotie is verplicht | |
| 6 | belangrijk | Notatiezinnen wereld 12 (Pf3, Ld3…) eerst als proef met v4 afluisteren | |
| 7 | klein | "NIET" in hoofdletters (w9:253, w11:221) | |
| 8 | klein | "Yes! Volgende." | |
| 9 | klein | w7-waarde:149 "dekt" vóór wereld 8 | |
| 10 | klein | w14-eindspel:108, :117 veldnamen zonder coördinaten | |
| 11 | klein | w10-mat:136 "achterste rij" tegen "bovenste rij" elders | |
| 12 | klein | w6-pion:290 en passant "ver vooruit" vaag | |
| 13 | klein | w8-aanval "Wereld 7" in plaats van de naam | |
| 14 | klein | w9 "opeten" in plaats van "slaan" | |
| 15 | klein | w4-paard "naar acht velden tegelijk" | |
| 16 | klein | w8-aanval: drie manieren laat tussenzetten weg | |
| 17 | klein | Ongebruikte zinnen in `src/content/voice.ts` kosten credits | |
| 18 | klein | Minispel "Zoek het veld" blijft de apparaatstem | |

## Layout

| # | Ernst | Bevinding | Afhandeling |
|---|---|---|---|
| 1 | belangrijk | `<label>` om de knoppen: schermlezer noemt de verkeerde knop (ook bij Spreektempo) | |
| 2 | belangrijk | Tik op de labeltekst zet de stem stil terug op vrouw | |
| 3 | belangrijk | "Standaard voor …" zet ook de stem terug | |
| 4 | klein | Geen voorproefje bij het kiezen | |
| 5 | klein | Rij verschijnt al bij één ingesproken zin | |
| 6 | klein | Op de telefoon breken de twee rijen verschillend af | |
| 7 | klein | Gekozen knop alleen aan de rand te herkennen | |
| – | advies | Kinderen zelf laten kiezen: in de stal, door op Pip te tikken, zonder lezen | |

## Conversie

Niets blokkerends of belangrijks. De weg naar de eerste les is niet geraakt: het
manifest van Berend wordt alleen op het ouderscherm opgehaald. De stemkeuze hoort niet
in titels of zoektekst; hooguit later één bijzin op /over/.
