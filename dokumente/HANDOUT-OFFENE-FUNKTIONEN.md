# Omoteno · Offene Funktionen und wie sie zum Laufen kommen

Stand 16.11.2026. Geschrieben für den Inhaber, Schritt für Schritt, ohne Vorwissen. Zu jeder Funktion: **was gebaut ist · woran sie hängt · was Sie tun · woran Sie sehen, dass sie läuft.**

## So lesen Sie dieses Blatt

- **Belegt** heißt: in dieser Arbeit gemessen. **Ungeprüft** heißt: im Verzeichnis steht es so, ob es live stimmt, wurde nicht nachgesehen — in dieser Sitzung war das Supabase-Werkzeug nicht erreichbar. Für jede Live-Frage steht deshalb eine **Abfrage zum Kopieren** da (Supabase → SQL Editor → *New query* → einfügen → *Run*). Abfragen mit `select` ändern nichts.
- Was nirgends ein Passwort verlangt, dürfen Sie jederzeit ausprobieren. **Nie** ein Passwort, einen Schlüssel oder ein Token in den Chat schreiben: Schlüssel gehören ausschließlich in *Supabase → Edge Functions → Secrets* oder in das Fenster, das Claude Ihnen dafür öffnet.
- Reihenfolge: **A** zuerst (ohne A läuft fast nichts rund), dann **B** (Geld und Recht), dann **C** (Zusatzdienste).

## Wichtigste Reihenfolge auf einen Blick

| # | Aufgabe | Dauer | Wirkt auf |
|---|---|---|---|
| A1 | Anmelde-Einstellungen in Supabase (Site URL, Registrierung aus) | 10 Min | Passwort-Mails, Sicherheit |
| A2 | Mailversand (SMTP) | 30 Min | Passwort zurücksetzen, Einladungen |
| A3 | Netlify: Adressen ans Hauptprojekt | 30 Min | demo-, blend-, admin-Adresse |
| A4 | Lösch-Job für Bestellungen prüfen | 10 Min | Daten Ihrer Kunden |
| A5 | Datenbank-Stand abgleichen (Abschnitt 3) | 20 Min | alle Boards |
| B1 | Impressum-Angaben je Haus | 30 Min | Rechtssicherheit |
| B2 | Anwalt: AGB/AVV, Zahlungsarten (ZAG) | extern | Verträge, Zahlung |
| C1 | Übersetzer (Anthropic) | 20 Min | Gerichte in 11 Sprachen |
| C2 | Newsletter (Klaviyo) | 60 Min | Gäste-Mails |
| C3 | Telefon (Alessia/Vapi) | 60 Min | Bestellung per Anruf |
| C4 | Foto-Bearbeitung (fal.ai) | 20 Min | Profi-Fotos |
| C5 | Mitteilungen aufs Handy (Web-Push) | 30 Min | Serviceruf-Meldungen |
| C6 | Online-Zahlung (Stripe) | erst nach B2 | Karte, Klarna, PayPal |

---

## 1 · Was im Gästehub schneller und ruhiger geworden ist (16.11.) — und was nur Sie prüfen können

**Gebaut und belegt (Chromium, CPU 4-fach gebremst):**
- Der Ladeschirm lädt jetzt **alle Seiten** vor (Start, Karten, Auswahl, Bestellt, Service, Haus, Mein Tisch, Reservieren, Foodroulette): Bilder, bewegte Zeichen, Abspieler, Schriften. Danach holt keine Seite mehr etwas nach — gemessen **0 Anfragen** beim Wechseln und beim Rollen. Vorher: 13–26 Bilder beim ersten Wechsel und rund 70 beim Rollen nach einem Neuladen.
- Auch beim **Neuladen im selben Besuch** wird jetzt vorgeladen (früher nicht — das war der Grund für „beim Scrollen lädt es immer neu“).
- Die bewegten Zeichen wandern beim Seitenwechsel ins **Lager** und kommen am neuen Platz sofort zurück; gemessen ist 300 ms nach dem Wechsel jedes sichtbare Zeichen belebt.
- Eine neue Aktion springt nicht mehr mitten im Rollen nach oben.
- Die Kategorie-Leiste: kein Umschalten an der Klebekante mehr, kein Messen in jedem Bild, und **auf dem iPhone kein Glas mehr** an der klebenden Leiste.

**Nur ein iPhone kann zeigen (nicht gesehen):**
1. Öffnen Sie `https://choco-lamour.omoteno.de/#/speisekarte` und rollen Sie schnell durch. Wackelt die Leiste noch?
2. Hängen Sie `?glas=an` an die Adresse (`…/?glas=an#/speisekarte`): die Leiste bekommt das alte Glas zurück. So sehen Sie den Unterschied selbst. `?glas=aus` erzwingt die Fläche auch auf dem Desktop.
3. Ein Foto der Adresse mit `?leiste=mess` hilft mir, wenn es weiter hängt.

