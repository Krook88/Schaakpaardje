# Schaakmaatje in de Play Store, als Trusted Web Activity

Onderzoeksnotitie, fase 3, december 2026. Er is niets gebouwd. Dit stuk is bedoeld om te
beslissen óf we het doen.

## Wat het is

Een Trusted Web Activity (TWA) is een kleine Android-app die de website in Chrome op het
hele scherm opent, zonder adresbalk. Het is dezelfde site als schaakmaatje.nl, met dezelfde
code, dezelfde opslag in de browser en dezelfde service worker. Er komt geen tweede codebase.

Het past bij wat er al is:
- er is een manifest met iconen, ook een maskable icoon (`public/manifest.webmanifest`);
- de site werkt offline voor wereld 0 tot en met 2;
- hij draait als statische export op de eigen hosting.

## Wat er nodig is

1. **Een pakket maken.** Dat kan met Bubblewrap, het hulpprogramma van Google, op de
   opdrachtregel. Het alternatief is PWABuilder, in de browser. Uit allebei komt een
   Android-pakket (AAB) en een ondertekeningssleutel. De sleutel moet je goed bewaren.
2. **Eigendom bewijzen.** Op de site komt `/.well-known/assetlinks.json` te staan, met de
   SHA-256-vingerafdruk van de sleutel.
   - Met Play App Signing (aangeraden) beheert Google de echte sleutel. De sleutel uit
     Bubblewrap wordt dan de uploadsleutel. Zet beide vingerafdrukken in het bestand.
   - Klopt de vingerafdruk niet, dan opent de app als gewoon Chrome-tabblad met een
     adresbalk. Er is dan geen foutmelding, het werkt alleen half.
   - Op TransIP moet `.well-known/` als map uitgeleverd worden. Na te gaan: of Apache daar
     een JSON-bestand zonder omweg serveert. `npm run live` zou het kunnen controleren.
3. **Een ontwikkelaarsaccount bij Google Play.**
   - **Kost geld, eenmalig.** Na te gaan wat het bedrag nu is; het was jarenlang 25 dollar.
     Dit leg ik volgens de afspraak eerst aan Kaj voor.
   - **Persoonlijk account:** de naam van de ontwikkelaar staat dan openbaar in de winkel.
     Afhankelijk van het soort account moet er ook een adres bij.
   - **Organisatieaccount:** daarvoor is een D-U-N-S-nummer nodig, en het duurt langer.
4. **Gesloten test vóór de eerste publicatie.** Voor een persoonlijk account dat na
   13 november 2023 gemaakt is, moet de app eerst een gesloten test draaien:
   - minstens 12 testers;
   - die 14 dagen onafgebroken meedoen;
   - en die bij de aanvraag voor productie nog steeds aangemeld zijn.

   Bron: Google Play Console Help, antwoord 14151465. Dat een tester die afhaakt de klok
   terugzet, staat alleen in blogs: na te gaan. Twaalf ouders uit de eigen kring zou
   kunnen. Koop dit nooit in: er worden "testers" te koop aangeboden, en dat past niet bij
   deze app.

## Kinderen: het gezinsbeleid van Google

Een app voor kinderen onder de 13 valt onder het gezinsbeleid van Google (Families Policy).
Wat daarvan voor ons geldt:

- **Privacybeleid:** de app moet er een hebben dat precies klopt met wat er gebeurt. Dat is
  `/privacy/`, maar de placeholders moeten eerst ingevuld zijn (wie verantwoordelijk is,
  mailbox, logs).
- **Advertenties:** alleen gecertificeerde advertentiebibliotheken en geen gepersonaliseerde
  reclame. Wij hebben geen reclame, dus dat is geen probleem.
- **Persoonsgegevens:** een kind mag geen persoonsgegevens uitwisselen zonder dat een
  volwassene iets doet. Twee plekken om na te lopen:
  - Het contactformulier is voor ouders en staat niet in de app voor kinderen. Wel na te
    gaan of het vanuit de app bereikbaar is.
  - Live spelen stuurt alleen zetten en twee plaatjes. Na te gaan of Google dat als
    "uitwisselen" ziet.
  - Het diploma delen via het deelmenu doet een kind zelf (besluit van Kaj, 74e review).
    Dat moet eerlijk in het gegevensformulier, en is na te gaan.
