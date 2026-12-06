# Verwerkingsregister (art. 30 AVG)

**Verwerkingsverantwoordelijke:** Kaj Rook, handelend als Schaakmaatje
(schaakmaatje.nl). Contact: info@schaakmaatje.nl. Geen functionaris
gegevensbescherming (niet verplicht).

**Verwerker:** TransIP B.V., Leiden — webhosting, database, e-mail. Verwerkersovereenkomst
getekend december 2026. Gegevens staan in Nederland/EU.

Laatst bijgewerkt: december 2026.

| # | Verwerking | Doel | Betrokkenen | Gegevens | Grondslag | Bewaartermijn | Waar |
|---|---|---|---|---|---|---|---|
| 1 | Anonieme tellingen | Zien welke lessen werken en waar kinderen vastlopen | Bezoekers | Geen persoonsgegevens: telling, pad, uur. Geen IP, cookie of ID | n.v.t. (anoniem); anders gerechtvaardigd belang | Dagbestanden ruim een jaar | `public/teller/` |
| 2 | Contactformulier | Vragen van ouders beantwoorden | Ouders | Bericht, e-mailadres (optioneel), tijdstip; gezouten IP-hash tegen misbruik | Gerechtvaardigd belang (vraag beantwoorden) | Bericht 1 jaar op de site; kopie in mailbox tot gesprek klaar is; IP-hash 2 uur | `public/teller/bericht.php`, mailbox info@ |
| 3 | Live spelen | Partij tussen twee apparaten doorgeven | Kinderen (pseudoniem) | Zetten, twee plaatjes, sleutel per kant, laatste bezoek; gezouten IP-hash tegen misbruik | Gerechtvaardigd belang / uitvoering dienst die de ouder start | 24 uur na laatste zet of bezoek; IP-hash 2 uur | `public/live/` |
| 4 | Ouderaccount | Inloggen, voortgang bewaren en tussen apparaten gelijkhouden | Ouders, kinderen | Ouder: e-mailadres, aangemaakt, laatst gezien, mailvoorkeuren. Kind: bijnaam, maatje, leeftijdsgroep, modus, voortgang (sterren, stickers, partijen, oefendagen), samenvatting voor de mail. Sessies (gehashte token, apparaatlabel) | Overeenkomst met de ouder (art. 6.1b); toestemming ouder voor gegevens van het kind (art. 8) | Tot de ouder verwijdert, of 12 maanden na laatste gebruik (na waarschuwingsmail). Inloglink 15 min, sessie tot verloop | `public/account/`, MySQL bij TransIP |
| 5 | Mails aan ouders | Voortgangsoverzicht en herinnering | Ouders (over hun kind) | E-mailadres, bijnaam, voortgangssamenvatting; logboek welke mail wanneer | Toestemming (opt-in per soort, intrekbaar via afmeldlink) | Mail-logboek 12 maanden; vervalt met het account | `public/account/`, mail via TransIP |
| 6 | Toegangslogs hosting | Beveiliging en storingen (door TransIP) | Bezoekers | IP-adres, tijd, opgevraagd pad, browser | Gerechtvaardigd belang | Volgens TransIP (nagaan) | TransIP |

**Ontvangers:** niemand behalve TransIP als verwerker. Geen doorgifte buiten de EU.
Geen advertenties, trackers of diensten van derden.

**Beveiliging (samengevat):** HTTPS; tokens alleen gehasht; inloggen zonder wachtwoord;
databasewachtwoord buiten git en buiten de webroot; prepared statements; rate-limiting
met gezouten IP-hash; dagelijkse back-up; volledig wissen op verzoek. Zie `dpia.md`.
