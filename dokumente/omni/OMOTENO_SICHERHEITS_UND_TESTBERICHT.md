# Omoteno · Sicherheits- und Testbericht (29.11.2026)

Am Live-System habe ich nur gelesen, verändert ist dort nichts. Alle Prüfläufe fanden lokal statt, in kopflosem Chromium (Playwright) und auf einem lokalen Postgres 16.

**Kennzeichnung:**
- **[L]** = am 29.11. live gelesen
- **[R]** = im Repo nachgelesen
- **[P]** = durch einen Prüflauf in dieser Sitzung belegt

---

## 1 · Sicherheit

### 1.1 Mandantentrennung
| Frage | Befund | Beleg |
|---|---|---|
| Hat jede Tabelle RLS? | ja, jede Tabelle in `public` | [L] `pg_class.relrowsecurity` |
| Gibt es Regeln, die alles erlauben? | 3 mit `true`, alle für Gäste gedacht (Anfrage einwerfen, Kopfdaten lesen, Ereignis anlegen) | [L] `pg_policies` |
| Umgeht eine Sicht die RLS? | nein, keine Sicht ohne `security_invoker` | [L] |
| Liest ein Betrieb Daten eines anderen? | nein, für die gemessenen Wege | [P] `pruef-zugriffsrechte-lokal.sh`: 160 Zeilen exakt, fremder Betrieb, Kette, PIN-Haus, Leistung bei 200 001 Zeilen |
| Ändert ein Betrieb fremde Bestellungen? | nein | [P] `pruef-bestellungen-spaltenrechte-lokal.sh`: 21 Proben, fremder Betrieb trifft 0 Zeilen; nur 9 Zustandsspalten schreibbar |
| Sind Master und Betreiber getrennt? | ja | [P] `pruef-gericht-fertig-lokal.sh` S50 und `pruef-anfragen-trennung-lokal.sh` (Bericht nur für den Master); `trennungsbericht()` live vorhanden [L] |
| Sehen Team und Küche Finanzzahlen? | über Einkauf, Belege und Kalkulation nicht; Bestellsummen ja, weil Küche und Board die Bons brauchen | [P] Zugriffsrechte-Probe; [R] Grenze dokumentiert in `dokumente/zugriffsrechte.md` → R-07 |
| Lesen Lager-Mitglieder Werte in Euro? | ja (`darf_lager`) | [R] → R-05 |
| Ist die Trennung live gemessen? | **nein**: `pruef-rechte.sql` ist nie live gelaufen | → R-14 |

### 1.2 Datenbankrechte
- **TRUNCATE** für `authenticated` gibt es noch auf `aktionen`, `anfragen`, `gerichte`, `master_umsaetze`, `push_geraete` und `reservierungen` [L], siehe R-04. Kein Code im Repo ruft TRUNCATE (`grep -rni truncate seiten vorlagen supabase/functions` liefert nichts).
- **Funktionen:**
  - Keine doppelte Signatur und kein `security definer` ohne `search_path` [L].
  - anon darf 19 `definer`-Funktionen aufrufen, jede mit Bremse oder namentlicher Begründung in `datenbank/stand-anon-funktionen.sql`; dazu kommen 7 harmlose `invoker`-Helfer [L].
  - Die 4 Zahlungsfunktionen sind live entzogen; die Stand-Datei führt sie noch (R-15).
- **Spaltenrechte auf `bestellungen`:** UPDATE nur auf 9 Zustandsspalten (`migration-bestellungen-spaltenrechte.sql`), live seit 25.10. Lokal belegt mit 21 Proben [P].

### 1.3 Bestellungen und Preise
- **Preis vom Server:** `positionen_pruefen` rechnet aus der Karte nach [R]. Belegt durch 15 Preisproben mit gefälschtem Betrag, korrigiert gegen die echte Funktion [P] (`pruef-extras-lokal.sh`).
- **Doppelte Bestellung:** Die Quittungsnummer `gast_kennung` liegt unter UNIQUE; `bestellung_aufgeben` gibt bei bekannter Nummer die vorhandene id zurück [R] (CLAUDE.md §1.1a).
- **Storno:** `bestellung_stornieren` sucht über `id = nummer::uuid` (`migration-schutz-2.sql:325`), passend zum Hub. Live enthält der Körper `gast_kennung` nicht mehr [L]. Die Naht (§8.1i) hält damit.
- **Löschen vernichtet Geschäfts- und Finanzdaten:** **ja**. Job 2 löscht nach 30 Tagen, per Kaskade auch `zahlungen` [L] → **R-01 (P0)**.
- **Bestellzeiten:** Der Server prüft sie nicht [R] → R-06.
- **Tischpflicht, Bremsen, Quarantäne:** [P] `pruef-tischpflicht-lokal.sh` (vorher/nachher exakt).

