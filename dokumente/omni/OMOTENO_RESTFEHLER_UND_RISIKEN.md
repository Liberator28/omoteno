# Omoteno · Restfehler, Risiken, offene Betreiberentscheidungen (29.11.2026)

Alles hier ist **nicht behoben**. Jeder Punkt ist einer von beiden:
- ein Eingriff in das Live-System. Den macht nur der Betreiber, nach Freigabe.
- eine Änderung an Geschäftslogik oder Rechten. Die braucht erst Befund, dann Vorschlag, dann Freigabe.

Die SQL-Zeilen unten führt der Betreiber selbst im SQL-Editor aus. Sie stehen hier als Vorlage, und **ich habe keine davon ausgeführt**.

**Belegarten:**
- **[L]** = live am 29.11. gelesen
- **[R]** = im Repo
- **[U]** = unbekannt

---

## P0 · kritisch

### R-01 · Ein nächtlicher Job löscht alle Bestellungen nach 30 Tagen, Zahlungen mit
- **Befund [L]:** `cron.job` 2 `aufraeumen-bestellungen`, täglich 03:30: `delete from bestellungen where zeitpunkt < now() - interval '30 days'`.
  - Per Fremdschlüssel mit `on delete cascade` fallen `zahlungen`, `notizen` und `push_gemeldet` mit weg.
  - Live sind noch 22 Bestellungen da, die älteste vom 31.10.
  - Der Job steht in **keiner** Datei des Repos.
- **Wirkung:**
  - Umsatz-, Storno- und Zahlungsbelege gehen nach 30 Tagen verloren. Aufbewahrungspflichten (AO/GoBD, nach Belegart bis 8 bzw. 10 Jahre) sind damit nach heutigem Stand nicht erfüllbar.
  - Die Auswertung und jede künftige Zeitreihe (Omoteno Intelligence) haben höchstens 30 Tage Gedächtnis.
  - Das Datenschutzziel (Personendaten kurz halten) wird mit dem Löschen des ganzen Datensatzes überschossen.
  - **Ehrliche Grenze:** Ob die Belege bei Omoteno oder in der Kasse des Betriebs aufbewahrt werden müssen, ist eine Frage an den Steuerberater, keine technische.
- **Optionen:**
  1. Pausieren und nichts weiter tun.
  2. Pausieren, danach auf 90 Tage umstellen (`recht/11` C).
  3. Pausieren, danach **pseudonymisieren statt löschen**: Personendaten leeren, Beleg behalten. Das ist der Entwurf `datenbank/migration-loeschfristen.sql`, lokal getestet und nicht live.
- **Empfehlung:** Erst pausieren, dann Option 3, nach Rücksprache mit dem Steuerberater.
- **Schritt des Betreibers** (pausiert nur, löscht nichts, rückgängig mit `active := true`):
  ```sql
  select cron.alter_job(2, active := false);
  select jobid, jobname, active from cron.job order by jobid;   -- nachlesen
  ```

### R-02 · Ein zweiter Lösch-Weg: Reservierungen stündlich
- **Befund [L]:** Job 5 `omoteno-reservierungen-aufraeumen` läuft `7 * * * *` und ruft `reservierungen_aufraeumen()` auf.
  - Die Funktion löscht offene und abgelehnte Reservierungen 2 h nach dem Wunschtermin, bestätigte nach 30 h.
  - Herkunft unbekannt: `migration-reservierungen-cron.sql` hätte einen **anderen** Job (04:15) angelegt.
- **Wirkung:** Es bleibt kein Verlauf, wer wann reserviert hat; No-Show-Auswertungen sind unmöglich. Für Personendaten ist das kurz und unkritisch.
- **Entscheidung:** Behalten (Datensparsamkeit) oder auf Pseudonymisieren umstellen.
- **Nicht tun:** `migration-reservierungen-cron.sql` einspielen. Dann liefen zwei Jobs; der Kopf der Datei sagt das jetzt.

### R-03 · Doppelter Ereignis-Job
- **Befund [L]:** Die Jobs 1 (03:30) und 3 (03:35) führen denselben Befehl `delete from ereignisse … 30 days` aus.
- **Wirkung:** Gering, weil der zweite nichts mehr findet. Unordnung im Bestand.
- **Schritt des Betreibers:** `select cron.unschedule(3);`
  - Vorher entscheiden, ob 30 Tage für `ereignisse` gewollt sind; sie sind Grundlage der Besuchszählung.

---

## P1 · hoch

### R-04 · `authenticated` darf sechs Tabellen leeren (TRUNCATE) und frei schreiben
- **Befund [L]:** `aktionen`, `anfragen`, `gerichte`, `master_umsaetze`, `push_geraete` und `reservierungen` haben für `authenticated` INSERT, UPDATE, DELETE und **TRUNCATE**.
- **Wirkung:**
  - **TRUNCATE prüft keine RLS.** Ob PostgREST es ausführt, entscheidet allein das Recht. Über die REST-Schnittstelle gibt es keinen TRUNCATE-Weg; über eine Funktion oder einen künftigen Zugang (SQL, Verbindungs-Pooler mit Rolle) aber schon.
  - Für INSERT, UPDATE und DELETE hält heute die RLS (CLAUDE.md §2.3f). Eine spätere `FOR ALL`-Regel öffnet die Tür rückwirkend.