**Bewusst nicht gebaut:** ein Seiten-Zwischenspeicher. Der Neuaufbau einer Seite kostet gemessen 20–50 ms; dafür lohnt sich keine zweite Fehlerquelle.

---

## 2 · Gruppe A — Grundlagen

### A1 · Anmelde-Einstellungen in Supabase
**Gebaut:** Passwort vergessen (Board, Konto, Master, Einkauf), PIN-Schirm, Sperre nach drei Fehlversuchen. **Hängt an:** Einstellungen, die nicht im Verzeichnis stehen. **Ungeprüft.**

1. Supabase → Ihr Projekt → *Authentication* → *URL Configuration*.
2. **Site URL:** `https://omoteno.de` (am 09.10. stand dort `http://localhost:3000` — daher kam der Einladungslink zu localhost).
3. **Redirect URLs:** `https://omoteno.de/**` und, wenn Kunden eigene Adressen haben, deren Adressen mit `/**`.
4. *Authentication* → *Sign In / Providers* → **„Allow new users to sign up“ ausschalten.** Ohne das kann sich jeder ein Konto anlegen; den Zugang vergeben ausschließlich Sie.
5. *Authentication* → *Attack Protection*: *Leaked password protection* einschalten (laut Supabase erst ab dem Pro-Tarif).
6. **Prüfen:** Auf `https://omoteno.de/konto.html` „Passwort vergessen“ → die Mail kommt an → der Link führt auf omoteno.de (nicht localhost).

### A2 · Mailversand
**Gebaut:** alle Mail-Wege (Passwort, Einladung, Zugang). **Ohne Mailversand** zeigt das System den Link einmal auf dem Schirm an. Der eingebaute Versand von Supabase ist stark begrenzt.

1. Konto bei einem Anbieter (Brevo, Resend oder Ihrem Hoster) anlegen; Absenderadresse `hallo@omoteno.de` (die Adresse nicht in den Chat und nicht auf Seiten schreiben, §8.1n).
2. Bei IONOS im DNS **SPF**, **DKIM** und **DMARC** setzen (der Anbieter nennt die drei Einträge).
3. Supabase → *Authentication* → *SMTP Settings*: Server, Port, Benutzer, Passwort des Anbieters eintragen.
4. *Authentication* → *Emails*: die deutschen Texte einsetzen (`dokumente/anleitung-einrichten.md` §1).
5. **Prüfen:** eine Passwort-Mail an sich selbst; im Postfach, nicht im Spam.

### A3 · Adressen ans Hauptprojekt (Netlify)
Siehe **`dokumente/netlify-domains-umziehen.md`** — Schritt für Schritt. Die Regeln stehen schon im Verzeichnis; es fehlt der Alias bei Netlify.

### A4 · Lösch-Job für Bestellungen
**Befund (Ist-Bericht S1, hoch):** Live löscht jede Nacht um 03:30 ein Job alle Bestellungen, die älter als 30 Tage sind — samt Zahlungen und Notizen. Das steht **nirgends im Verzeichnis**. Dazu zwei doppelte Ereignis-Jobs.

1. Abfrage: `select jobid, jobname, schedule, command, active from cron.job order by jobid;`
2. Sehen Sie einen Job, der `bestellungen` löscht? Entscheiden Sie, **bevor** es Kunden mit echten Bestellungen gibt: pausieren (`select cron.alter_job(<jobid>, active := false);`) und später anonymisieren statt löschen (Umsetzungsplan P0.1).
3. Steuerrechtlich müssen Abrechnungsdaten meist Jahre aufbewahrt werden — fragen Sie Ihren Steuerberater, bevor etwas gelöscht wird.

### A5 · Datenbank-Stand abgleichen
Mehrere Migrationsdateien tragen noch den Vermerk „NOCH NICHT ANGEWENDET“, obwohl der Ist-Bericht sie als live führt (jetzt in den Dateien markiert). Ein Lauf gibt Gewissheit:

1. Supabase → SQL Editor → den Inhalt von **`datenbank/pruef-bestand.sql`** einfügen → Run. Er liest nur und sagt je Objekt „da“ oder „fehlt“.
2. Fehlt etwas, nennen Sie mir die Zeile — dann spielen wir die passende Migration **mit Lesefragen vorher** ein (nie blind).
3. Drei neue Dateien, ebenfalls **nicht eingespielt**, Lesefrage steht je im Kopf:
   - `migration-anfragen.sql` — die Tabelle `anfragen` (Anfrageformular). Laut Ist-Bericht gibt es sie live schon; die Datei war nie im Verzeichnis. **Zuerst Teil 0 (Lesefragen).** Teil 2 verengt Rechte (S4) — erst, wenn kein anderer Schreibweg existiert.
   - `migration-trennung.sql` — `trennungsbericht()`, das der Master-Reiter „Trennung der Betriebe“ ruft. Ohne sie steht dort „Die Prüffunktion gibt es noch nicht“.
   - `migration-reservierungen-cron.sql` — räumt alte Reservierungen nachts auf (bisher nur beim Öffnen des Boards).
   - Alle drei sind lokal in Postgres 16 geprobt (`pruefungen/pruef-anfragen-trennung-lokal.sh`, 28 Proben, 12 Gegenbeweise); gegen Ihr echtes Projekt sind sie **nicht** gelaufen.

