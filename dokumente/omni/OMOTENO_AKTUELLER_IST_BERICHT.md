# Omoteno · Aktueller Ist-Bericht (29.11.2026)

**Stand des Repos:** `main` @ d3fb352, Arbeitszweig `claude/audit-stabilisierung`.
**Stand live:** Supabase-Projekt `quxwweuvdqtjsdwgjdrh`, Postgres 17.6. Nur lesend gelesen am 29.11. (`select` auf den Katalog, Advisors, Liste der Edge Functions). **Nichts live geändert.**

Dieser Bericht löst `OMOTENO_IST_BERICHT.md` (31.10.) nicht ab. Er prüft dessen Aussagen erneut, und die Widersprüche stehen in §6.

**Markierungen:**
- **[L]** = am 29.11. live gemessen
- **[R]** = im Repo nachgelesen
- **[P]** = durch eine Prüfung belegt, die in dieser Sitzung gelaufen ist
- **[U]** = unbekannt bzw. von hier nicht prüfbar

---

## 1 · Architektur

| Schicht | Was | Wo |
|---|---|---|
| Ausgelieferte Seiten | Landingpage, Konto, Board (`admin`), Küche, Einkauf, Master, Marken-Studio, Start/Anfrage, Rechtstexte | `seiten/*.html` (statisch, eine Datei je Seite, Supabase-JS mit dem **anon**-Schlüssel) |
| Gast-Hub | eine Vorlage, je Kunde erzeugt | `vorlagen/hub.vorlage.html` + `markenblaetter/<slug>.json` → `erzeuger/erzeuge-hub.js` → `dist/<slug>/index.html` |
| Auslieferung | Netlify, Ordner `oeffentlich/` | `netlify.toml` (Befehl `node erzeuger/bauen.js`, Node 20), `auslieferung/_redirects`, `_headers` |
| Datenbank | Supabase Postgres, RLS, Funktionen (RPC) | 87 `datenbank/migration-*.sql` im Repo; live 150 Einträge in `supabase_migrations.schema_migrations`, der letzte vom 11.11.2026 [L] |
| Edge Functions | 14 Stück | `supabase/functions/*` (14 Ordner) = 14 live [L] |
| Zeitgesteuert | pg_cron | **4 Jobs live, keiner im Repo** [L] |
| Prüfungen | 193 `pruef-*.js`, 3 `.py`, 12 `*-lokal.sh` (Postgres 16), 17 Gegenbeweise in `pruefungen/gegen/` | `pruefungen/`. **Keine CI** (`.github/` fehlt) [R] |

---

## 2 · Funktionsmatrix

**Stati:**
- **G** = nachweislich implementiert und getestet
- **I** = implementiert, nicht ausreichend getestet
- **T** = teilweise
- **F** = nur im Frontend
- **P** = geplant, nicht implementiert
- **X** = fehlerhaft
- **U** = unbekannt bzw. nicht verifizierbar