### 1.4 Edge Functions
- Live gibt es 14, im Repo 14 [L]. 6 davon laufen ohne JWT am Tor, jede mit eigenem Schutz:

| Funktion | Schutz |
|---|---|
| Alessia | Geheimnis im Kopf der Anfrage |
| beide Klaviyo-Melder | Trigger-Geheimnis |
| `stripe-webhook` | HMAC der Stripe-Unterschrift |
| `zahlung-starten` | `ZAHLUNG_AN`, Betrag aus der Datenbank, Rückkehr nur `*.omoteno.de` |
| `melden` | liest nur die id und holt den Inhalt selbst |

- **Weiterleitung / SSRF:**
  - `zahlung-starten` lässt als Rückkehr nur `https://(sub.)omoteno.de/` bzw. `/h/<slug>/` zu (live-Quelle am 29.11. gelesen).
  - Bilder im Hub kommen nur aus dem eigenen Speicher ([P] `pruef-haertung.js`).
- **XSS:** jede Live-Spalte vergiftet ([P] `pruef-einschleusung.js`); CSP mit dem eigenen Projekt ([P] `pruef-sicherheit.js`).

### 1.5 Secrets
- **Repo und Git-Historie durchsucht:** kein `sk_live_`, kein `sk-ant-`, kein `sb_secret_`, kein `service_role`-JWT.
- **Alle JWTs** in `seiten/`, `vorlagen/` und `dist/` tragen `role:anon`. Das ist der öffentliche Schlüssel, gewollt so.
- **`pk_…`, `whsec_…`, `sk_test_GEHEIM`** stehen nur als Attrappen in Prüfungen.
- **`.mcp.json`** enthält nur einen Platzhalter `${SUPABASE_ACCESS_TOKEN}`.
- **Ob die Secrets in Supabase gesetzt sind,** zeigt der Katalog nicht.

### 1.6 Auth
- Der Leaked-Password-Schutz ist **aus** (Advisor WARN) [L] → R-10.
- Registrierung, Site URL und Mailversand stehen nicht im Repo; von hier aus nicht prüfbar.

---

## 2 · Testläufe 29.11.

### 2.1 Was lief
- **Playwright:** alle 193 `pruefungen/pruef-*.js`, jede einzeln mit Zeitgrenze, auf `dist/` frisch erzeugt (`erzeuge-hub.js --alle`, `bauen.js`). Erster Lauf auf drei parallelen Läufern; jede rote Prüfung danach einzeln, ohne Last.
- **Python:** `pruef-datei.py` auf allen 18 Seiten und Hubs, `pruef-board-sprache.py`, `pruef-lizenzen.py`.
- **Postgres 16 lokal:** alle 12 `*-lokal.sh`.
- **`pruef-bestand.sql`:** lokal mit Gegenbeweis, live (nur lesend) als Einzelabfragen.

### 2.2 Ergebnis

| Gruppe | Anzahl | grün | rot | nicht lauffähig | übersprungen |
|---|---|---|---|---|---|
| `pruef-*.js`, erster Lauf | 193 | 167 | 26 | 0 | 0 |
| davon einzeln nachgelaufen (§2.3) | 26 | 14 | 12 | 0 | 0 |
| nach den Korrekturen (§2.4) | 12 | 11 | 1 (`pruef-tour`, siehe §2.5) | 0 | 0 |
| `*-lokal.sh` (Postgres 16) | 12 | 12 | 0 | 0 | 0 |
| Python-Prüfungen | 3 | 3 | 0 | 0 | 0 |
| `pruef-datei.py` je Datei | 18 | 18 | 0 | 0 | 0 |

**Probenzahlen der lokalen Datenbankläufe** (alle grün):

| Prüfung | Proben |
|---|---|
| anfragen-trennung | 28 |
| bestellungen-spaltenrechte | 21 |
| bloecke | 16 Zeilen |
| extras | 19 Fälle + 15 Preisproben |
| gericht-fertig | 34 |
| ki-nutzung | 53 |
| kunde-anlegen | alles grün |
| saalplan | 143 Zeilen |
| tischpflicht | vorher und nachher exakt |
| vertraege | 19 |
| zahlungen | 116 |
| zugriffsrechte | 5 + 160 Zeilen, Leistung bei 200 001 Zeilen |

`pruef-aktion-stil` (170 Proben) lief zu Ende und meldete „keine Fehler“. Wegen des Wechsels auf parallele Läufer fehlt ihm nur die Zeile mit dem Exit-Code; er ist als grün gezählt.

