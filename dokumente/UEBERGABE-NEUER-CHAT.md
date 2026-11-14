# Übergabe an einen neuen Claude-Chat · Omoteno · Stand 11.11.2026

Diese Datei ist der Einstieg für eine neue Sitzung. Sie sagt, **was Omoteno ist**,
**wie das Verzeichnis arbeitet**, und **was vor der Fertigstellung noch im Weg
steht**. Sie ersetzt keine Messung: Was hier als Stand steht, ist ein Stand vom
11.11. — wer etwas darauf baut, liest es vorher nach (CLAUDE.md §1.3).

Die ältere `UEBERGABE-AN-CLAUDE.md` (September) beschreibt nur das Einspielen
damaliger Migrationen und ist überholt.

---

## 0 · Zuerst lesen

1. **`CLAUDE.md`** im Wurzelordner — rund fünfzig Regeln, jede mit dem Vorfall,
   aus dem sie entstand. Pflicht: §0 (Prüfen schlägt Annehmen), §1.1 (Namen vor
   dem Vergeben suchen), §2 (Datenbank), §8 (Prüfliste vor jeder Übergabe),
   §8.1b/§8.1g (Gegenbeweise), §9 (wie berichtet wird).
2. Diese Datei.
3. Je nach Aufgabe: `dokumente/stand.md`, `dokumente/omni/OMOTENO_IST_BERICHT.md`,
   `dokumente/omni/OMOTENO_UMSETZUNGSPLAN.md`, `dokumente/checkliste-live-und-kunden.md`.

**Arbeitsweise, die der Betreiber erwartet:** Deutsch, Sie-Form in allem, was
ein Betrieb liest (Board, Küche, Konto); Du-Form nur auf der Landingpage.
Erst messen, dann behaupten. Jede neue Prüfung bekommt einen Gegenbeweis
(Korrektur auf einer Kopie zurücknehmen → Prüfung wird rot). Nie etwas Live
ändern (Datenbank, Edge Functions, Secrets, Netlify-Einstellungen), wenn der
Betreiber es nicht ausdrücklich in dieser Sitzung verlangt.

---

## 1 · Was Omoteno ist

Ein **digitaler Gastgeber am Tisch** für Restaurants, Cafés und Bars:
Der Gast tippt mit dem Telefon auf einen Untersetzer (NFC/QR) und landet auf
dem **Hub** seines Hauses — Speisekarte in elf Sprachen, bestellen, Personal
rufen, Bestellstand, Foodroulette, Gutscheine, Lieferung/Abholung. Das Team
arbeitet im **Board** (Bestellungen, Karte, Saal, Zahlen, Gästeseite gestalten,
Einstellungen) und in der **Küche** (Bons, Abholbereit). Der Betreiber
(Omoteno selbst) steuert alles im **Master-Board**.

| Seite | Datei | Adresse (live) |
|---|---|---|
| Landingpage | `seiten/omoteno-web.html` | omoteno.de |
| Hub je Haus | erzeugt aus `vorlagen/hub.vorlage.html` + `markenblaetter/<slug>.json` | `/h/<slug>/` bzw. eigene Domain |
| Board | `seiten/admin.html` (~30 000 Zeilen) | omoteno.de/admin |
| Küche | `seiten/kueche.html` | omoteno.de/kueche |
| Konto (Anmeldung, Team einladen) | `seiten/konto.html` | omoteno.de/konto |
| Einkauf & Kosten | `seiten/einkauf.html` | omoteno.de/einkauf.html |
| Master-Board | `seiten/master.html` | — |
| Anfrage / Start | `seiten/start.html` | omoteno.de/start.html |
| Recht | `impressum`, `datenschutz`, `agb`, `avv` (`seiten/`) | |

