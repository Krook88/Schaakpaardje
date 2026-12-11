# Drieënzeventigste review: fase 1, vertrouwen en fouten

**Datum:** 11 december 2026
**Scope:** commit `66fbc0c` op `claude/wonderful-tesla-sdfnex`, alles sinds de tweeënzeventigste review (`3d0e99c`). Wat erin zit:
- een nieuwe voet (`src/ui/Voet.tsx`), alleen op de inhoudspagina's;
- de nieuwe pagina's /privacy/ en /over-schaakmaatje/ (die laatste met placeholders voor Kaj);
- het e-mailadres als maillink op /contact/;
- een ervaringenblok dat onzichtbaar blijft zolang er geen citaten zijn (`src/content/ervaringen.ts`);
- "Of kies eerst een naam voor je kind", met het anker #beginnen in `Thuis.tsx` en de doorloopregel `naamKiezenLandtBijFormulier`;
- `maximumScale` weg en `touch-action: manipulation`;
- alt-teksten die beschrijven wat er echt op de schermafbeeldingen staat;
- /over/ heet in links nu "Voor ouders";
- de nieuwe paden in `BEKEND` en `BEKEND_PAD`.

24 bestanden, +636 en −31 regels.
**Aanleiding:** fase 1 "vertrouwen en fouten", op verzoek van Kaj.
**Werkwijze:** de vier reviewers zijn vanuit de hoofdsessie gestart. De coördinator kon zelf geen reviewers starten en heeft hun uitslagen gebundeld.
**Al getest vóór de review:** `npm run check` is groen (776 tests). De doorloop gaf 90 van de 90 tegen `npx serve out`. Lighthouse gaf 100/100 voor toegankelijkheid en SEO op zes pagina's, mobiel en desktop. Niet getest: echt zoomen op een telefoon.

## Oordeel: GO MITS

Voor het kind verandert er niets: de stellingen, de opgaven en de volgorde zijn gelijk gebleven, en de les-, spel- en kaartschermen hebben geen voet. Maar de pagina's die vertrouwen moeten wekken, kunnen zo niet live. Er staan zichtbare placeholders op, en /privacy/ beschrijft op een paar plekken iets anders dan wat de code doet. Een privacypagina die niet klopt, is erger dan geen privacypagina.

**Eerst, vóór de livegang:**
1. Placeholders weg op /privacy/ en /over-schaakmaatje/, plus een controle die de build tegenhoudt (punt 1).
2. De kernzin "Wat je kind doet, blijft op dit apparaat" aanpassen (punt 2).
3. De lijst met tellingen op /privacy/ compleet maken (punt 3).
4. De bewaartermijnen, de IP-hash en "eigen server" eerlijk beschrijven (punten 4 en 5).
5. De doorloopregel `naamKiezenLandtBijFormulier` laten testen wat hij belooft (punt 6).

## Blokkerend
1. **Placeholders gaan ongemerkt live.** Op /privacy/ staan ze op r.202 en r.214, en /over-schaakmaatje/ staat er vol mee. Beide pagina's worden vanuit de voet gelinkt en staan in de sitemap en op index. De link "Zo gaan we om met privacy" komt precies bij de placeholders uit. Niets houdt dit tegen. (codebase B1, layout, schaakmeester, conversie 1 en 2)
   *Voorstel:* laat `hosting-klaar.ts` falen op `PLACEHOLDER` in `out/**/*.html` en voeg een test toe op `src/app/**/page.tsx`. Tot Kaj de tekst levert: /over-schaakmaatje/ uit de voet en uit `vindbaar.ts` halen en op noindex zetten.

## Belangrijk
2. **De kernzin klopt niet.** "Wat je kind doet, blijft op dit apparaat" staat in `Voet.tsx:30`, op privacy r.86, in Welkom, op over r.15 en op over-schaakmaatje r.86. Toch gaan er anonieme tellingen naar de server, zoals "les af met sterren", "opgave lastig" en uitslagen. Ook "nooit de voortgang" is te sterk gezegd. (schaakmeester, codebase K2)
   *Voorstel:* "Niets over je kind gaat naar internet: naam, leeftijd en voortgang blijven op dit apparaat", of "nooit iets waarmee het aan je kind te koppelen is".