| Bereich | Repo | Live | Beleg |
|---|---|---|---|
| Gast-Hub (Karte, Auswahl, Bestellen am Tisch) | G | I | Repo: `pruef-durchgang.js`, `pruef-zusammenspiel.js`. Live: `bestellung_aufgeben` vorhanden, die Probe läuft nicht live |
| Hub-Erzeuger (mehrere Kunden) | G | — | `erzeuge-hub.js --alle` grün [P]; `pruef-lieferung.js` |
| Preisberechnung serverseitig | G | I | `positionen_pruefen` (`migration-optionen.sql:84`) rechnet aus der Karte nach; lokal `pruef-extras-lokal.sh` 15 Preisproben grün [P] |
| Lieferung / Abholung | G | I | `bestellung_liefern`/`_abholen` live [L]; CHECK `quelle` mit 'lieferung' [L] |
| Storno, Restzeit | G | I | `bestellung_stornieren` sucht über `id = nummer::uuid` (`migration-schutz-2.sql:325`), dieselbe Naht wie im Hub; live vorhanden [L] |
| Bestellzeiten | **F** | **F** | nur `hub_stil.bestellzeiten` im Browser (`hub.vorlage.html`, `wirksameZeiten`); `bestellung_aufgeben` prüft keine Uhrzeit [R] |
| Serviceruf | G | I | `pruef-service-pult.js`, `pruef-anfragen.js`; Bremse `migration-anfragen-bremse.sql` |
| Reservierungen | T | T | `reservierung_anfragen`/`_stand` [R]; keine Tischzuordnung; **live löscht ein stündlicher Job alte Reservierungen** (§4) [L]; der Erfolgsweg ist nie gegen den Server gefahren |
| Board (Unternehmer) | G | U | `pruef-board.js`, `pruef-zentrale.js` u. a.; Bedienung nur mit gestellter Datenbank |
| Küche / Theke | G | U | `pruef-telefonbon.js`, `pruef-gericht-fertig.js` |
| Einkauf und Kosten | G | I | `pruef-einkauf.js`; DB: `pruef-einkauf-e*.sql` (lokal); Funktionen live laut Bericht 25.10. |
| Rollen und Rechte (Inhaber/Manager/Team/Küche) | G | I | `pruef-zugriffsrechte-lokal.sh` (160 Zeilen genau) [P]; „Tageszahlen“ und „Berichte“ werden NUR in der Anzeige durchgesetzt [R] |
| Master-Board | G | U | `pruef-master-*.js`; `trennungsbericht()` live vorhanden [L], aber ohne Datei im Repo verglichen |
| Konto, Anmeldung, PIN, Sperre | G | U | `pruef-admin-login.js`, `pruef-pin.js`, `pruef-sperre-ueberall.js` |
| Marken-Studio | G | — | `pruef-studio.js`, `pruef-studio-hand.js` |
| Klaviyo (Newsletter, Rückholung) | I | U | Funktionen live (v5/v7) [L]; nie gegen Klaviyo gelaufen; ob der Schlüssel gesetzt ist: [U] |
| Zahlung (Stripe) | I | **aus** | `ZAHLUNG_AN` im Code; die live-Quelle `zahlung-starten` v2 trägt die Abschaltung (am 29.11. gelesen) [L] |
| Alessia (Telefon, Vapi) | I | U | `pruef-alessia.js` führt die echte `index.ts` aus; nie mit einem echten Anruf getestet |
| KI (Übersetzen, Beleg lesen, Profi-Foto) | I | U | Edge-Proben mit gestellter API; nie gegen die echte API gelaufen |
| Push (Melden) | I | U | `swift-processor` v8 [L]; kein echter Webpush getestet |
| Verträge (AGB/AVV-Annahme) | I | **P** | `vertrag_annahmen` fehlt live [L]; `VERTRAEGE_AN` ausgeliefert aus |
| Löschfristen (90 Tage, Pseudonymisieren) | I | **P** | `aufraeumen_personendaten` fehlt live [L]; `LOESCHFRISTEN_LIVE=false` |
| Stabile Bestellpositionen (`gericht_id`) | T | T | Der Server ordnet über den NAMEN zu (`migration-optionen.sql:118`); live tragen alle 35 heutigen Positionen eine `gericht_id` [L] |
| Positionsjournal / Lagerabgang aus Bestellungen | **P** | **P** | `lagerbewegungen` kennt keinen `verbrauch` (`migration-einkauf.sql:244`) |
| Foodtruck | P | P | `betriebe.art` fehlt live (Abfrage 9 in `pruef-bestand.sql`) |
| Kundenadressen (DNS, Netlify-Alias) | G (nur `_redirects`) | **U** | `pruef-lieferung.js`; DNS und Alias stehen nicht im Repo |
| Automatische Prüfung (CI) | **fehlt** | — | `.github/` fehlt; das README behauptete eine CI (korrigiert, siehe Bugfix-Protokoll) |

---

## 3 · Datenbank live (29.11.)

### Funktionen
- 194 in `public`.
- **Keine doppelte Signatur**, kein `security definer` ohne `search_path` [L].
- 26 für `anon` ausführbar, davon 19 `security definer`. Die 19 decken sich mit `datenbank/stand-anon-funktionen.sql`, bis auf 4 Zahlungsfunktionen: Die Stand-Datei führt sie noch, live ist ihr EXECUTE seit `migration-zahlung-aus-live.sql` (31.10.) entzogen. Die Stand-Datei ist also veraltet. Das ist kein Leck.
- 131 Funktionen sind für `authenticated` ausführbar.

### Tabellenrechte, Auffälligkeiten
Gemessen mit `has_table_privilege` [L]:

| Tabelle | authenticated | anon |
|---|---|---|
| `aktionen` | INSERT, UPDATE, DELETE, **TRUNCATE** | – |
| `anfragen` | INSERT, UPDATE, DELETE, **TRUNCATE** | INSERT |
| `gerichte` | INSERT, UPDATE, DELETE, **TRUNCATE** | – |
| `master_umsaetze` | INSERT, UPDATE, DELETE, **TRUNCATE** | – |
| `push_geraete` | INSERT, UPDATE, DELETE, **TRUNCATE** | – |
| `reservierungen` | INSERT, UPDATE, DELETE, **TRUNCATE** | INSERT |
| `ereignisse` | UPDATE | INSERT |

