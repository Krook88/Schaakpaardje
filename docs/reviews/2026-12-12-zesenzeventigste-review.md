# Zesenzeventigste review: fase 4, meten

Datum: 12 december 2026. Commit 530b677 op `claude/wonderful-tesla-sdfnex`.
Reviewers: schaakmeester, layout-reviewer, codebase-reviewer, conversie-reviewer.

## Oordeel: GO MITS

Niets blokkerends. Er gaat niets nieuws naar buiten. Met het privacysignaal van de browser
vertrekt er geen telling, en de teller weigert hem ook zelf. `versies.txt` bevat alleen een
dag en een buildnaam. Er is geen hydratieprobleem, want de schakelaar staat achter het
rekenslot. `npm run check` is groen (808 tests, de PHP-tests draaiden mee), en de doorloop
haalt 112 van 112. Aan lessen, opgaven en volgorde is niets veranderd (schaakmeester).

Wel meet het dashboard nog niet waar fase 4 voor bedoeld was: of fase 1 tot 3 helpen. En
de nieuwe diplomagroep meet niets (B1).

## Belangrijk

| # | Bevinding | Bron | Voorstel |
|---|---|---|---|
| B1 | De groep "/diploma/" bij binnenkomst blijft leeg: een gedeeld diploma linkt naar de startpagina (`DeelKnop`, `WereldDiplomaScherm`), niet naar /diploma/. | conversie | Groep weg; bij binnenkomst zeggen dat gedeelde links op de startpagina binnenkomen, en verwijzen naar "Gedeeld" en de verwijzers. **Keuze Kaj**: of een vaste deelpagina (nieuw pad, geen telling). |
| B2 | "Nieuw apparaat opent een les" staat nergens als lijn of kerncijfer. De trechter is één optelsom over de periode, zonder verloop. | conversie | Per dag `nieuw` en `lesNieuw` meetellen uit bestaande tellingen; een vierde lijn in "Wordt het beter?" en een kerncijfer met pijltje. |
| B3 | "Komt terug" deelt door álle bezoeken. Meer nieuwe bezoekers (fase 3) laten de lijn dalen, ook als er evenveel terugkomen. | conversie | Delen door bezoeken van apparaten waarop al geoefend is; uitleg aanpassen. |
| B4 | Fase 1 tot 4 gaan in één release live: één streepje voor vier fasen, plus de dip door het privacysignaal. Het dashboard zegt niet welke rij bij welke fase hoort. | conversie | Een vaste toelichting per fase onder de lijnen, en een zin over het privacysignaal. Gefaseerd publiceren is een **keuze van Kaj**. |
| B5 | De stippellijnen lopen door de percentages van de lijngrafieken. | layout | Halo om de labels in de kaartkleur. |
| B6 | De koppeling met het buildstempel (formaat, eerste 4096 bytes van sw.js) is door geen test beschermd. Gaat hij stuk, dan verdwijnen de streepjes zonder dat een test faalt. | codebase | Test die het echte stempel uit `hosting-klaar` door dezelfde regel haalt, op de echte `public/sw.js`. |
| B7 | De overgang voor 'Les begonnen' is weggehaald vóór de eigen termijn (een maand na live). Oude tabbladen op tablets verliezen hun tellingen. | codebase | Terugzetten tot eind december 2026, met de datum erbij. |

## Klein

1. Twee extra zinnen bij de versieregel: een juistere les kan "afgemaakt" laten dalen
   (klopt het schaken gaat voor), en een andere mix van lessen verschuift het getal ook.
   (schaakmeester)
2. Een streepje heeft alleen een datum, geen naam. (conversie)
3. Binnenkomst op /privacy/, /over-schaakmaatje/ en /contact/ valt onder "overig". (conversie)
4. GPC-tekst: standaard in Brave en DuckDuckGo, in Firefox als je het aanzet; "in deze
   browser" in plaats van "op dit apparaat"; contactformulier en live spelen werken
   gewoon. (conversie)
5. Geen uitleg bij de streepjes in "Verloop per dag"; de streep smelt bij hover in de
   balk; de titel van de streep is niet te raken. (layout)
6. Data in de versiezin breken midden in het getal af. (layout)
7. Op 320 px vallen de nieuwste dagen buiten de kaart (`minmax(280px,1fr)`); bestond al.
   (layout)
8. Ouderscherm: de uitleg over het privacysignaal staat ver van het vakje, en "wat hier ook
   staat" klopt niet meer. (layout)
9. Het uitgeschakelde vakje is in licht bijna onzichtbaar (1,52:1). (layout)
10. Privacypagina: "ook niet als de schakelaar aan staat" botst licht met het ouderscherm.
    (layout)
11. `noteerVersie`: twee verzoeken tegelijk geven een dubbele regel (onschuldig); per
    verzoek wordt het hele bestand gelezen. (codebase)