3. **De lijst met tellingen op /privacy/ is onvolledig.** Er ontbreken binnen, Terugblik, Regel naar les, Held naar les, Geluid door, Uitleg doorgetikt, en het uur en de dag. (schaakmeester, codebase K1)
   *Voorstel:* maak de lijst compleet en zet er een test naast die hem vergelijkt met `TELLINGEN`, zodat een nieuwe telling niet meer vergeten wordt.
4. **De bewaartermijn van contactberichten is onjuist.** Er staat "ongeveer elf maanden", maar het kan tot bijna twaalf maanden zijn. Er wordt alleen opgeruimd bij een nieuw bericht of een dashboardbezoek, en voor de mail in de mailbox geldt geen termijn. Ook "eigen server, niet naar een ander bedrijf" klopt niet: er zitten een hostingbedrijf en een mailprovider tussen. (schaakmeester, codebase B3)
   *Voorstel:* noem de werkelijke termijn, de mailbox en de hoster. De termijn zelf is een besluit voor Kaj.
5. **De IP-hash wordt te stellig beschreven.** Er staat "onleesbare code, na twee uur weg", maar het zout staat ernaast, dus het is pseudonimisering en geen anonimisering. Opgeruimd wordt pas bij een volgend verzoek. (codebase B4, schaakmeester)
   *Voorstel:* pas de tekst aan, of ruim op in `teller/index.php` en bewaar het zout niet op schijf. Dat laatste is een keuze voor Kaj.
6. **De nieuwe doorloopregel test niets.** `naamKiezenLandtBijFormulier` (`scripts/doorloop.mjs:1041`) gaat naar dezelfde URL met een hekje. Dat laadt de pagina niet opnieuw, dus "vroeg" is altijd waar. Los nagemeten werkt de code wel. (codebase B2)
   *Voorstel:* gebruik een nieuwe context of ga eerst naar `about:blank`, en controleer dat er echt opnieuw geladen is.
7. **De voet lijnt op desktop niet uit met de paginakolom.** Het verschil loopt van −132 tot +50 px. (layout)
   *Voorstel:* laat de voet de breedte en marge van de paginakolom volgen.
8. **/privacy/ loopt dood.** Er staat geen knop naar de app. (conversie 3)
   *Voorstel:* zet onderaan "Probeer de eerste les".

## Klein (mag een volgende release)
9. Live spelen: "24 uur zonder zet" moet "24 uur waarin niemand keek" zijn, want `gezien()` schrijft ook. De server bewaart daarnaast `gezien` en `vorige`, en meekijken met de link wordt niet genoemd. In de afstandslink staan ook de twee plaatjes. (schaakmeester)
10. "Onderwerp" in het contactformulier is in werkelijkheid een vaste soort; noem het ook zo. (schaakmeester)
11. De stem van het apparaat kan een onlinestem van Google zijn, omdat `localService` geen voorrang krijgt. Pas de code of de tekst aan. (schaakmeester, codebase K4)
12. "Profiel wissen" wist één kind, niet alles. De gastvoortgang en de afstand- en live-sleutels blijven staan. (schaakmeester, codebase K3)
13. Op / staat de voet binnen `main`. Daardoor is hij geen contentinfo, springt hij 18 px in en staat er 130 px leegte onder. (codebase K5, layout)
14. #beginnen blijft na het maken van een profiel in de URL staan. *Voorstel:* `replaceState`. (codebase K6)
15. `vertrouwen.test.ts` is broos: hij knipt de broncode op en vergelijkt de exacte CSS-opmaak. (codebase K7)
16. Het ervaringenfilter vangt alleen "PLACEHOLDER", niet `[ ]` of TODO. (codebase K8)
17. Het dashboard zet /privacy/ en /over-schaakmaatje/ onder "overig". (codebase K9)
18. De Kop met stuk staat nu vijf keer gekopieerd. (codebase K10)
19. De belofte staat drie keer onderaan /. (layout)
20. De focusring op tekstlinks is dun. *Voorstel:* `a:focus-visible` met 3 px accent. (layout)
21. In de voet staat "Contact" alleen op de tweede regel. *Voorstel:* een raster van 2×2 en `aria-current`. (layout)
22. De maillink op /contact/ heeft een klein raakvlak. (layout)
23. Eén keer een 404 in de console bij de eerste doorloop, daarna niet meer. Niet te herleiden. (layout)
24. De omschrijving van /over/ is 165 tekens en de titel 66. *Voorstel:* "Voor ouders: schaken leren voor kinderen van 3 tot 10". (conversie 4 en 5)
25. De titel van /over-schaakmaatje/ noemt de merknaam twee keer. *Voorstel:* `absolute`. (conversie 6)
26. De knop op /over-schaakmaatje/ staat pas onderaan. Acceptabel, wel in de gaten houden. (conversie 7)
27. Op /lessen/ gaat "Naar de eerste les →" naar / en niet naar de les. Dit is ouder dan deze fase. (conversie 8)
28. De nieuwe naamlink en de hoofdknop van de startpagina worden niet geteld. Eventueel twee losse tellingen erbij, in beide vaste lijsten. (conversie 9)

