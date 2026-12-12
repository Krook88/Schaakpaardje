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

Volgt na akkoord van Kaj.
