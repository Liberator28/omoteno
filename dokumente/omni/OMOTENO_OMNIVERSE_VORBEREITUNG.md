# Omoteno · Vorbereitung auf das Ökosystem (Intelligence, Network, Growth)

Stand 29.11.2026. **Dieses Dokument stellt nur fest. Es baut nichts, und es legt keine Tabelle oder Funktion an.**

Für jedes Modul steht hier, was heute schon trägt (mit Beleg) und was vorher entstehen muss.

**Belegarten:**
- **[L]** = live gelesen
- **[R]** = im Repo

---

## Grundsatz

Alle drei Module setzen voraus, dass die Daten eines Betriebs **vollständig**, **dauerhaft** und **zuordenbar** sind. Heute scheitert jede Zeitreihe an R-01: Bestellungen werden nach 30 Tagen gelöscht [L]. Bevor irgendein Modul beginnt, steht die Entscheidung R-01 an (siehe `OMOTENO_RESTFEHLER_UND_RISIKEN.md`).

---

## 1 · Omoteno Intelligence (verlässliche Betriebsdaten, Empfehlungen)

| Voraussetzung | Heute vorhanden | Fehlt |
|---|---|---|
| Vollständige Bestellhistorie | `bestellungen` mit Positionen, Quelle und Zeit [R] | **Aufbewahrung über 30 Tage** (R-01); der Löschjob vernichtet auch `zahlungen` [L] |
| Stabile Produktreferenz | `gericht_id` wird vom Server ergänzt; heute 35/35 [L] | Zuordnung über die id statt über den Namen (R-08); Gerichte versioniert (Preis, Name zum Zeitpunkt der Bestellung) |
| Abschluss einer Bestellung als eindeutiges Ereignis | Stände `status`, `kueche_fertig_um`, `gebracht_um` [R] | Ein einmaliger, unveränderlicher Abschluss je Bestellung (Plan P2.2, R-09) |
| Kosten und Verbrauch | Einkauf mit Belegen, Artikeln, Preisen und Rezepturen; `gericht_kalkulation`, `wareneinsatz_theoretisch` [R, `migration-einkauf*.sql`] | tatsächlicher Verbrauch (`lagerbewegungen.art = verbrauch` fehlt) |
| Zeitreihen | Tageszahlen werden im Board aus `bestellungen` gerechnet [R] | Tageswerte als Verdichtung (eine Zeile je Betrieb und Tag), damit Löschen und Pseudonymisieren die Reihe nicht zerstören |
| Ziele und Vergleich | `betriebe.ziele` (Umsatzziele), `team_ziele` [R] | – |
| Nachvollziehbare Empfehlungen | KI-Aufrufe mit Kostenbuchung (`ki_nutzung`, `ki_preise`, `ki_budget`) [R, `migration-ki-nutzung.sql`] | Protokoll „Empfehlung → Entscheidung → Wirkung“; heute gibt es keine Empfehlungsobjekte |
| Änderungsverlauf | `protokoll` (wer hat was geändert) [R, `migration-protokoll.sql`] | – |

---

## 2 · Omoteno Network (Betriebe miteinander, ausdrückliche Freigaben)

| Voraussetzung | Heute vorhanden | Fehlt |
|---|---|---|
| Sichere Identität des Betriebs | `betriebe` mit `slug` und `zustand`; Mitglieder mit Rolle und Rechten (`betrieb_mitglieder.rechte`, `hat_recht`, `betriebe_mit_recht`) [R, `migration-zugriffsrechte.sql`] | ein verifiziertes Unternehmensprofil (Rechtsträger, Prüfstand) |
| Unternehmen mit mehreren Standorten | `organisationen`, `organisation_mitglieder`, `zentrale_vergleich`, `rezeptur_uebertragen` (Ketten) [R, `migration-einkauf.sql`, `-e4.sql`] | – |
| Mandantentrennung | RLS auf jeder Tabelle [L]; `trennungsbericht()` live [L]; Proben `pruef-zugriffsrechte-lokal.sh` [R] | Ein Live-Lauf von `pruef-rechte.sql` (R-14); TRUNCATE auf sechs Tabellen entziehen (R-04) |
| Getrennte öffentliche und vertrauliche Daten | Spaltenrechte für anon auf `betriebe` (`migration-betriebe-leserecht.sql`), Sicht `betriebe_oeffentlich` (invoker) [L] | eine ausdrückliche Einteilung je Spalte „öffentlich / im Netzwerk / vertraulich“ |
| Ausdrückliche Freigaben zwischen Betrieben | – | ein Freigabe-Objekt (Geber, Nehmer, Umfang, Frist, Widerruf), geprüft in jeder Regel. Muster: `betriebe_mit_recht`, das die Menge einmal bildet (§2.3h) |
| Regionale Vernetzung | Anschrift im Markenblatt [R] | Ort als strukturierte Daten in der Datenbank |

---

## 3 · Omoteno Growth (Lernen, Team, Führung)

| Voraussetzung | Heute vorhanden | Fehlt |
|---|---|---|
| Personen im Team | `betrieb_mitglieder` mit Rolle; Einladung über `team-zugang` [R] | Profile (Lernstand, Einwilligung) |
| Aufgaben und Ziele | `team_ziele`, `team_aufgaben`, `team_erfolge` mit Freigabe durch den Inhaber [R, `migration-zugriffsrechte.sql`] | – |
| Wissen im Produkt | die Anleitung im Board (`AN_WIKI`), die Tour [R] | Inhalte außerhalb der Bedienung; Freiwilligkeit und Datenschutz für Lernangebote |
| Führungskräfte | Rolle `manager` mit einzeln freigegebenen Rechten [R] | – |

---

## 4 · Reihenfolge, die der Bestand vorgibt

1. **R-01 entscheiden.** Ohne Aufbewahrung gibt es keine Zeitreihe.
2. **Stabile Referenzen:** Die `gericht_id` vom Hub schicken (R-08), dann den Abschluss je Bestellung festhalten (R-09).
3. **Tagesverdichtung** je Betrieb, die Pseudonymisieren übersteht.
4. **Rechte schließen** (R-04) und `pruef-rechte.sql` live einmal fahren (R-14). Network darf nicht auf einem Bestand beginnen, dessen Rechte breiter sind als die Regeln.
5. Erst dann das Freigabe-Objekt für Network und die Empfehlungsobjekte für Intelligence entwerfen.