---

## 3 · Gruppe B — Recht und Geld

### B1 · Impressum je Haus
**Gebaut:** Impressum und Datenschutz im Hub. Fehlt eine Angabe, steht „Angabe fehlt noch“ sichtbar da. `erzeuge-hub.js --streng` lehnt ein Haus ohne Angaben ab.

1. Je Haus in `markenblaetter/<haus>.json` das Feld `recht`: Anbieter, Anschrift, E-Mail, Telefon, Vertretungsberechtigte, Register, USt-IdNr.
2. `node erzeuger/erzeuge-hub.js --alle --streng` → nichts Rotes.
3. Offen laut `dokumente/recht/11-offene-angaben.md`: Kleinunternehmer ja/nein, USt-IdNr., Kündigungsfrist, Zahlungsweg, Testphase, Auftragsverarbeiter-Angaben je US-Anbieter, Aufbewahrung bei Netlify/Supabase.

### B2 · Anwalt
Bevor Verträge verwendet werden: **AGB und AVV** (Entwürfe, `seiten/agb.html`, `seiten/avv.html`) prüfen lassen; **Zahlungen** (ZAG: ob die Stripe-Anbindung ohne eigene Erlaubnis zulässig ist); **KI-Kennzeichnung**; **Markenrecherche** zu „Omoteno“. Die Fragen stehen in `dokumente/recht/15-…` und `dokumente/eigentum-und-rechte/12_…`.
Erst danach: `VERTRAEGE_AN = true` in `seiten/konto.html` und `migration-vertraege.sql` einspielen (Funktion `vertrag_annehmen`).

---

## 4 · Gruppe C — Zusatzdienste (je ein Schlüssel)

**Gemeinsame Regel:** Der Schlüssel kommt **in Supabase → Edge Functions → Secrets** (Name genau wie unten, Wert ohne Anführungszeichen), nie in eine Datei, nie in den Chat. Nach dem Eintragen die Funktion einmal aufrufen und im Board auf die Meldung achten.

### C1 · Übersetzer (Anthropic)
- Secret **`ANTHROPIC_API_KEY`** (beginnt mit `sk-ant-`; am 09.10. stand dort versehentlich der *Name* statt des Werts). Wert unter console.anthropic.com → API Keys; Guthaben und Monatslimit setzen.
- **Prüfen:** Im Board ein Gericht speichern → die Übersetzungen erscheinen in elf Sprachen. Meldet das Board „abgelehnt“/„kein Schlüssel“, nennt der Text die Ursache (`dokumente/anleitung-uebersetzer-einrichten.md`).
- Kosten: Im Master → KI-Nutzung die Preise in Euro eintragen (`ki_preise` ist leer, ohne Preis wird ohne Eurobetrag gebucht).
- Nie gegen die echte API gelaufen; auch `beleg-lesen` (Rechnung → Entwurf) nutzt denselben Schlüssel.

### C2 · Newsletter (Klaviyo)
- Secret **`KLAVIYO_API_KEY`** (privater Schlüssel `pk_…`). Ohne ihn antwortet jede Newsletter-Funktion `kein_schluessel`.
- Dann: Absender-Domain bestätigen, je Haus die Flows und Listen anlegen (`dokumente/klaviyo-flows-einrichten.md`, Reihenfolge dort), Entwurf → Live.
- **Prüfen:** Board → Gäste & Newsletter zeigt Zahlen; „20 neue Codes“ erzeugt Codes bei Klaviyo. Die 20 Codes bei Choco haben Klaviyo nie erreicht und verfallen am 28.12.

### C3 · Telefon (Alessia, Vapi)
- Secret **`VAPI_SECRET`** in Supabase **und** bei Vapi (derselbe Wert). Je Haus Nummer, Assistent, Werkzeuge (`node erzeuger/erzeuge-alessia.js`, `dokumente/anleitung-alessia.md` §2–4). Tonaufnahme aus; Monatslimit setzen.
- **Prüfen:** Anruf → im Küchenboard erscheint ein Bon. Nie mit einem echten Anruf getestet; die Landingpage nennt es „noch nicht buchbar“.