- **Vorschlag in zwei Stufen:**
  1. Sofort und ohne Risiko für vorhandene Schreibwege: `revoke truncate, trigger, references on …` für die sechs Tabellen. Kein Code im Repo ruft TRUNCATE (`grep -rn truncate seiten vorlagen supabase` ist leer).
  2. Danach je Tabelle INSERT, UPDATE und DELETE auf die Spalten der echten Schreibwege kürzen. Das Muster ist `migration-bestellungen-spaltenrechte.sql` mit `pruef-bestellungen-schreibwege.js`. Vorher braucht es die Wegeliste je Tabelle (Board, Konto, Master, Edge).
  - Stufe 1 schreibe ich gern als Migrationsdatei mit lokaler Probe, sobald freigegeben.

### R-05 · Finanzwerte für Lager-Berechtigte (S5 aus dem Bericht vom 31.10.)
- **Befund [R]:** `lagerbewegungen.wert_netto` und `inventuren.differenz_wert` sind über `darf_lager` lesbar, auch für die Rolle `kueche`. `pruef-zugriffsrechte-lokal.sh` belegt das als „gewollt“ (Zeile „Lager-Mitglied zählt 200 001 Lagerzeilen“).
- **Entscheidung:** Sollen Lager-Mitglieder Werte in Euro sehen? Falls nein: Vorschlag P1.2 aus `OMOTENO_UMSETZUNGSPLAN.md` (Sicht mit `security_invoker`, Werte nur mit `kosten_view`).

### R-06 · Bestellzeiten gelten nur im Browser
- **Befund [R]:** `bestellung_aufgeben` prüft Zustand, Pause, Tisch und Bremsen, aber **keine Uhrzeit**. Die Zeiten stehen in `hub_stil.bestellzeiten`, ausgewertet von `wirksameZeiten()` im Hub.
- **Wirkung:** Wer die Oberfläche umgeht oder einen alten Hub offen hat, bestellt nachts. Laut CLAUDE.md §7 wiegt das leicht: das Personal sieht es.
- **Vorschlag:** Außerhalb der Zeit durchlassen und **markieren** (wie die Quarantäne `pruefen`), nicht abweisen. Braucht eine Migration an `bestellung_aufgeben` mit lokaler Probe (§2.1: gleiche Signatur).

### R-07 · „Tageszahlen“ und „Berichte“ werden nur in der Anzeige durchgesetzt
- **Befund [R]:** `dokumente/zugriffsrechte.md`, `pruef-zugriffsrechte.js`. `bestellungen` bleibt für Mitglieder lesbar, weil Küche und Board die Bons brauchen.
- **Wirkung:** Ein Team-Konto kann die Umsätze über die REST-Schnittstelle selbst summieren.
- **Entscheidung:** Hinnehmen (so dokumentiert) oder Summen-Spalten getrennt schützen. Der zweite Weg ist ein großer Umbau.

---

## P2 · mittel

### R-08 · Bestellposition ohne stabile Referenz
- **Befund [R]:** Der Hub schickt `{name, menge, preis}` (`serverPositionen`). `positionen_pruefen` sucht `g.name = v_basis` und nimmt bei Gleichstand die kleinste id (`migration-optionen.sql:118`).
- **Befund [L]:** Heute tragen 35 von 35 Positionen eine `gericht_id`.
- **Wirkung:** Wird ein Gericht umbenannt, während ein Gast den alten Stand offen hat, fehlt die Zuordnung. Zwei gleichnamige Gerichte (z. B. in zwei Karten) werden verwechselt.
- **Vorschlag:** Plan P2.1, der Hub schickt die `id` mit. Abhängigkeit: das Positionsjournal (R-09).

### R-09 · Kein Positionsjournal, kein Lagerabgang aus Bestellungen
- **Befund [R]:** `lagerbewegungen.art` kennt `eingang`, `storno`, `inventur`, `verlust`, `transfer_*` und `korrektur`, aber keinen `verbrauch`. Es gibt keine Tabelle, die eine Bestellung als „abgeschlossen“ festhält.
- **Folge:** Ein Wareneinsatz existiert nur theoretisch (`wareneinsatz_theoretisch`).
- **Vorschlag:** Plan P2.2 (`bestellung_abschluss`, eindeutig je Bestellung). Erst nach R-01, sonst löscht Job 2 die Grundlage.

### R-10 · Leaked-Password-Schutz aus
- **Befund [L]:** Advisor `auth_leaked_password_protection` (WARN).
- **Schritt des Betreibers:** Supabase → Authentication → Settings → „Prevent use of leaked passwords“ einschalten. Ändert nichts an bestehenden Konten.