- Jede Tabelle in `public` hat RLS an [L].
- Keine Sicht ohne `security_invoker` [L].
- **TRUNCATE kennt keine RLS:** Für diese sechs Tabellen entscheidet allein das Recht.

### Regeln mit `true`
Alle drei sind gewollte Gast-Wege [L]:
- `anfragen` „anfrage einwerfen“ (INSERT, anon)
- `betriebe` „gast liest kopfdaten“ (SELECT, anon). Spaltenrechte begrenzen dabei, was gelesen wird (`migration-betriebe-leserecht.sql`).
- `ereignisse` „ereignis gast legt an“ (INSERT, anon)

### Löschkaskaden von `bestellungen`
Drei Fremdschlüssel löschen mit, wenn eine Bestellung gelöscht wird [L]:
- `notizen`
- `push_gemeldet`
- **`zahlungen`**

### Advisors (security)
- 1 × `auth_leaked_password_protection` (WARN, AUS).
- 13 Tabellen mit RLS an, aber ohne Regel: gewollt dicht, z. B. `admin_login_schutz`.
- 19 bzw. 116 `security definer`-Funktionen sind für anon bzw. authenticated aufrufbar. Das ist die Architektur (RPC-Wege); jede anon-Funktion ist in `stand-anon-funktionen.sql` mit ihrer Bremse geführt.

### Bestand
- 22 Bestellungen, die älteste vom 31.10. (passt zum Löschjob).
- 35 Positionen, alle mit `gericht_id`.

---

## 4 · Zeitgesteuerte Jobs live (pg_cron) — keiner steht im Repo [L]

| Job | Name | Takt | Wirkung |
|---|---|---|---|
| 1 | `ereignisse-aufraeumen` | 03:30 täglich | `delete from ereignisse` älter als 30 Tage |
| 2 | `aufraeumen-bestellungen` | 03:30 täglich | **`delete from bestellungen` älter als 30 Tage**. Per Kaskade fallen `zahlungen`, `notizen` und `push_gemeldet` mit weg |
| 3 | `aufraeumen-ereignisse` | 03:35 täglich | dasselbe wie Job 1 (doppelt) |
| 5 | `omoteno-reservierungen-aufraeumen` | stündlich :07 | `reservierungen_aufraeumen()`: **löscht** offene und abgelehnte Reservierungen 2 h nach dem Wunschtermin, bestätigte nach 30 h |

- Job 5 widerspricht dem Repo: `migration-reservierungen-cron.sql` nannte sich „Entwurf, nicht eingespielt“ und hätte einen zweiten Job (04:15) angelegt. Der Kopf ist jetzt berichtigt (siehe Bugfix-Protokoll).
- Bewertung und Entscheidung: `OMOTENO_RESTFEHLER_UND_RISIKEN.md` R-01 bis R-03.

---

## 5 · Edge Functions (live gegen Repo)

| Funktion | live | JWT am Tor | Repo zuletzt | Bemerkung |
|---|---|---|---|---|
| alessia-bestellung | v1 · 10.10. | aus (eigenes Geheimnis `x-vapi-secret`) | 10.10. | passt |
| beleg-lesen | v3 · 25.10. | an | 24.10. | passt |
| gericht-bild | v3 · 25.10. | an | 24.10. | passt |
| klaviyo-ereignis-melden | v5 · 09.10. | aus (Trigger-Geheimnis) | 09.10. | passt |
| klaviyo-profil-melden | v5 · 09.10. | aus (Trigger-Geheimnis) | 09.10. | passt |
| master-zugang | v1 · 25.09. | an | 25.09. | passt |
| melden (`swift-processor`) | v8 · 11.11. | aus (liest nur die id, holt den Inhalt selbst) | 10.11. | passt |
| newsletter-uebersicht | v2 · 09.10. | an | 09.10. | passt |
| newsletter-vorlage-setzen | v1 · 11.11. | an | 11.11. | passt |
| newsletter-vorrat-auffuellen | v7 · 09.10. | an | 09.10. | passt |
| stripe-webhook | v2 · 31.10. | aus (Stripe-Unterschrift) | 26.10. | live jünger als das letzte Repo-Commit [U] |
| team-zugang | v4 · 25.10. | an | 24.10. | passt |
| uebersetzen | v9 · 25.10. | an | 24.10. | passt |
| zahlung-starten | v2 · 31.10. | aus | 26.10. | Quelle am 29.11. gelesen: Abschaltung `ZAHLUNG_AN`, CORS und Rückkehradresse wie im Repo (Merkmale verglichen, kein Bytevergleich) |

- „passt“ heißt: Das Datum der Live-Fassung liegt zu einem Repo-Commit. Ein Inhaltsvergleich ist das NICHT.
- Ob die Secrets gesetzt sind (Stripe, Klaviyo, Vapi, Anthropic, fal, VAPID): [U]. Der Katalog zeigt das nicht.