- **Gegevensformulier (Data safety):** daarin moeten de anonieme tellingen staan, als
  "app-activiteit, niet gekoppeld aan een persoon". Ze zijn uit te zetten op het
  ouderscherm. Live spelen hoort er ook bij.
- **Een app die alleen een website toont:** het beleid zegt dat een app "niet alleen een
  webweergave van een website" mag zijn, tenzij die van jezelf is.
  - Google heeft zelf een codelab om een PWA in de Play Store te zetten. Een eigen site als
    TWA is dus toegestaan.
  - Maar de beoordeling kan streng zijn bij kinderapps. Na te gaan: of Families-apps als TWA
    zonder problemen door de beoordeling komen.
- **Leeftijdsclassificatie (IARC):** een vragenlijst in de Play Console. Er is geen geweld
  en geen chat, en gebruikers kunnen alleen in live spelen iets met elkaar doen. Zo'n
  verwachte classificatie is laag.

## Wat er daarna bij komt

- **Updates:** de inhoud verandert mee met de website, zonder nieuwe versie in de winkel.
  Alleen bij een nieuw icoon, een nieuwe naam of een nieuwe Android-eis is een nieuw pakket
  nodig. Google verhoogt elk jaar de vereiste Android-versie (target SDK): reken op ongeveer
  één keer per jaar een nieuw pakket bouwen en uploaden.
- **Opslag:** de app gebruikt de opslag van Chrome op het toestel. Of die gedeeld wordt met
  een tabblad van schaakmaatje.nl in Chrome, is na te gaan. Zo niet, dan begint een kind
  dat al in Chrome speelde in de app opnieuw, net als op iOS met het beginscherm.
- **Tellen:** er hoeft niets bij. Op het dashboard valt een bezoek via de app onder
  "als app (beginscherm)", samen met wie Schaakmaatje zelf op het beginscherm zette.
- **iPhone en iPad:** dit helpt alleen op Android. Voor de App Store van Apple bestaat
  zoiets niet. Daar blijft "Zet op beginscherm" de weg.

## Advies

Voorlopig niet doen. Over een paar maanden opnieuw bekijken.

1. Wat het oplevert is vooral vindbaarheid in de Play Store. De app zelf wordt er niet
   beter van: hij werkt nu al als app op het beginscherm.
2. Het kost eenmalig geld, en twaalf testers voor twee weken. Er is een openbare
   naam nodig. En de beoordeling voor kinderapps vraagt een privacybeleid zonder
   placeholders.
3. Eerst moet `/privacy/` af zijn. Daarna is de stap klein: Bubblewrap,
   `assetlinks.json`, het gegevensformulier en de gesloten test.

Als Kaj het wil: een fase van één avond voor het pakket en `assetlinks.json`, met een
doorloopregel die controleert dat `/.well-known/assetlinks.json` bestaat en geldige JSON is.
Daarna twee weken testen.

## Bronnen

- Google Play Console Help, testvereisten voor nieuwe persoonlijke accounts:
  https://support.google.com/googleplay/android-developer/answer/14151465
- Google Play Console Help, gezinsbeleid (Families Policy):
  https://support.google.com/googleplay/android-developer/answer/9893335
- Chrome for Developers, Trusted Web Activity, Android-begrippen voor webontwikkelaars
  (assetlinks, Play App Signing):
  https://developer.chrome.com/docs/android/trusted-web-activity/android-for-web-devs
- Android Developers, snelstart Trusted Web Activities:
  https://developer.android.com/develop/ui/views/layout/webapps/guide-trusted-web-activities-version2
- Google Codelab, een PWA in de Play Store: https://developers.google.com/codelabs/pwa-in-play

Alles gemarkeerd met "na te gaan" heb ik niet zelf in de bron kunnen bevestigen.