### C4 · Profi-Fotos (fal.ai)
- Secret **`FAL_KEY`** (beide Hälften, durch Doppelpunkt getrennt). Limit setzen (Deckel im System: 200 Aufträge/Monat).
- **Prüfen:** Board → Gericht → Foto → „Profi-Foto“. Nie gegen echtes fal gelaufen. Jedes KI-Foto trägt die Marke „KI“ im Hub (belegt).

### C5 · Mitteilungen aufs Handy
- Secrets **`VAPID_PUBLIC`**, **`VAPID_PRIVATE`**, **`VAPID_MAIL`**. Der öffentliche Schlüssel steht fest in `seiten/admin.html` und **muss** zum Paar passen.
- **Prüfen:** Board auf dem Handy installieren (Zum Home-Bildschirm), Mitteilungen erlauben; ein Serviceruf am Tisch muss auf dem Sperrbildschirm erscheinen und beim Antippen das **Board** öffnen. Nie mit echtem Webpush getestet.

### C6 · Online-Zahlung (Stripe)
**Ausgeliefert AUS** — mit Absicht (ZAG, siehe B2). Einschalten erst **nach** der Anwaltsantwort: `dokumente/zahlung-anbinden-anleitung.md` Teil 1–7. **Offen im Bau:** der Verbindungsschritt (OAuth/Account-Link) fehlt — die Nummer `acct_…` allein genügt Stripe nicht. Dafür gibt es einen eigenen Bauauftrag.

---

## 5 · Je Bereich: was sonst noch offen ist

| Bereich | Funktion | Stand | Was zu tun ist |
|---|---|---|---|
| Gästeseite | Löschfristen im Datenschutztext | aus (`LOESCHFRISTEN_LIVE=false`) | `migration-loeschfristen.sql` (Entwurf, braucht pg_cron) erst nach A4 entscheiden |
| Gästeseite | Bestellzeiten, Pause | nur Oberfläche | der **Server** prüft keine Uhrzeit — eine Bestellung am Hub vorbei ginge durch und stünde beim Team (Absicht, §7) |
| Gästeseite | Reservierung | Erfolgsweg nie gegen den Server gefahren | Testreservierung an einem echten Haus |
| Gästeseite | Wörterbuch (411 KB) | ungekürzt | eigenes Bauvorhaben, Ladezeit |
| Board | Gestalter (Schnellzugriff, Layouts je Seite, Team-Schnellwege) | fertig, gespeichert in `hub_stil` (< 2500 Byte) und `team_modus` | bei vielen Einstellungen kann der Platz fehlen — dann `migration-hub-stil-groesser.sql` (Entwurf, **nicht eingespielt**, Lesefragen im Kopf) und danach `GWK_BYTES` im Board anheben |
| Board | Rechte-Tabellen (S4) | `authenticated` hat zu weite Rechte auf ~18 Tabellen | Freigabe für Plan P1, je Tabelle nach Prüfung jedes Schreibwegs |
| Board | Reservierungen aufräumen | nur beim Öffnen | `migration-reservierungen-cron.sql` (Abschnitt A5) |
| Küche | Saal in der Küche | nicht gebaut | eigenes Vorhaben |
| Einkauf | Rechnung lesen, Lager, Rezepte | live 0 Daten; nie mit echten Rechnungen | C1 einrichten, eine echte Rechnung hochladen |
| Master | Anfragen-Übersicht | Tabelle `anfragen` ggf. fehlt | A5 |
| Master | Trennungsbericht | Funktion fehlte im Verzeichnis | A5 |
| Master | KI-Preise | leer | C1 |
| Landingpage | Alessia „noch nicht buchbar“ | Absicht | nach C3 anpassen |
| Recht | R13 Barrierefreiheit (BFSG), R14 Kasse/TSE, R16 Versicherung | offen | `dokumente/recht/15-…` §2 |

## 6 · Selbsttest in 15 Minuten (nach A1–A5)
1. Passwort-Mail an sich selbst (A1/A2).
2. `https://omoteno.de/demo` und `https://demo.omoteno.de` (A3).
3. Board → ein Gericht speichern → Übersetzung (C1).
4. Gästeseite auf dem iPhone: Speisekarte schnell rollen (Abschnitt 1).
5. Serviceruf vom Tisch → Mitteilung auf dem Handy (C5).
6. Master → Trennung der Betriebe → keine roten Punkte (A5).

## 7 · Was ich nicht prüfen konnte
Live-Datenbank, Secrets, DNS, Netlify-Konten, echte Mails, echte Anrufe, Stripe/Klarna/PayPal, Klaviyo, Anthropic, fal, Webpush und alles auf einem iPhone. Jeder dieser Punkte hat oben eine Abfrage oder einen Test, den Sie selbst in wenigen Minuten ausführen.
