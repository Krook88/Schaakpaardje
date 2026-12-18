# Vijfenzeventigste review: fase 3, vindbaarheid en scholen

Datum: 11 december 2026. Commits 1dc5f1f en 73127dc op `claude/wonderful-tesla-sdfnex`.
Reviewers: schaakmeester, layout-reviewer, codebase-reviewer, conversie-reviewer.

## Oordeel: GO MITS

Niets blokkerends. Geen fout in de schaakregels, mat blijft op wereld 10, en langs geen
enkele weg (HTML, metadata, JSON-LD, RSC, JS-chunks, pdf) komt een placeholder live.
`npm run check` groen (796 tests), doorloop 107/107 op de conceptbuild, Lighthouse a11y en
SEO 100 op /scholen/, de lesbrief en /over/.

Wel moet de doorloopregel voor artikelen eerst ook op de gewone build kloppen (B1), anders
staat de doorloop rood zodra /privacy/ af is.

## Belangrijk

| # | Bevinding | Bron | Voorstel |
|---|---|---|---|
| B1 | Doorloopregel "artikel" faalt op de gewone build ("komt binnenkort" heeft één leslink) en hangt aan de toestand van één slug. | layout, codebase | Splitsen: "komt binnenkort" (geen placeholder, noindex, geen canonical, één weg naar de les) of volledig (leslinks; noindex alleen als niet af). |
| B2 | Kleuterartikel linkt naar de pion (wereld 6, veel regels); de loper (vanaf 3) ontbreekt. | schaakmeester | Pion eruit, loper, loper-1 en vang-de-vlag erin. |
| B3 | Geen controle op leeftijd tegenover gekoppelde lessen en regels. | schaakmeester | Veld `leeftijd` per artikel; test weigert een les of regel uit een wereld met hogere `minLeeftijd`. |
| B4 | Lesbrief zegt niet vanaf welke leeftijd een wereld bedoeld is. | schaakmeester | Kolom "vanaf" uit `minLeeftijd`. |
| B5 | Lesbrief op het scherm heeft geen knop naar de les; stap 2 verwijst naar een knop die er niet is. | conversie, layout | "Probeer de eerste les" als hoofdknop naast printen (alleen scherm), onderaan nog een; lesnamen in de tabel als link. |
| B6 | Een artikel dat bijna af is (datum fout, omschrijving te lang, `[` in de tekst) blijft stil "komt binnenkort". | codebase, conversie | Na de build per artikel melden wat er nog mist. |
| B7 | `lesbrief.pdf` kan verouderen, en bestaat alleen op de machine die hem maakte. | codebase | Bij een aanwezige pdf controleren of hij bij de huidige lesbrief hoort (vingerafdruk van de tekst in de pdf). |
| B8 | Kaarten met spelletjes en artikelen lijken tikbaar, maar alleen de titel (27 px) is een link. | layout | Hele kaart als raakvlak. |
| B9 | Dashboard deelt binnenkomst op /scholen/ en artikelen in bij "overig". | conversie | `scholen|artikelen` in de groepering (geen nieuwe telling). |

## Klein

1. Opbouw op /scholen/ verkeerd samengevat ("daarna slaan"). (schaakmeester)
2. Lesstappen heten in de app Kijken, Meedoen, Zelf doen, Laat maar zien. (schaakmeester)
3. Leeftijden overlappen bij 8 ("6 tot 8", "8 tot 10"); ook op het ouderscherm. (schaakmeester)
4. Groep-3-artikel slaat de dame over; pion zonder pionles. (schaakmeester)
5. Placeholdertekst bij twee koppen kan de verkeerde kant op sturen (leeftijd voor mat, hele partij met een kleuter). (schaakmeester)
6. Uitleg van het pionnenspel ("wie het eerst…") klopt niet met het minispel; bestond al. (schaakmeester)
7. Een aparte telling voor "pagina naar les" en "lesbrief geprint". (conversie) **Keuze Kaj.**
8. H1 van de lesbrief zonder het woord "lesbrief". (conversie)
9. "basisschool" in de omschrijving van /scholen/. (conversie)
10. Bovenschrift "Voor ouders" vast, ook bij het groep-3-artikel. (conversie)
11. Koppen tegen de zoekvraag: leeftijden als getal; titel groep 3 eventueel breder. (conversie) **Keuze Kaj.**
12. Placeholdercontrole kijkt alleen naar `.html`, niet naar JS-chunks en `.txt`. (codebase)
13. Mini-server van de pdf stopt bij een kapotte URL. (codebase)
14. Geen artikelen meer = build stuk (lege `generateStaticParams`). (codebase)
15. JSON-LD-controle mist blokken waar `type` niet eerst staat; laatste kruimel niet tegen eigen URL. (codebase)
16. `key` op tekst geeft dubbele keys bij gelijke placeholders. (codebase)
17. `Kop`, `T` en `EERSTE_LES` op zeven plekken gekopieerd. (codebase)
18. Kleine raakvlakken: "Verder lezen"-links, "Alle lessen op een rij", terug-links 47 px. (layout)
19. Knoppen breken lelijk af op 320. (layout)
20. Hetzelfde schaakstuk twee keer achter elkaar bij de koppen. (layout)
21. Voet op 320 twee regels. (layout, geen actie nodig)
22. Lesbrieftabel op smal scherm: tabelsemantiek in VoiceOver. (layout)
23. 404 op `sfx/manifest.json`: bestond al en is bedoeld (zie doorloop, VERWACHTE_404). (layout)

