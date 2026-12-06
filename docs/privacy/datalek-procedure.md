# Datalek-procedure

Een datalek is elke inbraak, verlies of verkeerde verstrekking van persoonsgegevens: een
gehackte server, een database-dump in een openbare map, een mail met voortgang naar de
verkeerde ouder, een kwijtgeraakte laptop met een back-up.

## De klok
- **0 uur** — ontdekt (door Kaj, of melding van TransIP; die meldt binnen 48 uur).
- **binnen 72 uur na ontdekking door Kaj** — melden bij de Autoriteit Persoonsgegevens
  (`datalekken.autoriteitpersoonsgegevens.nl`), tenzij het lek waarschijnlijk geen risico
  geeft. Twijfel? Melden. Een melding kan later worden aangevuld of ingetrokken.
- **zonder onnodige vertraging** — de ouders mailen als het risico hoog is (bijv.
  e-mailadressen met bijnamen van kinderen op straat).

## Stappen
1. **Stoppen.** Lek dichten: map afschermen, eindpunt uitzetten (bijv. `public/account/`
   tijdelijk een 503 laten geven), wachtwoorden en databasewachtwoord wijzigen, alle
   sessies ongeldig maken.
2. **Vastleggen** in het logboek hieronder: wat, wanneer, hoeveel ouders/kinderen, welke
   gegevens, versleuteld of gehasht?
3. **Beoordelen:** is er risico voor ouders of kinderen? Gehashte tokens alleen: laag.
   E-mailadressen + bijnamen: melden. Gaat het om kinderen, eerder melden dan niet.
4. **Melden** bij de AP (binnen 72 uur) en zo nodig aan ouders: wat er gebeurd is, welke
   gegevens, wat we gedaan hebben, wat zij kunnen doen, contact via info@schaakmaatje.nl.
5. **Leren:** oorzaak oplossen, test of doorloopregel toevoegen, register en DPIA bijwerken.

## Logboek (verplicht, ook voor lekken die niet gemeld hoefden)

| Datum ontdekt | Wat | Betrokkenen (aantal) | Gegevens | Gemeld AP? | Ouders ingelicht? | Maatregel |
|---|---|---|---|---|---|---|
| — | nog geen | | | | | |
