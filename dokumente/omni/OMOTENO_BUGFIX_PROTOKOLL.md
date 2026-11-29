# Omoteno · Bugfix-Protokoll (29.11.2026)

Zweig: `claude/audit-stabilisierung`, abgezweigt von `main` @ d3fb352.

Umfang laut Freigabe des Betreibers: **Berichte und sichere Repo-Fixes**.
- Geschäftslogik, Rechte und Migrationen sind NICHT geändert.
- Live ist nichts geändert.
- Was eine Entscheidung braucht, steht in `OMOTENO_RESTFEHLER_UND_RISIKEN.md`.

---

## F-01 · README behauptete eine automatische Prüfung, die es nicht gibt (P3, Doku)

| | |
|---|---|
| Befund | `README.md:177`: „Die Prüfung in `.github/workflows/pruefung.yml` läuft bei jedem Push mit.“ |
| Reproduktion | `ls .github` → gibt es nicht. Der alte Ist-Bericht (31.10., S. 21) sagt dasselbe. |
| Ursache | Eine Absicht wurde als Tatsache in die Anleitung geschrieben. |
| Wirkung | Wer dem README glaubt, verlässt sich auf eine Schranke, die nicht steht (CLAUDE.md §0). |
| Änderung | Der Satz sagt jetzt, dass es keine CI gibt und die Prüfungen von Hand laufen (§8). Auf Wunsch des Betreibers ist keine CI angelegt. |
| Gegenbeweis | entfällt (reiner Text) |
| Commit | a8abc37 |

## F-02 · Fünf Migrationsköpfe sagten „NOCH NICHT ANGEWENDET“, live sind sie da (P2, Doku → Risiko „doppelt einspielen“)

| | |
|---|---|
| Befund | Köpfe von `migration-baukasten-und-storno.sql`, `-bestellnummer.sql`, `-lieferung.sql`, `-restzeit.sql`, `-gerichte-vegan.sql` |
| Reproduktion (live, nur lesend) | Vorhanden sind `betriebe.hub_kacheln`, `bestellungen.storno`, `bestellungen.tagesnummer`, `bestellungen.liefer_adresse`, `gerichte.vegan`, die Funktionen `bestellung_stornieren`, `bestellung_restzeit`, `bestellung_liefern` und der CHECK `quelle` mit 'lieferung'. |
| Ursache | Nach dem Einspielen wurde der Kopf nicht nachgezogen. |
| Wirkung | Einspielen einer schon vorhandenen Fassung, die eine spätere Fassung überschreibt (CLAUDE.md §2.1, §1.4). Für `bestellung_stornieren` wäre das die alte Suche über `gast_kennung`, also genau der Fehler aus §8.1i. |
| Änderung | Nur die Kopfzeile: „LIVE (Katalog gelesen 29.11.: …) — NICHT erneut einspielen“. Kein SQL geändert. |
| Gegenbeweis | `grep -rln "NOCH NICHT ANGEWENDET" pruefungen erzeuger` ist leer, also liest keine Prüfung diese Köpfe. `git diff` zeigt nur die Kommentarzeilen. |
| Commit | a8abc37 |

## F-03 · Kopf von `migration-reservierungen-cron.sql` hätte einen zweiten Löschjob erzeugt (P2)

| | |
|---|---|
| Befund | „ENTWURF — NICHT EINGESPIELT“. Live läuft aber schon Job 5 `omoteno-reservierungen-aufraeumen`, stündlich. |
| Wirkung | Einspielen gäbe zwei Jobs auf dieselbe Funktion; die Funktion löscht. |
| Änderung | Der Nachtrag im Kopf nennt den Live-Job, seinen Takt und dass die Funktion löscht. Er sagt „NICHT einspielen“. |
| Commit | a8abc37 |

## F-04 · Köpfe von `migration-anfragen.sql` und `migration-trennung.sql` ohne Live-Stand (P3)

| | |
|---|---|
| Befund | Beide sagten „live nicht geprüft“. |
| Live | `anfragen` gibt es. `authenticated` hat dort weiter alle Rechte inkl. TRUNCATE, Teil 2 ist also nicht eingespielt. `trennungsbericht()` gibt es mit den Rückgabespalten, die master.html liest. |
| Änderung | Der gemessene Stand steht im Kopf. Der Körper von `trennungsbericht` ist NICHT verglichen, auch das steht dort. |
| Commit | a8abc37 |

## F-05 · `datenbank/pruef-bestand.sql` sah die heutigen Fehlerklassen nicht (P2, Prüfwerkzeug)

| | |
|---|---|
| Befund | Der Stand vom 12.09. prüfte vier Dinge (Fassungen einzelner Funktionen, Spalten, CHECK, quelle). Das Handout (A5) verlangte mehr: „zeigt je Objekt da/fehlt“. |
| Ursache | Die Abfrage war nicht mit den neuen Fehlerklassen mitgewachsen (CLAUDE.md §8.2). |
| Änderung | Neue Teile 5–9, alle nur lesend: Cronjobs; Tabellenrechte von anon und authenticated samt RLS; doppelte Funktionen, `definer` ohne `search_path` und anon-EXECUTE; Regeln mit `true`, Sichten ohne `security_invoker` und Löschkaskaden von `bestellungen`; Stand von acht neueren Migrationen. |
| Gegenbeweis (lokal, Postgres 16, Port 5433) | Datenbank mit eingebauten Lücken: Löschjob, TRUNCATE ohne RLS, doppelte Funktion, `definer` ohne `search_path` mit anon-EXECUTE, Regel `true`, Sicht ohne invoker, Kaskade. Jede Lücke erscheint in der Ausgabe. Nach dem Schließen aller Lücken melden die Teile 6–8 **0 Zeilen**. |
| Live | Die Abfragen der Teile 5–9 sind am 29.11. live gelaufen (einzeln, über den Connector). Die Ergebnisse stehen im Ist-Bericht §3/§4. |
| Commit | siehe `git log -- datenbank/pruef-bestand.sql` |

---

## Nicht geändert, obwohl gefunden

| Punkt | Warum nicht |
|---|---|
| `stand-anon-funktionen.sql` führt 4 entzogene Zahlungsfunktionen | Es ist die zweite Quelle für `pruef-sicherheit.js`. Kürzen gehört in einen eigenen Sicherheitsblock mit Gegenbeweis (R-15). |
| Löschjobs, TRUNCATE-Rechte, Bestellzeiten, `gericht_id`, Positionsjournal | Das sind Eingriffe in das Live-System, die Rechte oder die Geschäftslogik. Sie brauchen eine Freigabe (R-01 bis R-09). |
| Vorbestehende rote Prüfungen | Siehe Testbericht. Repariert wird nur, wo die Ursache eindeutig in einer Datei liegt und klein ist. |