## Afhandeling

Kaj koos: geen extra telling (klein 7), en wel de koppen aanpassen maar de titels laten
staan (klein 11). Alles hieronder is gedaan, behalve waar een reden staat.

### Belangrijk

- **B1** Gedaan. De doorloop loopt nu elk artikel af (de slugs uit `artikelen.ts`) en kijkt
  welke vorm de pagina in deze build heeft. "Komt binnenkort": geen placeholder, noindex,
  geen canonical, eerste les boven de vouw. Volledig: eerste les boven de vouw, minstens
  drie leslinks, noindex precies zolang er geen canonical is, en geen placeholder als het
  af is. Groen op de conceptbuild en op de gewone build.
- **B2** Gedaan. Het kleuterartikel linkt nu Weide, Toren en Loper (`loper-1`, regel
  `loper`, spel `vang-de-vlag`); de pion is eruit.
- **B3** Gedaan. Elk artikel heeft een veld `leeftijd`. Een test in
  `tests/vindbaarheid.test.ts` weigert een les, regel (op zijn eerste les) of spel uit een
  wereld met een hogere `minLeeftijd`. Nagegaan: met de pion terug faalt hij.
- **B4** Gedaan. De lesbrief heeft een kolom "Vanaf" uit `minLeeftijd`, met een zin erboven
  dat jongere kinderen eerder stoppen. Op smal scherm staat er "vanaf 6 jaar".
- **B5** Gedaan. Bovenaan de lesbrief staat "Probeer de eerste les" als hoofdknop, printen is
  de tweede knop; onderaan nog een keer, alleen op het scherm. Stap 2 heeft een link
  ("hier"), en de lesnamen in de tabel zijn links naar de les. Nieuwe doorloopregel: eerste
  les boven de vouw en leslinks in de tabel.
- **B6** Gedaan. `nogNietKlaar()` in `artikelen.ts` zegt per punt wat er mist (datum in de
  verkeerde vorm, omschrijving te lang, een `[` of TODO in een bepaalde alinea). De build
  meldt het. Is het artikel alleen nog niet geschreven, dan is het één regel.
- **B7** Gedaan. `npm run lesbrief:pdf` schrijft naast de pdf een vingerafdruk van de
  lesbrief (`.lesbrief-pdf-vingerafdruk`, niet in git). De build vergelijkt die met de
  lesbrief zoals hij dan gebouwd is en weigert een pdf die niet meer klopt (in de
  conceptbuild een waarschuwing). Zonder pdf meldt de build dat /scholen/ geen pdf-knop
  heeft. Nagespeeld: pdf maken, bouwen (klopt), lesbrief wijzigen (andere vingerafdruk).
  Ook de mini-server is robuuster (zie K2).
- **B8** Gedaan. Spelletjestegels en artikelkaarten zijn helemaal aan te tikken: de link
  rekt met `::after` over de tegel, de focusring staat om de hele tegel. Doorloopregel:
  een tik onderaan de tegel komt op de link. Nagegaan: zonder de klasse faalt hij.
- **B9** Gedaan. `dashboard.php` deelt binnenkomst op `/scholen/` en `/artikelen/` in een
  eigen groep in. Geen nieuwe telling. Test erbij.

### Klein

1. Gedaan: "Eerst het bord, dan één voor één de stukken, en hoe ze slaan. Daarna wat een
   stuk waard is, hoe je een stuk redt, en schaak."