### 2.3 Warum 14 der 26 im Nachlauf grün wurden
- **Messfehler von mir:** In `dist/` und `oeffentlich/h/` lag noch der Hub `essbar` vom Zweig `claude/kunde-essbar`. Auf `main` gibt es dazu kein Markenblatt. Nicht ausgeliefert, aber von den Prüfungen mitgemessen. Rot wurden dadurch `pruef-farbschema` (kein Markenblatt), `pruef-lieferung` (keine Adresse) und `pruef-kartenstil` (0 Gerichte).
  - Nach dem Entfernen der lokalen Reste waren alle drei grün.
  - **Lehre:** `erzeuge-hub.js --alle` räumt Ordner verschwundener Markenblätter nicht weg (R-19).
- **Last:** Drei Läufer parallel auf 4 Kernen. Die übrigen 11 wurden einzeln grün: app-gefuehl, blatt-zu, board-luft, demo, eindruecken, kompakt, kopfbild, lichtliste, preisangaben, startseite, ueberdeckt. Das ist kein Freispruch der Prüfungen, aber auch kein Befund am Produkt (§8.1r).

### 2.4 Die 12, die auch einzeln rot waren: Ursache und Behebung

| Prüfung | Ursache | Art | Behoben |
|---|---|---|---|
| pruef-kacheln | Der ICONS-Block war in Hub, Board und Studio ungleich: `ff1cc6d` (11.11.) hatte `box` nur in die Vorlage geschrieben | **echter Fehler (geteilter Block)** | ja, Block angeglichen, Commit dcd2e75 |
| pruef-klaviyo | Das Board geht in den Vollbildmodus; danach wirft `setViewportSize` | Prüfung | ja, Vollbild abgeklemmt (§3.8) |
| pruef-leistenpille | dasselbe | Prüfung | ja |
| pruef-saal-belegung | verlangte den Kopf „NICHT EINGESPIELT“; die Migration ist seit 11.11. live ([L] `tisch_belegung` vorhanden) | Prüfung veraltet | ja |
| pruef-leiste-hub | hielt das Glaslicht im `::before` (Flüssigglas 13.11.) für die alten Wellen | Prüfung veraltet | ja, mit Gegenbeweis (alte Regel eingespritzt → rot) |
| pruef-glas | verlangte Glas hinter den Chips; seit 18.11. gilt „kein Streifen“ (§4.5) | Prüfung veraltet | ja, mit Gegenbeweis (blur eingespritzt → 5 × rot) |
| pruef-c3-schrift-farben | verglich `style` als Zeichenkette; gleiche Angaben in wechselnder Reihenfolge | Messfehler | ja, als Menge |
| pruef-hub-projekte | las `#wzWahlen`, das es seit dem Ladeschirm (10.11.) nicht mehr gibt | Prüfung veraltet | ja |
| pruef-karte-leiste | maß nach festen 900 ms mitten im weichen Rollen | Messfehler (§8.1j) | ja, wartet auf das Ende; zweimal grün |
| pruef-profifoto | verlangte „große Fassung nie geladen“; `bilderStufe2()` lädt sie seit 10./16.11. absichtlich vor | Prüfung veraltet | ja, jetzt „klein zuerst“ |
| pruef-zahlung-board | maß den gemalten 36-px-Kreis statt der 44-px-Tippfläche (Leiste oben, 09./10.11.) | Prüfung veraltet | ja |
| pruef-tour | 4/1168: ein kurzer Fingerzug auf dem Rad springt drei Schritte statt einen; dazu zwei Proben im Arabischen | **offen**, siehe §2.5 | – |

### 2.5 pruef-tour
**Rot, nicht behoben, keine Regression.**
- In vier `git worktree` lief dieselbe Prüfung auf `32ba3c9` (13.11., zuletzt geändert), `0aaa78e`, `4454b80` und `6b2fc4b`. Jedes Mal fielen genau dieselben 4 von 1168 Proben durch.
- Damit ist kein späterer Commit die Ursache.
- **Rot sind:**
  - zweimal „Finger auf dem Rad nach oben → genau EIN Schritt weiter“: Es kommen drei Schritte;
  - „nach oben wischen führt auch im Arabischen weiter“;
  - „Pfeil links = weiter (gespiegelt)“.
- **Ursache ungeklärt.** Möglich sind ein Wurf-Tempo, das CDP ohne Zeitabstand zwischen den `touchMove` erzeugt (dann misst die Prüfung die Umgebung), oder ein echtes Überschießen des Rads.
- Getrennt werden kann das nur mit gestaffelten Touch-Zeiten und auf einem Gerät → R-20.

### 2.6 Was die Prüfungen NICHT belegen
- Keine Prüfung läuft gegen Stripe, Klaviyo, Vapi, Anthropic, fal oder Webpush; alle stellen die Antworten nach.
- Keine Prüfung läuft gegen die Live-Datenbank. `pruef-rechte.sql` und `pruef-missbrauch.sql` warten auf den Betreiber.
- Kein Safari und kein iPhone; alles läuft in Chromium.
- Es gibt keine CI. Grün gilt für diesen Lauf am 29.11., nicht für den nächsten Push.
