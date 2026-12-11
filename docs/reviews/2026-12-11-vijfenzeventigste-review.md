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

Volgt na akkoord van Kaj.