2. Gedaan. De namen staan nu in `src/lesson/fasen.ts`, dat het lesscherm, /scholen/ en de
   lesbrief alle drie gebruiken: "Kijken, Meedoen, Zelf doen en Laat maar zien. Die
   laatste is een kleine toets." Test erbij.
3. Gedaan: "Ontdekker (6 en 7)" op /scholen/, en "Ontdekker · 6-7" op het ouderscherm,
   zoals `modusVoorLeeftijd`. Test erbij.
4. Gedaan. Het groep-3-artikel heeft nu toren, loper, dame, paard en pion, in de volgorde
   van de app, met `dame-1`, `pion-1` en het spel `dame-doolhof`.
5. Gedaan. De placeholder bij "Wat kan een kind van 4, 6 of 8 jaar?" vraagt de volgorde
   van de app aan te houden (schaak vanaf ongeveer 7, mat vanaf ongeveer 8). Bij "Samen aan
   een echt bord" staat: met een paar stukken, een hele partij pas als alle stukken bekend
   zijn.
6. Gedaan. De uitleg van het minispel pionnenspel is nu "Breng je pion naar de overkant."
   Die zin is al ingesproken, dus er hoeft niets opnieuw. "Wie het eerst de overkant
   haalt, wint" blijft voor de partij tegen Mila, waar het klopt.
7. Niet gedaan, keuze van Kaj: geen extra telling. Dat sluit aan bij fase 1.
8. Gedaan: h1 "Lesbrief schaken voor basisschool en BSO", met "Schaken leren met Pip"
   eronder.
9. Gedaan: de omschrijving van /scholen/ noemt nu "basisschool en BSO" (138 tekens).
10. Gedaan: een veld `voor` per artikel; groep 3 is "Voor ouders en leerkrachten".
11. Koppen gedaan, titels niet (keuze van Kaj). "Kan een kind van 4 al schaken?" en "Wat kan
    een kind van 4, 6 of 8 jaar?". De placeholder bij de eerste kop zegt kort te houden en
    naar het kleuterartikel te verwijzen.
12. Gedaan. De placeholdercontrole kijkt ook in `.js` en `.txt` naar `[PLACEHOLDER:` (met
    haak, zodat de regex in `ingevuld()` niet telt). Test erbij.
13. Gedaan. Kapotte URL geeft 400; het pad wordt met `resolve` binnen `out/` gehouden.
14. Gedaan. Een test eist minstens één artikel, met de uitleg waarom.
15. Gedaan. JSON-LD-blokken worden gevonden ongeacht de volgorde van de attributen, en de
    laatste kruimel moet de pagina zelf zijn. Tests erbij.
16. Gedaan: index als key bij alinea's, secties en tips.
17. Gedaan. `StukKop` staat in `src/ui/StukKop.tsx` en vervangt de kopie op zeven pagina's;
    `EERSTE_LES` staat in `src/content`. Andere pagina's die de link nog zelf opbouwen,
    heb ik gelaten: dezelfde uitkomst, en ze vallen buiten deze fase.
18. Gedaan. Leslinks in "Verder lezen" hebben ruimte voor een duim; "Alle lessen op een
    rij" is een knop; `.terug` heeft `min-height: 48px`.
19. Gedaan. In de knop blijven het pijltje en "Probeer" samen; de printknop heet nu
    "Printen of pdf" en past op 320.
20. Gedaan. De koppen na de secties nemen het volgende stuk uit de rij, dus nooit twee keer
    hetzelfde stuk na elkaar.
21. Geen actie, zoals de reviewer zelf zegt: op 320 twee nette regels, op 360 één (doorloop).
22. Gedaan: `role="table"`, `row`, `cell` en `columnheader` expliciet op de lesbrieftabel.
23. Geen actie: bestond al en is bedoeld (`VERWACHTE_404` in de doorloop).

### Gecontroleerd

- `npm run check`: groen, 805 tests.
- Gewone `npm run build`: faalt alleen op /privacy/ (placeholders van Kaj). Geen
  placeholder in de HTML van /scholen/, de lesbrief of de artikelen, en niet in JS of RSC.
- Doorloop op de gewone build: 110 van 110. Op de conceptbuild: 110 van 110.
- Lesbrief op papier: 2 A4 in de gewone build, 3 in de conceptbuild (met de placeholders).
- Schermafbeeldingen op 320 van /scholen/ en de lesbrief bekeken.
- Niet getest: VoiceOver met de tabelrollen, en printen op een echte printer.