**Häuser (Markenblätter):** `chocolamour` (Choco L'AMouR, Premium-Startseite),
`blend`, `minhkeey`, `piugusto`, `nordstern` (Café Nordstern = Vorführhaus, gibt
es nicht, läuft ohne Datenbank). In Vorbereitung: **Bellasia** (Niederklein) —
noch kein Markenblatt im Verzeichnis.

---

## 2 · Wie das Verzeichnis arbeitet

```
seiten/          was ausgeliefert wird
vorlagen/        hub.vorlage.html (gilt für alle Häuser)
markenblaetter/  <slug>.json (gilt für ein Haus)
erzeuger/        erzeuge-hub.js, bauen.js
pruefungen/      alle pruef-* (rund 200), werkzeug/
auslieferung/    _headers, _redirects, Schriften, Emoji, lib/
datenbank/       migration-*.sql, pruef-*.sql, Vorlagen
supabase/functions/  Edge Functions (Deno)
dokumente/       alles Übrige
```

- **Hubs in `dist/` werden nie von Hand bearbeitet.** Erzeugt mit
  `node erzeuger/erzeuge-hub.js --alle`; `--pruefen-nur` prüft nur.
- **`node erzeuger/bauen.js`** baut den ausgelieferten Ordner `oeffentlich/`.
  Netlify führt das nach jedem Merge auf `main` selbst aus (`netlify.toml`).
- **Prüfungen:** `NODE_PATH=$(npm root -g) node pruefungen/pruef-<x>.js`
  (Playwright + Chromium sind in der Cloud-Umgebung vorinstalliert).
  Python: `python3 pruefungen/pruef-datei.py <datei>`. Welche Prüfung zu
  welcher Änderung gehört, steht in CLAUDE.md §8 (Tabelle).
- **Gegenbeweise** nie im Arbeitsordner: auf einer Kopie (`ADMIN_DATEI=`,
  `HUB_DIST=`, `WEB_DATEI=`, `VORLAGE=` …) oder in einem `git worktree`.
- **Lokales Postgres 16** für Datenbankproben ohne Live-Zugang
  (`/usr/lib/postgresql/16`, Skripte `pruefungen/*-lokal.sh`).
- **Git:** Arbeitszweig `claude/landingpage-design-integration-r000h9`, PR nach
  `main`, Merge-Commit (kein Rebase, kein Force-Push). Nach einem Merge wird
  der Zweig vom neuen `main` neu begonnen.

**Datenbank:** Supabase (Postgres, RLS, PostgREST, Edge Functions, Storage).
Projekt-Kennung steht in `seiten/admin.html` (Konstante mit der Projekt-URL);
der `anon`-Schlüssel steht absichtlich in jedem Hub. Kein Geheimnis gehört ins
Verzeichnis.

---

## 3 · Was zuletzt gebaut wurde (alles auf `main`, PR #34 und folgende)

- **Saal:** Einrichten in der Draufsicht, Bedienen in 3D (Knopf „2D“ in der Werkzeugleiste),
  Räume in Metern, Küche als eigener Raum, Türen/Eingang, Wände/Trenner, Ring
  je Tisch nach Wartezeit, Wege vom Pass zum Tisch, Lieferauto.
- **Konto ohne Registrierung:** Zugänge legt nur noch Omoteno an
  (Supabase → Authentication → Users, dann `datenbank/vorlage-kunde-anlegen.sql`).
- **Auswertung je Gericht** mit Zeitraum, Preis ändern, Aufgabe ans Team,
  Rezept-Assistent aus eigenen Einkaufsdaten.
- **Einkauf & Kosten:** Rechnungen lesen (Edge `beleg-lesen`), Artikel,
  Lieferanten, Bestand, Rezepturen, Wareneinsatz, Ketten.
- **Ladeschirm** schreibt den Namen des Hauses, lädt alle Bilder vor;
  Live-Änderungen jede Minute ohne Neuladen.
- **Rechte je Person** (Manager, `hat_recht`), PIN, Änderungsverlauf.
- **Anleitung** (Tour + Nachschlagewerk) in Hub und Board.
- **Töne** neu (Board, Küche, Master), KI-Kennzeichnung der Profi-Fotos.
- **„Rest zum Mitnehmen“ (11.11.):** Gäste bitten am Tisch, den Rest einzupacken
  (Ruf unter „Service rufen“ und Knopf im Bestellstand); das Haus schaltet es im
  Board unter „Bestellstand beim Gast“ ein (`hub_stil.restMitnehmen`, Vorgabe aus).
  Geht als Serviceruf-Text an das Team — keine Migration nötig.
- **Bestellzeiten im Board (11.11.):** Einstellungen → „Bestellzeiten“: feste
  Zeiten je Wochentag (`hub_stil.bestellzeiten`) und „Nur heute“ früher anfangen
  oder länger machen (`hub_stil.heute`, verfällt von selbst). Gilt im Hub für
  Bestellen UND Anzeige (Pille, Haus-Seite, Reservieren); ohne Wahl weiter das
  Markenblatt. Zeile unter dem Bestellstopp springt hin. Keine Migration; der
  Server prüft die Uhrzeit weiterhin nicht (`pruef-bestellzeiten.js`).
  Seit 12.11.: Grundzeiten kommen zuerst aus `/h/<slug>/zeiten.json` (Erzeuger +
  `bauen.js`), dann aus `betriebe.markenblatt.zeiten` — unbekannt ist nie „Ruhetag“.
- **Knöpfe (13.11.):** `pruef-knoepfe.js` misst jeden Knopf in Gästeseite, Board,
  Küche und den statischen Seiten: Rückmeldung beim Drücken (über `scale`, nicht
  `transform`), knappes Timing, keine lineare Kurve, 44-px-Tippfläche, touchstart-
  Horcher für iOS. Gegenbeweise: `pruefungen/gegen/knoepfe.py`. CLAUDE.md §4.8.
- **Board-Luft (12.11.):** `pruef-board-luft.js` misst jede Unterseite und die
  Hauptreiter auf Überstand, Überlappung, gequetschte Texte und ungleiche Abstände,
  auch mit Safaris Mindestbreite für Zeitfelder (nachgestellt).
- **11.11.:** Landingpage-Abschnitt „Neu im Haus“, Aufdeck-Fehler der Landingpage
  behoben (siehe §5), Tippflächen im Board auf 44 px, Reiterleiste oben und
  unten mit denselben Namen.

---

## 4 · Hürden vor der Fertigstellung

### 4.1 Migrationen

**Seit 11.11. live** (Lesefragen vorher, danach Probe in zurückgedrehter
Transaktion mit echten Daten, Ergebnis im Kopf jeder Datei):
`migration-saal-raeume.sql`, `migration-gericht-fertig.sql`,
`migration-tisch-belegung.sql` (die wirkungslose `drop policy`-Zeile wurde
weggelassen, §2.8), `migration-bild-ki-marke.sql`. Die Funktionskörper live
sind nach Abzug von Kommentaren und Leerraum gleich dem Verzeichnis.

**Weiter NICHT eingespielt** (bewusst, Entscheidung des Inhabers):

| Datei | Was ohne sie fehlt |
|---|---|
| `migration-vertraege.sql` | Vertragsannahme (AGB/AVV) im Konto; Schalter `VERTRAEGE_AN` bleibt aus |
| `migration-loeschfristen.sql` | automatische Löschfristen; Schalter `LOESCHFRISTEN_LIVE` bleibt aus |

Vor dem Einspielen live nachlesen (Signaturen §2.1, CHECK-Listen §2.3c, Rechte
§2.3a), danach zurückgedreht aufrufen (§2.2). `migration-teammodus.sql` ist live.

### 4.2 Edge Functions

- `melden` (ausgerollt als `swift-processor`): seit 11.11. **v8**, Quelle live
  nachgelesen = `supabase/functions/melden/index.ts` (Antippen führt ins Board).
  Ein Aufruf von hier aus war nicht möglich (Netz der Sitzung sperrt
  `*.supabase.co`).
- `newsletter-vorlage-setzen`: seit 11.11. **v1**, `verify_jwt` an, Quelle
  nachgelesen. Ob `KLAVIYO_API_KEY` gesetzt ist, zeigt der Katalog nicht; ohne
  ihn antwortet sie „kein_schluessel“. Nie gegen Klaviyo gelaufen.
- `zahlung-starten`, `stripe-webhook`: ausgerollt, aber **abgeschaltet** (siehe 4.4).
- Vor jeder Aussage über ausgerollte Funktionen: `list_edge_functions` lesen und
  mit `git log` vergleichen (CLAUDE.md §2.3d).

### 4.3 Einstellungen, die nicht im Verzeichnis stehen (niemand hat sie von hier geprüft)

- Supabase → Authentication → **„Allow new users to sign up“ = AUS**. Seit dem
  11.11. hat das Konto keinen Registrieren-Weg mehr; ohne diesen Schalter könnte
  sich trotzdem jeder über die Schnittstelle ein Konto anlegen.
- Supabase Auth: Site URL, erlaubte Rücksprung-Adressen (Passwort vergessen),
  Mailversand.
- Edge-Function-Secrets (Anthropic, fal, Klaviyo, Stripe, Webpush) — ob gesetzt,
  zeigt kein Katalog.
- Supabase Auth: **„Leaked password protection“ = AN** (Sicherheitshinweis des
  Katalogs, 11.11. weiter offen).
- Netlify: `blend.omoteno.de`, `admin.omoteno.de` und `demo.omoteno.de` waren
  bis 11.11. eigene, alte Netlify-Seiten (Stand 08.08. bzw. 25.08.); die Regeln
  in `_redirects` der Hauptseite greifen erst, wenn die Adressen als Alias an
  `peppy-crepe-6d4201` hängen. Umzug von Hand in Netlify (Anleitung im Bericht
  vom 11.11.). `_redirects` prüft `pruef-lieferung.js`; DNS nicht.

### 4.4 Recht

- **Online-Zahlung ist ausgeliefert AUS** (`ZAHLUNG_ONLINE_AN`, `ZAHLUNG_AN`):
  Omoteno hat keine Erlaubnis nach ZAG; Einschalten erst nach Anwaltsantwort
  (`dokumente/zahlung-anbinden-anleitung.md`).
- **AGB/AVV sind Entwürfe** ohne Anwaltsprüfung (`dokumente/recht/05-agb.md`,
  `06-avv.md`, Umsetzung `15-umsetzung-stand-2610.md`).
- Offene Angaben im Impressum der Häuser: `dokumente/recht/11-offene-angaben.md`
  (der Erzeuger mit `--streng` lehnt Häuser ohne Pflichtangaben ab).
- KI-Kennzeichnung: `dokumente/recht/16-ki-kennzeichnung-stand-0911.md`
  (Bewertung aus Zusammenfassungen, Originaltext der Leitlinien nicht gelesen).
- Rechte an Code/Marke/Verkauf: `dokumente/eigentum-und-rechte/`.

### 4.5 Bekannte offene Vorhaben (nicht angefangen)

- Spaltenrechte: `authenticated` hat auf rund 18 Tabellen mehr GRANT als die
  RLS nutzt (CLAUDE.md §2.3f) — jede Tabelle einzeln, Schreibwege zuerst lesen.
- Wörterbuch `TEXTE` (rund ein Drittel der Hub-Datei) nachladen statt mitliefern.
- Küche (`kueche.html`) hat noch keinen Saal; Reservierung → Tisch fehlt.
- Saal: keine Kollisionsprüfung, nur gerade Wände.
- Alessia (Telefon-KI) ist „bald“ — auf der Landingpage so gekennzeichnet.
- Nichts davon ist auf einem echten iPhone gesehen; alle Prüfungen laufen im
  kopflosen Chromium.

---

## 5 · Funde vom 11.11., die man kennen sollte

- **Landingpage:** Jedes Element mit `.auf` (u. a. die ganze Gegenüberstellung
  unter „Das Problem“) blieb in Chromium **unsichtbar**: Sein eigenes
  `clip-path:inset(0 0 100% 0)` machte die Schnittfläche für den
  IntersectionObserver leer, der nie „sichtbar“ meldete. Jetzt misst die Seite
  die Lage selbst (`getBoundingClientRect`). Probe in `pruef-web.js`
  („Das Problem: jede Zeile … aufgedeckt“), Gegenbeweis mit dem alten Stand: rot.
- **Board:** Filter-Chips (34–36 px), Stufen-Knöpfe (38 px), Minuten-Knöpfe
  (42 px), „Rabattcode einlösen“ (19 px), Kategorie-Pfeile (34 × 24 px) lagen
  unter 44 px Tippfläche — jetzt 44 px (Chips über eine unsichtbare
  Tippfläche, die Pille bleibt gleich groß).
- **Board:** obere Reiterleiste hieß „Speisekarte“/„Auswertung“, die untere
  „Karte“/„Zahlen“ — jetzt überall „Karte“/„Zahlen“; ein Hinweis verwies auf
  einen Reiter „Aktionen“, den es nicht gibt (jetzt „Karte → Aktion des Tages“).

---

## 6 · Neuen Kunden aufnehmen (Kurzfassung)

1. `markenblaetter/<slug>.json` anlegen (Vorbild: ein vorhandenes Haus; Farben
   werden gerechnet, nicht geraten — Skill `neuer-kunde`).
2. `node erzeuger/erzeuge-hub.js --alle`, Prüfungen nach CLAUDE.md §8.
3. `_redirects` + Netlify-Alias + DNS für die Domain.
4. Supabase: Zugang unter Authentication → Users anlegen, dann
   `datenbank/vorlage-kunde-anlegen.sql` mit Slug, Name, E-Mail im SQL-Editor.
5. Besitzer meldet sich unter omoteno.de/admin, /kueche, /konto an.

Ausführlich: `dokumente/checkliste-live-und-kunden.md` §6.
