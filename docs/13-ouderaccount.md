# 13. Ouderaccount, sync en mail — plan

Status: **besloten door Kaj, december 2026** (zie §2a). Dit hoofdstuk verandert een
grondregel uit `CLAUDE.md` ("niets óver een kind naar internet"); die regel is
bijgewerkt. Bouwen begint pas als de rest van fase 0 (juridisch, mailinstellingen) af is.

## 1. Wat we willen

1. Een ouder maakt een account, zodat de voortgang niet meer aan één apparaat hangt.
2. Een **voortgangsoverzicht** per mail (wat is er geleerd, welke diploma's).
3. Een **herinnering** als er een tijd niet gespeeld is: waar het kind staat en wat het
   nog kan oefenen.

Wat níet verandert:
- **Geen inlogmuur.** De eerste les blijft zonder account; de gastvoortgang blijft
  bestaan. Het account wordt aangeboden ná een gehaalde les of diploma, en op het
  ouderscherm achter het rekenslot. Nooit aan het kind.
- **Lokaal blijft de bron.** De app werkt zonder account en offline precies zoals nu;
  het account is een reservekopie plus sync.
- **Mail gaat alleen naar de ouder**, nooit met druk op het kind: geen reeksen, geen
  "Pip mist je", geen "je raakt je sterren kwijt". Hooguit één herinnering per periode.

## 2. Besluiten voor Kaj (vóór er iets gebouwd wordt)

| # | Vraag | Advies |
|---|---|---|
| B1 | Waar draait het? Eigen PHP op TransIP of een dienst (Supabase EU)? | **Eigen PHP + SQLite op TransIP**, zoals teller, contact en live. Geen nieuwe partij, geen kosten, past bij wat er staat. Wel eerst nagaan dat `pdo_sqlite` en cronjobs in het pakket zitten. |
| B2 | Wat staat er op de server over het kind? | **Bijnaam + maatje + leeftijdsgroep + voortgang.** Geen geboortedatum, geen achternaam. De mail wordt persoonlijker met een naam ("Sam heeft…"); wil Kaj nog zuiniger, dan alleen het maatje (🦊) en blijft de naam lokaal. |
| B3 | Inloggen hoe? | **Inloglink per mail (magic link)**, geen wachtwoord. Minder te lekken, minder te vergeten. |
| B4 | Hoe gaan de mails de deur uit? | PHP `mail()` via TransIP is voor één contactbericht prima, voor wekelijkse mails aan honderden ouders matig (spammap, verzendlimieten). Eerst `mail()` + SPF/DKIM/DMARC op schaakmaatje.nl; bij groei een **EU-mailbezorger** (bijv. Brevo of Scaleway TEM). **Dat kost geld → expliciet besluit.** |
| B5 | Hoe lang bewaren? | Account zonder login of sync **12 maanden** → één waarschuwingsmail → wissen. Verwijderen kan altijd zelf, meteen en volledig. |
| B6 | Welke mails, hoe vaak? | Elk apart aan/uit, standaard **uit** tot de ouder ze aanvinkt: voortgang (maandelijks, of wekelijks naar keuze) en herinnering (na 14 dagen stilte, daarna pas weer na een nieuwe speeldag). |
| B7 | Verandert de anonieme teller? | Nee. De teller blijft los van het account en blijft anoniem; ze worden nooit aan elkaar gekoppeld. |

## 2a. Genomen besluiten (Kaj, december 2026)

- **B1** Eigen PHP op TransIP, met **MySQL** (in het pakket: 100 databases, nog 0 in
  gebruik). SQLite is daarmee niet nodig. **Cronjobs zitten ook in het pakket** (Geavanceerd →
  Cronjobs), dus de mailronde draait op TransIP zelf; de GitHub Action is niet nodig.
- **B2** Bijnaam, maatje, leeftijdsgroep en voortgang mogen op de server.
- **B3** Inloglink per mail, geen wachtwoord.
- **B4** Beginnen met de mail van TransIP (`mail()` + SPF/DKIM/DMARC), geen betaalde
  dienst. Pas bij spamproblemen of groei een EU-mailbezorger, en dan eerst aan Kaj.
- **B5** Inactief 12 maanden → waarschuwingsmail → wissen. Zelf verwijderen kan altijd.
- **B6** Elke mailsoort apart opt-in, standaard uit.
- **B7** De teller blijft anoniem en los van het account.
- **DNS**: SPF/DKIM/DMARC voor schaakmaatje.nl staan goed (Kaj, december 2026).
- **Verwerkersovereenkomst TransIP** (standaardversie v8, op naam van Kaj). Gevolgen voor
  ons: TransIP meldt een datalek binnen **48 uur**, de melding aan de AP moet binnen 72
  uur na ontdekking → er blijft soms maar een dag over (zie datalek-procedure). Kaj moet
  een privacy-aanspreekpunt invullen in het TransIP-controlepaneel (art. 4.4) en een
  aansprakelijkheidsverzekering hebben (art. 11.5).

## 3. Wat er juridisch voor nodig is

- **AVG art. 8 / UAVG**: onder 16 is toestemming van de ouder nodig. Het account is van
  de ouder; de ouder geeft toestemming bij het aanmaken (vinkje + uitleg, niet
  voorgevinkt).
- **Privacyverklaring** herschrijven (volwassen versie + kindertaalversie): welke
  gegevens, waarom, hoe lang, waar (TransIP, NL), rechten, contact.
- **Verwerkersovereenkomst** met TransIP (bieden ze standaard aan) en, bij B4, met de
  mailbezorger.
- **Verwerkingsregister** bijhouden (verplicht, één pagina) en een korte **DPIA**:
  het gaat om gegevens van kinderen en om een profiel van hun voortgang.
- **Telecommunicatiewet**: de herinnering en het overzicht zijn servicemails, maar
  vraag toch apart opt-in per soort, met **afmeldlink in elke mail** (één klik, zonder
  inloggen).
- **Code voor Kinderrechten**: geen verleidingstechnieken in de mails (zie §1). De
  layout- en schaakmeester-review lezen de mailteksten mee.
- Een datalek-procedure op één A4: wat doe je, wie meld je binnen 72 uur (AP).

## 4. Techniek

### 4.1 Server (`public/account/`, PHP + MySQL)
Tabellen: `ouder` (id, e-mail, aangemaakt, laatst_gezien, mail-voorkeuren),
`kind` (id, ouder_id, bijnaam, maatje, leeftijd, modus), `voortgang` (kind_id, json,
versie, bijgewerkt), `sessie` (gehashte token, apparaat-label, verloopt),
`inloglink` (gehashte token, verloopt na 15 min, eenmalig), `mail_log` (soort, datum —
om dubbel mailen te voorkomen).

Eindpunten: `aanvragen` (mail inloglink), `inloggen` (link → sessietoken),
`kinderen`, `sync` (GET/PUT per kind, met versienummer), `voorkeuren`, `afmelden`
(tokenlink uit de mail), `verwijderen` (alles, direct), `export` (AVG-inzage als JSON).

Beveiliging: tokens alleen gehasht opgeslagen; sessietoken in een `HttpOnly`,
`Secure`, `SameSite=Strict` cookie (functioneel, dus geen cookiebanner nodig);
rate-limiting zoals in `bericht.php` (gezouten IP-hash, twee uur); databasewachtwoord
in een configbestand buiten de webroot (of afgeschermd met `.htaccess`), nooit in git;
alleen prepared statements (PDO); dagelijkse back-up.

### 4.2 App (`src/progress/`)
- Een `account.ts` naast `store.ts`: inloggen, kind koppelen, sync.
- **Samenvoegen, niet overschrijven.** Twee apparaten kunnen tegelijk spelen. Regels:
  sterren = hoogste, `laatst` = nieuwste, stickers en verslagen bots = vereniging,
  oefendagen en partijtellingen = per dag/partij bijhouden zodat ze niet dubbel tellen
  (nu zijn het alleen totalen; dat moet eerst om). Zet de regels in één pure functie
  met eigen tests.
- Sync bij openen van de app, na elke les en bij `visibilitychange`; offline gewoon
  overslaan.
- De **samenvatting voor de mail rekent de app uit**, niet PHP: volgende les
  (`volgendeOpenLes`), oefenvoorstellen (`kiesOpfrisopgaven`/`urgentie`), behaalde
  diploma's. Die gaat mee met de sync. Zo blijft de didactische logica op één plek en
  hoeft PHP geen schaakkennis te hebben (net als nu: alleen `src/engine` kent regels).
- Ouderscherm: blok "Account" met aanmaken, inloggen, gekoppelde kinderen,
  mailvoorkeuren, gegevens downloaden, account verwijderen.

### 4.3 Mails
- Inloglink, welkom (met afmeld/verwijderuitleg), voortgangsoverzicht, herinnering,
  "je account wordt over 30 dagen gewist".
- HTML + platte tekst, huisstijl uit `docs/mail/handtekening.html`, Pip als
  afbeelding, knoppen die direct naar de juiste les of opfrisser springen
  (`/les/...`, `/opfrissen/`). Geen trackingpixels, geen klikmeting.
- Versturen via een **cronjob** op TransIP (`mailronde.php`, dagelijks; het pakket heeft
  cronjobs). Het script staat buiten de webroot of weigert alles wat niet van cron komt.

### 4.4 Controles
- `tests/`: samenvoegregels, samenvatting, mailteksten (snapshot), en een test die
  bewaakt dat de sync **alleen** de toegestane velden verstuurt (zoals
  `tests/tellen.test.ts` nu voor de teller).
- `npm run doorloop`: account aanmaken met een testmail, op tweede "apparaat" inloggen,
  voortgang zien verschijnen, account verwijderen en checken dat lokaal alles blijft.
  Plus: eerste les spelen zonder dat er ooit om een account gevraagd wordt.
- PHP lokaal testen met de bestaande PHP-opzet van live spelen.

## 5. Fasen (elk met `/release-review` voor de volgende begint)

| Fase | Inhoud | Klaar als |
|---|---|---|
| 0 | Besluiten B1–B7, `CLAUDE.md` + `docs/08`, VO TransIP, DNS, privacy-dossier (`docs/privacy/`) | **Af (december 2026).** Open bij Kaj: privacy-aanspreekpunt in TransIP, verzekering nagaan |
| 1 | Server: account + inloglink + verwijderen + export | Inloggen en volledig wissen werken, getest |
| 2 | Sync van profielen en voortgang, samenvoegregels, ouderscherm-blok | Twee apparaten, zelfde voortgang, niets dubbel |
| 3 | Voortgangsmail (opt-in) + afmeldlink + cron | Testmail komt binnen in Gmail/Outlook, niet in spam |
| 4 | Herinneringsmail met "waar sta je / wat kun je oefenen" | Max. één per stilte-periode, links springen naar de goede les |
| 5 | Bewaartermijn-opruiming + waarschuwingsmail | Inactief account wordt na 12 mnd gewist |

Ruwe omvang: fase 1–2 de grootste brok (server + samenvoegen), 3–5 elk klein. Fase 0
is vooral denk- en schrijfwerk, maar moet áf zijn: zonder kan geen enkele fase live.

## 6. Risico's

- **Mail in de spam** → B4 en SPF/DKIM/DMARC vóór fase 3.
- **Samenvoegen gaat mis** en een kind verliest sterren → lokaal is leidend, sync voegt
  alleen toe; nooit iets weghalen behalve bij expliciet verwijderen.
- **Conversie zakt** door een account-vraag → nooit vóór de eerste gehaalde les; de
  conversie-reviewer kijkt hier specifiek naar.
- **Datalek** → zo weinig mogelijk opslaan (B2), tokens gehasht, back-ups versleuteld.
- **Vertrouwen**: "geen account" staat nu als belofte op de site. Dat wordt "geen
  account nodig"; die tekst moet overal mee (startpagina, /over/, /ouders/).