12. De genoteerde dag is die van de eerste telling, niet van de build. (codebase)
13. De dashboardtest hangt af van de versietest erboven. (codebase)
14. `checked={aan && !browserNee}` is dubbel. (codebase)

## Afhandeling

Kaj koos: de diplomagroep weg (geen aparte deelpagina), en fase 1 tot 4 in één keer
publiceren. Alles hieronder is gedaan, behalve waar een reden staat.

### Belangrijk

- **B1** Gedaan. De groep "diploma" is weg. Onder de binnenkomst staat nu dat gedeelde links
  op de startpagina binnenkomen, en waar je dan kijkt ("Gedeeld", de verwijzers). Een test
  houdt de groep eruit.
- **B2** Gedaan. Per dag telt het dashboard bezoeken van nieuwe apparaten en lessen die daar
  geopend werden, uit 'Bezoek' en 'Les begonnen' (geen nieuwe telling). Nieuw: de lijn
  "Nieuw apparaat opent een les" in "Wordt het beter?" en het kerncijfer met pijltje in
  "In het kort". Hooguit 100%, want één bezoek kan meer lessen openen; dat staat erbij.
  "Sneller" in tikken of seconden is zonder nieuwe telling niet te meten: het percentage
  is de maat.
- **B3** Gedaan. "Komt terug" deelt nu door bezoeken van apparaten waarop al geoefend is,
  en het kerncijfer noemt het aantal terugkerende bezoeken erbij.
- **B4** Gedaan. Onder de lijnen staat een uitklapblok "Wat zegt dit over de fasen van
  december 2026?", met per fase de rijen die erbij horen. Plus een zin dat browsers met
  Global Privacy Control vanaf de eerste versie na 12 december niet meer meetellen.
  Gefaseerd publiceren: niet gedaan, Kaj publiceert alles samen.
- **B5** Gedaan. Een rand in de kaartkleur om de percentages, en de streep iets lichter.
- **B6** Gedaan. `cacheNaam()` en `CACHE_REGEL` staan nu in `hosting-klaar.ts`. Een test haalt
  de naam van de build door de regel van de teller, en controleert dat de regel in de echte
  `public/sw.js` binnen de eerste 4096 bytes staat.
- **B7** Gedaan. De oude vorm van 'Les begonnen' wordt weer aangenomen, tot en met
  `OUDE_LES_TOT` (31 december 2026). Daarna weigert de teller hem vanzelf; de test kijkt
  naar de datum.

### Klein

1. Gedaan: twee zinnen bij de versieregel (een juistere les mag "afgemaakt" laten dalen,
   en een andere mix van lessen verschuift het getal ook).
2. Niet gedaan. Een naam per release vraagt bij elke upload handwerk dat vergeten wordt.
   De datum plus de uitleg per fase is genoeg zolang er niet veel releases zijn.
3. Gedaan: /privacy/, /over-schaakmaatje/ en /contact/ zijn eigen groepen bij binnenkomst.
4. Gedaan: "standaard in Brave en DuckDuckGo, in Firefox als je hem aanzet", "in deze
   browser", en dat contactformulier en live spelen gewoon werken.
5. Gedaan: uitleg bij "Verloop per dag"; de streep is niet meer te raken, de dag of het
   punt eronder zegt "nieuwe versie online"; hover kleurt de balk in de tekstkleur, niet in
   de kleur van de streep.
6. Gedaan: data als "8 dec 2026", die niet afbreken.
7. Gedaan: `minmax(min(280px,100%),1fr)`.
8. Gedaan: de uitleg staat direct onder "Anoniem meetellen", begint met "Uit:", en "wat
   hier ook staat" is weg.
9. Gedaan in woorden ("Uit: ..."). Het vakje zelf heb ik niet anders gekleurd: een
   uitgeschakeld vakje tekent de browser zelf, en doorzichtiger maken maakt het lichter.
10. Gedaan: "wat er op het ouderscherm ook is ingesteld".
11. Commentaar erbij dat een dubbele regel onschuldig is; het bestand helemaal lezen kost
    niets (één regel per uitrol).
12. Niet gedaan. De datum uit de versienaam is de dag van de build, en die kan dagen voor
    het uploaden liggen. De eerste telling na de upload zit hooguit een nacht ernaast.
13. Gedaan: de dashboardtest schrijft zijn eigen versieregel.
14. Gedaan: `checked={aan}`, met een commentaar dat `tellenAan()` het signaal meeneemt.

### Gecontroleerd

- `npm run check`: groen, 809 tests, met de PHP-tests van de teller.
- Dashboard met verzonnen gegevens bekeken op 390 px: geen horizontaal scrollen, de
  percentages leesbaar door de streep heen, de nieuwe lijn en het uitklapblok staan erin.
- Doorloop op de conceptbuild: zie de commit.
