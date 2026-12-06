# Risicoanalyse ouderaccount (DPIA, art. 35 AVG)

December 2026. Een DPIA is hier waarschijnlijk niet strikt verplicht (kleinschalig, geen
gevoelige gegevens, geen profilering met rechtsgevolg), maar het gaat om kinderen en de
AP raadt hem dan aan. Dit is de korte versie; herzien bij elke uitbreiding van het account.

## 1. Wat en waarom
Ouders maken vrijwillig een account (e-mailadres) zodat de voortgang van hun kind niet
aan één apparaat hangt, en kunnen kiezen voor een voortgangsmail en een herinnering.
Details: `docs/13-ouderaccount.md`, register nr. 4 en 5.

## 2. Noodzaak en evenredigheid
- **Vrijwillig.** De app werkt volledig zonder account; er wordt nooit om gevraagd vóór
  de eerste gehaalde les, en nooit aan het kind.
- **Minimaal.** Van het kind alleen bijnaam, maatje, leeftijdsgroep en voortgang. Geen
  geboortedatum, achternaam, foto, locatie, school of vrije tekst behalve de bijnaam.
- **Alleen de ouder** heeft een e-mailadres en ontvangt mail.
- **Geen profilering met gevolgen.** De "wat kun je oefenen"-suggestie is dezelfde
  didactische berekening die de app nu lokaal doet; er volgt geen beslissing over het kind.
- **Rechten:** inzage/export (JSON), verbeteren (ouderscherm), verwijderen (direct en
  volledig, zelf), bezwaar tegen mail (afmeldlink, één klik).

## 3. Risico's en maatregelen

| Risico | Kans | Impact | Maatregel | Rest |
|---|---|---|---|---|
| Inbraak op de server, database lekt | Klein | Middel: e-mailadressen + bijnamen + voortgang | Prepared statements, tokens gehasht, geen wachtwoorden opgeslagen, config buiten webroot, updates PHP via TransIP, minimale gegevens | Laag |
| Iemand logt in als een ander | Klein | Middel | Inloglink 15 min, eenmalig, gehasht; rate-limit op aanvragen; sessiecookie HttpOnly/Secure/SameSite=Strict | Laag |
| Mail aan verkeerd adres (typfout ouder) | Middel | Klein: bijnaam + voortgang | Account pas actief na klik op de inloglink (dubbele bevestiging); geen voortgang in de eerste mail | Laag |
| Kind maakt zelf een account | Middel | Klein | Aanmaken achter het rekenslot; uitleg en toestemming gericht aan de ouder | Laag |
| Druk op het kind via mail of herinnering | Middel | Middel (Code voor Kinderrechten) | Mails alleen aan ouder, opt-in, max. één herinnering per stilte, geen reeksen of schuldgevoel; reviewers lezen mailteksten | Laag |
| Gegevens langer bewaard dan nodig | Middel | Klein | Automatisch wissen na 12 maanden stilte; mail-logboek 12 maanden | Laag |
| Koppeling met anonieme teller | Klein | Middel (teller niet meer anoniem) | Nooit koppelen; account-ID gaat nooit mee met een telling; test bewaakt de lijst | Laag |
| Back-up lekt | Klein | Middel | Back-up versleuteld, alleen bij TransIP of versleuteld lokaal bij Kaj | Laag |
| Lek wordt te laat gemeld | Klein | Middel | `datalek-procedure.md`; TransIP meldt binnen 48 uur | Laag |

## 4. Oordeel
Restrisico laag. Voorafgaande raadpleging van de AP is niet nodig. Doorgaan, mits alle
maatregelen hierboven in fase 1–5 gebouwd en getest zijn vóór livegang.