### R-11 · Externe Integrationen nie gegen den echten Dienst gelaufen
- Klaviyo, Vapi/Alessia, Anthropic, fal, Webpush und Stripe. Alle Edge-Proben arbeiten mit gestellten Antworten (`pruef-*-edge.js`, `pruef-alessia.js`, `pruef-beleg-lesen.js`).
- Ob die Secrets gesetzt sind, zeigt der Katalog nicht [U].
- **Schritt:** Je Dienst ein echter Probelauf durch den Betreiber; die Reihenfolge steht in `dokumente/HANDOUT-OFFENE-FUNKTIONEN.md` C1–C6.

### R-12 · Kundenadressen
- `pruef-lieferung.js` prüft nur `_redirects`. DNS-Einträge und Netlify-Aliasse stehen nicht im Repo [U].
- Laut Übergabe (11.11.) waren `blend.`, `admin.` und `demo.omoteno.de` noch eigene, alte Netlify-Seiten.

### R-13 · Keine automatische Prüfung
- **Befund [R]:** `.github/` fehlt. 193 Prüfskripte laufen nur von Hand.
- Auf Wunsch des Betreibers ist hier keine CI angelegt, nur das README berichtigt.
- **Wirkung:** Eine rote Prüfung fällt erst auf, wenn jemand sie startet. CLAUDE.md §8.2 beschreibt fünf Prüfungen, die wochenlang rot standen.

### R-14 · Gast-Wege mit `true`-Regel ohne Formprüfung im RLS
- **Befund [L]:** `anfragen` INSERT anon, `ereignisse` INSERT anon und `reservierungen` INSERT anon (Recht).
- Die Bremsen sitzen in Triggern bzw. Funktionen (`migration-missbrauch.sql`, `migration-schutz-2.sql`); `pruef-missbrauch.sql` prüft sie.
- **Offen:** `pruef-rechte.sql` und `pruef-missbrauch.sql` sind nie live gelaufen. Beide drehen sich selbst zurück; ob sie laufen, entscheidet der Betreiber.

---

## P3 · niedrig

- **R-15:** `datenbank/stand-anon-funktionen.sql` führt 4 Zahlungsfunktionen, die live seit 31.10. kein anon-EXECUTE mehr haben. Die Datei ist zweite Quelle für `pruef-sicherheit.js`. Sie wird nicht im Alleingang gekürzt, weil die Prüfung ihre Liste dort liest; mit dem nächsten Sicherheitsblock nachziehen.
- **R-16:** 37 Migrationsdateien haben keinen Stand im Kopf. `pruef-bestand.sql` (Teil 9) prüft nur eine Auswahl.
- **R-17:** Die Branches `claude/kunde-essbar` und `claude/pult-feinschliff` sind nicht in `main`.
- **R-19:** `erzeuge-hub.js --alle` und `bauen.js` räumen Ordner nicht weg, deren Markenblatt fehlt.
  - Am 29.11. lag ein Hub `essbar` (anderer Zweig) in `dist/` und `oeffentlich/h/` und machte drei Prüfungen falsch rot.
  - Netlify baut frisch, live ist es deshalb folgenlos. Lokal ist es eine Messfalle.
  - Vorschlag: Der Erzeuger löscht Ordner unter `dist/` ohne Markenblatt; das braucht einen eigenen Block mit Prüfung.
- **R-20:** `pruef-tour` 4/1168 rot, gleich seit 13.11. (Worktree-Eingrenzung im Testbericht §2.5). Der Fingerzug auf dem Wörter-Rad springt drei Schritte; ob das am Gerät oder nur an CDP liegt, ist ungeklärt.
- **R-18:** `pruef-kacheln` (ICONS-Block ungleich) ist am 29.11. behoben (Bugfix-Protokoll F-07); `pruef-tour` siehe R-20.

---

## Live-Lücken: was von hier nicht prüfbar ist

- Netlify-Einstellungen, Aliasse, DNS, SSL.
- Gesetzte Secrets und Auth-Einstellungen außer dem Advisor: Registrierung an/aus, Site URL, Mailversand.
- Backups und PITR.
- Inhaltsgleichheit der Edge Functions; verglichen wurde nur das Datum (außer `zahlung-starten`).
- Echte Geräte (iPhone/Safari). Alle Proben laufen in kopflosem Chromium.

## Empfohlene Reihenfolge

1. **R-01 pausieren, heute.** Ein Klick, rückgängig machbar.
2. R-10 Leaked-Password-Schutz einschalten.
3. R-03 doppelten Job entfernen.
4. R-04 Stufe 1 (TRUNCATE entziehen) als Migration mit Probe, nach Freigabe.
5. Steuerberater-Antwort zu R-01, dann `migration-loeschfristen.sql` (Option 3).
6. R-06 Markierung außerhalb der Bestellzeiten.
7. R-08/R-09 als Grundlage für Lager und Intelligence.