---

## 6 · Widersprüche zwischen Dokumenten und Bestand

| Aussage | Wo | Tatsächlich |
|---|---|---|
| „Die Prüfung in `.github/workflows/pruefung.yml` läuft bei jedem Push“ | `README.md:177` | `.github/` fehlt [R]. Korrigiert |
| „NOCH NICHT ANGEWENDET“ | Köpfe von `migration-baukasten-und-storno`, `-bestellnummer`, `-lieferung`, `-restzeit`, `-gerichte-vegan` | live vorhanden [L]. Korrigiert |
| „Entwurf, nicht eingespielt“ | `migration-reservierungen-cron.sql` | ein Aufräumjob läuft live schon stündlich [L]. Kopf berichtigt |
| „ob live eine Fassung existiert, ist nicht geprüft“ | `migration-trennung.sql` | `trennungsbericht()` existiert live, die Rückgabespalten passen [L]; der Körper ist nicht verglichen |
| 43 von 73 Positionen ohne `gericht_id` (S10) | `OMOTENO_IST_BERICHT.md:82` | heute 35/35 mit id [L]. Die alten Zeilen hat Job 2 gelöscht; die Ursache (Zuordnung über den Namen) besteht weiter [R] |
| Liste „~18 Tabellen“ mit zu breiten Rechten | `CLAUDE.md` §2.3f, `checkliste-live-und-kunden.md` | live sind es noch **sechs** mit TRUNCATE (§3); der Rest wurde durch `migration-grant-engen.sql` u. a. verengt |
| `pruef-bestand.sql` „zeigt da/fehlt je Objekt“ | `HANDOUT-OFFENE-FUNKTIONEN.md` A5 | deckte nur Objekte bis September ab. Erweitert um die Teile 5–9 |
| `loeschfristen` einspielen | `checkliste-live-und-kunden.md:51` | gegen die Übergabe vom 11.11., die es bewusst zurückhält; bleibt eine Entscheidung (R-01) |

---

## 7 · Untersucht

### Dateien (gelesen bzw. durchsucht)
- **Doku:** `CLAUDE.md`, `README.md`, `dokumente/HANDOUT-OFFENE-FUNKTIONEN.md`, `dokumente/UEBERGABE-NEUER-CHAT.md`, `dokumente/omni/OMOTENO_IST_BERICHT.md`, `dokumente/omni/OMOTENO_UMSETZUNGSPLAN.md`, `dokumente/checkliste-live-und-kunden.md`.
- **Datenbank:** `datenbank/pruef-bestand.sql`, `datenbank/stand-anon-funktionen.sql`, alle Köpfe von `datenbank/migration-*.sql`, insbesondere die Funktionskörper in `migration-schutz-2.sql` (`bestellung_stornieren`), `migration-gutschein-sicher.sql` (`bestellung_aufgeben`), `migration-optionen.sql` (`positionen_pruefen`), `migration-einkauf.sql` (`lagerbewegungen`), `migration-loeschfristen.sql`, `migration-grant-engen.sql`, `migration-bestellungen-spaltenrechte.sql`, `migration-anfragen.sql`, `migration-reservierungen-cron.sql`, `migration-trennung.sql`, `migration-notizen.sql` (Reservierung).
- **Code und Konfiguration:** `vorlagen/hub.vorlage.html` (Positionen, Bestellzeiten, `LOESCHFRISTEN_LIVE`), `seiten/admin.html` (Reservierungen), alle 14 `supabase/functions/*/index.ts` (Kopf und Authentifizierung), `netlify.toml`, `.mcp.json` (nur Platzhalter).
- **Secrets-Suche über das ganze Repo und die Git-Historie:**
  - Gesucht nach `sk_live_`, `sk-ant-`, `sb_secret_`, `service_role`-JWT, `pk_`, `whsec_`: kein echtes Geheimnis gefunden.
  - Alle JWTs im Repo tragen `role:anon`.

### DB-Objekte (live, nur lesend)
- Katalog: `cron.job`, `pg_proc` (alle 194), `pg_policies`, `pg_class`/Rechte (alle Tabellen und Sichten in `public`), `pg_constraint` (Fremdschlüssel auf `bestellungen`, `bestellungen_quelle_check`), `information_schema.columns` (Stichproben), `supabase_migrations.schema_migrations`.
- Inhalte: Zählungen auf `bestellungen` und `positionen`.
- Funktionskörper: `reservierungen_aufraeumen`, `bestellung_stornieren` (Suchmuster), Edge Function `zahlung-starten`.
- Advisors (security), Liste der Edge Functions.