**Niet getest, moet op een echte telefoon:** knijpen en dubbeltikken. Kan het kind niet per ongeluk inzoomen tijdens een les, en kan een ouder op de inhoudspagina's wel zoomen? (layout)

## Per reviewer
- **Schaakmeester:** schaakinhoud, stellingen en volgorde zijn onveranderd, en `validate:content` is in orde. De nieuwe alt-teksten kloppen, de oude op /over/ klopte niet. Voor het kind heeft hij geen bezwaar. Voor de livegang moeten eerst de placeholders, de kernzin en de lijst met tellingen goed. Op /privacy/ vond hij verder een reeks onnauwkeurigheden: termijnen, de IP-hash, live spelen, de stem en profiel wissen.
- **Codebase:** `check` is groen, de doorloop gaf 90 van de 90 en First Load is 154 kB. Blokkerend vindt hij dat niets de placeholders tegenhoudt. De nieuwe doorloopregel laadt de pagina niet echt opnieuw, en de privacytekst over termijnen en de hash is te stellig. In orde: de twee vaste lijsten zijn gelijk, de voet staat alleen op de inhoudspagina's en er gaan geen verzoeken naar buiten.
- **Layout:** geen voet op de kinderschermen. Contrast is minstens 4,71, raakvlakken zijn 48 px, en er is geen horizontaal scrollen van 320 tot 1280 px, in licht en donker. Invoervelden zijn minstens 16 px. Wel lijnt de voet op desktop niet uit met de pagina. De placeholders noemt hij een inhoudsprobleem dat de release blokkeert.
- **Conversie:** geen blokkerende punten. De naamlink landt bij het formulier, de hoofdknop blijft de grootste en de voet zit de eerste les niet in de weg. Wel wijzen juist de vertrouwenslinks naar placeholders, en /privacy/ heeft geen weg terug naar de app.

## Wat Kaj moet beslissen
- Levert hij de tekst voor /over-schaakmaatje/ en /privacy/ nu aan, of gaat /over-schaakmaatje/ voorlopig uit de voet, uit de sitemap en op noindex?
- Hoe lang worden contactberichten bewaard, en geldt dat ook voor de mailbox? Moeten de hoster en de mailprovider op /privacy/ bij naam genoemd worden?
- IP-hash: alleen de tekst eerlijker maken, of ook de server aanpassen (opruimen in `teller/index.php`, het zout niet op schijf)?
- Komen er twee tellingen bij voor de naamlink en de hoofdknop (punt 28)? Dat mag binnen de privacyafspraak, als losse tellingen in beide vaste lijsten.

## Afhandeling
*Nog te doen.*
