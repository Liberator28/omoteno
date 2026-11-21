---
name: omoteno-arbeitsweise
description: Arbeitsregeln für Omoteno, hergeleitet aus tatsächlich gemachten Fehlern.
---

# Arbeitsweise in diesem Verzeichnis

**Vor jeder Änderung lesen. Vor jeder Übergabe prüfen.**

```bash
node erzeuger/erzeuge-hub.js --alle --pruefen-nur   # Markenblätter
node erzeuger/erzeuge-hub.js --alle                 # erzeugen
python3 pruefungen/pruef-datei.py dist/<slug>/index.html
node pruefungen/pruef-ueberlauf.js dist/<slug>/index.html
```

**Wo was liegt.** Verschoben werden Quellen, nie die Ausgabe:

```
seiten/          was ausgeliefert wird (admin, konto, kueche, web, …)
vorlagen/        hub.vorlage.html
markenblaetter/  <slug>.json
erzeuger/        erzeuge-hub.js, bauen.js
pruefungen/      alle pruef-*
auslieferung/    _headers, _redirects
datenbank/       migration-*.sql
dokumente/       alles Übrige an .md
```

In der Wurzel bleiben nur `README.md`, `CLAUDE.md`, `.gitignore` und
`netlify.toml` — letztere, weil Netlify sie NUR dort liest. Der
veröffentlichte Ordner bleibt flach (`index.html`, `admin.html`,
`h/<slug>/`); die Seiten verlinken sich absolut, `_redirects` hängt
daran.

**Hub-Dateien in `dist/` werden NIE bearbeitet.** Wer dort etwas
ändert, verliert es beim nächsten Erzeugen. Änderungen gehen entweder
in `vorlagen/hub.vorlage.html` (gilt für alle Kunden) oder in
`markenblaetter/<slug>.json` (gilt für einen).

Jede Regel hier steht, weil sie einmal gefehlt hat. Der Vorfall steht
dabei — ohne ihn ist eine Regel nur eine Meinung, die man wegdiskutiert.

---

## 0 · Die Grundregel

**Prüfen schlägt Annehmen. Immer.**

Von allen Fehlern unten hat kein einziger daran gelegen, dass etwas zu
schwer war. Jeder lag daran, dass etwas angenommen statt nachgesehen
wurde — obwohl Nachsehen dreißig Sekunden gedauert hätte.

Die zweite Hälfte davon: **Ein Ergebnis, das nicht geprüft wurde, ist
kein Ergebnis, sondern eine Behauptung.** Wer sagt „behoben", ohne es
gemessen zu haben, hat nur die Arbeit auf den Nutzer verschoben.

### 0.1 Nur eigener Code, eigene Texte, eigene Bilder

> **Anlass (14.11., Auftrag des Inhabers).** Omoteno soll langfristig
> Kunden aufbauen und verkauft werden können; dafür muss jede Zeile
> nachweisbar dem Projekt gehören. Wörtlich: „Speichere dir ab sofort
> ab, dass du nur Code benutzt, den du geschrieben hast. Texte, Quellen
> oder Sonstiges dürfen keine Urheberrechtsverletzungen verursachen."

- Code, Texte, Zeichnungen und Töne werden **hier geschrieben**. Kein
  Abschnitt wird aus einer fremden Seite, einem Beispiel im Netz, einer
  Vorlage oder einem fremden Projekt übernommen — auch nicht „angepasst".
- Eine fremde Seite darf **Anregung** sein: Was sie gut macht, wird in
  eigenen Worten benannt (Aufbau, Leseführung, Art der Belege), dann
  entsteht eine eigene Lösung. Kein Satz, keine Zahl ohne eigene Quelle,
  kein Bild, kein Stück Code und keine erkennbare Gestaltung wandern mit.
- Zahlen und Fakten Dritter stehen nur mit Quelle und nur, wenn sie
  stimmen und gebraucht werden — lieber eigene Messwerte aus dem Projekt.
- Bibliotheken, die schon geliefert werden (`auslieferung/lib/`,
  Schriften), bleiben mit ihrer Lizenz in `LIZENZEN.txt`; neue kommen
  nur nach Rückfrage und mit Lizenzprüfung dazu.
- Fremde Namen von Betrieben, Ketten und Portalen stehen nirgends
  (`pruef-fremdnamen.js` hält die Liste).

---

## 1 · Vor dem Schreiben lesen

### 1.1 Nie einen Namen vergeben, ohne zu prüfen, ob es ihn gibt

> **Vorfall.** Der neue Landingpage-Abschnitt bekam
> `class="tafel marke"`. `.marke` existierte längst — die Wortmarke im
> Kopf, und sie steht in derselben Regel wie `h1, h2, h3`. Der ganze
> Abschnitt erbte damit die Schlagzeilenschrift. Der Nutzer sah es
> sofort, ich vorher nicht.

Vor jeder neuen Klasse, ID, Variablen- oder Funktionsbezeichnung:

```bash
grep -n 'marke' datei.html | head        # Klasse schon da?
grep -c 'class="[^"]*\bmarke\b' datei.html
```

Gilt genauso für CSS-Variablen, `id`-Attribute und globale
JS-Bezeichner. Zwei `<script>`-Blöcke teilen sich den globalen
Namensraum — zwei `const` mit demselben Namen werfen einen Fehler und
die halbe Seite bleibt tot.

**Bei einem geteilten Block in BEIDEN Dateien nachsehen.**

> **Vorfall.** Die fünf Blätter der Erdbeerkrone hießen `.blatt`. Im
> Marken-Studio heißt das Einstellblatt auch `.blatt`, und dessen Regel
> setzt `transform:translateY(92dvh − var(--sicht))`. SVG erbt
> CSS-`transform` genauso wie HTML. Gemessen bei 900×1000: Die Krone
> stand 824 Einheiten tiefer und 672 links, die Zeichnung ragte von
> x −672,5 bis 793,7 statt 1…120,6 — die Erdbeere hatte im Studio keine
> Krone. Derselbe Block, dieselbe Zeile, im Hub völlig in Ordnung.
>
> Zwei Zeilen tiefer dasselbe mit `.guss`: Im Gerüst ist das der
> Schokoladenguss unter dem Kopfband, eine Fläche mit `drop-shadow`.
> Die Glasur auf dem Kuchen, den die Figur trägt, bekam denselben
> Schatten — gemessen `drop-shadow(rgba(42,26,20,.2) 0 3px 6px)`, wo
> `none` stehen sollte.

Ein Blick in die eigene Datei findet das nicht. Wer einen geteilten
Block anfasst, `grep`t den Namen in **jeder** Datei, in die er kopiert
wird. `pruef-figur.js` tut das jetzt für alle 41 Klassen des Blocks.

**Auch in einer zusammengesetzten Klasse steckt jedes Wort einzeln im
selben Namensraum.**

> **Vorfall.** Ein neuer Platzhaltertext im Kategorie-Feld des
> Admin-Boards bekam `class="auswahlwert leer"`. Gesucht hatte ich nur
> nach der zusammengesetzten Form `auswahlwert.leer` — die gab es
> nicht. Ein einzelnes `.leer` gab es längst: die große leere-Karte
> („Diese Karte ist noch leer"), `padding:52px 20px;text-align:center`.
> Ein Element trägt seine Klassen als **Menge**, nicht als ein Wort —
> jede passende Regel greift, auch eine, die nur eine der beiden
> Klassen kennt. Aus einer 22px hohen Zeile wurde eine 126px hohe
> Fläche. Sichtbar im Bildschirmfoto als beinahe quadratischer statt
> schmaler Knopf; gefunden nicht durch Ansehen, sondern durch einen
> Diff aus `getComputedStyle` mit und ohne die Klasse.

**Auch ein `data-`Attribut ist ein Name.** Der neue Knopf „Zurück zum Stand“ (Projekte) bekam
`data-pj-zurueck` — das trug längst „Rückgängig“ nach dem Entfernen eines Projekts. Der neue Zweig stand im
Handler zuerst und fing beide ab; „Rückgängig“ holte nichts mehr zurück (`pruef-hub-projekte`, gefunden erst in
der Regression des nächsten Blocks). Vor jedem neuen `data-…`: `grep -n 'data-pj-zurueck\|pjZurueck'`.

**Auch ein Element-Name ist ein Name.** Die neue Einstellungs-Übersicht
war ein `<nav>` — und `nav{display:flex;overflow-x:auto}` ist im Board
die Reiterleiste. Elf Zeilen standen als eine waagerechte Reihe da.
Vor jedem neuen Element-Typ: `grep -n '^nav{\|[ ,]nav{' datei.html`.

`grep -c 'class="[^"]*\bmarke\b'` prüft die zusammengesetzte Form. Für
jedes **einzelne** Wort einer neuen Mehrfachklasse zählt zusätzlich:

```bash
grep -n '^\.leer{' datei.html      # steht das Wort schon ALLEIN da?
```

### 1.1a Ein vorhandenes Feld heißt nicht, dass es das eigene ist

> **Vorfall.** Das Gastkonto sollte an `bestellungen.gast_kennung`
> hängen — das Feld war da, der Name passte, der Plan nannte es „den
> Anker". Nachgesehen: Es ist die **Quittungsnummer einer einzelnen
> Bestellung**, liegt unter einem UNIQUE-Index, und
> `bestellung_aufgeben` gibt bei bekannter Nummer die vorhandene `id`
> zurück, statt neu anzulegen. Eine Gerätekennung dort hätte geheißen:
> Ab der **zweiten** Bestellung desselben Gastes verschwindet jede
> weitere. Der Gast sieht seinen alten Bestellpass, die Küche sieht
> nichts. Im Test mit einer Bestellung unsichtbar.

Ein passender Name ist kein Beweis. Vor der Übernahme eines
vorhandenen Feldes: **wer schreibt hinein, wer liest daraus, welcher
Index liegt darauf.**

```bash
grep -n '<feld>' *.html
```
```sql
select indexdef from pg_indexes where tablename='<tabelle>';
select pg_get_functiondef(oid) from pg_proc where proname='<funktion>';
```

Und der Test dazu muss den **zweiten** Durchgang enthalten. Beim ersten
sieht jede Verwechslung dieser Art richtig aus.

### 1.2 Erst den Bestand ansehen, dann den Plan schreiben

> **Vorfall, viermal.** Der Umsetzungsplan schlug vor: eine neue Spalte
> `allergene_liste text[]` (die Daten waren längst sauber), eine
> Migration für `tagesnummer` (Spalte, Index und Leseweg existierten,
> nur das Schreiben fehlte), eine harte Sperre für Tischsitzungen (die
> falsche Risikoabwägung), einen animierten Bestellpass (war fertig
> gebaut, nur nicht verdrahtet).

Der Plan entstand aus der Dateiliste statt aus dem Code. Reihenfolge
ist umgekehrt: **erst `list_tables`, `pg_get_functiondef`, `grep`, dann
der Plan.** Ein Plan, der die halbe Arbeit doppelt vorschlägt, kostet
mehr Vertrauen, als er Zeit spart.

### 1.3 Die Datei schlägt die Erinnerung

> **Vorfall.** Ich verwies auf einen „Tische / Codes & Druck"-Bereich im
> Admin-Board. `grep` fand ihn nicht — er existierte in dieser Datei
> nicht.

Erinnerungen an frühere Sitzungen sind Hinweise, keine Tatsachen. Vor
jeder Aussage über den Bestand: nachsehen.

### 1.4 Wissen, welche Fassung man bearbeitet

> **Vorfall.** Die Arbeitsdatei des Studios hatte 1474 Zeilen, die
> ausgelieferte 1164. Der Nutzer sah einen anderen Stand als ich.

Bei Unstimmigkeit: `wc -l` auf beide, Unterschied benennen, **nicht
darüber hinweggehen.**

---

## 2 · Datenbank

### 2.1 `create or replace` ersetzt nur bei identischer Signatur

> **Vorfall, der teuer hätte werden können.** `bestellung_aufgeben`
> bekam `p_sitzung` dazu. Postgres hat nicht ersetzt, sondern eine
> **zweite** Funktion angelegt. Zwei Fassungen nebeneinander — eine mit
> Sitzungsprüfung, eine ohne. Welche PostgREST wählt, hängt davon ab,
> welche Parameter der Aufrufer schickt. Ein alter zwischengespeicherter
> Hub hätte still die ungeprüfte getroffen. Gefunden hat es der
> Sicherheitsprüfer, nicht ich.

Nach **jeder** Signaturänderung:

```sql
select p.proname, pg_get_function_identity_arguments(p.oid)
from pg_proc p join pg_namespace n on n.oid=p.pronamespace
where n.nspname='public' and p.proname='<name>';
```

Mehr als eine Zeile? Alte Fassung mit vollständiger Signatur löschen.
Danach prüfen, dass der alte Aufruf mit weniger Parametern noch trägt —
PostgREST ruft über Namen auf, Vorgabewerte fangen das ab.

### 2.2 Funktionskörper werden nicht beim Anlegen geprüft

> **Vorfall.** `tisch_sitzung_start` benutzte `gen_random_bytes` aus
> pgcrypto. Die Funktion setzt `search_path` auf `public`, pgcrypto
> liegt in `extensions`. Das Anlegen ging durch, der Fehler kam erst
> beim ersten Aufruf.

Eine Migration, die `success: true` meldet, sagt **nichts** darüber, ob
die Funktion läuft. Jede neue oder geänderte Funktion wird sofort in
einer zurückgedrehten Transaktion aufgerufen:

```sql
begin;
create temp table probe(schritt text, ergebnis text);
do $$ … insert into probe values (…) … $$;
select * from probe;
rollback;
```

`raise notice` erscheint über MCP **nicht** — deshalb der Umweg über
eine temporäre Tabelle.

Bevorzugt Funktionen aus `pg_catalog` (`gen_random_uuid`, `md5`,
`encode`) statt aus Erweiterungen. Und den `search_path` bei
`security definer` **nie** aufweichen, nur um eine Abhängigkeit
erreichbar zu machen — das ist genau die Tür, gegen die er da ist.

### 2.3 Alte Berechtigungen überleben neue Regeln

> **Vorfall aus früherer Sitzung.** Alte RLS-Regeln mit
> `true`-Bedingung standen neben den neuen. Postgres verknüpft Regeln
> mit ODER — die neuen waren Zierrat. Anonymer Lesezugriff auf
> Bestellungen mehrerer Betriebe war live messbar.

Nie nur die Richtigkeit einer Regel prüfen, immer auch die
**Anhäufung**. Regelbestand auflisten, nicht nur die neue ansehen.

### 2.3a Eine RLS-Regel ist die zweite Linie, nicht die erste

> **Vorfall.** Der `anon`-Schlüssel steht in jedem Hub — richtig so.
> Er trug aber `INSERT` auf `bestellungen`. Der Hub bestellt längst
> über `bestellung_aufgeben`, und die Funktion rechnet den Preis aus
> der Karte **nach**, prüft Vertragszustand, Bestellpause,
> Tischpflicht und Tischschlüssel. Der direkte Weg in die Tabelle
> prüfte per RLS nur vier Dinge — und den Preis nicht. Gemessen:
> **99 Stück für 1 Cent gingen durch**, samt gefälschtem
> `tisch_bestaetigt=true`. Daneben stand die Sicht
> `betriebe_oeffentlich` mit `security_invoker=false`; ein anonymes
> `update` darauf änderte **alle** Betriebe auf einmal.

Ein Wächter neben einer offenen Tür ist kein Wächter. Vor jeder
Behauptung „das ist abgesichert": **beide** Ebenen ansehen.

```sql
-- Was darf die Rolle ueberhaupt anfassen?
select c.relname,
       has_table_privilege('anon',c.oid,'SELECT') as lesen,
       has_table_privilege('anon',c.oid,'INSERT') as schreiben,
       has_table_privilege('anon',c.oid,'UPDATE') as aendern
from pg_class c join pg_namespace n on n.oid=c.relnamespace
where n.nspname='public' and c.relkind in ('r','v');
```

Die Regel entscheidet, **welche Zeilen**. Das Recht entscheidet, **ob
überhaupt**. Wer nur die Regel liest, sieht die halbe Wahrheit. Und
eine Sicht mit `security_invoker=false` umgeht die Regel vollständig —
sie läuft mit den Rechten ihres Eigentümers.

Dazu: PostgREST stellt **jede** Funktion in `public` als
`/rest/v1/rpc/<name>` bereit, sobald die Rolle `EXECUTE` hat —
Trigger-Funktionen eingeschlossen. Ein Trigger braucht dieses Recht
nicht; er läuft als Teil der Anweisung.

> **Vorfall, dieselbe Tür im Hub.** `hub_kacheln` schreibt das Team,
> der Hub las `raster`, `stil` und `farbe` daraus ungeprüft und setzte
> sie roh in `class=` und `data-farbe=`. Ein Anführungszeichen im Wert
> hätte ein eigenes Attribut aufgemacht — `onclick` an einer Kachel,
> die jeder Gast antippt. Gegenbeweis mit der Positivliste entfernt:
> `onclick` stand an der Kachel.

Was aus einer Live-Spalte in ein Attribut geht, läuft über eine feste
Liste oder `hs()` — auch wenn nur das eigene Team schreiben darf. Ein
gestohlenes Konto ist dann ein Konto, kein Zugang zu jedem Gast.

### 2.3b Zwei Messfehler, die Löcher verstecken und erfinden

> **Vorfall, beide in derselben Sitzung.** Der erste Angriffstest
> schrieb `insert … returning id` und bekam „permission denied" —
> ich hätte um ein Haar „ist zu" gemeldet. Es fehlte das
> **SELECT**-Recht für `returning`, nicht das INSERT. Ohne
> `returning` ging die Zeile durch. Kurz darauf das Gegenteil: ein
> `update betriebe set name=…` als Fremder lief **ohne Ausnahme**
> durch, und ich hätte fast ein Leck gemeldet — RLS hatte auf null
> Zeilen gefiltert, und das meldet Postgres als Erfolg.

- Beim Schreibtest **kein `returning`** benutzen, sonst misst man das
  Leserecht.
- Beim Schreibtest die **Zeilenzahl** messen (`get diagnostics n =
  row_count`), nicht die Ausnahme. `0 Zeilen` heißt „RLS hält",
  Erfolg heißt gar nichts.

`datenbank/pruef-rechte.sql` macht beides richtig und fährt 36
Angriffe und ehrliche Wege in einer zurückgedrehten Transaktion.

> **Vorfall (01.11., Probe der Tischbelegung).** „Wird ein freier Tisch
> wieder besetzt, beginnt `seit` neu“ — die Probe verglich zwei Aufrufe
> innerhalb der zurückgedrehten Transaktion und war rot, obwohl die
> Funktion stimmte. `now()` ist in einer Transaktion **konstant**; beide
> Aufrufe bekamen dieselbe Zeit. Hätte ich „bleibt gleich“ geprüft, wäre
> sie grün gewesen, auch wenn die Funktion `seit` bei jedem Aufruf neu
> setzt.

Was von der Zeit abhängt, wird in der Probe vorher **als Superuser
verschoben** (`update … set seit = now() - interval '1 hour'`) und dann
gegen `now()` gemessen — so trennen „bleibt“ und „beginnt neu“.

> **Vorfall, zwei weitere, beim ersten Lauf gegen den echten Bestand.**
> Die Proben für `betriebe.ziele` fragten „ist die Spalte da?“ über
> `information_schema.columns` — **in der Rolle `anon`**. Der Katalog
> zeigt jeder Rolle nur die Spalten, auf die sie ein Recht hat; weil
> die Migration anon das Recht nimmt, war die Spalte unsichtbar, und
> die anon-Proben meldeten sich als „nicht eingespielt“ ab — ohne
> eine Zeile. Genau weil die Sperre wirkte, fehlte der Beleg dafür.
> Daneben suchte die Probe den **fremden** Betrieb als Mitglied — die
> RLS verbirgt ihn schon beim Lesen, und die Probe hieß immer
> „nicht messbar“.

- Voraussetzungen (Spalte da? welcher Betrieb ist fremd?) werden
  **vor** dem Rollenwechsel bestimmt und mit `set_config('probe.…')`
  hinübergereicht. Unter einer eingeschränkten Rolle ist der Katalog
  so eingeschränkt wie die Rolle.
- Ein Gegenbeweis für „fremde Zeile nicht änderbar“ muss auch die
  **Lese**-Regel öffnen: `UPDATE … WHERE` trifft nur Zeilen, die die
  SELECT-Regel durchlässt. Nur die UPDATE-Regel zu öffnen, blieb grün.

### 2.3c Eine Spalte kann eine Liste führen, die nirgends im Code steht

> **Vorfall.** `bestellungen.quelle` sollte den neuen Wert
> `'lieferung'` bekommen. Kein `grep` dieses Projekts hätte gefunden,
> was dem entgegenstand: `bestellungen_quelle_check` mit
> `CHECK (quelle = ANY (ARRAY['tisch','telefon','reservierung','service']))`.
> Es gibt kein `create table bestellungen` — die Tabelle ist älter als
> diese Dateien, und die Liste lebt nur im Katalog von Postgres.
>
> Ohne Vorabfrage wäre `bestellung_liefern()` angelegt worden und
> hätte `success: true` gemeldet — ein Funktionskörper wird beim
> Anlegen nicht geprüft (§2.2). Gemerkt hätte es erst der **erste
> Gast**: Adresse getippt, Korb gefüllt, Knopf gedrückt, dann ein
> Fehler aus dem `insert`. Der Betrieb hätte ihn bei sich gesucht.

Wer einen neuen Wert in eine Spalte einführt, fragt nicht den Code,
sondern den Katalog:

```sql
select conname, pg_get_constraintdef(oid)
from pg_constraint
where conrelid = 'public.<tabelle>'::regclass and contype = 'c';
```

Und beim Erweitern bleibt **jeder** alte Wert drin — auch einer, der
heute keine Zeile hat. Der fehlende neue Wert fehlt laut; ein
verlorener alter fehlt still.

> **Vorfall, 19.10., beim Einspielen von E5-D.** `protokoll_tabelle_check`
> wird von mehreren Migrationen erweitert. E5-D hatte die Liste fest
> hingeschrieben und hätte `betrieb_zahlarten`/`zahlungen` still wieder
> herausgeworfen. Die Korrektur las die Liste aus dem Katalog — mit
> `'([a-z_]+)'`. Das passt nur auf `ARRAY['a'::text,…]`; nach einem Umbau
> über `format('%L')` druckt Postgres `'{a,b}'::text[]`, der Ausdruck fand
> nichts, und die Liste war danach **leer plus die neuen Namen**. Gemessen
> live: 13 statt 15 Einträge, die Zahlungs-Tabellen weg — jede Änderung
> der Zahlarten wäre am CHECK gescheitert. Gefunden nur, weil nach dem
> Einspielen die Schranke selbst gelesen wurde, nicht `success: true`.

Wer eine Liste aus dem Katalog liest, versteht **beide** Schreibweisen
und bricht laut ab, wenn weniger als erwartet herauskommt.

### 2.3d Was ausgerollt ist, aber nicht im Verzeichnis steht, prüft niemand

> **Vorfall.** Die Edge Function „melden“ (Push an die Geräte des
> Teams, ausgerollt als `swift-processor`, ohne JWT-Prüfung) lag
> nirgends im Verzeichnis. `pruef-edge.js` geht die Ordner unter
> `supabase/functions/` durch — über eine Funktion, die dort fehlt,
> iteriert keine Schleife (§8.1b). Sie nahm den Meldungstext
> ungeprüft aus der Anfrage: Jeder mit der Adresse konnte jedem
> Betrieb beliebigen Text als „Serviceruf“ auf die Sperrbildschirme
> des Personals schicken.

Zweite Quelle ist die **Liste der ausgerollten Funktionen**
(`list_edge_functions`), nicht der Ordner. Jede dort muss hier liegen.
Und eine Funktion ohne JWT nimmt aus der Anfrage nur einen Schlüssel
(eine id) und holt den Inhalt selbst — dann ist eine gefälschte
Anfrage wertlos, auch ohne geteiltes Geheimnis.

> **Vorfall, beim Einspielen der drei offenen Migrationen (25.10.).** Zwei
> Aussagen aus dem Verzeichnis stimmten live nicht: CLAUDE.md sagte
> „`zahlung-starten`/`stripe-webhook` noch nicht ausgerollt“ — der
> Katalog zeigte beide als v1, ohne JWT. Und `gericht-bild` lief live in
> einer Fassung von VOR dem CORS-Fix (v2 vom 25.09. 12:04, der Fix kam
> 22:40): Jeder Aufruf aus dem Board wäre am Vorflug gescheitert. Beides
> fand nicht das Verzeichnis, sondern erst das Nachlesen von
> `list_edge_functions` und der Commit-Zeiten.

Eine Notiz „noch nicht ausgerollt“ ist eine Behauptung über einen Ort, den
das Verzeichnis nicht enthält. Vor jeder Übergabe, die sich auf Edge
Functions stützt: `list_edge_functions` lesen (Version, `updated_at`) und
mit `git log` der Funktion vergleichen. **Ehrliche Grenze:** der Katalog
zeigt nicht, ob die Secrets gesetzt sind, und nicht den Inhalt — der
Vergleich der Quelle geht nur über `get_edge_function`.

### 2.3e Die erste Adresse in `x-forwarded-for` schreibt der Aufrufer

> **Gemessen, bevor die Bremse gebaut wurde.** Eine Anfrage mit
> gefälschtem `X-Forwarded-For: 6.6.6.6` kam in PostgREST als
> `6.6.6.6,3.68.61.57` an. `x-real-ip` und `cf-connecting-ip` trugen
> die echte Adresse; ein gefälschtes `CF-Connecting-IP` wies Cloudflare
> schon am Rand ab (403, error 1000).

Wer nach Herkunft bremst, liest `cf-connecting-ip` (Rückfall
`x-real-ip`) — nie das erste Element von `x-forwarded-for`, sonst
wählt der Angreifer seine Adresse für jede Anfrage neu.

### 2.3f Ein haltender Wächter beweist nicht, dass die Tür zu ist

> **Vorfall.** Beim Bau von `rabattcode_team_anlegen` (Rabattcode mit
> Ziel-Gericht) fiel auf: `authenticated` hatte auf `rabattcodes`
> volles `INSERT`/`UPDATE`/`DELETE`/`TRUNCATE`/`TRIGGER`/`REFERENCES`
> — obwohl der eigene Kommentar der Tabelle (migration-rechnung-
> rabatt.sql) sagt „authenticated darf NUR lesen … Schreiben läuft
> ausschließlich über die beiden Funktionen". Gemessen (CLAUDE.md
> §2.3b, mit Zeilenzahl statt Ausnahme): ein direkter `INSERT` und
> `UPDATE` als echtes Mitglied, auf den EIGENEN Betrieb, traf **0
> Zeilen** — RLS kennt für `rabattcodes` nur eine einzige
> `SELECT`-Regel, und Postgres verweigert ohne passende Regel per
> Vorgabe auch Schreiben. Der Wächter hielt also heute. Dieselbe
> offene Tür stand zufällig auf mindestens 18 weiteren Tabellen
> (`bestellungen`, `betrieb_mitglieder`, `gerichte`, `rechnungen` u. a.)
> — dort **nicht** nachgezogen, weil admin.html an mehreren echten
> Stellen direkt auf diese Tabellen schreibt und ein blindes `revoke`
> ohne Prüfung jedes einzelnen Schreibwegs das Risiko gewesen wäre,
> etwas Funktionierendes zu zerstören (CLAUDE.md §7 — Reihenfolge
> zählt).

Ein GRANT, das weiter reicht als die RLS-Regeln, die es tatsächlich
nutzen, ist eine offene Tür neben einem Wächter, der heute zufällig
hält. Er hält so lange, bis jemand eine `ALL`- oder `FOR ALL TO
authenticated`-Regel hinzufügt, ohne zu wissen, dass das GRANT längst
weiter reicht als gedacht — dann öffnet sich die Tür rückwirkend für
jede Zeile. Bei jeder neuen `security definer`-Funktion, die „die
einzige Schreibweise" für eine Tabelle sein soll: das GRANT selbst
nachsehen (`has_table_privilege('authenticated', ...)`), nicht nur die
RLS-Regel — und wenn kein Schreibweg außerhalb der Funktion existiert,
das GRANT auf genau das kürzen, was gebraucht wird. Ein Fund auf
mehreren Tabellen gleichzeitig wird nicht im selben Zug mitgezogen,
wenn die Zeit fehlt, jeden einzelnen Schreibweg dieser Tabellen zu
prüfen — er wird stattdessen ausdrücklich benannt und als eigenes
Vorhaben gemeldet (CLAUDE.md §9).

### 2.3g Eine Bremse vor einer Ausnahme zählt nicht

> **Vorfall, in der zurückgedrehten Probe gefunden.** `tisch_sitzung_start`
> bekam als erste Zeile `perform schutz_bremsen('tisch', 200)` und warf
> danach bei falschem Code eine Ausnahme. Die Ausnahme dreht die ganze
> Transaktion zurück — samt dem Eintrag im Zähler. PostgREST fährt
> jede Anfrage als eigene Transaktion. Gezählt wurden also nur
> **gültige** Codes; Aufruf 201 mit falschem Code bekam noch immer
> „Dieser Tischcode gilt hier nicht“ statt 429. Die Bremse stand da
> und bremste genau die Flut nicht, gegen die sie gebaut war.

Wer zählt, darf danach nicht werfen — der abgewiesene Fall wird als
Antwort zurückgegeben (leer, `false`, ein Grund im JSON), nicht als
Ausnahme. Und die Probe dazu ruft die Funktion mit **ungültigen**
Werten über die Grenze, nicht mit gültigen: Bei gültigen sieht jede
Bremse richtig aus.

### 2.3h Eine Lese-Regel, die je Zeile eine Funktion ruft, rechnet bei großen Tabellen minutenlang

> **Vorfall, vor dem Einspielen gemessen.** Die engeren Lese-Regeln für die
> Einkaufstabellen riefen `hat_recht(betrieb_id, 'kosten_view')` — eine
> PL/pgSQL-Funktion mit drei Unterabfragen — in der Regel selbst. Alle
> Proben waren grün: Sie hatten eine Handvoll Zeilen. Erst ein Lauf mit
> 200 000 Lagerzeilen (so viele hat ein Haus nach wenigen Monaten) zeigte
> `select count(*) from lagerbewegungen` mit **153 Sekunden** statt 0,2 —
> und die Board-Seite `lagerbestand` summiert genau diese Tabelle. Die alte
> Regel `betrieb_id in (select meine_betriebe())` bildet die Menge EINMAL
> (InitPlan); eine Funktion mit Spaltenargument läuft je Zeile.

Eine Regel, die ein Recht prüft, bildet die **Menge der erlaubten
Betriebe** einmal (`betrieb_id in (select betriebe_mit_recht('…'))`) und
schlägt die Zeile nur nach. Und jede neue Lese-Regel wird an einer Tabelle
mit Größe gemessen, nicht an der Probe-Handvoll
(`pruef-zugriffsrechte-lokal.sh`, „Leistung“: 200 001 Zeilen unter 3 s;
Gegenbeweis mit `hat_recht` je Zeile → rot).

### 2.3i Eine Vorprüfung in einer geteilten Funktion gilt für jeden neuen Weg, der sie ruft

> **Vorfall, gemessen beim Bau der Abholung (25.10.), nie live.**
> `bestellung_abholen` und `bestellung_liefern` rufen `bestellung_aufgeben`
> mit `p_quelle 'lieferung'` und ohne Tisch. Die ruft ihre Tischpflicht
> VOR der Quelle: `if not bestaetigt and b.tisch_pflicht then raise …`.
> Ein Haus mit Tischpflicht UND Lieferung/Abholung wies also jede
> Lieferung mit dem Satz über den Untersetzer ab — den der Gast zu Hause
> nicht antippen kann. Die Probe in `migration-lieferung.sql` hatte die
> Frage offen gelassen („Probe 3 beantwortet es“); beantwortet hat sie
> erst die lokale Probe mit der ECHTEN Funktion
> (`pruef-tischpflicht-lokal.sh`, T2).

Wer einen neuen Weg an eine vorhandene Funktion hängt, liest **jede
Vorprüfung darin** und fragt, ob sie für den neuen Weg gemeint ist. Das
einfache „`p_quelle <> 'lieferung'`“ in der Roh-Funktion wäre falsch
gewesen — sie ist für `anon` aufrufbar, jeder könnte den Parameter selbst
setzen (§2.3a). Die Ausnahme gilt nur für EINEN Aufruf, gesetzt von den
beiden Funktionen, die Name/Anschrift prüfen (`set_config(…, true)`,
gelesen und gelöscht beim Verbrauch). **Stand:**
`datenbank/migration-tischpflicht-lieferung.sql` ist seit 25.10. live
(Lesefragen vorher beantwortet, Probe in zurückgedrehter Transaktion mit
echten Daten: Abholung mit Tischpflicht ok, Tisch/Serviceruf/Roh-Aufruf
weiter abgewiesen, auch nach einer Abholung in derselben Transaktion).

### 2.4 Rollenwechsel allein simuliert PostgREST nicht

`set role anon` reicht nicht. Der einzige verlässliche Weg:

```sql
begin;
select set_config('request.jwt.claims',
  json_build_object('sub','<uuid>','role','authenticated')::text, true);
set local role authenticated;
-- Abfragen
rollback;
```

### 2.5 Migrationen additiv halten, Reihenfolge trennen

Spalte anlegen und füllen darf vor dem Code laufen — solange niemand
liest, ist das Risiko null. Erst der Code, der liest, macht es scharf.
Schalter wie `tisch_pflicht` bleiben aus, bis die physische
Voraussetzung (Untersetzer auf den Tischen) da ist.

### 2.6 Gleichstand in `order by` ist undefiniert

> **Vorfall.** Der Hub sortierte nach `karte, reihenfolge`.
> `reihenfolge` läuft pro Kategorie bei 0 los — dreizehn Kategorien,
> dreizehnfacher Gleichstand. Postgres darf bei Gleichstand
> zurückgeben, was physisch obenauf liegt. Jedes `UPDATE` schrieb die
> Zeile an eine neue Stelle, und die Kategorien sprangen im Gast-Hub.

**Jede** Sortierung endet mit einem eindeutigen Feld, in der Regel `id`.
Ohne diesen Notnagel ist die Reihenfolge Zufall, der sich als Fehler
tarnt.

### 2.7 Eine CHECK-Schranke läuft mit den Rechten dessen, der ändert

> **Vorfall, im lokalen Postgres 16 gemessen, bevor er live ging.**
> `betriebe.ziele` bekam eine Formprüfung. Weil eine CHECK-Schranke
> keine Unterabfrage enthalten darf, stand sie in einer Funktion —
> und der Funktion wurde `EXECUTE` für `authenticated` entzogen („kein
> rpc-Endpunkt“, §2.3a). Ergebnis: **jede** Änderung an `betriebe`
> durch das Team scheiterte mit „permission denied for function“,
> auch nur der Name. Liefer-, Hub- und Banner-Einstellungen wären
> live gesperrt gewesen.

Wer eine Funktion in eine Schranke, einen Standardwert oder eine
Regel hängt, gibt `EXECUTE` jeder Rolle, die die Zeile schreibt. Und
geprüft wird nicht nur die neue Spalte, sondern eine **andere** Spalte
derselben Zeile — dort zeigt sich der Fehler. Ohne Zugriff auf die
Datenbank läuft das im lokalen Postgres (`/usr/lib/postgresql/16`),
Datenverzeichnis im Heim des Postgres-Nutzers, nicht im Scratch-
Ordner (dessen Rechte werden zurückgesetzt, der Server stürzt ab).

### 2.8 Ein Werkzeug, das wartet, sieht aus wie eine Datenbank, die hängt

> **Vorfall.** `create trigger` lief über das Supabase-Werkzeug fünfmal
> 60 s in den Abbruch. Meine Theorie war eine Sperre auf der Tabelle —
> `pg_locks` leer, `pg_stat_activity` leer, die Theorie trotzdem
> weitergetragen. Erst die Halbierung fand den Grund: Die Anfrage kam
> **nie an**. Das Werkzeug hält eine Zeile, die mit `drop` oder `delete`
> beginnt, für destruktiv und wartet auf eine Bestätigung, die in einer
> Sitzung ohne Gegenüber nie kommt. Der Probelauf mit `delete` hing aus
> demselben Grund.

- Hängt eine Anfrage und die Datenbank zeigt nichts (keine Sperre,
  keine laufende Anfrage), wird **halbiert**, nicht weiter vermutet.
- Die Schranke ist Absicht und wird **nicht umgangen** — nicht durch
  Umformatieren, nicht durch zusammengesetzten Text. Was wirklich
  löscht, steht in der Datei und läuft im SQL-Editor; Proben, die
  `delete` messen müssen, ebenso.
- Oft ist die Form ohne Löschen ohnehin besser: `alter policy` statt
  `drop` + `create` lässt die Tabelle keinen Augenblick ohne Regel.

---

## 3 · CSS

### 3.1 Undefinierte Variablen fallen still auf transparent

> **Vorfall.** `--flaeche`, `--flaeche-2` und `--grau` wurden an 18
> Stellen im Admin-Board benutzt und nirgends festgelegt. `var()` ohne
> Wert ist ungültig, `background` fällt auf durchsichtig zurück.
> Schalter hatten keine Bahn, man sah nur den runden Knopf schweben —
> das waren die „Kreise", über die sich der Nutzer beschwerte.

Pflichtprüfung nach jeder CSS-Änderung:

```python
defined = set(re.findall(r'(--[a-zA-Z0-9-]+)\s*:', css))
used    = set(re.findall(r'var\((--[a-zA-Z0-9-]+)', s))
print(sorted(used - defined))     # muss leer sein
```

### 3.2 Angaben am Element schlagen jede Regel im Blatt

> **Vorfall beim Markenblatt.** Die Abendpalette lag in
> `body[data-phase="abend"]`. Zur Laufzeit gesetzte Variablen auf
> `<html>` hätten dagegen verloren. Das Markenblatt wäre wirkungslos
> geblieben, ohne dass irgendetwas kaputt aussieht.

Wer Variablen zur Laufzeit setzt, muss dieselben Variablen aus dem
Stylesheet **entfernen** — oder sie bewusst als Rückfall in `:root`
belassen, wo die Angabe am Element gewinnt. Beide Ebenen zu
bespielen und zu hoffen, ist keine Lösung.

> **Vorfall, dieselbe Falle andersherum.** `--glas:color-mix(… var(--flaeche) …)`
> stand in `:root`. `body.hell` setzt `--flaeche` neu — `--glas` aber
> nicht, und eine Variable wird dort ausgerechnet, wo sie steht. Die
> Glaskarten blieben im Hellen dunkelgrün.

Eine Variable, die aus einer anderen **abgeleitet** ist, wird in jeder
Fassung neu festgelegt, in der sich ihre Quelle ändert.

### 3.3 Jeder Abschnitt bringt seine eigenen Maße mit

> **Vorfall.** Der neue Landingpage-Abschnitt hatte kein `padding`,
> keine `h2`- und keine `.lead`-Regel. Er fiel auf globale Werte
> zurück: kein Abstand oben und unten, Fließtext in Schlagzeilenschrift.

Bevor ein Abschnitt nach dem Vorbild eines anderen gebaut wird: den
**vollständigen** Regelblock des Vorbilds lesen, nicht nur die
Klassennamen abschreiben. Und danach vergleichen:

```bash
# padding, marker, h2, lead je Abschnitt gegenüberstellen
```

### 3.4 `100vh` ist auf dem iPhone falsch

Safari rechnet die ein- und ausfahrende Adressleiste mit. Immer als
Paar schreiben, ältere Browser nehmen die erste Zeile:

```css
height:100vh;
height:100dvh;
```

### 3.5 Eingabefelder brauchen ausdrückliche Schriftfarbe und 16px

Ohne `color` nimmt Safari seine Systemfarbe — dunkel auf dunkel. Unter
16px zoomt iOS beim Antippen in die Seite. Klebende Kopfzeilen brauchen
`scroll-margin-top`.

```css
color:var(--kreide); -webkit-text-fill-color:var(--kreide);
font-size:16px; -webkit-appearance:none; scroll-margin-top:96px;
```

> **Vorfall, gemeldet vom Nutzer mit Bildschirmfoto.** Im hellen Modus
> von admin.html waren Anmeldefeld-Fläche und eingetippter Text
> **beide schwarz** — nichts vom Geschriebenen war zu lesen. Die
> Basisregel für Eingabefelder griff nur bei
> `input[type=text],input[type=number],textarea,select`; `type=email`,
> `type=password`, `type=date` und `type=tel` fielen auf Chromes
> eigene Feldfarbe zurück, und die folgt dem **Gerät**, nicht der
> Wahl auf der Seite — bei dunklem System blieb die Fläche dunkel,
> obwohl `body.hell` gesetzt war.
>
> Zwei Schichten wurden nötig, und der Gegenbeweis zeigte: **beide
> unabhängig ausreichend**, keine davon totes Gewicht. Erst mit BEIDEN
> zurückgenommen (in einem `git worktree`, §8.1k) sprang der Kontrast
> auf 1,63 — einzeln zurückgenommen blieb er grün, weil die jeweils
> andere Schicht in Chromium schon reichte:
>
> 1. Die Basisregel um `input[type=email],[type=password],[type=date],
>    [type=tel]` erweitert, mit derselben `color`/
>    `-webkit-text-fill-color`/`font-size:16px`-Reihe.
> 2. `document.documentElement.style.colorScheme` bei jedem Umschalten
>    (`lichtAnwenden()`/`einstAnwenden()`) auf `"light"`/`"dark"`
>    nachgezogen — das ist die eigentliche Ursache: Ohne diese
>    Laufzeit-Angabe bleibt `color-scheme` beim ersten, statisch
>    gesetzten Wert stehen (§5.2c), und der Browser richtet seine
>    NATIVEN Formularfarben danach, nicht nach `body.hell`.
>
> **Ehrliche Grenze:** Safaris eigentliche Eigenart — `color` wird
> ignoriert, nur `-webkit-text-fill-color` zählt — lässt sich in
> diesem (Chromium-basierten) Testumfeld nicht auslösen. Die Probe
> beweist, dass beide Schichten stehen und zusammen den gemeldeten
> Fall schließen, nicht, dass jede einzeln in jedem Browser trägt.

> **Vorfall, dieselbe Liste noch einmal zu kurz (01.11.).** Die neue
> Ruhezeit im Board bekam zwei Felder `type=time` — gemessen 15 px Schrift
> und 26 px Höhe. Die Grundregel kannte `time` nicht; die Lieferzeiten
> „Von/Bis“ hatten denselben Fehler seit ihrem Einbau, und keine Prüfung
> maß sie. Gefunden hat es die Maßprobe der NEUEN Felder.

Wer einen neuen Feldtyp benutzt, sieht nach, ob die Grundregel ihn kennt —
und misst Schrift und Höhe des Feldes, nicht nur, dass es da ist.

> **Vorfall, zwei iPhone-Fotos (12.11., „Bestellzeiten“).** Die Zeitfelder ragten über die Karte, „Ruhetag“ lag auf dem
> Feld „Bis“ — und jeder Tag stand als „Ruhetag“, obwohl das Haus täglich offen hat. Zwei Fehler hinter einem Bild:
> (1) Safari gibt `type=time`/`date` eine eigene Mindestbreite; ein Raster `1fr auto` ohne `minmax(0,1fr)` und ein Feld
> ohne `min-width:0` geben ihr nach. In Chromium blieb alles in der Karte (gemessen 35–355 px) — keine Prüfung konnte es
> sehen. (2) Das Board nahm die Grundzeiten nur aus der Kopie in der Datenbank; fehlte dort `zeiten`, wurde daraus
> „Ruhetag“ — ein „Speichern“ hätte das Haus für die Woche geschlossen.

- Datums- und Zeitfelder tragen `min-width:0;max-width:100%` (Grundregel), ihre Spalten `minmax(0,1fr)`. Geprüft wird
  mit dem **Safari-Modell**: eine Mindestbreite von 180 px als Kaskaden-Ebene (`@layer`), die wie die Regel des Browsers
  hinter jeder Regel der Seite zurücksteht — als gewöhnliche Regel hätte sie auch die Abhilfe überstimmt und die Probe
  wäre rot geblieben, obwohl die Seite stimmt.
- **„Unbekannt“ wird nie zu einem Wert, der etwas abschaltet** (§7): Lässt sich eine Vorgabe nicht lesen, steht ein Satz
  und das Feld bleibt leer, nicht „Ruhetag“, „aus“ oder 0. Die Wahrheit über das, was der Gast sieht, ist die Datei, die
  er bekommt (`/h/<slug>/zeiten.json` vom Erzeuger), nicht eine Kopie, die irgendwann gleich war.

### 3.6 Beschriftung über die Bedienung, nicht daneben

> **Vorfall.** Beschriftung, Regler und Wert standen in einer
> Flex-Zeile. Auf dem Telefon blieb für die Beschriftung eine Spalte
> von vier Zeichen und der Text brach mitten im Wort um.

Auf schmalen Schirmen: Beschriftung oben, Bedienung darunter.

### 3.7 Gleich hohe Reihen erzwingen

Kachelraster brauchen `grid-auto-rows:1fr`, mehrzeilige Untertitel
`-webkit-line-clamp`. Sonst richtet sich jede Kachel nach ihrem eigenen
Text und die Nachbarin steht halb leer daneben.

---

### 3.8 Ein Blatt, ein Scrollbereich

> **Vorfall, gemeldet vom Nutzer mit iPhone-Bildschirmfoto.** Im
> Kategorie-Blatt des Boards lag das Emoji-Raster als eigener
> Scrollbereich (`max-height:44dvh;overflow-y:auto;
> overscroll-behavior:contain`) im scrollenden Blatt. Der Finger liegt
> fast immer auf dem Raster; das Raster lief an sein Ende und hielt
> dort fest. Gemessen: Blatt 0 von 192 px gerollt, „Sichern" bei
> y=891 unter dem Schirm, ein Wisch nach unten rollte das Raster statt
> das Blatt zu schließen. „Die Seite bleibt hängen."

Ein Scrollbereich im Scrollbereich ist auf dem Telefon fast immer
falsch: Welcher rollt, entscheidet die Stelle, auf die der Finger
zufällig fällt. Lange Auswahllisten fließen im Blatt mit.

Und gemessen wird mit dem **Finger**, nicht mit der Maus: Eine
Maus-Probe rollt nichts und hat den Fehler nie gesehen. Echte
Touch-Folgen gehen über `Input.dispatchTouchEvent` (CDP); dort rollt
Chromium wirklich. Zwei Messfallen dabei, beide getroffen:

- „Scharf schalten" im Board geht in den Vollbildmodus, und der
  kopflose Schirm ist 800×600. Danach landete jeder Finger unterhalb
  von y≈590 im Board — eine erfundene Grenze, die fast als Befund
  durchgegangen wäre. `requestFullscreen` in der Probe abklemmen.
- Der Willkommensschirm des Hubs steht in `sessionStorage`, nicht in
  `localStorage`. Mit dem falschen Schlüssel fing er den Finger je
  nach Tempo ab, und die Probe wurde rot und grün im Wechsel.

Dazu die zweite Hälfte desselben Fehlers: **Ein Blatt ist erst wegwischbar, wenn es in `blaetterWischbar()` steht.**

> **Vorfall, gemeldet vom Nutzer (26.10.).** „Bei Karten kann man nicht durch
> Runterscrollen zurückgehen und den Tab schließen, danach hängt man fest.“
> Das Blatt `#kvBlatt` (Karten) hatte keinen Eintrag in `blaetterWischbar()`,
> ebenso `#bnBlatt` und `#teamBlatt`. Die Geste war nicht kaputt, sie war nie
> angeschlossen. Die vorhandene Prüfung hatte eine Liste von Blättern, die sie
> bediente — `pruef-wischen.js` suchte sie mit einem Muster, das beim Umbau
> auf `<div class="blattinhalt` keinen Treffer mehr fand (0 Blätter, grün).

Die Prüfung geht deshalb über **jedes** `.blatt` in `admin.html`, nicht über die
Blätter, die jemand zu kennen glaubt (§8.1b), und zählt vorher, dass sie welche
gefunden hat (§8.1g).

### 3.9 Gleichstand im `z-index` entscheidet die Reihenfolge im Dokument

> **Vorfall, gemeldet vom Nutzer mit Bildschirmfoto.** Das Menü „Mehr“
> im Board (`.mehrfach`) und die schwebende Leiste „Gericht
> hinzufügen / Karte einlesen“ standen beide auf `z-index:39`. Bei
> Gleichstand malt das spätere Element obenauf — auf dem Karte-Reiter
> lagen die beiden Knöpfe über „Startseite“ und „Einstellungen“, die
> Menüpunkte waren nicht zu erreichen. Auf jedem anderen Reiter fehlt
> die Leiste, dort sah alles richtig aus.

Wer eine feste Ebene anlegt, sucht zuerst jede andere mit derselben
Zahl (`grep -n 'z-index:39' datei.html`) und prüft **auf jedem Reiter**,
was ein Finger trifft (`elementFromPoint`) — nicht nur auf dem, auf dem
man gerade baut.

### 3.10 Eine Variable für mehrere Textrollen ist ein Versprechen, das nicht gehalten wird

> **Vorfall, gemeldet vom Nutzer.** „Wenn man die Schriftart für den
> Titel 'Guten Tag' ändert, ändert sich auch die für das runde Feld
> [Tischquiz-Runde/Punktzahl]." Befund: `h1,h2,.tipp .name,.gericht .n,
> .gericht .p,.wkopf .wn,.wkopf .wp,.frage,.punkte,.summe .b,.gross,
> .bnummer,.kachel.saeule strong,.tipp .preis{font-family:var(--schrift-
> kopf)}` — **dreizehn** optisch und inhaltlich unabhängige Textrollen
> (Begrüßungstitel, Tischquiz-Überschrift und -Punktzahl, Gerichtname,
> Kachel-Beschriftung, Kontostand …) hingen an EINER CSS-Variable, die
> einmal global gesetzt wurde. Jede Änderung an einer Stelle änderte
> zwangsläufig alle anderen mit — nicht, weil es gewollt war, sondern
> weil nie jemand eine zweite Variable angelegt hatte, als die zweite
> Rolle dazukam.

Ein Name wie `--schrift-kopf` beschreibt eine HERKUNFT („kommt aus dem
Kopf-Feld des Markenblatts"), keine WIRKUNG. Sobald eine Variable an
mehr als einer optisch unabhängigen Stelle verwendet wird, ist das
kein Wiederverwenden, sondern ein Versprechen an jede künftige Stelle,
die dieselbe Variable ebenfalls benutzt: „was hier steht, ändert sich
nie unabhängig von dort". Dieses Versprechen hält niemand ein, sobald
zwei Kunden(-wünsche) unterschiedliche Antworten für die beiden
Stellen brauchen. Vor der Wiederverwendung einer bestehenden
Schrift-/Farb-/Maß-Variable an einer NEUEN Stelle: **Muss diese Stelle
jemals unabhängig von den anderen änderbar sein?** Im Zweifel eine
eigene Variable mit eigenem, lebendigem `var(--x, var(--kopf))`-
Rückfall anlegen (CLAUDE.md §2.5 additiv, bestehende Kunden sehen ohne
eigenes Zutun keine Änderung) — das kostet eine Zeile CSS und eine
Zeile in der Stelle, die sie setzt, und erspart genau diesen Vorfall.

### 3.11 Was `backdrop-filter` trägt, ist ein eigener Stapel — und `elementFromPoint` sieht keinen Guss

> **Vorfall, gemeldet vom Nutzer mit iPhone-Bildschirmfoto.** Die offene
> Sprachliste im Hub-Kopf lag mit „Deutsch ✓“ unter dem Schokoguss.
> Die Liste hatte `z-index:30` — aber ihre Leiste `.kopfwahl` trägt
> `backdrop-filter` und ist damit ein eigener Stapelkontext ohne eigene
> Stufe. Darüber entschied die Reihenfolge im Dokument, und `.guss`
> (absolut, `top:100%`) kam später. Die z-index-Zahl in der Liste
> wirkte nur INNERHALB der Leiste.

Zwei Lehren:

- `backdrop-filter`, `filter`, `transform`, `opacity < 1`,
  `isolation` und `will-change` machen einen Stapelkontext. Ein
  aufklappendes Kind darin steigt nie über die Geschwister der Leiste —
  die Leiste selbst braucht `position` + `z-index`.
- **Gemessen wird die Malreihenfolge, nicht das Antippbare.** Der Guss
  hat `pointer-events:none`; `elementFromPoint` geht durch ihn hindurch
  und hätte „frei“ gemeldet. `pruef-ueberdeckt.js` setzt für die Messung
  `pointer-events:auto` überall und nimmt das erste Element, das
  wirklich malt. Und: weggerollte Zeilen eines Rollbereichs sind nicht
  verdeckt — ohne diese Unterscheidung schlug die erste Fassung Alarm
  an Kacheln, die gar nicht darüber lagen.

### 3.13 Ein `<button>` bringt Innenabstand mit — wer ihn als Rahmen für ein Bild nimmt, bekommt ein Ei

> **Vorfall, gemeldet vom Nutzer mit Bildschirmfoto.** „Siegel-Bilder sehen am
> Ende aus wie ein Ei.“ Das Siegel `.logo` ist ein `<button>` mit
> `width:104px;height:104px`; das eigene Logo darin hat `width:100%;height:100%`
> und `border-radius:50%`. Der Browser gibt Knöpfen aber `padding:1px 6px`:
> Das Feld war **92 × 102** statt 104 × 104 — gemessen, in jedem Haus, klassisch
> wie Premium. Die Probe `pruef-kopfbild.js` maß seit Wochen die Mitte und den
> Durchmesser des KNOPFS, nie das Feld darin.

Ein Element, das ein Bild rund halten soll, setzt `padding:0` (und `border:0`)
ausdrücklich, und die Probe misst das **gemalte Feld und das Bild**, nicht nur
den Rahmen. Ein quadratisches Testbild versteckt den Fehler — die Probe nimmt ein
Hochkant-Bild.

### 3.15 Eine Rechnung, die nur eine Richtung kennt, korrigiert die andere zum Fehler

> **Vorfall, gemeldet vom Nutzer mit zwei iPhone-Bildschirmfotos (25.10.).**
> Die Reiterleiste des Boards war unten abgeschnitten — Symbole sichtbar,
> Beschriftung und Rand unter dem Schirm. `leisteAnkern()` (seit dem Fall
> „Leiste schwebt mitten im Bild“) rechnete `visualViewport.offsetTop +
> height − documentElement.clientHeight` und schob die Leiste nur bei
> POSITIVEM Abstand nach unten; ein negativer Abstand war „Tastatur“ und
> blieb liegen. Gemessen wird dort aber, was `clientHeight` verspricht,
> nicht, wo `bottom:0` wirklich liegt. Die Prüfung stellte genau einen
> Fall nach (Sichtbares 120 px länger) und blieb grün.

Jetzt misst eine unsichtbare Sonde (`#vvSonde`, `position:fixed;bottom:0`),
wo „unten“ im Layout liegt, und die Leiste rückt um den Abstand zum
sichtbaren Rand — in beide Richtungen. Ausgenommen bleiben: fokussiertes
Eingabefeld (Tastatur), Zoom (`scale > 1`) und das Gummiband am oberen Rand
(`offsetTop < 0`, dort gilt der letzte Stand). Gegenbeweis im Worktree: die
drei neuen Fälle (47 px unter dem Rand, 300 px kürzer ohne Feld,
Gummiband) sind auf dem alten Stand rot. **Ehrliche Grenze:** der Auslöser
auf dem Gerät ist weiter nicht gesehen; belegt ist, dass die Leiste dem
sichtbaren Rand in beide Richtungen folgt, wo die API ihn meldet. Meldet
iOS den Versatz gar nicht, hilft kein Skript — dann bräuchte es ein Layout
ohne feste Leiste.

> **Vorfall, derselbe Fehler, andere Richtung (26.10., gemeldet vom Nutzer).**
> „Der Balken verliert oft seine Fassung, auch nach Reinzoomen, und ist dann
> nicht mehr unten gefixt.“ Die Ausnahme für `scale > 1` (oben als „bleibt
> ausgenommen“ geschrieben) setzte die Leiste auf 0 zurück — die feste Leiste
> hängt am Layout-Viewport und blieb im gezoomten Bild mitten im Bild stehen.
> **Die Ausnahme war der Fehler**, nicht ihr Fehlen. Jetzt folgt die Leiste dem
> sichtbaren Rand auch bei Zoom (Skalierung und Versatz), und die
> Tastatur-Ausnahme gilt nur für Textfelder, nicht für jedes fokussierte
> Element (eine angetippte Checkbox ist keine Tastatur).

> **Vorfall, dritte Runde (31.10., zwei iPhone-Fotos, Board als Home-Bildschirm-App).**
> Einmal schwebte die Leiste ~290 px zu hoch (kurz vorher getippt), einmal hing sie ~58 px
> zu tief. Beides kam aus der Rechnung selbst: (1) Ein um die TASTATUR kürzerer sichtbarer
> Bereich, während der Fokus schon auf einem Schalter lag oder die Tastatur noch fuhr, galt als
> „Leiste zu tief“ — und `pruef-leisten.js` **verlangte** genau das („300 px kürzer, ohne
> Eingabefeld: die Leiste folgt nach oben“). Die Prüfung hatte den Fehler als Soll
> festgeschrieben. (2) iOS 26 lässt nach dem Schließen der Tastatur `visualViewport.offsetTop`
> > 0 stehen (Apple-Forum 800154/800125); ohne Zoom ist `offsetTop` aber immer ein Fehlwert,
> und die Rechnung schob die Leiste damit unter den Rand.

Ohne Zoom zählt `offsetTop` nicht mehr; was mehr als 120 px kürzer ist, ist die Tastatur — erkannt
an der **Größe**, nicht am Fokus; nach der Tastatur wird zurückgesetzt und neu gemessen.
Gegenbeweis auf einer Kopie: die alte Formel ergibt genau die Fotos (Leiste bei 544 statt 844,
bei 902 statt 844). Wer eine Probe aus einer Annahme über das Gerät schreibt, schreibt die Annahme
fest — ein Soll in einer Prüfung braucht einen Beleg, nicht nur eine Rechnung. **Ehrliche Grenze:**
weiter auf keinem Gerät gesehen; `?leiste=mess` zeigt die Zahlen für ein Foto vom iPhone.

> **Vierte Runde (01.11., Fotos vom Hub: „hängt sich aus der Verankerung“).** iOS 26.0 lässt nach
> dem Schließen der Tastatur den LAYOUT-Bereich kurz um die Tastaturhöhe zu kurz stehen (WebKit
> 297779) — `innerHeight` ist zu klein, `visualViewport` sagt dasselbe, und die Regel „mehr als
> 120 px kürzer ist die Tastatur“ ließ die Leiste mitten im Bild stehen. Erkannt wird das jetzt an
> einer **zweiten Quelle**: der gemerkten Höchsthöhe je Ausrichtung (in der Home-Bildschirm-App
> `screen`). Ist kein Textfeld fokussiert und der Bereich um mehr als 200 px kürzer, wird einmal
> angestoßen (`scrollBy`) und die Leiste um den Rest verschoben (`--vv-versatz`). Hub und Board
> gleich; die Messanzeige nennt „hängt/höchst“. **Ehrliche Grenze:** nachgestellt, nicht auf
> einem Gerät gesehen; laut WebKit ist der Fehler in iOS 26.1 behoben.

> **Fünfte Runde (01.11., gemeldet vom Nutzer: „der Auswahl-Balken hängt nicht unten fest, er verschiebt sich mit der
> Seite“ — nachdem ich die Prüfungen als grün gemeldet hatte).** Jedes Rollereignis rechnete den Versatz neu. Fährt
> Safari beim Rollen seine Leiste ein, meldet `visualViewport` die neue Höhe sofort, der Layout-Bereich zieht erst nach,
> und der Browser führt die festen Leisten in der Zeit SELBST nach — der Versatz kam obendrauf. Nachgestellt: 0 → 70 px
> über zwölf Rollschritte. Keine Prüfung hatte je gerollt, während sich die Höhe ändert: Sie riefen `leisteAnkern()`
> direkt und maßen den Ruhezustand — und `pruef-leisten.js` verlangte sogar „ein echtes scroll rechnet neu“ (sofort).

Wer eine feste Leiste gegen den Browser korrigiert, korrigiert nur in **Ruhe** (Hub und Board: `LEISTE_RUHE`, 300 ms nach
dem letzten Rollen/Ein-/Ausfahren/Fingerzug; Zoom im Board ausgenommen). Ein Ereignisstrom ist Bewegung, kein Messwert.
Zwei Schichten, jede einzeln belegt: Rollen ruft nur noch `leisteBewegt()` (Gegenbeweis: alte Verdrahtung → rot), und
`leisteAnkern()` ändert in der Ruhezeit nichts, auch wenn ein `resize` dazwischenfunkt (Gegenbeweis: Sperre weg → rot).
Proben, die den Ruhezustand messen, stellen Ruhe ausdrücklich her — ein fokussiertes Testfeld rollt die Seite.
**Ehrliche Grenze:** nachgestellt, nicht auf dem Gerät gesehen; ob iOS nach dem Rollen in Ruhe einen bleibenden Abstand meldet
(dann rückt die Leiste nach dem Anhalten einmal), zeigt `?leiste=mess`.

> **Sechste Runde (07.11., gefunden von `pruef-karte-leiste`, die seit Wochen rot stand).** Der Anstoß
> nach dem Schließen der Tastatur („an derselben Stelle rollen“, 350 ms später) brach jedes weiche Rollen ab, das
> in der Zeit lief: Suchfeld, dann Tipp auf den Chip „Desserts“ — gelandet bei „Burger“. Hat sich die Seite seit
> dem Schließen bewegt, unterbleibt der Anstoß jetzt; Rollen richtet den Bereich ohnehin aus. Ein Workaround für ein
> Gerät gilt auf jedem Gerät — er wird gegen die Wege gemessen, die gleichzeitig laufen können.

### 3.16 Wer etwas über eine Leiste setzt, die einfährt, misst die Endlage

> **Vorfall, beim ersten Bildschirmfoto des schwebenden Anleitungs-Knopfs.**
> Der Knopf sollte links über der höchsten festen Leiste unten sitzen
> (Navigation, Auswahl-Leiste, Streifen). Gemessen wurde
> `getBoundingClientRect().top` der Auswahl-Leiste — die fährt aber aus
> `translate3d(-50%,100px,0)` nach `0` ein und stand bei der Messung noch
> (bzw. schon wieder) an einer anderen Stelle: Der Knopf lag auf der
> Leiste, 46 px hoch über 64 px Leiste. Die Probe „Knopf über jeder Leiste“
> hätte es gefunden — aber erst nach dem Bildschirmfoto, weil ich zuerst
> nur hinsah.

Gemessen wird die **Endlage**: die laufende Verschiebung herausrechnen
(`new DOMMatrix(getComputedStyle(e).transform).m42`), den Zustand über die
Klasse lesen (`.an`), nicht über die Deckkraft, die mitten im Einfahren
schon „sichtbar“ ist — und nachgemessen wird bei jeder Änderung der Leisten
(EIN `MutationObserver` auf `class`/`hidden`, §4.5), nicht zu einem festen
Zeitpunkt. Die Prüfung dazu stellt einen Korb hinein (sonst steht keine
Leiste da — `pruef-tour.js`: „Voraussetzung: mindestens eine feste Leiste“).

### 3.14 Was nur aus dem Bild geschoben ist, ist nicht weg

> **Vorfall, gemeldet vom Nutzer mit iPhone-Bildschirmfoto.** „Unten am Ende
> der Karte hängt ein Gericht offen mit der Beschreibung fest.“ Das
> geschlossene Detail-Blatt (`.warenkarte`) stand auf `translate3d(-50%,102%,0)`
> — nach unten GESCHOBEN, nicht unsichtbar. Malt der Browser Inhalt unter seine
> eigene Leiste (iPhone), ragt sein oberer Rand (Foto, erste Zeile) in den
> sichtbaren Streifen; die Navigation darüber endete am Rand des Layouts und
> „schwebte“. Derselbe Vorfall war schon einmal mit `visualViewport` erklärt und
> „behoben“ worden — die Rechnung stimmte, die Annahme über die Ursache nicht.

Ein geschlossenes Blatt, Menü oder Fenster, das nur außerhalb des Schirms
geparkt ist, wartet auf den Tag, an dem der Schirm größer ist als gedacht:
`visibility:hidden` (mit Verzögerung bis zum Ende des Schließens) macht es
unsichtbar, gleich, was der Browser darunter malt. Eine feste Leiste, die am
Rand endet, bekommt eine Schürze in ihrer Farbe. Geprüft wird am gemalten Bild
mit nachgestelltem Streifen (`pruef-blatt-zu.js`), nicht an der Rechnung — und
ein Mittel, das eine Ursache nur vermutet, sagt das.

> **Vorfall, dieselbe Falle für eine Messung (01.11., Fotos vom Nutzer: „die
> Anleitung ist relativ verbuggt“).** Die Anleitung im Hub hielt ein Ziel für
> „da“, sobald es Maße hatte (`getClientRects().length`). Die Auswahl-Leiste
> ohne Korb ist aber nur aus dem Bild GESCHOBEN — sie hat Maße. Der Lichtkegel
> zielte auf eine Stelle unter dem Schirmrand, die Karte schwebte über leerem
> Grund. Ebenso standen in klassischen Häusern „Bestellstand“ und
> „Auswahl-Leiste“ ohne Ziel da, und im Board fiel `#resBlock` aus, weil eine
> Regel für „fest im Bild“ auch `sticky` traf.

„Sichtbar“ heißt für eine Hervorhebung: Deckkraft > 0, nicht `inert`, und —
bei `position:fixed` — zu mindestens der Hälfte im Bild. Was fehlt, bekommt ein
**Ersatzziel**, das es in jedem Haus gibt (oder der Schritt führt erst dorthin,
wo das Ziel steht); ein Schritt ohne Ziel steht namentlich in der Prüfung. Die
Probe misst am gemalten Bild, ob das Licht auf dem Ziel liegt, nicht an der
Rechnung (`pruef-tour.js`, `pruef-tour-board.js`).

> **Vorfall, die Sperre selbst bewegte die Seite (15.11., iPhone-Foto: „nach der Beschreibung eines Produkts lädt die Seite
> nochmal komisch, man sieht die Liste nicht mehr ganz“).** Der Bildlauf hinter dem Gericht-Blatt war mit `body{position:fixed;
> top:−y}` gesperrt: Beim Öffnen sprang das Dokument auf Lage 0, beim Schließen per `scrollTo` zurück — iOS malte danach die Karte
> neu, mit leeren Flächen, wo noch nichts gemalt war. In Chromium unsichtbar (`scrollTo` läuft im selben Bild). Jetzt sperrt
> `overflow:hidden` an `<html>` (seit iOS 16 wirksam), die Blende nimmt keine Gesten an, und die Lage der Seite ändert sich in KEINEM
> Bild (`pruef-blatt-zu.js`, gemessen am Behälter — die angetippte Karte drückt sich ein, das ist keine Lage).

Eine Sperre hält fest, sie bewegt nichts: Wer sie baut, misst die Lage der Seite in jedem Bild über Öffnen und Schließen.

### 3.12 Ein Fokusring, der `z-index` setzt, hebt das Feld über seine absoluten Nachbarn

> **Vorfall, beim ersten Lauf von `pruef-speisekarte-premium.js` gefunden — am
> unveränderten Hub.** Die globale Regel `:focus-visible{… position:relative;
> z-index:1}` (für den Fokusring) hebt ein Eingabefeld in dem Augenblick, in dem
> man hineintippt, über das Löschen-Kreuz und den Filterknopf, die in der Suche
> absolut darüber liegen (`z-index:auto`). Gemessen: `elementFromPoint` auf der
> Mitte des Kreuzes = **INPUT**; ein Tipp auf „×“ traf das Feld. Der Fehler stand
> seit dem Einbau des Filterknopfs da, jede Probe klickte das Kreuz nie nach dem
> Tippen.

Wer ein Kind absolut in ein Feld setzt, gibt ihm **eine eigene Stufe über dem
Feld** (`z-index:2`) — das Feld bekommt sie im Fokus ohnehin. Und die Probe dazu
tippt zuerst und klickt dann (nicht umgekehrt): erst im Fokus zeigt sich die
Überdeckung.

### 3.17 Tapflächen in Bildschirmgröße werden beim Herauszoomen zur Überdeckung

> **Vorfall, beim ersten Lauf von `pruef-saal-raeume.js` bei 390 px gefunden,
> nicht beim Ansehen.** Im Saalplan behält jede Tapfläche ihre Bildschirmgröße
> (48 px, gegen den Zoom gerechnet). Im neuen Gebäudebild, ganz herausgezoomt,
> stehen die Tische der Terrasse 7 bis 13 px auseinander — jede Tapfläche
> deckt ihre Nachbarn. `elementFromPoint` auf Tisch 10 lieferte das
> **Raumschild** darüber, ein Tipp traf „irgendeinen“ Tisch, und auf der
> Terrasse gab es keinen einzigen Bodenpunkt mehr, der oben lag. Dazu das
> Schild des Lieferautos, das ich zuerst über das Dach gesetzt hatte: seine
> 48 px hohe Tapfläche lag über dem Rand der Terrasse.

Was zum Antippen in Bildschirmgröße gerechnet wird, schrumpft im Abstand nicht
mit. Zwei Folgen: (1) Im herausgezoomten Bild ist nicht der Tisch das Ziel,
sondern der **Raum** — ein Tipp auf einen Tisch eines anderen Raums zoomt dort
hinein, gewählt wird erst der nächste Tipp. (2) Ein Schild mit eigener
Tapfläche steht an einer Stelle, an der nichts liegt (hier: auf der Straße vor
dem Auto), nicht über dem, was es überdecken könnte. Die Probe misst den Treffer
(`elementFromPoint`) auf dem Telefon UND dem Tablet; und eine Probe, die ein
Ziel antippt, prüft zuerst, dass es im Bild liegt — das Lieferauto stand in
der Raumansicht außerhalb, mein erster Klick traf den Knopf „Außerhalb des
Plans“ darunter (§8.1g: „nichts da“ sieht aus wie „geschlossen“).

> **Vorfall, derselbe Fehler mit Griffen (02.11., gefunden von `pruef-saal-finger.js`, nicht beim Ansehen).**
> Der Griff „Raum verschieben“ saß an der hinteren Raumecke — dort, wo fast immer Küche oder Theke stehen.
> Im Gesamtbild am Telefon (13,8 px je Meter) lag er über der Küche: Wer die Küche ziehen wollte, schob den
> ganzen Raum 50 m weit. Bei 1280 px war alles in Ordnung. Griffe sitzen an einem Stiel NEBEN ihrer Ecke und
> an einer Stelle, an der selten etwas steht; und im Einrichten entscheidet, was GEMALT ist
> (`saalDingUnter`), nicht die größere Trefferfläche eines Tisches daneben.

### 3.18 Ein Licht, das die Nachbarn mit einschließt, zeigt nicht die Funktion

> **Vorfall, gemeldet vom Nutzer (13.11.: „viele Highlightfelder … umschließen nicht nur die Funktion, um die es geht“).**
> Die Anleitung legte 22 px Rand um jedes Ziel — dazu waren mehrere Ziele ganze Behälter: der Schnellzugriff mit allen
> Wegen, die Liste der Tische (760 px hoch, höher als der Schirm), der Rahmen der Reservierungen, alle Kacheln der Auswertung.
> Gemessen: auf 1280 px lag das Licht der Reservierungen ganz unter dem Bildrand — die Liste links rollt für sich, die
> Anleitung rollte nur die Seite. Die alte Prüfung verlangte nur „Loch umschließt das Ziel“; ein Behälter erfüllt das immer.

Ein Schritt zeigt auf **ein** Bedienelement (der erste Eintrag, die erste Kachel, das erste Feld), das Licht reicht höchstens
8 px darüber hinaus, und gemessen wird zusätzlich die Gegenrichtung: **kein fremdes Bedienelement liegt zur Hälfte im Licht**
(am gemalten Bild, `pointer-events:auto` für die Messung, §3.11). Wer ein Ziel ins Bild bringt, rollt auch den eigenen
Rollbereich einer klebenden Spalte; passt die Karte nirgends, rückt das Ziel nur so weit hoch, wie die Karte braucht
(`kopfFrei` hält es zusätzlich aus festen Kopfleisten — Vorsorge: beide Stellen entfernt, blieb die Prüfung grün, kein gemessener
Schritt rückt so weit). Drei Messfallen in der eigenen
Prüfung: ein „+“ auf der Bildecke liegt halb auf der Gericht-Karte (die Karte ist sein Grund, kein Nachbar); eine Leiste mit
`pointer-events:none` ist für `elementFromPoint` durchsichtig; ein Ziel, das der Schritt hochrückt, landet sonst unter der
Kopfleiste und hat plötzlich Nachbarn.

## 4 · Animation und Neuzeichnen

### 4.1 Eine Einflug-Animation gehört nur an neue Elemente

> **Vorfall.** `.bon` im Küchendisplay trug `animation:rein .3s`. Das
> Feld wird alle vier Sekunden per `innerHTML` neu aufgebaut — alle
> Karten sind dann neue Elemente und flogen erneut ein, gestaffelt.
> Das war das „Wackeln".

Animation auf einer Klasse, die nur wirklich neue Elemente tragen
(`.frisch`). Und:

### 4.2 Nicht neu zeichnen, wenn sich nichts geändert hat

Signatur bilden aus den Feldern, die zählen — **ohne Uhrzeit**, sonst
ist jede Minute ein Neuaufbau fällig. Laufende Zeiten am bestehenden
Element nachziehen. Während einer Wischgeste gar nicht neu zeichnen,
sonst rutscht die Karte dem Finger weg.

### 4.3 Wer nachrücken soll, muss dasselbe Element bleiben

> **Vorfall.** Im Wischstapel baute `edNeuZeichnen()` nach jeder Wahl
> den ganzen Stapel per `innerHTML` neu. Die zweite Karte hatte eine
> Transition auf `transform` — und sprang trotzdem auf Platz eins. Ein
> neues Element hat keinen alten Zustand, von dem eine Transition
> laufen könnte.

Karten, Zeilen, Pillen, die sich verschieben sollen: Element behalten,
nur Attribut oder Variable ändern (`data-tiefe`, `--tiefe`), wirklich
Neues anhängen und nur das einblenden. Die Prüfung dazu hält das
Element vorher und nachher gegeneinander (`oben === zweite`) und
fragt nach einer laufenden `CSSTransition` — nicht nach dem Bild.

### 4.4 Ein Selektor auf den `style`-Text misst die Schreibweise

> **Vorfall.** Die oberste Karte wurde mit
> `[style*="--tiefe:0"]` gesucht. Sobald der Finger zog, setzte das
> Skript `el.style.transform` — und der Browser schrieb das ganze
> Attribut neu als `--tiefe: 0; transform: …`, mit Leerzeichen. Der
> Selektor fand nichts mehr, zwei Prüfskripte fielen mit
> `Cannot read properties of null`.

Zustand, nach dem gesucht wird, gehört in ein eigenes Attribut
(`data-…`), nie in den `style`-Text. Den schreibt der Browser, wie er
will.

### 4.5 Was nach dem Zeichnen verdrahtet wird, braucht EINE Stelle

> **Vorfall, gemeldet vom Nutzer mit Bildschirmfoto.** Die bewegten
> Emojis waren nach dem ersten Tipp auf eine Kategorie wieder stille
> Geräte-Emojis. `bzVerdrahten()` hing an `zeichne()` — der Chip, die
> Suche und der Serviceruf bauen aber per `innerHTML` neu, ohne
> `zeichne()`. Neue Hüllen ohne Film. Die Prüfung war grün, weil sie
> nur den ersten Aufbau der Seite ansah.

Wer nach jedem Neuzeichnen etwas anschließen muss (Filme, Beobachter,
Horcher), hängt es nicht an jede Zeichenstelle — die nächste wird
vergessen. EIN `MutationObserver` sieht jede neue Hülle, einmal je
Bild gebündelt, und das Angeschlossene trägt die Klasse selbst nicht,
sonst weckt es sich selbst. Die Prüfung dazu zeichnet über **jeden**
Weg neu (Chip, Suche, fremdes `innerHTML`) und zählt danach, was
wirklich läuft.

> **Vorfall, dieselbe Regel andersherum (15.11., iPhone-Foto: „die Kategorieleiste zittert beim Scrollen“).** Der Beobachter, der
> einer NEU gezeichneten Kategorie-Leiste ihre alte Lage zurückgibt (`chipsLageHalten`), feuerte bei JEDER Änderung unter `#inhalt` —
> die bewegten Emojis tauschen laufend Knoten — und setzte `scrollLeft` an DERSELBEN Leiste auf den Wert des letzten scroll-Ereignisses
> zurück, mitten in ihr weiches Mitrollen hinein. Daneben schrieb das Glaslicht in jedem Bild des Rollens eine Variable an `<html>`,
> die in jedes Element erbt: gemessen (CPU 4×, fünf Wische) 1,4–1,8 s Stilberechnung statt 0,45–0,7 s.

Ein Beobachter für den Neuaufbau prüft zuerst, ob wirklich NEU gebaut wurde (gemerkte Referenz), und fasst Bestehendes nicht an. Und was
beim Rollen in jedem Bild geschrieben wird, gehört an die wenigen Elemente, die es lesen — nie an die Wurzel.

---

> **Vorfall, zweite Meldung zur selben Leiste (16.11., „vibriert bzw. wackelt immer noch“).** Der Fix vom 15.11. hatte zwei Ursachen
> beseitigt und die dritte nicht gesehen: `katSpion` schaltete „klebt“ (und damit `.chip-zurueck` per `display`, also die Breite der
> Leiste) mit `rect.top <= oben + 1` — ein Pixel Flattern an der Klebekante, wie WebKit es beim Rollen und am Gummiband liefert,
> schaltete die Klasse hin und her. Dazu las die Funktion in JEDEM Rollbild `getComputedStyle` und je Kategorie zwei Maße, und die
> klebende Leiste trug `backdrop-filter` (WebKit malt klebende Glasflächen beim Rollen ein Bild zu spät).

Eine Klasse, die vom Pixelvergleich an einer Kante abhängt, bekommt **Spiel** (hinein bei 1 px, hinaus erst bei 8 px). Was sich beim
Rollen nicht ändert (Maße der Kategorien, `top` der Leiste), wird einmal gemessen und gemerkt, nicht je Bild. Und was klebt, trägt auf
dem Telefon kein Glas (`html.glas-ruhig`, `?glas=an|aus` zum Vergleich auf dem Gerät). Gemessen in `pruef-speisekarte-leiste.js`
(Lage pendelt 40 Bilder um die Kante: 0 Wechsel, gleiche Breite; kein Maß und kein Stil der Leiste je Rollbild; Telefon-Fassung ohne
backdrop-filter), Gegenbeweise Z3–Z5. **Ehrliche Grenze:** wieder nur Chromium; ob das Zittern auf dem iPhone weg ist, zeigt nur das iPhone.

> **Vorfall, dritte Meldung zur selben Leiste (18.11., „sieht aus, als ob es sich bewegt und kurz an der Seite hängen bleibt — da ja
> auch der Hintergrund angepasst wird“).** Nach zwei Runden gegen das Zittern stand die Ursache im Entwurf selbst: Beim Kleben
> erschien hinter den Chips ein Streifen, und „Zurück“ sprang in die Leiste und schob jeden Chip um seine Breite. Entscheidung des
> Inhabers: **kein Streifen** — die Leiste klebt unter der Zeile mit „Zurück“ und der Zentrale, ohne Fläche, und an ihr schaltet beim
> Rollen nichts mehr um. Beim Nachmessen fiel ein zweiter Fehler auf, den das Umschalten bisher überdeckt hatte: Ein Sprung zu einer
> fernen Kategorie gleitet länger als die 900 ms, in denen die Leiste das Ziel festhielt — danach fiel die Markierung kurz auf die
> Kategorie davor und zurück, die Leiste rollte 585 → 477 → 449 px, der Chip endete halb außerhalb.

Wer eine Anzeige während einer Bewegung festhält, hält sie bis zum **Ende der Bewegung** (`scrollend`, ein Finger oder das Mausrad
geben sofort frei), nicht für eine geschätzte Dauer. Und wer ein Umschalten entfernt, misst danach neu: Es kann einen zweiten Fehler
verdeckt haben.

> **Vorfall, vierte Meldung zur selben Leiste (21.11., Bildschirmvideo vom iPhone).** Das Video Bild für Bild vermessen: Die feste
> Kopfleiste stand in jedem der 1044 Bilder auf derselben Zeile (bis auf wenige Bilder mit offenem Blatt), die klebende Kategorie-Leiste pendelte beim Rollen 180–193
> Gerätepixel (≈ 4 CSS-px) gegen sie — sie lief einige Bilder mit dem Inhalt mit und sprang dann zurück, ein Sägezahn. Drei
> Runden hatten an der Leiste gearbeitet; die Ursache saß einen Stock höher. Die Einfahrt jeder Seite
> (`#inhalt.rein > *{animation:reinGleiten … both}`) hielt nach dem Ende ihre Verschiebung fest: `.seite` trug für immer
> `matrix(1,0,0,1,0,0)` und eine gehaltene Animation. Eine klebende Fläche in einem verschobenen, animierten Vorfahren führt WebKit
> nicht flüssig mit, sondern setzt sie stoßweise nach. In Chromium unsichtbar.

Was klebt, hat Vorfahren ohne Verschiebung, Filter und gehaltene Animation — auch ohne die LEERE Verschiebung einer Animation, die mit
`both`/`forwards` hängen bleibt (eine Einfahrt braucht `backwards`). Und ein Video vom Gerät wird gemessen, nicht angesehen: die Lage des
fraglichen Elements je Bild gegen ein Element, das sicher stillsteht (`pruef-speisekarte-leiste.js`, „Kein verschobener Vorfahr“,
Gegenbeweise Z8/Z9). **Ehrliche Grenze:** belegt ist, dass die Ursache weg ist — ob iOS jetzt ruhig ist, zeigt nur ein neues Video.

### 4.6 Ein Link beginnt sein eigenes Ziehen — und bricht den Zeiger ab

> **Vorfall, im ersten Lauf von `pruef-ordnen.js` gefunden (25.10.).** Das
> Ordnen der Startseite in der Vorschau ließ sich mit der Maus an den
> **Flächen** ziehen, an den **Kacheln** nie: `hebt` blieb leer, die
> Reihenfolge unverändert, kein Fehler, keine Meldung. Eine Kachel ist ein
> `<a href>`. Zieht man einen Link mit der Maus, beginnt Chromium sein
> EIGENES Ziehen (die Adresse ablegen) und schickt dem Skript
> `pointercancel` — ordnen war damit vorbei, bevor es anfing. Mein
> Erkundungsskript zuvor hatte nur eine Fläche gezogen und „es geht“
> gemeldet.

Wer Links oder Bilder per Zeiger ziehbar machen will, schaltet das Ziehen
des Browsers ab: `dragstart` mit `preventDefault()` (in der Fangphase) und
`-webkit-user-drag:none`; auf dem Finger zusätzlich `-webkit-touch-callout:none`
und `contextmenu` verhindern. Und die Probe zieht **jede Art** von Stück
(Fläche UND Kachel), nicht eine stellvertretend (§8.1g F) — und sie misst
das Ziel bei jedem Schritt neu, ohne zu rollen: Der Rand rollt von selbst,
ein einmal gemessenes Ziel wandert weg (`scrollIntoView` ohne
`behavior:"instant"` rollt weich — die Messung war dann veraltet).

### 4.7 Ein Element, das sich selbst wegschneidet, sieht der IntersectionObserver nie

> **Vorfall, gefunden beim Bau des Abschnitts „Neu im Haus“ (11.11.), live seit
> Wochen.** Die Landingpage deckt Abschnitte auf: `.auf{clip-path:inset(0 0 100% 0)}`,
> ein `IntersectionObserver` setzt `.da`. In Chromium meldete er **nie** „sichtbar“ —
> das eigene `clip-path` des Ziels macht seine Schnittfläche leer. Jede der fünf Zeilen
> der Gegenüberstellung unter „Das Problem“ blieb unsichtbar. Keine Prüfung hatte je
> gerollt und danach gefragt, ob der Text da ist.

Was der Beobachter beobachtet, darf sich nicht selbst unsichtbar schneiden — beobachtet
wird ein Elternteil, oder die Lage wird mit `getBoundingClientRect` gemessen (kennt das
eigene `clip-path` nicht). Und eine Prüfung über eine Einblendung rollt wirklich und
fragt nach dem Endzustand (`.da`, Deckkraft 1), nicht nach der Klasse am Start.

### 4.8 Gedrückt wird über `scale`, nicht über `transform` — und jede Bedienung antwortet

> **Vorfall, Knopf-Scan vom 13.11. (Anlass: „20 Principles of UX & Animation“).** Rund 350 Bedienelemente in
> Gästeseite, Board, Landingpage und Rechtstexten zeigten beim Drücken NICHTS (Klappköpfe, Chips, Wochentage,
> Hauptnavigation, Auswahl-Leiste, Rechtslinks). Drei weitere Fehler steckten hinter Regeln, die DA standen:
> (1) `.knopf:active{transform:…}` im Detailblatt wirkte in den ersten 0,95 s nie — die Einblend-Animation
> (`fill:both`) hält `transform` fest. (2) „Zeig’s mir“ auf der Landingpage drückte sich erst 90 ms später ein:
> die Staffelung des Einblendens (`transition-delay`) galt auch fürs Drücken. (3) Die Auswahl-Leiste bekommt
> `opacity:1` per Skript am Element — die Tönung bei reduzierter Bewegung verlor dagegen. Dazu: iOS setzt
> `:active` nur mit einem `touchstart`-Horcher darüber; neun Seiten hatten keinen, jede `:active`-Regel war
> auf dem iPhone unsichtbar.

- Eindrücken über die **eigene Eigenschaft `scale`**: sie setzt sich mit jedem `transform` zusammen (Filter
  mit `translateY(-50%)`, einfahrende Leiste) und wird von keiner Animation auf `transform` überschrieben.
  Hinein ≤ 100 ms, zurück ≤ 200 ms, ease-out; breite Flächen .98–.99, kleine .94–.96.
- Wer `transition` nicht anfassen will, setzt sie über `:where(…)` (Spezifität 0) — dann behält jedes
  Element seine eigene Liste, und nur wer keine hat, bekommt `scale`.
- Reduzierte Bewegung nimmt die Größe weg, **nicht die Rückmeldung**: Tönung statt Schrumpfen.
- Jede Seite hängt einen leeren, passiven `touchstart`-Horcher an `document`.
- Gemessen wird mit `CSS.forcePseudoState(:active)` bei abgeschalteten Übergängen (`pruef-knoepfe.js`), nicht
  angesehen; was sein Eindrücken per Skript setzt (`.druck`), mit einem echten `pointerdown`.

> **Vorfall, gemeldet vom Nutzer mit iPhone-Foto (13.11.): „Wenn man länger auf einen Button tippt, kommt man langsamer auf
> die Seite.“** Kein Skript wartete — gemessen im Chromium: 80, 600 und 1000 ms gedrückt, die Seite wechselt jedes Mal 25 ms
> nach dem Loslassen. Die Verzögerung macht Safari selbst: Ein längerer Druck ist dort der Anfang eines Langdrucks (Link-Vorschau
> auf Links, Textauswahl auf Text), und den Tipp gibt es erst, wenn beides aufgegeben ist. Keine Seite hatte das für ihre
> Bedienelemente abgeschaltet.

- Jede Seite trägt oben `html{touch-action:manipulation}` und für Links, Knöpfe und Rollen `-webkit-touch-callout:none;
  user-select:none`; Eingabefelder und Links im Fließtext (E-Mail im Impressum) bleiben auswählbar.
- Chromium kennt `-webkit-touch-callout` nicht — die Prüfung hält die Regel im Quelltext fest und misst den Rest am Element
  (`pruef-tippen-sofort.js`). Ob iOS danach sofort reagiert, zeigt nur ein iPhone.

## 5 · Farben, die der Kunde wählt

### 5.1 Schriftfarbe auf farbigem Grund wird gerechnet, nie gesetzt

> **Vorfall.** Der Knopf im Marken-Studio hatte fest `color:#fff`. Die
> Bar-Vorlage hat helles Säuregrün als Hauptfarbe — Weiß darauf ergibt
> **1,16:1**. Buchstäblich nicht lesbar.

Überall, wo ein Nutzer die Hintergrundfarbe bestimmt, wird die
Schriftfarbe aus der Helligkeit hergeleitet. Der Kunde bekommt seine
Farbe, der Gast bekommt Lesbarkeit.

### 5.2 Kontrast messen, nicht ansehen

Nach jeder Palettenänderung alle Paare rechnen: Schrift auf Grund,
Nebentext auf Karte, Bandschrift auf Band, Akzent auf Karte,
Knopfschrift auf Knopf — **Tag und Abend**. Grenze 4,5:1.
`pruef-kontrast.js` im Projekt macht genau das.

### 5.2a Ein Grenzwert in der Prüfung kann eine Lücke sein

> **Vorfall.** Der neue Fußzeilen-Link im Hub stand auf 9,5px und kam
> bei Choco auf **2,83:1**. `pruef-lesbarkeit.js` meldete trotzdem
> „alles sauber" — sie überspringt alles unter 10px als Zierschrift.
> Für eine Gutschrift stimmt das; für etwas, das man **antippen**
> soll, nicht.
>
> Der Fehler davor war meiner: Ich hatte `--tinte-still` gesetzt und
> in den Kommentar geschrieben „auf Pappe 4,57:1". Der Wert stimmte —
> nur ist der Grund im Hub die Farbe, die der **Kunde** gewählt hat.
> Genau §5.1, eine Ebene tiefer.

Zwei Lehren, beide gemessen:

- Eine feste Schriftfarbe im Hub ist immer falsch. Rollen wie
  `--tinte-leise` werden pro Markenblatt hergeleitet und tragen
  deshalb bei jedem Haus (Choco 4,55:1, Blend 7,44:1).
- **Ein Bedienelement ist nie Zierschrift.** Die Prüfung rechnet
  Links und Knöpfe jetzt unabhängig von der Schriftgröße. Wer einen
  Grenzwert einbaut, muss sich fragen, was er damit ungesehen
  durchlässt.

> **Vorfall, zwei Fehler hinter einer Zahl.** `pruef-lesbarkeit.js`
> meldete die Rabatt-Segmente im Board wochenlang mit 1,07:1 — und
> sie wurden als „vorbestehend“ weitergereicht. Nachgemessen: Die
> Prüfung stieg nur die **Eltern** hinauf, der Schieber unter der
> Schrift ist aber ein **Geschwister**. Die Zahl war falsch — der
> Fehler darunter echt, sogar zwei: Der Schieber war fest ⅓ breit
> bei zwei Knöpfen („Ganze Rechnung“ stand zu einem Viertel daneben),
> und im Hellen stand die feste dunkle `--sockel`-Schrift auf dem
> dunklen Hell-Messing (2,88:1).

Ein Befund, den man nicht versteht, wird nicht weitergereicht,
sondern nachgemessen — ein Fehlalarm und ein echter Fehler sehen in
der Liste gleich aus. Und Schrift auf einer Fläche, die in einer
Fassung die Helligkeit wechselt, wird in **jeder** Fassung neu
festgelegt (§3.2).

> **Vorfall, zweimal derselbe in einer Runde (25.10.).** Die neuen
> Wege-Karten und die Botschaftskarte der Startseite hatten ihren Grund
> nur als `linear-gradient(…)` — `background-color` blieb durchsichtig.
> `pruef-startseite`, `pruef-lesbarkeit` und `pruef-lichtliste` stiegen die
> Eltern hinauf, fanden „durchsichtig“ und nahmen die Seitenfarbe: in
> „Ganz weiß“ 1,24:1 an zehn Stellen — Schrift in Bandfarbe auf Seitenweiß.
> Genau der Fehler, der für den Kopf mit Verlauf schon einmal gemeldet
> war. Jede Fläche, die Schrift trägt und einen Verlauf als Grund hat,
> bekommt die Grundfarbe darunter (und in jeder Fassung, in der sie
> wechselt, neu — nach der Shorthand, nicht davor).

### 5.2b Hell und dunkel entscheidet der Grund, nicht die Uhr

> **Vorfall.** Die hellen Gliedmaßen der Figur hingen an
> `[data-phase="abend"]`. Das traf Choco richtig und Blend nie: Blend
> ist ein Cocktail-Lab und schon am **Tag** fast schwarz
> (`grund #0B0C0F`, Abendfassung gar nicht eingeschaltet). Gemessen:
> Gliedmaßen 1,31:1, Kaffeebohne 2,40:1 — die Beine weg, die Figur ein
> Fleck. Ein Haus, das tagsüber dunkel ist, gibt es; eine Uhr, die das
> weiß, nicht.

Alles, was von der Helligkeit des Untergrunds abhängt, wird aus der
**gemessenen Fläche** hergeleitet, nie aus der Tageszeit. Und gemessen
wird dort, wo wirklich gemalt wird: Im Hub trägt `<html>` den Grund,
`<body>` behielt abends die Tagesfarbe — wer am `body` misst, bekommt
abends „hell".

### 5.2c Ohne `color-scheme` färbt der Browser selbst um

> **Vorfall.** Ein Gast öffnete Chocos Karte auf einem Samsung mit
> eingeschaltetem Dunkelmodus. Die Figuren und einige Flächen kamen
> „viel heller" heraus als auf dem iPhone — dunkle Konturen waren hell
> geworden.
>
> Chrome auf Android und Samsung Internet haben ein „dunkles Design für
> Webseiten". Findet der Browser **keine** `color-scheme`-Angabe, hält
> er die Seite für eine, die kein Dunkel kennt, und kippt selbst die
> Helligkeiten. Gemessen: **keine einzige Datei** dieses Verzeichnisses
> hatte die Angabe.

Jede ausgelieferte Seite sagt an, was sie zeigt — und zwar das, was sie
**wirklich malt**, nicht das, was der Schalter heißt:

```css
:root{color-scheme:dark}        /* fest dunkel */
:root{color-scheme:light dark}  /* folgt wirklich dem System */
```

Drei Dinge gehören dazu, und jedes hat beim Gegenbeweis eine eigene
Lücke aufgedeckt:

- **Eine falsche Ansage ist schlimmer als keine.** Der Browser richtet
  Bedienelemente und Rollbalken danach. Deshalb wird die Ansage gegen
  den gemessenen Grund gehalten, nicht gegen die Absicht.
- **`light dark` ist eine Behauptung.** Wer das ansagt, muss dem System
  auch wirklich folgen. Im ganzen Verzeichnis tut das genau eine Seite.
- **Der erste Anstrich zählt.** Der Hub setzt sein Schema zur Laufzeit
  nach — aber der Browser entscheidet, bevor ein Skript läuft. Deshalb
  schreibt der Erzeuger zusätzlich ein `<meta name="color-scheme">` aus
  der Tagpalette des Hauses. Eine Prüfung, die nur den Laufzeitwert
  misst, bleibt grün, während der erste Anstrich falsch ist.

**Die ehrliche Grenze:** Der kopflose Browser kennt Chromes Auto Dark
Theme nicht — fünf Flag-Varianten durchprobiert, keine greift. Die
Prüfung zeigt, dass die Ansage da ist und stimmt, **nicht**, dass das
Umfärben aufhört. Der Beweis dafür steht auf dem Gerät des Gastes.

> **Vorfall, genau diese Grenze eingetroffen.** Ein Gast öffnete
> omoteno.de auf einem Xiaomi-Telefon (MIUI-Browser): Abschnitte mit
> hellem Grund zeigten gar keinen Text, nur leere helle Flächen.
> `omoteno-web.html` hatte `:root{color-scheme:light}` längst — genau
> der Fix von oben. Nachgesehen: **acht von neun statischen Seiten**
> unter `seiten/` (admin, datenschutz, impressum, konto, kueche,
> marken-studio, omoteno-web, start) hatten nur die CSS-Angabe, kein
> `<meta name="color-scheme">` im Kopf. „Der erste Anstrich zählt" war
> beim Hub-Erzeuger umgesetzt — und nie auf die Seiten übertragen, die
> von Hand ausgeliefert werden.
>
> `pruef-farbschema.js` hatte das nie sehen können: Ihre Meta-Prüfung
> filterte von Anfang an auf `startsWith("hub:")`. Eine Prüfung, die
> nur den erzeugten Hub ansieht, kann eine fehlende Angabe auf einer
> STATISCHEN Seite nicht finden — derselbe Fehler wie in §8.1a, nur
> eine Ebene höher: Was mehrfach existiert (hier: neun Kopf-Bereiche
> statt einer Vorlage), muss auch mehrfach geprüft werden.

Die Prüfung deckt jetzt beides ab, mit derselben Messung: das Meta
jeder statischen Seite gegen ihre eigene CSS-Angabe (`getComputedStyle`
auf `colorScheme`), nicht nur der erzeugte Hub gegen sein Markenblatt.

### 5.3 Bewusste Ungereimtheiten nicht wegsystematisieren

> **Vorfall.** Chocos Goldfläche am Tag war seit jeher aus dem hellen
> **Abend**gold gemischt. Meine saubere Herleitung hätte den Ton
> verändert — der Wisch wirkte danach wie Lehm statt wie Bernstein.

Vor einer Vereinheitlichung: alte und neue Werte **rechnerisch**
vergleichen und jede Abweichung einzeln entscheiden. Absicht schlägt
Systematik, wenn die Absicht besser aussieht. Dafür eine ausdrückliche
Ausnahme zulassen, statt die Regel zu verbiegen.

---

## 6 · Heuristiken gegen echte Daten prüfen

### 6.1 Eine Regel, die nur im Kopf funktioniert, funktioniert nicht

> **Vorfall A.** „Originalname immer zeigen, wenn übersetzt" — hätte 50
> Zeilen wie „Marina Waffel" unter „Marina Waffle" erzeugt. Rauschen.
> Die tragfähige Regel hing an der **Schrift**, nicht an der Sprache:
> bei arabischer und kyrillischer Schrift immer, bei lateinischer nur
> bei echter Unähnlichkeit.

> **Vorfall B.** Der Karten-Zerleger hatte drei Fehler, alle erst im
> Test gegen realistische Karten sichtbar: Trenner blieb in der
> Beschreibung hängen, `═══════` wurde als Gericht gelesen, und
> „Gulaschsuppe" ohne Preis wurde zur Kategorie und riss alle
> folgenden Gerichte mit.

**Jede Heuristik wird gegen die echten Daten laufen gelassen, bevor sie
als fertig gilt.** 102 Gerichte liegen in der Datenbank, acht
realistische Kartenformate in `pruef-import.js`. Wenn sich die Regel
dabei ändert: gut — dafür ist der Test da.

### 6.2 Die Umgebung entscheidet, nicht die Zeile

„Gulaschsuppe" kann Überschrift oder vergessener Preis sein. Was es
entscheidet, ist die Umgebung: Leerzeile davor, Großschreibung, Ziffern
in der Zeile. Wer nur die Zeile ansieht, rät.

### 6.3 Ein Kürzel ist erst eindeutig, wenn man seinen Schlüssel kennt

> **Vorfall, beim Bau von „Karte einlesen“ gefunden — in meinen eigenen
> Daten.** Das Vorführhaus trug an zwei Bowls das Allergen „K“ und an
> zwei Spritz-Getränken „L“. Gemeint war der verbreitete Schlüssel a–n
> (k Sesam, l Schwefel). Board und Hub benutzen aber A–R ohne I, J, K, Q
> (N Sesam, O Sulfite, L Sellerie). „K“ kennt der Hub gar nicht — der
> Gast sah nichts; „L“ zeigte er als **Sellerie**. Jede Prüfung war
> grün: Sie hielt die Kürzel gegen nichts.

Zwei Regeln:

- Ein Kürzel, eine Zahl, eine Einheit aus fremden Daten wird gegen die
  **Tabelle gehalten, die es auflöst** (zweite Quelle), nicht nur auf
  Form geprüft. `pruef-demo.js` hält jetzt jedes Kürzel des Vorführhauses
  gegen `ALLERGEN_NAMEN` im Hub.
- Wo zwei Schlüssel dieselben Zeichen benutzen, entscheidet das Ganze,
  nicht die Zeile: I, J oder K in der Karte → a–n; O, P oder R → A–R;
  nur L, M, N → **fragen**, nicht raten. Ein falsch gesetztes Allergen
  ist schlimmer als ein fehlendes, das jemand bemerkt.

---

## 7 · Risiko richtig herum abwägen

> **Vorfall.** Der erste Entwurf der Tischsitzung lehnte Bestellungen
> ohne gültige Sitzung ab.

Falsch herum optimiert. Die Fehler sind nicht gleich schlimm:

| | Kosten |
|---|---|
| Echter Gast kann nicht bestellen | Umsatz, Nerven, ein Gang des Kellners |
| Geisterbestellung geht durch | Ein Blick zum Tisch, schlimmstenfalls ein Teller |

**Wer beides mit derselben Härte behandelt, optimiert das seltenere
Problem auf Kosten des täglichen.** Richtige Antwort: durchlassen und
markieren, das Personal entscheidet. Strenge nur als Schalter, den der
Betrieb selbst umlegt.

Dasselbe gilt beim Ehrlichsein über Nutzen: Der Tischschlüssel ist
statisch und beweist „war am Tisch", nicht „sitzt dort". Eine Sitzung
macht daraus eine Frist, kein Schloss. Das gehört so gesagt.

---

## 8 · Die Prüfliste vor jeder Übergabe

Keine Datei geht raus, ohne dass das hier gelaufen ist:

```bash
python3 pruefungen/pruef-datei.py dist/chocolamour/index.html
```

Das Werkzeug prüft genau die Fehler, die in diesem Projekt schon
einmal passiert sind: offene CSS-Klammern, Variablen ohne Wert,
doppelte `id` im Auszeichnungstext, im Skript gesuchte Elemente ohne
Gegenstück im HTML, Namenskollisionen zwischen Skriptblöcken und die
Syntax jedes Blocks einzeln.

### 8.1 `[hidden]` hält nicht, wenn im Blatt ein `display` steht

> **Vorfall, der schwerste dieser Sitzung.** `.willkommen` setzt
> `display:flex`. Die Regel des Browsers für `[hidden]` ist eine
> UA-Regel und verliert gegen **jede** Angabe im Blatt. Das Attribut
> tat also nichts: Nach einem Neuladen INNERHALB der Sitzung
> übersprang der Willkommensschirm sich selbst, blieb aber
> undurchsichtig über dem ganzen Hub liegen und fing jeden Tipp ab.
> Der Gast sah eine leere farbige Fläche und konnte nichts mehr tun —
> bei jedem Neuladen, bei jeder Rückkehr aus dem Hintergrund. Dieselbe
> Falle stand schon zweimal im Konto und im Board; der Hub hatte die
> Gegenregel nie.

**Jede Datei bekommt ganz oben:**

```css
[hidden]{display:none !important}
```

Und: Ein Überlagerungsschirm, der nicht gebraucht wird, wird
**entfernt**, nicht nur versteckt. Gefunden hat das keine
Einzelprüfung, sondern erst `pruef-durchgang.js` — der Weg, den ein
Gast wirklich geht. Wer nur Bausteine prüft, findet keine Fehler
zwischen den Bausteinen.

### 8.1c `hidden` gibt es auf einem SVG nicht als Eigenschaft

> **Vorfall.** Untersetzer und Aufsteller bekamen je eine eigene
> Zeichnung; umgeschaltet wurde mit `el.hidden = true`. Beim Messen:
> **Eigenschaft `true`, Attribut weg, `display` weiter `block`** —
> die Fläche blieb stehen, und die zweite lag darunter. Kein Fehler,
> keine Warnung.
>
> Grund: `hidden` liegt auf **HTMLElement** und spiegelt dort aufs
> Attribut. Ein `<svg>` ist ein `SVGElement` und erbt das nicht. Die
> Zuweisung legt dann still eine gewöhnliche JS-Eigenschaft an, die
> niemand liest.

Bei allem, was kein HTML-Element ist — `<svg>` und alles darin —:

```js
el.setAttribute("hidden", "");   // statt el.hidden = true
el.removeAttribute("hidden");    // statt el.hidden = false
```

Und die Prüfung dazu darf **nicht** `el.hidden` ablesen; dort steht
für SVG immer `undefined`. Gemessen wird, was zählt:
`hasAttribute("hidden")`, `getComputedStyle(el).display` und die
Breite. Mein erster Test las die Eigenschaft und meldete deshalb
grün, als es noch kaputt war — und rot, als es schon lief.

Zusammen mit §8.1 heißt das: `[hidden]` braucht die
`display:none`-Gegenregel **und** den richtigen Weg, es zu setzen.
Eines von beidem allein reicht nie.

### 8.1a Bausteine prüfen findet nicht, was zwischen ihnen fehlt

> **Vorfall.** Der Erzeuger baute für „Blend" einen Hub mit
> `name: "Blend"` im Markenblatt — und Chocos gezeichnetem Siegel im
> Kopf, weil das SVG fest im Gerüst stand. `pruef-datei.py` war
> zufrieden, `pruef-durchgang.js` auch: Beide prüfen den Hub, den es
> gibt, nicht den Hub, den ein ZWEITER Kunde bekommt. Aufgefallen
> ist es erst beim Bedienen des ausgelieferten Ordners — die Seite
> `/h/blend/` trug im Titel „Choco L'AMouR".

Dieselbe Lehre wie beim Willkommensschirm, nur eine Ebene höher:
**Was mehrfach erzeugt wird, muss mindestens zweimal erzeugt und
verglichen werden.** Ein Test mit einem Kunden sieht jede
eingebrannte Fremdangabe für richtig an.

Und beim Ersetzen einer solchen Stelle: Der alte Stand muss
**bytegleich** herauskommen, wo er richtig war. Chocos Siegel wanderte
dafür als ausdrückliche Ausnahme ins Markenblatt (§5.3), und der
Vergleich vorher/nachher war Teil der Arbeit, nicht der Nachbereitung.

### 8.1e Ein geteilter Block muss tragen, worauf er sich stützt

> **Vorfall.** Der FIGUR-Block wird zwischen `hub.vorlage.html` und
> `marken-studio.html` kopiert, und `pruef-figur.js` vergleicht beide
> Fassungen Zeichen für Zeichen. Sie waren gleich. Trotzdem war der
> Untersetzer im Studio ein **schwarzer Fleck** und der Mund der
> Erdbeere eine gefüllte Sichel: Die Grundregeln des Zeichensatzes
> (`.figur .zug{fill:none}`, `.figur .schatten{…}`) standen im Gerüst
> **außerhalb** des Blocks und im Studio gar nicht. Ohne Regel füllt
> SVG mit Schwarz. Gemessen: `fill: rgb(0,0,0)` an fünf Klassen, in
> jeder Pose, in jeder Laune.

Ein Blockvergleich sieht nur, ob zwei Kopien gleich sind — nicht, ob
außerhalb etwas fehlt. Deshalb gilt: **Alles, worauf ein geteilter
Block sich stützt, gehört in den Block.** Und die Prüfung dazu misst
nicht den Text, sondern das gezeichnete Bild, **in jeder Datei**.

Dazu die zweite Hälfte: **Ein Schirm ist keine Messung.** Der
`.blatt`-Fehler aus §1.1 war bei 1440×900 unsichtbar (dort legt das
Studio das Einstellblatt als Seitenspalte, ohne `transform`) und bei
900×1000 offensichtlich. Meine Prüfung fuhr zuerst nur die eine Breite
— und meldete grün.

### 8.1f Auf einer bewegten Fläche misst kein Pixelvergleich

> **Vorfall, und es war eine Behauptung von mir.** Nach einem Umbau am
> Bestellpass meldete ich „Bestellpass tag: BYTEGLEICH, abend:
> BYTEGLEICH" als Beleg, dass sich nichts verändert hat. Beim nächsten
> Block wich derselbe Vergleich plötzlich ab. Gegenprobe: **dieselbe
> Datei gegen sich selbst** — auch die wich ab. Auf dem Pass laufen
> Guss, Dampf und Einflug; ein Bildschirmfoto trifft sie jedes Mal an
> einer anderen Stelle. Der frühere „BYTEGLEICH" war Glück, kein
> Messwert.

Wo etwas animiert ist, wird der **Auszeichnungstext** verglichen, nicht
das Bild: `PHASEN[s].zeichen()` und `begleiterHTML()` liefern
Zeichenketten, und die sind entweder gleich oder nicht. Ein
Pixelvergleich taugt nur auf ruhenden Flächen — und wer ihn benutzt,
lässt ihn einmal gegen sich selbst laufen, bevor er ihm glaubt.

Dieselbe Falle eine Ebene tiefer: **Eine Gruppe zu messen heißt nicht,
den Gegenstand darin zu messen.** Die Prüfung „ist die Requisite groß
genug" nahm die `getBBox()` der umgebenden Gruppe — die umfasst auch
den Dampf, und der bleibt groß, während das Ding darunter zum Punkt
schrumpft. Der Gegenbeweis blieb grün. Gemessen wird jetzt die
Requisite allein, ohne Beiwerk.

### 8.1b Eine Prüfung über das Vorhandene ist blind für das Fehlende

> **Vorfall.** `choco-lamour.omoteno.de` lieferte die Landingpage
> statt Chocos Hub: `_redirects` kannte nur die Schreibweise ohne
> Bindestrich, keine Regel passte, und Netlify liefert dann die
> Startseite des Ordners aus. `pruef-lieferung.js` hatte das nie
> sehen können — sie übersprang Regeln mit absoluter URL
> ausdrücklich (`if(von.startsWith("http")) continue`).
>
> **Der eigentliche Fehler kam danach.** Meine erste Nachbesserung
> lief über die Regeln, die in `_redirects` *dastehen*. Beim
> Gegenbeweis — Zeile testweise wieder entfernt — meldete sie
> „alles sauber". Der Anlassfall war eine **fehlende** Zeile, und
> über etwas, das nicht dasteht, iteriert keine Schleife.

Wer eine Liste durchgeht, prüft nur, ob das Vorhandene stimmt. Für
„etwas fehlt" braucht es eine **zweite Quelle**, gegen die man hält.
Hier: nicht die Regeln zählen, sondern die erzeugten Hubs — jeder
Ordner unter `/h/` ist ein Kunde, und jeder Kunde braucht eine
Adresse, die auf ihn zeigt.

**Und jede Prüfung muss ihren eigenen Anlassfall reproduzieren
können.** Korrektur testweise zurücknehmen, Prüfung laufen lassen:
Wird sie nicht rot, prüft sie nicht das, wofür man sie geschrieben
hat. Das kostet zwei Minuten und ist der einzige Beleg, der zählt.

Dazu die ehrliche Grenze, die dazugehört: Diese Prüfung fängt
„Zeile vergessen" und „Zeile zeigt ins Leere". Sie kann **nicht**
wissen, ob die Adresse auch im DNS und bei Netlify eingetragen ist —
das steht nirgends im Verzeichnis. Eine Grenze, die man nennt, ist
keine Lücke; eine, die man verschweigt, schon.

### 8.1g Eine Probe, die den Fehler nicht zeigen KANN, ist keine Probe

> **Vorfall A.** Die Prüfung „ein eigener Satz des Hauses wird nicht
> übersetzt" setzte als Probe „Wird gerade gebacken" — einen Satz, den
> es im Wörterbuch **nicht** gibt. Der wäre auch durch `t()` unverändert
> herausgekommen. Die Prüfung war grün und hätte es auch dann gemeint,
> wenn der Hub jeden Haussatz übersetzt hätte. Gegenprobe mit einem
> Satz, der im Wörterbuch **steht**: sofort rot.

> **Vorfall B.** Zwei Gegenbeweise blieben grün, weil meine Sabotage
> gar nicht griff: Einmal setzte ich einen Pfad auf x = −44, was im
> 124 Einheiten breiten Feld immer noch drin liegt; einmal suchte ich
> `body{background:` in einer Datei, die diese Zeile nicht hat. Grün
> heißt dann nicht „die Prüfung hält", sondern „ich habe nichts
> kaputtgemacht".

Eine Prüfung ist erst belegt, wenn die Probe den Fehler **treffen
kann**. Deshalb gehört zu jedem Gegenbeweis der Nachweis, dass die
Sabotage überhaupt angekommen ist — `grep -c` auf die geänderte Stelle
kostet zwei Sekunden.

> **Vorfall C, und er ist die tückischste Form davon.** Die Prüfung
> für die Wischgeste öffnete in der Küche ein Blatt und zog daran.
> Der Aufruf ging ins Leere — `einstOeffnen` ist im Küchenskript
> nicht global —, es öffnete sich also gar nichts. Die Probe
> „ein langer Zug schließt sie" prüfte danach
> `!document.querySelector(".decke")` und meldete **grün**: Wo nie
> etwas war, ist auch nichts mehr. **„Nichts da" sieht aus wie
> „geschlossen".**

Daraus die dritte Regel: **Eine Probe, deren Voraussetzung fehlschlagen
kann, muss die Voraussetzung selbst prüfen — und die Folgeproben daran
hängen.** Sonst meldet die Prüfung nicht „es funktioniert", sondern
„ich habe nichts gefunden", und das klingt gleich.

> **Vorfall D, und er stand in der Prüfung selbst.** `pruef-uebersetzung.js`
> hält gegen eine zweite Quelle: Jeder Satz, der aus Daten auf den
> Schirm kommt, braucht einen Wörterbucheintrag. Eigennamen wie
> „Dubai Crêpe" dürfen keinen haben — dafür stand dort ein **Muster**:
> Großbuchstabe, bis zu vier Wörter. Es verschluckte
> „Winken ohne zu winken", eine ganz gewöhnliche Kachelunterzeile.
> Der Gegenbeweis — Eintrag testweise entfernt — blieb **grün**. Die
> Prüfung hätte genau den Fall, für den sie geschrieben wurde, nicht
> gefunden.
>
> Ersetzt durch eine **namentliche Liste**. Wer eine Ausnahme braucht,
> schreibt sie hin; dann sieht man beim Lesen, was sie durchlässt. Ein
> Muster versteckt das.

Dazu die verwandte Falle bei Grenzwerten: **Eine Grenze, die man sich
ausdenkt, ist keine Messung.** Die harte Länge für den Satz des
Begleiters stand in meinem Entwurf auf 120 Zeichen — gemessen hatte ich
nur bis 96. Die eigene Prüfung hat den Wert widerlegt: Bei 360 px waren
120 Zeichen vier Zeilen. Nachgemessen sind es 108.

> **Vorfall E, zweimal in derselben Runde.** Gegenbeweis
> „strikt boolean entfernt“: `!!HUBSTIL.emoji` statt
> `typeof … === "boolean"`. Die Probe setzte `{emoji:"false"}` und
> erwartete „an“ — genau das liefern **beide** Fassungen. Grün. Erst
> eine Probe, bei der die Zeichenkette zum Markenblatt durchfallen
> MUSS (dort „aus“), trennt die beiden. Kurz darauf dasselbe mit
> „Transition beim Wurf nicht abgeschaltet“: Auf keinem heutigen Weg
> ändert sich an dieser Stelle `transform`, die Zeile ist Vorsorge.
> Tragend war das Abschalten beim ZIEHEN — und das prüfte niemand.

Ein grüner Gegenbeweis heißt eine von zwei Sachen: Die Prüfung ist
blind, oder die sabotierte Zeile trägt nichts. Beides muss man
herausfinden, nicht wegerklären.

> **Vorfall F, zweimal hintereinander.** „Höchstens ein Vorschlag je
> Gruppe“ im Warenkorb. Gegenbeweis: die Gruppenregel entfernt —
> grün. In der Beispielkarte hat jede Gruppe ihr eigenes Emoji, und
> die Regel „kein Emoji doppelt“ tat dasselbe. Probe mit Fotos an
> jedem Gericht (dann gibt es kein Emoji) — wieder grün: Die Plätze
> kamen aus verschiedenen Stufen (Getränk, Süßes, Herzhaftes), die
> verteilten sie schon. Erst ein Korb, in dem alle vier Plätze aus
> EINER Stufe kommen, machte die Regel tragend — und die Probe rot.

Zwei Regeln, die in den Probedaten dasselbe bewirken, verdecken
einander. Die Probe muss die Daten so bauen, dass nur noch die eine
Regel zwischen „richtig“ und „falsch“ steht.

> **Vorfall H, zweimal am 26.10.** (a) Der Gegenbeweis R16 für den Top-Runner
> meldete „Sabotage kam nicht an“ — der Anker enthielt einen Kommentar
> (`/* Ohne Aktion …`), den der Erzeuger aus `dist/` entfernt. Gegenbeweise auf
> `dist/` ankern an dem, was in `dist/` steht, nicht an der Vorlage. (b) Die
> KI-Marke meldete „hidden“, obwohl der Hub richtig war: Der Route-Handler der
> Probe ließ `file://` vor dem Foto-Stub durch, `probe.png` kam nie als Bild an,
> `onerror` nahm das ganze Bildfeld weg. Eine Probe, die ein Bild voraussetzt,
> prüft zuerst, dass es geladen ist — sonst beschuldigt sie den Hub.

> **Vorfall I, 26.10., beim Umbenennen von Gast-Texten.** „Gerade zu“ wurde zu
> „Gerade geschlossen“ — professioneller, aber in der Liefer-Pille (76 px) auf
> Rumänisch („Închis momentan“) zu lang. Die Probe „der Name passt in jeder
> Sprache“ hatte das Wort FEST eingetragen und in der zuletzt gesetzten Sprache
> gemessen, nie auf Deutsch, und nie das, was der Hub wirklich wählt. Erst als
> sie `lwNameText("liefern")` im geschlossenen Zustand je Sprache fragte (mit
> Voraussetzung: Lieferung ist wirklich zu), zeigte sich zusätzlich: „Geschlossen“
> ist auf Deutsch 78 px breit bei 76 px Platz. Gewählt wurde ein kürzeres Wort
> („Zurzeit zu“), kein breiteres Feld. Ein umbenannter Satz erbt die Länge
> JEDER seiner Übersetzungen; wer in einem engen Feld misst, misst den Satz,
> den der Hub dort wirklich setzt, in jeder Sprache.

> **Vorfall J, 31.10., beim Bau von Pizza, Sushi und Kurier.** Die Szenen-Prüfung
> war im ersten Lauf grün (200 Proben, Kontrast von Name und Gruß am gemalten
> Bild ≥ 4,5:1, tragende Teile ≥ 3:1). Im Bild war es falsch: Die Rolle `.f`
> (Fläche) wird abends dunkel — der Käse der Pizza wurde zum schwarzen Fleck, der
> Schieber zur schwarzen Pfanne, die Sojasauce (`.t`, abends hell) weiß. Eine
> Kontrastprobe misst Schrift, nicht, ob ein Käse wie Käse aussieht. Gefunden
> hat es erst das Rendern von Einzelbildern je Szene in beiden Fassungen.
> Ein Gegenstand, dessen Farbe zur Sache gehört (Käse, Sauce, Holz), nimmt keine
> Rolle, die ihre Helligkeit mit dem Grund wechselt — Gold bzw. Tinte bei
> geringer Deckkraft oder eine eigene Mischfarbe. Und eine neue Zeichnung wird
> **gesehen**, Tag und Abend, bevor „grün“ etwas heißt (§0).
> Dazu die Prüfung der Anleitung selbst: `dokumente/animation-md-pruefung.md`
> (Drehpunkt bei 540° statt 720°, weil 720° die Identität ist; Schleifen-Naht an
> der Lage der Kinder, nicht an der Zahl im Keyframe).

> **Vorfall K, 31.10., zweimal in derselben Runde.** (a) Die Probe „Nigiri-Wechsel
> deckungsgleich“ stellte nur die fünf Animationen der Hand auf den Zeitpunkt; die
> Elterngruppe des Tellers lief in Echtzeit mitten in ihrem Einflug — 5,6 px
> Abweichung, die es im Hub nie gab. Wer eine Szene auf einen Zeitpunkt stellt,
> stellt **alle** Animationen darin, nicht die, die er gerade meint. (b) Die ersten
> Gegenbeweise sabotierten nur die Vorlage: Der geteilte Block war damit in Hub und
> Board ungleich, und die Prüfung wurde schon DESHALB rot — ob die gezielte Probe
> griff, sagte das Rot nicht. Sabotage an einem geteilten Block geht in **beide**
> Dateien, und gezählt wird die gezielte Meldung, nicht nur der Ausgang.

### 8.1j Eine Prüfung, die an der Uhr hängt, prüft die Uhr

> **Vorfall.** `pruef-liefern.js` war um 10:24 UTC rot: „0 Felder“,
> „Adresse statt Tischnummer“ fehlt. Der Liefermodus war in Ordnung —
> Choco öffnet um 10:30, vorher zeigt der Hub zu Recht kein
> Bestellfeld. Für Blend hatte die Prüfung die Öffnungszeiten längst
> festgelegt, für Choco nicht. Am Nachmittag geschrieben, am
> Nachmittag grün.

Alles, was von Uhrzeit, Wochentag oder Datum abhängt, legt die Prüfung
selbst fest — für **jedes** Haus — und misst danach, dass die
Voraussetzung gilt. Eine rote Prüfung zu einer bestimmten Uhrzeit ist
kein Wackler, sondern ein Befund.

> **Vorfall, derselbe Fehler zweimal beim Regressionslauf am 24.10.**
> `pruef-rubriken.js` (die Hub-Hälfte, von mir selbst geschrieben) legte
> weder Uhr noch Öffnungszeiten fest: Um 7 Uhr zeichnete der Hub die
> Tisch-Kacheln nicht, die Rubrik „Früh“ fehlte, die Prüfung war rot —
> am Nachmittag davor grün. `pruef-beleg-lesen.js` setzte das Beleg-Datum
> relativ („heute minus 16 Tage“) und erwartete dann fest `"2026-10-01"`;
> das stimmte genau einen Tag. Beide behoben (Uhr gesetzt bzw. gegen die
> Quelle verglichen) und mit Gegenbeweis belegt. Verwandt:
> `pruef-schriften.js` wartete fest 400 ms auf eine 400-ms-Animation und
> las die Höhe im Auslauf (0,16 bzw. 7,1 px statt 0). Gewartet wird auf
> den Endzustand, nicht auf eine Zeit.

### 8.1k Gegenbeweise nie im Arbeitsordner

> **Vorfall.** Zwölf Sabotagen liefen nacheinander direkt in
> `vorlagen/hub.vorlage.html`. Währenddessen stand der Ordner jeweils
> zwanzig Minuten mit einer absichtlich kaputten Zeile da. Ein Commit
> in dieser Zeit — und der Stop-Hook verlangte genau das — hätte den
> Fehler eingecheckt. Gerettet hat eine Sicherungskopie und ein Commit
> über `git update-index --cacheinfo` an der Arbeitskopie vorbei.

Gegenbeweise laufen in einem eigenen `git worktree` auf dem
committeten Stand. Der Arbeitsordner bleibt, was er ist.

### 8.1l Syntax sauber heißt nicht: läuft

> **Vorfall.** `SEITEN.entdecken = …` stand zwanzig Zeilen VOR
> `const SEITEN = {}`. Jeder Syntaxprüfer ist damit zufrieden — erst
> beim Ausführen wirft die „temporal dead zone“ einen
> `ReferenceError`, und der Hub blieb eine leere farbige Fläche.
> `pruef-datei.py` meldete „Alles sauber“.

Nach jedem neuen Block im Skript: die Seite einmal wirklich öffnen und
`pageerror` abhören. Eine Syntaxprüfung sieht Klammern, keine
Reihenfolge.

> **Vorfall G, in der Probe zu den Zugriffsrechten.** Drei Proben meldeten
> falsch: „Erfolg ist weg nach dem Wiederöffnen“, „Ziel ist wieder ein
> Entwurf“ und „aus dem Stand verschwunden“ zeigten den ALTEN Zustand — die
> Funktion und die Kontrollabfrage standen in derselben Anweisung
> (`insert into probe select f(…), (select count(*) …)`). Eine Anweisung hat
> ihren Schnappschuss beim Start; was eine Funktion darin ändert, sieht ihre
> eigene Unterabfrage nicht. Rot und grün waren vertauscht. Schreiben und
> Nachmessen gehören in **zwei** Anweisungen.
>
> Derselbe Lauf, andere Seite: Die Sabotage „Rollenprüfung in `hat_recht`
> entfernt“ blieb grün, weil `rechte_wirksam` dasselbe schon sagt — zwei
> Gürtel. Das ist kein blinder Test, sondern ein doppelter Schutz; belegt
> wurde es, indem BEIDE zusammen entfernt wurden (42 Meldungen). Und ein
> Wächter im Wächter (`team_rechte_verlauf` ohne Inhaberprüfung) blieb grün,
> solange der Verlauf leer war: Wer „Fremde lesen nichts“ prüft, sorgt
> zuerst dafür, dass es etwas zu lesen gibt.

### 8.1h Eine Fehlerbehandlung, die nie erreicht wird, ist keine

> **Vorfall, und der Nutzer hat ihn gefunden, nicht ich.** Der
> Google-Knopf im Konto führte in eine Sackgasse: rohes JSON
> („provider is not enabled") auf der Supabase-Adresse. Darunter im
> Code standen zwölf sorgfältige Zeilen, die genau diesen Text in
> Klartext übersetzen — **und die nie gelaufen sind**.
>
> Grund: `signInWithOAuth()` fragt niemanden. Es setzt die Adresse
> lokal zusammen und ruft `location.assign()` auf. Es gibt kein
> `error`, also kein `throw`, also kein `catch`. Ich hatte in einem
> früheren Bericht sogar geschrieben „der Code war in Ordnung" — der
> **Aufruf** war es, die Absicherung dahinter nicht.
>
> Gesehen hat man es an einer Stelle, die leicht zu übersehen ist:
> In der **Adresszeile** des Bildschirmfotos stand die fremde Domain.
> Wer nur die Fehlermeldung liest, sucht in der falschen Datei.

Zwei Lehren:

- **Vor jeder Fehlerbehandlung die Frage: Kann dieser Zweig überhaupt
  erreicht werden?** Eine Bibliothek, die die Seite verlässt, gibt
  nichts zurück, was man fangen könnte. Wo das droht, den Sprung
  selbst machen (`skipBrowserRedirect`), sonst ist alles darunter
  Zierrat.
- **Vorher fragen schlägt hinterher übersetzen.** Ein Weg, den es
  nicht gibt, wird gar nicht erst angeboten — und die Frage danach
  darf **fail-open** sein: Kommt sie nicht durch, bleibt der Weg
  stehen (§7).

Und die Prüfung dazu: `pruef-konto-start.js` erwähnte Google mit
keiner Zeile. Eine Seite, die eine Prüfung hat, ist nicht geprüft —
geprüft ist, was in der Prüfung **vorkommt**.

### 8.1i Zwei Hälften, jede gegen eine Erfindung der anderen geprüft

> **Vorfall, gemeldet vom Betreiber — nicht von einer der 30
> Prüfungen.** Der Gast konnte nicht stornieren: „Das geht hier gerade
> nicht." Der Hub schickte die UUID der Zeile (`zeile.id`), die
> SQL-Funktion suchte über die Quittungsnummer
> (`where gast_kennung = nummer`). Eine UUID ist nie eine
> Quittungsnummer — also nie ein Treffer, also `grund:'unbekannt'`.
>
> **Derselbe Fehler stand ein zweites Mal**, in `bestellung_restzeit`.
> Dort fiel er **stumm** aus: kein Text, kein Zeichen, der Countdown
> erschien einfach nie. Niemand hat ihn gemeldet, weil nichts fehlte,
> was jemand kannte.
>
> Warum keine Prüfung ihn fand: `pruef-storno.js` **stellt die
> Serverantwort nach** (`page.route`), `pruef-rechte.sql` prüft die
> SQL für sich allein. Beide waren grün. Jede Hälfte war gegen eine
> **Erfindung** der anderen geprüft, und die Erfindungen waren sich
> einig, während die Wirklichkeit es nicht war.

Wo ein Wert die Grenze zwischen zwei Systemen überquert, muss die
**Grenze selbst** gemessen werden — nicht jede Seite für sich. Am
besten am Stück gegen ein echtes Postgres; geht das nicht, wenigstens
die beiden Quelltexte gegeneinander (`pruef-naht.js`).

Zwei Regeln, die dabei abfielen:

- **Ein Fehler, der stumm ausfällt, wird nicht gemeldet.** Der Storno
  schrie und wurde gefunden; die Restzeit schwieg und blieb monatelang
  kaputt. Wer einen Ausfallweg baut, überlegt, ob dabei jemand etwas
  merken kann.
- **Derselbe Griff steht selten nur einmal da.** Der Fund im Storno war
  erst vollständig, als `grep` dieselbe Zeile in einer zweiten
  Migration fand. Nach jedem Befund: den Griff im ganzen Verzeichnis
  suchen, nicht nur die gemeldete Stelle reparieren.

### 8.1m Was gespeichert, aber nie gelesen wird, wird mit Leere überschrieben

> **Vorfall, gemeldet vom Nutzer mit Bildschirmfoto.** Nach dem
> Neuöffnen war das Banner-Rad im Board leer, obwohl im Hub ein Banner
> lief. `betriebeHolen()` fragte `hub_banner` nie ab — das Board
> startete jedes Mal mit einer leeren Liste. Ein Tipp auf
> „Übernehmen“ hätte den laufenden Banner in der Datenbank gelöscht.
> Die Prüfung des Rads war grün: Sie legte Banner im Board an und las
> sie im selben Durchgang zurück, ohne je neu zu laden.

Zwei Regeln:

- **Zu jedem Schreibweg gehört ein Leseweg, und die Prüfung geht über
  ein Neuladen.** Wer nur im selben Durchgang zurückliest, prüft den
  Speicher des Browsers, nicht die Datenbank.
- **Ein Formular, das eine ganze Liste ersetzt, darf erst schreiben,
  wenn es die alte gelesen hat.** Nicht gelesen heißt nicht „leer“,
  sondern „unbekannt“ — `undefined` statt `[]`, und „Übernehmen“ bleibt
  gesperrt, bis der Stand da ist.

### 8.1n Jede Tür mit einer Sperre braucht ihren eigenen Weg hinaus

> **Vorfall, gemeldet vom Nutzer mit Bildschirmfoto — er stand vor der
> eigenen Zentrale.** Drei Fehlversuche, Sperre. Die Meldung sagte
> „Entsperren: am Bestell-Board auf ‚Passwort vergessen‘ tippen“ — in
> der Zentrale selbst gab es keinen solchen Knopf. Und hätte er den
> Link doch bekommen: master.html fragte nie nach dem neuen Passwort.
> supabase-js meldet aus dem Link eine ganz normale Sitzung, die Seite
> öffnete das Dashboard, das Passwort blieb das alte, die Sperre auch.
> Board und Konto hatten den Weg längst; die dritte Tür war beim
> Einbau der Sperre vergessen worden. Im Feld darüber stand
> `placeholder="hallo@omoteno.de"` — die Adresse des echten Kontos,
> öffentlich, und auf iOS fast weiß, als wäre sie eingetragen.

- Wer eine Sperre an eine Anmeldung hängt, baut den Rückweg an
  **dieselbe** Seite: „Passwort vergessen?“, Rücksprung auf diese
  Adresse (`redirectTo`), und `type=recovery` VOR `createClient`
  merken — danach steht es nicht mehr in der Adresse.
- Ein Platzhalter ist Text auf einer öffentlichen Seite. Keine echte
  Adresse, kein echter Name darin.
- Der Rückweg hängt an Einstellungen, die nicht im Verzeichnis stehen
  (Site URL, erlaubte Rücksprung-Adressen, Mailversand in Supabase).
  Die Prüfung stellt die Antwort — ob die Mail ankommt, zeigt nur ein
  echter Versuch.

### 8.1d Ein Board im Vollbild ist eine eigene Umgebung

> **Vorfall.** Das Küchen-Board hatte einen Vollbildknopf, das
> Admin-Board keinen — gemessen bei 1280, 1920 und 2560 Pixeln. Und
> der vorhandene Knopf wusste nicht, ob er an ist: kein
> `fullscreenchange`-Horcher, kein `aria-pressed`. Chrome verlässt
> den Vollbildmodus bei Escape und gibt der Seite den Tastendruck
> **trotzdem** — ein Druck schließt also den Dialog UND wirft heraus.
> Der Koch stand danach wieder im Browserrahmen und wusste nicht,
> warum. Dazu: `main` blieb bei 1280 px stehen, auf einem
> 2560-px-Schirm war die Hälfte leer.

Ein Schirm an der Wand ist kein Tablet in der Hand. Wer etwas für den
Betrieb baut, prüft es auf der Fläche, auf der es hängt:

- **Der Zustand gehört ans Element.** `fullscreenchange` beobachten,
  `aria-pressed` nachziehen. Ein Schalter ohne Stellung ist keiner.
- **`documentElement` in den Vollbildmodus schicken**, nie einen
  Teilbaum: Alles außerhalb wird sonst schlicht nicht gezeichnet.
- **`window.open` ist im Vollbild tot.** Ein zweites Fenster öffnet
  dahinter oder gar nicht. Was drucken soll, druckt aus einem
  versteckten `<iframe>` im selben Dokument.
- **Vollbild kann nicht von selbst starten.** Der Browser verlangt
  eine Geste, und das lässt sich nicht umgehen. Man kann sich die
  Absicht merken und die erste beste Geste nehmen — mehr nicht, und
  mehr sollte man auch nicht behaupten.

Die ehrliche Grenze dazu: Der kopflose Browser hat keinen
Browserrahmen, den er verstecken könnte. Er prüft die
Fullscreen-API und das Verhalten der Seite, nicht Chrome am Tresen.
Der Escape-Fall bleibt ungeprüft — deshalb hängt nichts daran.

### 8.1o Ein leerer Anfangszustand vor dem ersten Laden sieht aus wie ein Fehler

> **Vorfall, gemeldet vom Nutzer mit Bildschirmfoto.** „Figur des
> Hauses" im Board zeigte nichts — leer. `AVATARSTAND` stand als
> `let AVATARSTAND = null;` bis zum ersten `avStandLaden()`, und
> `avZeichnen()` bricht mit `if(!AVATARSTAND) return;` sofort ab.
> Isoliert nachgestellt lief der Weg fehlerfrei durch — der genaue
> Auslöser (Race, alter Zwischenspeicher, ein Aufruf, der ausblieb)
> ließ sich nicht abschließend fassen. Behoben wurde die **Wirkung**:
> ein nie-`null`-Vorgabewert (`{ figur: AV_FIGUREN[0].s, art:
> "freundlich", haende:{…} }`), den `avAusZeile()` beim ersten
> richtigen Laden ohnehin ersetzt.
>
> Zugleich der zweite Wunsch aus derselben Meldung: „übersichtlich und
> ausklappbar, was für Gesten oder Gegenstände sie wann halten".
> `avZeichnen()` wurde von einer flachen Liste (`.avgruppe`) auf drei
> zugeklappte Zeilen umgebaut (`.kbzeile`/`avAufKlappKopf`/
> `avKlappHuelle` — dasselbe Baumuster wie der Kachel-Baukasten, nicht
> neu erfunden), die Hände-Zeile mit drei `.avunter`-Unterzeilen, eine
> je Bestellphase. Das Rad darin (`.avspur`/`.avstueck`) blieb
> unverändert. `pruefungen/pruef-figur-board.js` erwartete noch die
> alte flache Struktur (`#avListe .avgruppe`) — Gegenbeweis in einem
> `git worktree` (§8.1k) mit dem alten Assertion-Code hätte grün
> gemeldet, obwohl das Board unbedienbar wäre: genau der Fehlschluss
> aus §8.1a, nur diesmal in der Prüfung selbst. Die Prüfung wurde auf
> die neue Struktur umgeschrieben — inklusive eines echten Tipps auf
> `[data-av-auf]`, wie es der Kachel-Baukasten schon vormacht, denn
> zugeklappt hat ein Rad keine Höhe und ist mit dem Finger nicht
> erreichbar (Tapflächen-Messung also erst NACH dem Öffnen).

Ein Vorgabewert schließt die Symptom-Lücke sofort — er entbindet
nicht davon, die eigentliche Ursache zu suchen, wenn sie sich fassen
lässt. Und: Wer die Zeichenfunktion eines geteilten Board-Bausteins
umbaut, muss jede Prüfung, die dessen alte CSS-Klassen im Namen trägt,
mitziehen — sonst prüft sie ab sofort eine Struktur, die es nicht mehr
gibt, und meldet trotzdem grün.

### 8.1p Ein verzögerter Schreibvorgang kann etwas wiederbeleben, das gerade gelöscht wurde

> **Vorfall, im eigenen Test gefunden, bevor er live ging.** Der
> Entwurf-Zwischenspeicher fürs Gericht-Blatt (`entwurfSchreiben()`,
> 500 ms entprellt, klick- UND tippgetrieben) und das echte Speichern
> (`sichern()`, löscht den Entwurf nach dem Server-Aufruf) laufen
> nebeneinander her, ausgelöst vom selben Klick auf „Speichern“: Der
> Klick selbst zählt schon als Tipp-Ereignis und plant einen neuen
> Entwurf-Schreibvorgang, während `sichern()` parallel zum Server
> unterwegs ist. Kommt die Serverantwort schneller als die 500 ms
> zurück, feuert der geplante Schreibvorgang NACH dem Löschen — und
> legt den gerade gelöschten Entwurf wieder an. Der erste Test (ohne
> künstliche Verzögerung) sah das nicht: Auf localhost war der
> „echte“ Speichervorgang (Vorführmodus, kein Netz) schneller fertig
> als die 500 ms, und die Probe wäre grün gewesen, obwohl die Lücke
> längst da war (§8.1g: eine Probe muss den Fehler auch treffen
> können, nicht nur zufällig daran vorbeilaufen).

Die Abhilfe: Der Schreibvorgang prüft seine Voraussetzung ZWEIMAL —
einmal beim Planen (ist das Blatt offen?) und **erneut beim Auslösen**,
nicht nur beim Planen. Dazwischen kann geschlossen oder gelöscht worden
sein, und nur die zweite Prüfung sieht das noch. Jeder entprellte
Schreibvorgang, der neben einem expliziten Löschen herläuft, braucht
diese zweite Prüfung — sonst gewinnt manchmal der ältere, verspätete
Schreibvorgang gegen die neuere, eigentlich maßgebliche Löschung.

### 8.1q Was später gesendet wird, wird beim Einreihen eingefroren

> **Vorfall, beim Lesen vor dem Bau gefunden.** Die Bestellung des
> Gastes wartet zuerst im Gerät (Warteschlange) und geht dann an den
> Server — Name, Menge, Preis. Die Extras (Toppings, Aufpreis) las der
> Sender erst **beim Senden** aus einer Variablen, die nur im Speicher
> lag. Lud der Gast die Seite neu, bevor die Bestellung durch war,
> ging sie ohne Extras und ohne Aufpreis an die Küche; stellte er
> vorher an einem anderen Teller etwas um, bekam die wartende
> Bestellung dessen Wahl. Jede Prüfung war grün, weil keine zwischen
> Abschicken und Ankommen neu lud.

Was eine Warteschlange, ein Entwurf oder ein Wiederholungsversuch
später abschickt, trägt **alles** in sich, was beim Abschicken galt —
nicht einen Verweis auf einen Zustand, der sich bis dahin ändern
kann. Die Prüfung dazu geht genau den Zwischenweg: abschicken, Server
stumm, neu laden, etwas anderes wählen, zweiter Versuch — und liest
die Nutzlast, die wirklich hinausgeht.

### 8.1r Ein Wackler unter Last ist ein Befund — bis die Voraussetzung gemessen ist

> **Vorfall.** Die Probe „Wahl der Bereiche übersteht ein Neuladen“
> war in Gegenbeweis-Läufen gelegentlich rot, auch bei Sabotagen, die
> damit nichts zu tun hatten. Erste Vermutung („Chromium schreibt
> sessionStorage verzögert, 350 ms reichen nicht“) — mit 1,5 s Abstand
> widerlegt. Zweite („Seitenprozess stürzt ab, /dev/shm“) — kein
> `crash`-Ereignis, 16 GB frei. Erst eine fremde Probe-Marke im selben
> sessionStorage zeigte es: Nach dem Neuladen war der GANZE Speicher
> leer, nicht nur unser Schlüssel. Kopfloses Chromium unter Last mit
> `file://` verliert gelegentlich die Sitzung — der Hub löscht nirgends.

Ein roter Lauf unter Last wird nicht wegerklärt und nicht durch Warten
geglättet, sondern **halbiert**, bis eine zweite Quelle (hier die
Marke) zwischen „Hub“ und „Umgebung“ trennt. Danach prüft die Probe
ihre Voraussetzung selbst und nennt den Umgebungsfall als Hinweis —
sie wird dadurch nicht blind: Ohne Schreibweg bleibt sie rot.

### 8.1s Wer die Datenbank immer leer beantwortet, sieht den zweiten Anstrich nie

> **Vorfall.** Der Begleiter auf der Startseite galt als „gegrüßt“,
> sobald er GEZEICHNET war. Bei einem echten Haus kommen die Live-Daten
> ein paar hundert Millisekunden nach dem Laden, die Startseite wird
> neu gezeichnet — das neue Element trug keinen Gruß mehr, er brach
> mitten im Winken ab. Keine Prüfung hatte es gesehen: Alle
> beantworteten die Datenbank mit `[]`, und ohne Daten wird nie neu
> gezeichnet. Aufgefallen ist es erst am Vorführhaus, das seine Daten
> sofort selbst liefert.

Was nach dem Laden etwas Einmaliges tut (Gruß, Einflug, Hinweis), wird
mindestens einmal mit **echten** Daten geprüft, die einen zweiten
Anstrich auslösen. Und „einmal geschehen“ zählt erst, wenn es zu Ende
gelaufen ist (`animationend`), nicht wenn es angefangen hat.

### 8.1t Ein srcdoc-Rahmen mit `<base href>` macht jeden Raute-Link zur Navigation

> **Vorfall.** Die Landingpage zeigt den echten Hub als `srcdoc`
> (Einbetten ist per `X-Frame-Options: DENY` verboten), mit `<base
> href="/h/nordstern/">` für Bilder und Schriften. Ein Tipp auf eine
> Kachel `href="#/speisekarte"` wurde gegen die BASIS aufgelöst — eine
> echte Navigation nach `/h/nordstern/#/speisekarte`, die der Rahmen
> wegen DENY gar nicht laden darf: leere Fläche. Die Board-Vorschau
> benutzt denselben Weg seit Wochen und hat es nie gezeigt, weil man
> sie nicht bedienen kann.

Wer eine Seite per `srcdoc` mit `<base>` einbettet und sie bedienbar
lässt, fängt unberührte Raute-Links ab und setzt nur `location.hash`.
Dasselbe gilt für alles, was den Rahmen verlassen würde (WhatsApp,
PayPal, Mail): neuer Tab. Geprüft wird mit einem **echten Tipp im
Rahmen**, nicht mit `location.hash = …` von außen.

### 8.1u Was beim Anzeigen misst, muss beim Anzeigen laufen

> **Vorfall, von `pruef-figur-board.js` gefunden, bevor es ein Nutzer sah.**
> „Gast-Hub gestalten“ bekam Kacheln und Unterseiten: Eine Gruppe ist
> verborgen (`display:none`), bis ihre Kachel getippt wird.
> `tafelZeigen("startseite")` richtete aber wie immer das Figuren-Rad aus
> (`avRaederAusrichten()`) — in dem Augenblick, in dem die Gruppe noch
> verborgen war. Verborgen hat jedes Stück Breite 0: Das Rad stand nicht
> mittig, und die Auswahlknöpfe maßen **0 px** statt 76–88. Nach dem
> Tipp auf die Kachel war alles „da“ (`getClientRects().length === 1`), nur
> eben ohne Maß. Dieselbe Falle lag seit dem Vortag unter „Einstellungen“.

Alles, was **misst** (Räder, Regler, Zuschnitte, abgeschnittene Texte),
läuft, wenn das Stück sichtbar wird — nicht, wenn die Seite aufgebaut
wird. Wer ein Stück hinter eine Kachel, einen Reiter oder einen
aufklappenden Bereich legt, sucht zuerst jede Stelle, die es beim Aufbau
vermisst. Und die Prüfung dazu misst **nach dem Öffnen** (Höhe ≥ 44 px, aktives
Stück in der Mitte), nicht „ist da“. `pruefungen/werkzeug/zentrale.js`
öffnet Unterseiten dafür per echtem Tipp auf die Kachel.

### 8.1v Eine Geste, die mit dem Rollen konkurriert, trifft den, der schnell rollt

> **Vorfall, gemeldet vom Nutzer (Foto + Satz).** „Wenn man schnell nach
> oben und unten scrollt in der Speisekarte, wirft es einen auf die
> Startseite zurück.“ Ursache: „am oberen Rand 110 px nach unten ziehen →
> Übersicht“. Wer schnell hochrollt, setzt den Finger auf, wenn die Seite
> gerade oben ankommt (Schwung, Gummiband) — der nächste Zug nach unten
> war die Geste. Die Prüfung dazu rollte nie schnell und hatte den Fehler
> nie gesehen. Entfernt: „Zurück“ und die Kachel-Wische reichen; ein
> dritter Weg ist keiner.
>
> **Derselbe Fund, zweiter Teil.** Beim Kartenwischen kam das Foto der
> nachrückenden Karte erst, wenn sie schon vorn lag (Zeichen sprang zum
> Abzeichen, Foto blendete im Wisch ein). Auf dem schnellen Netz des
> Entwicklers unsichtbar. Die Probe stellt die Fotos 900 ms langsam
> (§8.1g); der Gegenbeweis im Worktree zeigte 6 späte Einblendungen statt 0.
> Und: Meine erste Messung wischte NEBEN die Karte (`elementFromPoint` =
> Chip) und meldete „keine Sprünge“ — `edPos` blieb 0. Eine Gestenprobe
> prüft zuerst, dass die Geste etwas bewegt hat.

Jede Geste auf der Seitenfläche wird mit **schnellem, wiederholtem
Rollen** geprüft, nicht nur mit einem sauberen Zug. Was in Wartezeit
nachlädt (Fotos der nächsten Karte), wird vorab geholt.

### 8.1w Eine Regel, die an EINEM Feld geprüft wurde, gilt für dieses Feld

> **Vorfall, im Sicherheits-Sweep vom 19.10. gemessen.** §2.3a verlangte
> seit Wochen: „Was aus einer Live-Spalte in ein Attribut geht, läuft über
> eine feste Liste oder `hs()`.“ Die Kacheln, Banner, Kopfbild und
> `hub_texte.eigen` taten es — und wurden geprüft, jeweils mit einem
> Anführungszeichen in DIESEM Feld. Gerichtname, Beschreibung, Kategorie,
> Aktionstitel, Pausentext, `hub_woerter` und beide Übersetzungsspalten
> gingen roh durch `t()` in `innerHTML`. `<img src=x onerror=…>` hat 28
> Zeichen und passt unter jede Längenschranke. Gemessen: Die Nutzlast lief
> beim Gast, sobald er die Karte öffnete. Gefunden hat es erst eine Probe,
> die JEDES Feld zugleich vergiftet (je eine eigene Marke), nicht eine, die
> ein Feld nach dem anderen für sauber erklärt.
>
> Daneben: ein CSV-Export, der Gast-Notizen unverändert als Zelle schrieb
> (`=HYPERLINK(…)` beim Personal), und eine CSP, die `*.supabase.co`
> erlaubte statt des eigenen Projekts — ein eingeschleustes Skript hätte
> seine Beute an ein Projekt des Angreifers schicken dürfen.

Regel: Wer „alle Live-Spalten sind geprüft“ sagt, belegt es mit der
Vergiftungsprobe (`pruef-einschleusung.js`), und jede NEUE Spalte, die ein
Gast, das Team oder ein Übersetzer schreibt, kommt in
`pruefungen/werkzeug/hub-vergiftet.js` mit hinein — sonst prüft die
Probe sie nicht. Ein Text, der als Schlüssel dient (Gerichtname,
Kategorie), verliert nur `<>`; Anzeigetext zusätzlich das gerade `"`
(`liveText`/`liveTextDoppel`). Und am Senke zählt `hs()` trotzdem.

### 8.1x Wo Geld fließt, braucht jeder Ausfall einen Ausweg — und jede Rückzahlung einen Ort

> **Vorfall, beim Bau der Zahlarten (Stripe, Klarna, PayPal, SEPA, Überweisung)
> viermal im Entwurf gefunden, nicht live.** (1) Eine online bezahlte
> Bestellung wird bis zur Zahlung unsichtbar gehalten (`pruefen`). Fällt
> Stripe aus, hätte ein echter Gast bestellt und nie etwas bekommen — §7
> andersherum. Ausweg: „Beim Personal bezahlt – freigeben“
> (`zahlung_vor_ort_freigeben`), und kommt später doch Geld an, steht die
> Zahlung auf „Rückzahlung nötig“. (2) Storniert der Gast NACH der Zahlung,
> verschwindet die Karte aus dem Board — mit ihr der Hinweis. Das Board
> filtert `storniert` heraus; ein Band an der Karte hätte nie jemand
> gesehen (die Probe fand `null`). Jetzt merkt ein Trigger die Rückzahlung
> in der Zahlung, und das Board listet jede offene, an welchem Tag auch
> immer, bis der Besitzer „erledigt“ tippt. (3) `zahlung_stripe_vorbereiten`
> baute die Zahlarten mit `array || 'card'` — Postgres liest das
> Literal als Array und wirft erst beim ersten Aufruf (§2.2). (4) Der Hub
> zeigte einen Fehlersatz über `melden()`; auf der Bestellseite gibt es
> kein `#melde`, der Satz stand im Nichts (§8.1h).

- Jeder Zahlungsweg hat eine Antwort auf „Anbieter fällt aus“ und auf
  „Geld ist da, Essen nicht“. Fehlt eine, ist der Weg nicht fertig.
- Der Betrag kommt aus der Datenbank, nie aus dem Browser; das Konto
  ebenso. Die Probe schickt einen gefälschten Betrag und ein fremdes
  Konto MIT (`pruef-zahlung-edge.js`).
- Eine Webhook-Funktion gibt nur frei, wenn Unterschrift, Konto, Betrag
  und Währung stimmen — und jede dieser Prüfungen hat ihren eigenen
  Gegenbeweis (acht Sabotagen im Worktree, jede rot).
- Eine Probe, die `NULL` liefert, druckt NICHTS (`NULL || text` ist
  NULL). Beim SQL-Lauf zählt der Runner die Zeilen gegen die Zahl der
  Proben; sonst blieben Z75, Z90 und Z91 bei entfernter Prüfung „grün“.
- Ehrliche Grenzen: Kein Lauf gegen echtes Stripe, Klarna oder PayPal
  (braucht Konten und Schlüssel). SEPA-Lastschrift ist erst nach Tagen
  bestätigt und für Essen zum Sofortverzehr ungeeignet — das Board sagt es.

### 8.1y Eine Einstellung, die einen Namen austauscht, tauscht nicht nur den Namen

> **Vorfall, beim Lesen der Modelltabelle vor dem Bauen gefunden.** Der
> Übersetzer sollte das Modell aus einem Secret (`UEBERSETZER_MODELL`)
> nehmen — scheinbar ein Austausch von `"claude-opus-5"` gegen einen
> anderen Namen. Die SDK-Dokumentation sagt anderes: Opus 5.5 und
> Sonnet 5.5 beantworten ein erzwungenes `tool_choice` mit **400**, Haiku
> 5.5 kennt den serverseitigen Ersatz bei Ablehnung nicht. Mit dem
> einfachen Austausch hätte der Wirt nach dem Umstellen auf das billigere
> Modell bei **jedem** Gericht „Der Übersetzer meldet 400“ gesehen — und
> `fail-open` hätte das Gericht gespeichert und still nicht übersetzt.

- Ein Wert, der aus Konfiguration in eine Anfrage fließt, ist eine
  **Positivliste** mit den Eigenheiten je Eintrag (hier `MODELLE`), nie
  ein durchgereichter Text. Unbekannt fällt auf den bisherigen Standard
  zurück, **ohne** dass etwas Fremdes hinausgeht.
- Der Standard bleibt **Zeichen für Zeichen** die alte Anfrage (die
  Prüfung lädt die Fassung von vorher aus `git show` und vergleicht).
- Jeder wählbare Eintrag wird einzeln durch die Prüfung gefahren
  (`pruef-ki-nutzung-edge.js`: vier Modelle, sieben ungültige Werte
  einschließlich `__proto__`).

### 8.1z Was Geld kostet, wird gebucht, wo es entsteht — und ein Ausfall der Buchung ist sichtbar

> **Vorfall (Anlass der Kostenzählung, 24.10.).** `ki_kontingent` zählte
> Texte je Tag, `bild_auftraege` Aufträge je Monat — beides Mengen. Was ein
> Aufruf kostet, wusste niemand; Anthropic liefert es in jeder Antwort
> (`usage`), die Funktionen lasen es nie. Ein Preisschema ließ sich daraus
> nicht rechnen.

- Der Verbrauch wird **aus der Antwort** gelesen und **vor** jeder
  Auswertung gebucht: auch eine Ablehnung und eine unlesbare Antwort
  haben Token gekostet. Der Preis kommt aus der Datenbank (`ki_preise`),
  nie vom Aufrufer; fehlt er, wird trotzdem gebucht (`kosten_eur` leer)
  und beim Eintragen nachgerechnet — nichts geht verloren, nichts wird
  erfunden.
- Die Buchung blockiert nie die Antwort (§7), meldet aber `gebucht:false`
  — ein stummer Ausfall der Zählung wäre derselbe Fehler wie in §8.1i.
- Das Budget ist eine **zweite Schranke neben** dem Tageskontingent, nicht
  dessen Umbau (`ki_kontingent_nehmen` hat zwei Fassungen, §2.1). Nur ein
  hartes, erreichtes Budget weist ab; ein Betrieb sieht nie einen Betrag.
- Ehrliche Grenze: Die Funktionen buchen mit dem Token des Aufrufers (kein
  Dienstschlüssel, §2.3a). Ein Teammitglied könnte die Buchungsfunktion
  direkt rufen und für den **eigenen** Betrieb falsche Zahlen eintragen;
  Obergrenzen je Aufruf halten das klein.

### 8.1aa Wer die Ladezeit verbessert, misst den Weg, nicht die Größe

> **Vorfall (24.10., „die Seite ist relativ langsam“).** Gemessen am erzeugten
> Hub von Choco: 1,5 MB, davon 1,14 MB Skript und 280 KB Stil, 186 KB gzip allein
> das Wörterbuch. Der erste Griff wäre die Größe gewesen. Gemessen wurde der Weg:
> Die erste Abfrage an die Datenbank ging erst nach ~3,5 s hinaus (CPU 4-fach,
> 1,6 Mbit, 150 ms) — am Ende des Dokuments, nachdem die GANZE Datei geladen
> und ihr Skript ausgeführt war; dazu zwei weitere, identische `select=id`-
> Abfragen, weil Aktionen und Zahlarten je für sich nach der Betriebs-id
> fragten. Der größte Gewinn kam nicht aus dem Kürzen, sondern aus dem
> früheren Start (3,5 s → 0,5 s); das Kürzen der Kommentare brachte ein
> Viertel der Bytes.

- Vor jeder Beschleunigung: Verlauf messen (wann geht die erste Anfrage hinaus,
  wann malt der erste Pixel, wann ist das Skript fertig), mit gedrosselter CPU
  UND gedrosseltem Netz (CDP). Lokal von `file://` zeigt nur die Rechenzeit.
- Ein früher Start bekommt ein ausdrückliches „scheitert er“: der alte Weg
  bleibt, die Prüfung bricht die frühe Abfrage ab und sieht nach (§7, §8.1g).
- Wo etwas nur gekürzt wird (Kommentare), beweist ein Vergleich der Syntaxbäume
  vorher/nachher, dass es nur das war — „läuft noch“ beweist es nicht.
- Eine Größe, die man nicht angefasst hat, wird genannt, nicht verschwiegen
  (hier: das Wörterbuch).

### 8.1ab Ein Objektliteral mit doppeltem Schlüssel gewinnt stillschweigend der letzte

> **Vorfall, beim Umbenennen („Zur Übersicht“ → „Zur Startseite“).** Das
> Wörterbuch `TEXTE` ist ein Objektliteral mit rund 1 400 Schlüsseln. Mein
> neuer Eintrag stand neben einem vorhandenen mit demselben Schlüssel; der
> spätere gewinnt, kein Parser meldet es, `tsc` und `pruef-datei.py` waren
> zufrieden. Dazu fand sich ein zweiter, älterer Doppelgänger
> („Wird gesendet …“): sein Wortlaut war seit Wochen verdeckt.

`pruef-uebersetzung.js` zählt seither die Schlüssel des Wörterbuchs gegen
ihre Menge. Wer einen Satz hinzufügt, sucht den Schlüssel zuerst
(`grep -n '^"Satz":' vorlagen/hub.vorlage.html`) — dieselbe Regel wie §1.1,
nur für Daten statt für Klassen.

### 8.1ac Ein Befund, den man nicht versteht, ist ein Pixel — man sucht es

> **Vorfall, Slogan 2,63:1.** Der handgeschriebene Slogan der
> Startgrafik stand auf dem Kopfbild, `pruef-start-premium.js` meldete
> 2,63:1. Die erste Vermutung (Foto zu hell) war falsch: Das Rechteck des
> GEDREHTEN Feldes enthielt die Zierlinie darunter (eigene Farbe, keine
> Schrift). Ohne sie 4,91:1. Der echte Fehler lag eine Ebene tiefer —
> auf einem rein weißen Kopfbild stand weiße Schrift auf weißem Grund
> (1,00:1), weil die Fläche in Bandfarbe hinter der Zeile fehlte. Die
> Probe mit dem Testbild hatte ihn nie erreichen können (§8.1g).

- Das Rechteck eines gedrehten Elements ist achsparallel und größer als
  sein Text: gemessen wird ohne Drehung und ohne Zierrat, am Textrechteck
  (`schlechtester(p, sel, true)`, Range) — und die Probe bekommt ihren
  härtesten Fall selbst (rein weißer Grund), mit Gegenbeweis.
- Dasselbe gilt für Zeilenzählung: `offsetHeight` minus Polster, nicht
  `getBoundingClientRect().height` (`pruef-textplatz.js`).

### 8.1ad Ein Regler hängt an einer Variablen — wer das Element umbaut, sucht jeden Leser

> **Vorfall.** `startlayout.wege: kompakt` setzte `--p-sz-bild:64px`. Beim
> Umbau der Wege-Karten (gezeichnete Kunst statt Foto-Fläche) verschwand
> `.sz-bild`; die Variable hatte keinen Leser mehr. Der Regler wirkte
> nicht — gemeldet hat es kein Nutzer, sondern `pruef-startlayout.js`
> mit `Cannot read properties of null (reading 'h')`: Sie maß die
> Bildfläche. Ohne diese Probe wäre er still tot geblieben.

Vor dem Umbau eines Elements: `grep -n 'p-sz-bild'` auf jede Variable, die
es trug, und auf jede Prüfung, die seine Klasse im Namen führt (§8.1o).

### 8.1ae Jede Fortsetzung nach einem `await` fragt erneut, ob ihr Zusammenhang noch lebt

> **Vorfall, im ersten Lauf von `pruef-tour.js` (2 von 956 Proben rot).**
> Die Tour zeigt einen Schritt in drei Anläufen (hinbringen, messen, nach
> 180 und 520 ms nachmessen) und prüfte nach jedem Warten
> `if(nr !== Z.laufNr) return` — gegen eine Tour, die inzwischen
> **beendet** war (`Z = null`): `TypeError: Cannot read properties of null
> (reading 'laufNr')`. Escape in der Wartezeit, oder ein schnelles Wischen
> nach dem letzten Schritt, genügte. Gefunden hat es die Probe, die nach
> vier schnellen Wischern Escape drückt — kein Nutzer, keine Einzelprüfung
> eines Schritts. (Derselbe Fehler wie §8.1p, nur mit einem Null statt
> einem wiederbelebten Entwurf.)

Zwei Marken genügen nicht: Eine Laufnummer sagt „überholt“, aber nicht „es
gibt niemanden mehr“. Jede Fortsetzung prüft **beides** — `if(!Z || nr !==
Z.laufNr) return` — und zwar nach **jedem** `await`, nicht nur nach dem
ersten. Gegenbeweis: die alte Fassung zurückgestellt, die Probe wird in zwei
Häusern rot (so ist sie entstanden).

**Eine Beschriftung ist im Quelltext nicht immer ein Wort.** Die Anleitung
im Board schrieb „＋ Karten-Kachel“; das Board baut `<span>＋</span>` und
` Karten-Kachel` getrennt. `pruef-tour-board.js` hält jede Beschriftung der
Anleitung gegen den Quelltext und wurde an vier Stellen rot — gerade weil es
zusammengesetzte Beschriftungen gibt, braucht jede Beschriftung einer
Anleitung ihren Beleg im Board (ohne die Wiki-Daten selbst, sonst fände sich
jedes Wort in sich selbst).

### 8.1af Was der erste Anstrich zeigen soll, entscheidet der Kopf — nicht das Ende des Skripts

> **Vorfall, zweimal gemeldet vom Nutzer (07.11., ein iPhone-Foto).** (1) Vor
> dem Willkommen stand kurz der leere Hub da: Das Markup trug `hidden`, gezeigt
> wurde der Schirm erst am Ende des 1-MB-Hauptskripts — gemessen (CPU 6-fach)
> 1,5 s Hub. Das Grau im Foto war die gemerkte Licht-Wahl „Ganz schwarz“: Sie las
> ebenfalls erst das Hauptskript, bis dahin malte der Kopf die Tagpalette, dann
> blendete `body{transition:.9s}` von Creme über `rgb(124,122,120)` nach Schwarz.
> (2) Das Board stand mit „Ganz schwarz“ 1,1 s dunkelgrün da, die Küche sogar bis
> nach der Anmeldung. Der Kommentar am Board versprach „läuft VOR dem ersten
> Zeichnen“ — das Skript stand hinter 2 500 Zeilen Markup.

- Was vom Gerätespeicher abhängt und den ersten Anblick bestimmt (Licht, ob ein
  Schirm davor steht), wird im **Kopf** entschieden, mit EINER Funktion, die das
  Hauptskript danach mitbenutzt (`lichtWirkung`, `wkGrund`, `lichtKlassen`,
  `ansichtKlassen`) — nie zweimal hingeschrieben.
- Was den `<body>` braucht, hängt an einem `MutationObserver` im Kopf: Ein Skript
  direkt hinter `<body>` reichte nicht (gemessen 1 von 160 Bildern, in dem der
  Parser den Körper schon gemalt hatte).
- Ein früh gezeigter Schirm hat einen Rückweg, falls das Hauptskript nie übernimmt
  (Tipp, `load`) — §8.1.
- Gemessen wird **jedes Bild** unter Last (rAF-Protokoll und Screencast), nicht der
  Zustand nach dem Laden: `pruef-erster-anstrich.js`.

### 8.1ag Vorgeladen ist erst, was der Browser noch hält — und die Probe muss seinen Speicher anlassen

> **Vorfall, dreimal beim Bau des Ladeschirms (10.11.), keiner davon im Hub sichtbar ohne Messung.**
> (1) Der Schirm lud jedes Foto der Karte vor, die Karte holte danach trotzdem 13 von 14 neu: Das `new Image()` war
> nach dem Laden freigegeben, und Chromium ließ die Datei aus seinem Speicher. Erst das Festhalten der Bild-Objekte
> (`BILD_HALT`) hielt sie. (2) Ein `MutationObserver`, der vorgeladene Bilder beim Einsetzen als „geladen“ markiert,
> kam zu spät: `zeichne()` misst noch in derselben Aufgabe das Layout (`offsetWidth`), der Browser hatte den
> Anfangszustand (Deckkraft 0) also schon berechnet, und das Einblenden lief trotzdem. Die Klasse muss im
> Auszeichnungstext stehen (`ladeAttr`). (3) Die erste Probe stellte die Bilder über `page.route` — das schaltet den
> Zwischenspeicher des Browsers ab, jedes `<img>` holte neu, und „danach kommt nichts mehr“ wäre nie zu belegen gewesen.

- Wer etwas vorlädt, hält es fest, solange es gebraucht wird, und prüft am **zweiten** Element mit derselben Adresse
  (`complete` sofort, keine neue Anfrage) — nicht am vorladenden Objekt.
- Was den ersten gemalten Zustand bestimmt (Klasse für „schon da“), steht im Auszeichnungstext. Ein Beobachter danach
  ist für Übergänge zu spät, sobald irgendwer dazwischen das Layout liest.
- Eine Probe über Zwischenspeicher, Wiederverwendung oder „lädt nicht neu“ stellt Antworten über CDP (`Fetch`), nicht
  über `page.route` — und gibt den Antworten `Cache-Control` mit.

### 8.2 Eine Prüfung, die nicht startet, ist keine

> **Vorfall.** `pruef-kontrast.js`, `pruef-import.js` und
> `pruef-ueberlauf.js` lasen `omoteno-marken-studio.html`,
> `omoteno-admin.html` und `omoteno-landingpage.html`. Alle drei
> Dateien heißen längst anders. Die Skripte fielen beim Start mit
> ENOENT um — drei von fünf Einträgen der Tabelle oben waren tot,
> und in der Prüfliste stand trotzdem, dass sie laufen.

> **Vorfall (07.11.).** Fünf Prüfungen standen seit Wochen rot und wurden als „vorbestehend“ weitergereicht:
> drei, weil ein Satz oder ein Element geändert worden war und die Prüfung nicht (Gast-Texte in Sie-Form, Top-Runner-Blatt
> vor dem Gericht-Blatt, AGB/AVV-Links), eine wegen eines echten Fehlers (oben §3.15, sechste Runde), eine wegen einer
> festen Liste statt einer zweiten Quelle. „Vorbestehend“ ist kein Befund, sondern eine offene Aufgabe — nachgemessen
> wird sie im nächsten Block, nicht irgendwann.

Nach jeder Umbenennung: **jedes** Prüfskript einmal starten, nicht nur
das, an dem man gerade arbeitet. Skripte suchen ihre Datei neben sich
und nennen im Fehlerfall alle Namen, unter denen sie gesucht haben.

> **Eine Lehre über Prüfwerkzeuge selbst.** Die erste Fassung meldete
> `id="melde"` als Fehler — die Kennung steht in sieben Seitenvorlagen,
> von denen immer nur eine gezeichnet wird. Ein Werkzeug, das
> Fehlalarme schlägt, bringt einem bei, es zu übergehen. Dann nützt es
> gar nichts mehr. Deshalb trennt es jetzt zwischen festem
> Auszeichnungstext (Fehler) und Skriptvorlagen (nur ein Hinweis).

Dazu je nach Änderung:

| Geändert | Zusätzlich laufen lassen |
|---|---|
| Farben, Paletten, Vorlagen | `pruefungen/pruef-kontrast.js` |
| **Karten-Zerleger, „Karte einlesen“, Knöpfe oben im Karte-Reiter** | `pruefungen/pruef-import.js` — 28 Kartenformate mit Erwartung je Gericht (Preisformen, Größen je ein Gericht, Kopfzeilen-Größen, Nummern, Kürzel in Klammern/hochgestellt/am Ende, Legende, Folgezeilen, Überschrift ohne Leerzeile, Spalten, Karten ohne Kommapreise), dazu Chocos Gerüstkarte und die Karte des Vorführhauses als echte Daten (§6.1); Kürzel gegen ALLERGENE/ZUSATZSTOFFE (zweite Quelle), Schlüssel a–n umgerechnet, nur L/M/N → Frage statt Raten; Board: ohne Preis abgewählt, Häkchen ohne Preis geht nicht, Bearbeitungen überstehen neues Zerlegen, nie `preis:0` in der Nutzlast, kein eigener Scrollbereich. Lage der Knöpfe: `pruefungen/pruef-kartenknoepfe.js` |
| Marken-Studio, Entwurfslink | `pruefungen/pruef-studio.js` |
| **"Marke gestalten" im Board, Entwurfslink-Bridge** | `pruefungen/pruef-marke.js` — Rundlauf und die echte Naht: die im Board erzeugte Adresse wirklich im echten `marken-studio.html` geöffnet |
| Gastkonto, „Mein Tisch" im Hub, **Gerätekennung nur auf Wunsch (§ 25 TDDDG)** | `pruefungen/pruef-gastkonto.js` (braucht `dist/`) — ohne „Einschalten“ nichts Dauerhaftes im Gerät und kein `gast_melden`, auch nicht beim Stöbern durch jede Seite und nicht beim Bestellen (dort nur die Tab-Kennung); echter Tipp auf „Einschalten“ → genau eine Meldung, dieselbe Kennung dauerhaft; eine alte Kennung wird erst danach übernommen; „Ausschalten“ räumt beides, nach Neuladen keine Meldung; Vorführhaus-Ausnahmen namentlich |
| Figur des Hauses, Requisiten, Bestellpass | `pruefungen/pruef-figur.js` (braucht `dist/`) |
| **Begleiter-Figur in Bewegung (atmet, blinzelt, grüßt, hüpft), neue Figuren als Begleiter** | `pruefungen/pruef-begleiter.js` (braucht `dist/`) — alle Häuser: laufende Animationen am gemalten Element, nur transform/opacity; Gruß einmal je Anlass und Sitzung (zurück auf die Startseite kein zweiter, §4.1), Klasse danach weg; echter Tipp → Hüpfer, DASSELBE Element (§4.3), zweiter Tipp hüpft wieder; Croissant/Donut/Taco/Ramen je im 48-px-Feld ohne Überstand; reduzierte Bewegung: nichts läuft, kein Hüpfer. Zeichnung, Klassen und Kontraste der neuen Figuren: `pruef-figur.js`; Wahl im Board: `pruef-figur-board.js` (Anzahl aus der zweiten Quelle, keine feste Zahl) |
| **Figur/Stimmung/Requisiten wählbar im Admin-Board, ausklappbare Zeilen** | `pruefungen/pruef-figur-board.js` (braucht `dist/`) — Zweite Quelle gegen AVATAR_FIGUREN/AVATAR_ZUEGE/E_REQUISITEN und ZUGNAMEN, drei zugeklappte Zeilen (Figur/Stimmung/Hände mit drei Unterzeilen je Phase), jede beginnt zu, echter Tipp auf den Kopf öffnet sie wirklich, Rad im Board erst nach dem Öffnen bedient, Vorrang hub_avatar vor Markenblatt, stiller Rückfall bei unbekanntem Wert — im Board UND im Hub selbst |
| **Vegetarisch/Vegan als Merkmal, eigenes Zeichen** | `pruefungen/pruef-gericht-merkmale.js` (braucht `dist/`) — Board: Vegan schaltet Vegetarisch automatisch mit ein, Vegetarisch ausschalten nimmt Vegan mit; Hub: veganes Gericht zeigt NUR das Vegan-Zeichen (schließt Vegetarisch ein), nur-vegetarisches nur sein eigenes, keins ohne gesetztes Merkmal |
| **Entwurf-Zwischenspeicher im Gericht-Blatt** | `pruefungen/pruef-gericht-entwurf.js` — Entwurf übersteht Abbrechen UND Tafelwechsel, Hinweis sichtbar, „Verwerfen“ setzt zurück, kein Geisterentwurf nach echtem Speichern trotz des 500-ms-Wettlaufs (§8.1p) |
| **Foodroulette (die umbenannte Entscheidungshilfe), hub_stil-Sichtbarkeit** | `pruefungen/pruef-foodroulette.js` (braucht `dist/`) — Board-Schalter führt hub_stil zusammen statt zu ersetzen (Nachbarn wie emoji/restzeit bleiben), Hub: Standard an, „aus“ blendet die CTA aus UND leitet einen direkten Aufruf von `#/entdecken` fail-open zur Speisekarte um, strikt boolean (Zeichenkette „false“ bleibt an); **tiefer Link `#/entdecken` (09.11.)**: Stapel und Rad wurden aus der EINGEBAUTEN Karte gemischt, bevor die Live-Zeilen da waren (zwei Karten statt 30) — jetzt mischt `foodrouletteNachKarte()` nach dem Laden neu, solange der Gast nichts getan hat; ein laufendes Spiel behält die vorderste Karte und verliert nur Verschwundenes aus dem Rest (Voraussetzung: das entfernte Gericht lag dort). Der Stapel ist zufällig und höchstens 30 — die Probe verlangt „voll und mit Live-Gerichten“, nicht „jedes Live-Gericht“. 2 Gegenbeweise (Aufruf weg, immer neu mischen), je gezielt rot |
| **Foodroulette: Glücksrad UND Karten wischen, Umschalter (Rad, Drehen, Ergebnis oben, Lust-Chips, Extras)** | `pruefungen/pruef-foodroulette-rad.js` (braucht `dist/`) — beide Häuser, Uhr fest: **Umschalter** wie der Liefer-Schalter (zwei Wege ≥ 44 px, ohne gemerkte Wahl das Rad, ein Tipp schaltet und DERSELBE Schalter bleibt mit gleitendem Daumen, Name blitzt auf und geht, gemerkt über Neuladen, Pfeiltaste wechselt ohne eine Karte zu wischen, Umschalten mitten in der Drehung beendet sie sauber, „Für mich entscheiden“ aus der Kartenansicht führt zum Rad und dreht, reduzierte Bewegung ohne Gleiten, Name in jeder Sprache im Bild bei 360 px); Rad sofort ganz im Bild (390×844), Ergebniskarte darüber, beim Öffnen dreht nichts; EIN Tipp in der Speisekarte → Seite wechselt UND das Rad dreht; während der Drehung ≥ 3 Namen oben, alle vom Rad; **Landung am gezeichneten Rad gemessen** (höchstes Feldzeichen, nicht die Rechnung des Hubs) = Name oben = Gericht hinter „Nehm ich!“, 5 Drehungen, jedes Mal ein anderes; nur `transform`, 2–4 s, Doppeltipp keine zweite Bewegung; „Nehm ich!“ legt genau dieses Gericht in `merk`; Extras (echte Choco-Namen) nie auf dem Rad, auch nicht in „Für die Runde“ über 30 Drehungen; kleine Kategorie aufgefüllt (≥ 6 Felder, nie zwei gleiche nebeneinander), jeder Lust-Chip ≥ 2 Gerichte; reduzierte Bewegung: keine Animation, Rad steht sofort richtig; 360/390/430 px hell/dunkel: Kontrast ≥ 4,5:1, Tapflächen ≥ 44 px, kein Überlauf; kein Gerichtname oben abgeschnitten (jedes Gericht, 360 px); **hochwertiges Rad (10.10.)**: holt zuerst aus (Winkel kurz kleiner), Lauflicht NUR während der Drehung (nur opacity), Glas steht still und liegt NICHT in der Scheibe, Lichtkegel erst nach der Landung und GENAU auf den Grenzen des gelandeten Feldes (am gemalten Verlauf gemessen — vorher fest mittig, die Landung streut ±30 %, das Feld sah gespalten aus), Info-Zeichen mittig im 44-px-Kreis, Nabe mit ausdrücklicher Grundfarbe (ein Verlauf allein ließ die Kontrastmessung leer) |
| Texte im Hub, Sprachen | `pruefungen/pruef-sprache.js` |
| **Irgendein Text, den ein Gast liest** | `pruefungen/pruef-uebersetzung.js` (braucht `dist/`) — zweite Quelle, jede Sprache am gemalten Bild, Anrede, und der Weg aus dem Board |
| Freie Texte des Betriebs, Bestellpass, Begleitersatz | `pruefungen/pruef-texte.js` (braucht `dist/`) — seit 31.10. **klassisch UND Premium** (Choco): Anlass war das Versprechen aus `E_TEXTMASS` („bis 74 Zeichen zweizeilig, bis 108 dreizeilig“), gemessen einst an einer breiteren Spalte; bei 360 px standen nur noch 240 px (Premium 234 px bei 15,5 px), und die Probe sah nur das erste, klassische Haus. Behoben über das Layout (Rand, Figur 40 px, Premium-Schrift ≤ 400 px), nicht über kürzere Grenzen — die schnitten gespeicherte Sätze ab. **Ehrliche Grenze:** bei 320 px 3/4 Zeilen |
| **Schriften (Auswahl, eigener Import), Schriften der Seiten** | `pruefungen/pruef-schriften.js` (braucht `dist/`) — zweite Quelle: SCHRIFT_WAHL (Board) = SCHRIFT_WEB (Hub) = Dateien in `auslieferung/schriften/` = LIZENZEN.txt, `_headers` und `bauen.js`; KEINE Seite lädt von Google (`<link>` in allen `seiten/*.html`), `seiten.css` zeigt nur auf vorhandene Dateien; Hub zeichnet die gewählte Schrift (computed style + `document.fonts.check`), latin-ext genau bei Bedarf, fremder Server/Anführungszeichen/javascript:/fremder Eimer/blob: werden nicht geladen (gemessen an den Anfragen); Board: Probe je Karte, umbenannte Bilddatei abgewiesen, echte Datei in der Vorschau vor dem Hochladen, Upload in den eigenen Ordner, `hub_stil` zusammengeführt (Emoji bleibt), gespeicherte Adresse passiert das Hub-Muster. DB: `datenbank/pruef-schriften.sql` |
| **Schriften: Lizenzen, Urhebervermerke, nichts von Google** | `pruefungen/pruef-lizenzen.py` (braucht `pip install fonttools brotli`, sonst Exit 2 — eine Prüfung, die nicht läuft, ist keine) — zweite Quelle ist die NAME-TABELLE der ausgelieferten Datei: Urheberzeile jeder Familie steht im Block von `auslieferung/schriften/LIZENZEN.txt` (Anlass 19.10.: Source Sans 3 trug nur „Google Inc.“, die Datei sagt „© 2023 Adobe“), jeder Block mit vollem OFL-1.1-Text, Dateifamilien = Lizenzköpfe, jede Schrift von `SCHRIFT_WAHL` mit Datei UND Block, kein `fonts.googleapis/gstatic` außerhalb von Kommentaren, Impressum im Hub nennt OFL und Noto (CC BY 4.0) mit Links. Gegenbeweise im Worktree (alter Stand: 3 rot; Google-Link: rot; Familie ohne Block: 2 rot). **Ehrliche Grenze:** prüft Vermerke, nicht ob ein Anbieter „OFL“ zu Recht sagt |
| **Live-Vorschau im Board (Startseite, Ihre Worte, Aktion), Vorschaumodus des Hubs** | `pruefungen/pruef-vorschau.js` (braucht `dist/`) — die Naht am Stück: echtes Board lädt die echte Hub-Datei als srcdoc (nicht per src, X-Frame-Options bleibt DENY), Tippen in Banner/Kachel/Slogan/Aktionsname erscheint im Rahmen ohne „Übernehmen“, Fokus auf den Gruß zeigt den Willkommensschirm, Kürzungshinweis unter dem Feld nur, wenn der Hub WIRKLICH kürzt (Gegenfall kurzer Text), die Vorschau meldet keinen Besuch und schickt nichts ab, ist nicht bedienbar, kein Fehler in Board und Rahmen. **Aktion (10.11., Foto „Aktion anlegen“: „man soll in der Vorschau sehen, wie die Aktion aussieht, wenn man draufklickt und die Karte aufgeht“):** nur in der Aktions-Vorschau nimmt der Rahmen Tipps an (`.hvrahmen[data-hv="aktion"]`), der Hub fängt im Aktionsmodus (`vorschauAktionTippen`) jeden Tipp ab außer dem %-Knopf — echter Tipp im Board öffnet das Blatt, das offene Blatt folgt dem Formular, zweiter Tipp schließt, Gericht/„In den Warenkorb“/daneben lösen nichts aus (Voraussetzung: der Entwurf trägt ein Gericht, das auf der Karte des Vorschau-Hauses steht — sonst zeigt das Blatt keins und die Probe wäre leer); die Vorschau unter „Gast-Hub gestalten“ bleibt ohne Tipps. 3 Gegenbeweise (`ADMIN_DATEI=`/`HUB_DATEI=`: Rahmen ohne Tipps, Modus nicht eingeschaltet, fremde Tipps nicht abgefangen), je gezielt rot. **Fund beim Bau:** `p.fill` rollt das Board, der Knopf lag danach unter der Reiterleiste — die Probe prüft vor jedem Tipp, dass dort der Rahmen liegt |
| **Textgrenzen (Banner, Kacheln, Slogan, Gruß, Aktionsname, Gutschein)** | `pruefungen/pruef-textplatz.js` (braucht `dist/`) — Grenzen aus dem Board gelesen (zweite Quelle, keine Zahl in der Prüfung), Texte an der Höchstgrenze mit echten Wörtern in beiden Häusern bei 360/390/430 px: nichts läuft seitlich über, Slogan ≤ 3 Zeilen, Bannerkarte bleibt 4:3 und ihr Text in der Karte, Kacheltext ≤ 2 + 3 Zeilen (aus den echten Zeilenhöhen gerechnet), Aktionsname ≤ 2 Zeilen, Gruß passt auf den Willkommensschirm. Die DB-Hälfte: `datenbank/migration-texte-laenger.sql` (gleiche Namen, nur gelockert) |
| **Allergene/Zusatzstoffe, Kennziffern-Zuordnung** | `pruefungen/pruef-stoffe.js` (braucht `dist/`) — Rundlauf admin.html ↔ hub.vorlage.html Ziffer für Ziffer, dazu die Überlauf-Prüfung (scrollWidth/scrollHeight) am längsten echten Zusatzstoff-Text |
| Farben, hell oder dunkel | `pruefungen/pruef-lesbarkeit.js` (braucht `dist/`) — dazu JEDE Stufe der Helligkeitsleiter (Weiß … Schwarz, aus `farbStufeAuf`) in JEDEM Haus über alle Gastseiten, Voraussetzung „Stufe angekommen“ selbst gemessen; Verläufe mit `color(srgb …)`-Stopps werden gelesen (vorher stieg die Prüfung am Foodroulette-Rad vorbei: 1,11:1 Fehlalarm). **Ehrliche Grenze:** Die ORIGINAL-Paletten misst sie weiterhin nur am ersten Haus — Choco/Minhkeey am Tag haben heute Stellen unter 4,5:1 (Preis, „Beliebt“, „Vegan“), siehe Bericht 11.10. |
| **Farben des Hubs im Board (hub_stil.farben), Helligkeitsstufen, „Lesbar machen“** | `pruefungen/pruef-farben.js` (braucht `dist/`) — geteilter Block FARBEN Hub = Board Zeichen für Zeichen; jede Stufe × jedes Haus (zweite Quelle `markenblaetter/*.json`) × Tag/Abend lesbar, leise/stille Schrift ≥ 4,5:1; `farbPruefen` lässt nur sechs Hexwerte je Fassung durch (Anführungszeichen, `#fff`, Farbname, fehlende Rolle, Unlesbares → Markenblatt); Board über `betriebWaehlen()` mit der ECHTEN Hub-Datei in der Vorschau: ohne gespeicherten Stand das Markenblatt DES HUBS (`farbMarke()`), Tipp auf Stufe färbt den Rahmen (am Rahmen gemessen), Abend-Reiter und -Schalter, unlesbar sperrt mit Satz und schreibt nichts, „Übernehmen“ führt `hub_stil` zusammen (< 600 Bytes), nach dem Neuöffnen der gespeicherte Stand (§8.1m), „Auf Markenblatt zurück“ nimmt NUR `farben`, Choco-Gold (3,0:1) → Satz + „Lesbar machen“ (Farbton bleibt), Team gesperrt; Hub mit gestellter Antwort: gemalt Tag/Abend, gemerkt nur Geprüftes, zweiter Besuch ohne Netz farbig ab dem ersten Anstrich, ohne `farben` zurück aufs Markenblatt |
| **Kopfband-Schmuck (Guss/Laternen/Trikolore/flacher Balken), neue Markenblatt-Varianten am Kopf (`kopfband`)** | `pruefungen/pruef-kopfband.js` (braucht `dist/`) — **Vorgabe ist der flache Balken** (Unterkanten rund, 28 px, Schatten; `data-kopfband="balken"` am `<html>`, vom Erzeuger gesetzt); den Schokoguss trägt NUR, wer `"kopfband":"guss"` im Markenblatt hat (Choco). Anlass 25.10. (Foto vom Nutzer): „jeder neue Hub hat auch einen Guss im Header — das war speziell nur für Choco Lamour“; der Guss stand fest im Gerüst für alle (§8.1a, eingebrannte Fremdangabe). Gemessen wird das GEMALTE (`display`, Radius, Schatten), nicht das `hidden`-Attribut; fünf Häuser (Guss nur Choco, Balken bei Blend/Nordstern, Laternen Minh Keey, Trikolore Piu Gusto), reduzierte Bewegung. Unbekannter Wert im Markenblatt → Erzeuger lehnt laut ab |
| **Startseite live in der Hub-Vorschau ordnen („Ordnen starten“ unter Gast-Hub → Kacheln): Flächen und Kacheln ziehen, Tippen bearbeitet** | `pruefungen/pruef-ordnen.js` (braucht `dist/`) — die Naht am Stück (§8.1i): echtes Board, die ECHTE Hub-Datei als Rahmen (Blend und Choco), echte Zeiger. Ruhe: ohne Modus keine Klasse/Schilder im Hub; Maus: Fläche nach oben ziehen → Hub-Reihenfolge = `AFBSTAND` (Unsichtbares behält seinen Platz, §7), nichts geschrieben; Kachel innerhalb der Rubrik und IN EINE ANDERE (`kbGruppeVon`, `kbRoh()` trägt `gruppe`), Rubriken zerfallen nicht; Tipp auf Kachel/Fläche öffnet genau deren Einstellungen, der Hub bleibt auf der Startseite; „Ordnung übernehmen“ schreibt `hub_bloecke` UND `hub_kacheln`; Beenden räumt auf. Finger (CDP-Touch): Zug vor 260 ms rollt nur, Halten hebt, Seite rollt nicht mit, Fläche UND Kachel (andere Rubrik) mit dem Finger, kurzer Tipp öffnet; `dragstart` an Links verhindert (§4.6); reduzierte Bewegung: Endstand stimmt, keine Übergänge beim Greifen; Team: Bereich `inert`, Tipp schaltet nichts ein. Die alte Anordnung bleibt eingeklappt darunter (`#loAlt`); `pruef-kachelraster`, `pruef-rubriken`, `pruef-bloecke` öffnen sie. **Ehrliche Grenzen:** kopfloses Chromium; Vorführhaus (kein echtes Speichern: Nutzlast gegen ein gestelltes `db` gemessen); auf einem iPhone nicht gesehen — insbesondere das lange Drücken auf einem Link (iOS-Vorschau) ist nur durch `-webkit-touch-callout:none`/`contextmenu` abgedeckt, nicht beobachtet |
| **Zierrat (Bambus/Tuschekleckse/Pfingstrose), neue Markenblatt-Stile** | `pruefungen/pruef-zierrat.js` (braucht `dist/`) — nur beim gewählten Haus sichtbar, kein Leck in andere Häuser, kein horizontales Überlaufen bei mehreren Breiten, Tag/Abend |
| **Thema (feste Neueinfärbung eines einzelnen Hauses, z. B. "kaiserlich")** | `pruefungen/pruef-thema.js` (braucht `dist/`) — Schalter gesetzt, Rahmen/Knopf-Stil und Kopf-Schrift wirklich da, kein Leck in andere Häuser |
| **Helle Fassung von Board und Küche, gewählte Zustände, Anmeldung im Hellen, „Ganz schwarz“/„Ganz weiß“** | `pruefungen/pruef-hell.js` — **ganz weiß/schwarz** über den echten Knopf (Board „Bildschirm“, Küche Ansicht-Reihe): Grund am `body` wirklich #FFF/#000, `color-scheme` folgt der Fläche, jede sichtbare Schrift ≥ 4,5:1 auf ihrer gemischten Fläche (auch auf einem absolut darunterliegenden Geschwister wie dem Segment-Schieber), alter Küchen-Speicher `hell:true/false` behält seine Wahl, Anmeldung bei Wahl GEGEN das Gerät; dazu jedes Bedienelement (auch in versteckten Blättern) ohne schwarze, unbunte Fläche im Hellen; gewählte Zustände Schrift ≥ 4,5:1 und vom Nachbarn unterscheidbar; Gegenfall dunkel. Voraussetzung wird selbst geprüft (gewählte Stufe unter einer Bestellung, Spur und Einstellungen der Küche über die echten Griffe); dazu `#tor` (Anmeldung) bei HELLER Wahl UND dunklem Gerät (`colorScheme:"dark"` im Kontext) — Kontrast jedes Feldes, `color-scheme` folgt der Wahl statt dem Gerät, `-webkit-text-fill-color` ausdrücklich gesetzt |
| **Irgendeine Seite, irgendeine Palette** | `pruefungen/pruef-farbschema.js` — sagt jede Seite an, was sie zeigt? |
| **WLAN-Seite im Hub, WLAN-Felder im Board, QR-Code** | `pruefungen/pruef-wlan.js` (braucht `dist/`) — Passwort steht nirgends auf der Seite (Text UND Auszeichnung), genau zwei Knöpfe ≥ 44 px ≥ 4,5:1, keine Anleitung, „Kopieren“ legt GENAU das Passwort ab, der gezeichnete QR wird mit jsQR (`pruefungen/werkzeug/`) ZURÜCKGELESEN = WIFI:-Zeile mit ; , : " \\ und Umlaut, Bibliothek erst beim Tipp und mit integrity (veränderte Datei läuft NICHT, Satz statt QR), Platzhalter „BITTE-EINTRAGEN“ = leer, live schlägt Markenblatt, Grenzen aus `migration-wlan.sql`; Board: Felder in „Ihre Worte“ mit 16 px, Übernehmen behält die anderen Worte und umgekehrt, „Auf Vorgabe zurück“ lässt das WLAN |
| **Ladezeit, Dauer-Animationen, bewegte Zeichen beim Laden** | `pruefungen/pruef-leistung.js` (braucht `dist/`) — abends keine Dauer-Animation außer transform/opacity, gelesen auch aus den `@keyframes`-Regeln selbst (Chromiums `getKeyframes()` verschweigt animierte CSS-Variablen — der alte `ledLauf` war so unsichtbar) (Voraussetzung: Goldring läuft), `.blende` ohne backdrop-filter in Ruhe, auf einer nachgestellt LANGSAMEN Seite (ein Bild hält `load` 1,5 s auf) entsteht der erste Film erst nach `load` (lokal käme `load` sonst so früh, dass kein Film es überholen könnte), danach höchstens `BZ_ZUGLEICH` zugleich (8 s gezählt), Tipp spielt sofort, Kopf außer Sicht hält an und läuft zurück im Bild weiter |
| **Ladestart des Hubs (Abfrage im Kopf der Seite, eine Betriebs-Abfrage, `OMOTENO_FRUEH`, `betriebIdHolen`)** | `pruefungen/pruef-ladestart.js` (braucht `dist/`) — Datenbank gestellt, jeder `fetch` mit Zeit und „Körper schon da?“ festgehalten: die Karten-Abfrage geht hinaus, solange `document.body` noch fehlt, genau einmal je Haus; KEINE `select=id`-Abfrage nebenher (Aktionen, Zahlarten teilen die id); die Antwort kommt an (Pause, Text, Betriebs-ID) und danach die Gerichte; **scheitert die frühe Abfrage (abgebrochen, 500) → zweite Abfrage auf dem alten Weg, die Karte steht trotzdem da**; keine Antwort → der Hub steht nach 1 s, nach 6 s bleibt die eingebaute Karte; Vorschau im Board: kein früher Start; Vorführhaus: nichts erreicht die Datenbank, die Weiche beantwortet die frühe Abfrage; fünf gleichzeitige `betriebIdHolen()` = EINE Abfrage, nach einem Fehlschlag darf erneut gefragt werden. 6 Gegenbeweise im Worktree, jede rot (der siebte, „echtes fetch statt Weiche“, war eine Sabotage ohne Wirkung — der Vorführweg läuft über dasselbe `window.fetch` und ist NICHT einzeln belegt). **Gemessen (Chromium, CPU 4-fach, 1,6 Mbit, 150 ms):** erste Datenbank-Abfrage vorher bei ~3,5 s, jetzt ~0,5 s; FCP ~930 → ~690 ms; `load` ~3,7 → ~3,0 s. **Ehrliche Grenzen:** kein echtes Netz, kein Gerät; das Wörterbuch (`TEXTE`, 411 KB roh, 186 KB gzip = rund ein Drittel der Leitung, für Gäste in Deutsch unbenutzt) steht weiter in der Datei — es nachzuladen braucht eine andere Reihenfolge im Start (`Object.keys(TEXTE)` läuft beim Laden) und sieben Prüfungen, die es als Text lesen: eigenes Vorhaben |
| **Kommentare aus der ausgelieferten Hub-Datei (`erzeuger/kompakt.js`, `OMOTENO_OHNE_KOMPAKT`, `OMOTENO_ZIEL`)** | `pruefungen/pruef-kompakt.js` — die Prüfung erzeugt die VOLLE Fassung selbst in ein eigenes Verzeichnis (dist/ bleibt) und hält jeden Skriptblock vor/nach mit TypeScripts Parser als AST ohne Kommentare gegeneinander (gleich oder nicht gleich), jeden Stilblock ohne Kommentare, die gelieferte Datei kürzer, Skript um mindestens ein Sechstel; 15 knifflige Eingaben (Zeichenkette mit `/*` und `//`, Regex mit Quote und Schrägstrich, Regex in Klasse, Teilung, Schablone mit Kommentar und verschachtelt, `return` + Umbruch-Kommentar, ganze Zeilen, Apostroph) und CSS mit `url("x/*y*/z")`. Gewinn: gzip 534 → 391 KB. Der Erzeuger übersetzt jeden gekürzten Skriptblock zusätzlich als `vm.Script` und lässt ihn bei Fehlschlag UNVERÄNDERT (Netlify hat kein TypeScript — der AST-Beweis läuft nur hier). 4 Gegenbeweise im Worktree, jede rot. Quelle bleibt unangetastet |
| **Geschlossenes Gericht-Blatt (`.warenkarte`) hängt nicht am Rand, Schürze unter der Navigation** | `pruefungen/pruef-blatt-zu.js` (braucht `dist/`) — alle Häuser × 360/430 px × reduzierte Bewegung: geschlossen `visibility:hidden`, offen sichtbar, beim Schließen bis zum Ende der Bewegung sichtbar (Inhalt bleibt, wie auf dem Foto); die festen Leisten enden 120 px ÜBER dem Schirmrand (nachgestellt, was das Gerät mit Inhalt unter seiner Leiste malt) und der Streifen darunter ist an JEDEM Pixel in Navigationsfarbe. 4 Gegenbeweise im Worktree (Blatt nur geschoben, sofort unsichtbar, ohne Schürze, Schürze zu niedrig), jede rot. **Seite steht still (15.11.)**: zwei Häuser, 390 px, auf 900 px gerollt — offenes Blatt lässt die Lage (body nicht `fixed`), Rad und Finger auf der Blende rollen den Hintergrund nicht (Voraussetzung: dort liegt wirklich die Blende, nicht das Blatt), Schließen ruft kein `scrollTo`, `#inhalt` steht in JEDEM Bild an derselben Stelle; Gegenbeweise `pruefungen/gegen/blatt-still.py` B1 (alte Sperre), B2 (keine Sperre), B3 (immer zurückrollen), je gezielt rot. **Ehrliche Grenze:** der Auslöser auf dem Gerät ist nicht gesehen; belegt ist die Wirkung des Mittels, nicht die Ursache; ein iOS älter als 16 rollt den Hintergrund unter der Blende — dann rollt das Schließen zurück |
| **Eindrücken der Gericht-Karte, Staffelung beim Öffnen des Blatts (`druckStart`, `.druck`, `.oeffnet`)** | `pruefungen/pruef-eindruecken.js` (braucht `dist/`; Fotos als echtes PNG gestellt, sonst entfernt der Hub sie per onerror) — echter Zeiger: Aufsetzen → Karte ≈ .972, Foto ≈ 1.07, Tönung, Nachbarn auf den Pixel gleich; Loslassen → Klasse weg, scale 1; kurzer Tipp zeigt den Eindruck ≥ 100 ms; „+“ löst keinen aus; Finger (CDP-Touch) setzt zum Rollen auf und zieht 72 px → nichts hängt, kein Blatt; zwei Tipps kurz nacheinander → nie mehr als zwei; Blatt: ≥ 3 gestaffelte Animationen nur transform/opacity, nach 1,3 s ruhig und jeder Teil steht da, **Neuzeichnen im offenen Blatt spielt nichts erneut ab (§4.1)**, geschlossen kleiner; reduzierte Bewegung: kein Skalieren, keine Staffelung. 13 Gegenbeweise im Worktree. **Ehrliche Grenzen:** kopfloses Chromium, keine Bilder pro Sekunde auf einem Gerät gemessen; Nordstern/Piugusto haben lokal keine Fotos (Fotoprobe dort ohne Gegenstand) |
| **Gericht-Blatt (Entwurf-Hinweis, Kategorie-Panel, Preis), Leisten unten im Hub, Laternen über Zurück, Marken im Foodroulette** | `pruefungen/pruef-fotofehler.js` (braucht `dist/`) — die Fehler aus den Fotos vom 10.10., je am gezeichneten Bild: Satz und „Verwerfen“ überlappen nicht, wiederhergestellter Preis „10,90“, Kategorie-Panel so breit wie die Zeile mit 13 echten Kategorien ohne eigenen Scrollbereich, ganz unten liegt jedes Antippbare über Ruf-Streifen + Auswahl-Leiste (Wache), Zurück unter den Laternen ohne Leerstreifen, keine Marke abgeschnitten |
| **Kopfbild, eigenes Logo (rund/eckig), Haus-Seite hinter dem Logo** | `pruefungen/pruef-kopfbild.js` (braucht `dist/`) — Naht: Upload-Pfad des Boards passt auf `kopfBildOk` im Hub (beide aus den Dateien); alle Häuser 360–1280 px: ohne Kopf alles wie vorher, mit Bild Logo-Mitte auf der Bildkante (±1 px — die Lücke im Raster und der Logo-Versatz hängen an EINER Variable `--kopf-luecke`), Bild über die Breite des Kopfbands und ≤ 28 vh, Öffnungs-Pille unter dem Bild und ≥ 4,5:1 auf dem Band (gegen `--band` gemischt), Logo rund/eckig, **das Logo ist QUADRATISCH und füllt den Knopf (Feld = Bild = Knopf, auch Premium mit Hochkant-Bild — die Probe nimmt absichtlich ein 300×400-Bild, ein quadratisches hätte das Ei versteckt, §8.1g)**, Unterseite ohne Bild; fremder Server/http/javascript:/Anführungszeichen/anderer Ordner → nichts geladen (Anfragen gezählt); echter Tipp aufs Logo → `#/haus` (Name, Woche, „Über uns“ als Text, jede Schrift ≥ 4,5:1, Knöpfe ≥ 44 px), zweiter Tipp zurück; Arabisch übersetzt; zweiter Besuch ohne Netz mit gemerktem Bild; Board: Zuschnitt 16:9 / 1:1 mit Maske, Upload nach `<Betrieb>/kopf/`, Vorschau vor dem Speichern, `hub_stil` zusammengeführt, „Über uns“ lässt unbekannte `hub_texte`-Schlüssel stehen. DB: `datenbank/migration-haus.sql` |
| **Gast-Hub gestalten (ein Reiter, eine klebende Vorschau), „Texte & Schrift“ (jeder Text, eigene Schrift, Übersetzung)** | `pruefungen/pruef-texteigen.js` (braucht `dist/`) — **Orte und Herkunft (24.10.)**: ohne Filter und Suche stehen die Texte nach Ort im Hub gruppiert (eine aufklappbare Gruppe je Seite, nur die erste offen, zugeklappte Gruppen zeichnen KEINE Karten), Kopf nennt Ort und Zahl (aus `TX_LISTE` gerechnet), ≥ 44 px; echter Tipp klappt auf/zu, Fokus bleibt; Editor nennt „Herkunft: Vorgabe von Omoteno / Vorgabe mit Platzhalter / Von Ihnen geändert · steht auf: <alle Orte>“; Tippen zählt im Gruppenkopf mit, „Vorgabe wiederherstellen“ nimmt es zurück; Suche/Filter → flache Liste mit „Ort · Art“; ein Tipp in der Vorschau auf einen Text einer zugeklappten Gruppe klappt sie auf. — Hub: eigener Text in Deutsch, eigene Übersetzung, sonst Wörterbuch (Reihenfolge eigen → Wörterbuch → eigen.de), Schrift nur am gemeinten Element und nach jedem Neuzeichnen, Schlüssel außerhalb des Wörterbuchs und fremde Schrift verworfen, `<img onerror>` bleibt Text, Anführungszeichen öffnet kein Attribut, zweiter Besuch ohne Netz; Board: jeder Listeneintrag ist ein Wörterbuchschlüssel (zweite Quelle aus der Datei), echter Mausklick im Rahmen öffnet genau diesen Text, Vorschau zeigt Wortlaut und Schrift, Übersetzer in Paketen ≤ 25, de + elf Sprachen gespeichert, Kontingent leer → Deutsch + Satz, Neuöffnen zeigt den Stand. Die Vorschau teilen sich Startseite, Farben und Worte (`HV_ALIAS`) — `pruef-vorschau`, `pruef-farben`, `pruef-schriften` laufen über denselben Rahmen |
| **„Gast-Hub gestalten“: Vorschau-Dock, zwei Spalten am Desktop** | `pruefungen/pruef-gestalten-platz.js` (seit 19.10. in der Unterseite: Gruppe per Kachel geöffnet, die Symbolleiste wechselt statt zu springen) — 390×844: Ruhelage und geöffnet lassen genug Platz für die Einstellungen, Fokus in einem Feld klappt die Vorschau ein (Feld ganz im Bild), jede Gruppe nach dem Sprung erreichbar (`elementFromPoint`), Stellung übersteht ein Neuladen, `aria-pressed` stimmt nach jedem Neuaufbau; 1280×800 (zwei Spalten ab 1180 px): Vorschau neben den Gruppen ohne Überschneidung, bleibt beim Rollen stehen. Vorsicht: `.hvrahmen` steht später im Blatt mit gleicher Spezifität — Maße der Vorschau nur mit doppelter Klasse setzen |
| **Kategorien-Leiste über der Karte im Board** | `pruefungen/pruef-karte-leiste.js` — eigene Karte mit vielen Kategorien: Markierung folgt dem Rollen, Tipp springt mit dem ersten Gericht direkt unter die Leiste, aktiver Chip im Bild, nicht verdeckt (auch mit offenem „Mehr“), Suche zeigt nur Kategorien mit Treffer, 44 px, Kontrast in allen vier Ansichten, 360/1280 px |
| **Stil der Speisekarte (`hub_stil.karte`: Liste, Bühne, Raster, Flink, Teller, Rad), Filter in der Karte** | `pruefungen/pruef-kartenstil.js` (braucht `dist/`; 468 Proben) — **„rad“ (13.11.)**: statt der Chips klebt ein Wörter-Rad (Block WORTRAD) mit „Alle“ und den Kategorien der Karte (zweite Quelle: `SPEISEKARTE`), zu Beginn „Alle“ (alle Gerichte, §7), Finger nach oben → genau die nächste Kategorie und darunter genau ihre Gerichte, das Rad bleibt dasselbe Element, die Seite rollt beim Zug nicht mit, „+“ legt genau dieses Gericht hinein, Pfeil hoch → wieder „Alle“, gerollt klebt das Rad oben und liegt obenauf, gewähltes Wort ≥ 4,5:1 auf fester Fläche und nicht abgeschnitten (390 hell, 360 schwarz, 1280 dunkel, fünf Häuser), „Rad“/„RAD“/„rad “ → `liste` mit Chips; die Gerichte zeichnet „rad“ wie „liste“ (`data-kartenstil="liste"` + `data-kartenrad`). Sonst — zweite Quelle: `liste` ist Zeichen für Zeichen der Auszeichnungstext von vorher (aus `git show` der letzten Fassung gelesen); Zahl der Gerichte je Stil = `liste` desselben Hauses; jedes Haus × Stil bei 390 hell/dunkel, 360 ganz weiß, 430 ganz schwarz, 1280: alle Gerichte da, kein Überlauf, jede Schrift ≥ 4,5:1 auf der gemischten Fläche; je Stil „+“ legt genau dieses Gericht in die Auswahl, Tipp öffnet DESSEN Detailblatt, Kategorie-Leiste folgt, neue Knöpfe ≥ 44 px; Filter Vegan / „ohne …“ / Zurücksetzen; Unbekanntes/Anführungszeichen → `liste`, Live-Weg zeichnet um; Board: echter Tipp färbt die Vorschau, erst „Übernehmen“ schreibt (zusammengeführt), Neuöffnen zeigt den Stand |
| **Hub-Projekte (sichern, laden, umbenennen, entfernen)** | `pruefungen/pruef-hub-projekte.js` — Naht: gesendete Parameter = Signatur in `migration-hub-projekte.sql`, jeder `grund` ein Satz; Name nur als Text, Laden erst beim zweiten Tipp und danach liest das Board ALLE Hub-Spalten neu (§8.1m), Entfernen = archivieren mit „Rückgängig“, fehlende Migration als Satz, 44/16/360 px. DB-Hälfte: `datenbank/pruef-hub-projekte.sql` (zurückgedreht) |
| **Ladeschirm (Name wird geschrieben), Vorladen der Bilder (`BILD_BEREIT`, `BILD_HALT`, `vorladen`, `bilderStufe1/2`), Live-Änderungen ohne Neuladen (`sanftNachzeichnen`, `domAngleichen`, `.live-neu`, `LIVE_TAKT`)** | `pruefungen/pruef-ladeschirm.js` (braucht `dist/`; `HUB_DIST=`/`ADMIN_DATEI=` für Gegenbeweise; 131 Proben) — Anlass 10.11. (Nutzer: „die Bilder werden immer extra geladen, beim Runterscrollen ist es erst weiß … die Animationen gefallen mir nicht … ein Ladebildschirm, wo der Name in geschwungenen, langsamen Linien geschrieben wird, wie ein Ladebalken … danach sofort Zugriff auf alles … Änderungen jede Minute, ohne dass die Seite weiß wird“). Die Willkommen-Szenen, ihre Knöpfe und die Board-Gruppe „Willkommen-Animation“ sind entfernt (`hub_stil.lade/ladeAbend/ladeMix` bleiben in der Spalte und werden nicht mehr gelesen). **Bilder über CDP `Fetch` gestellt, nicht über `page.route`** — `page.route` schaltet den Zwischenspeicher ab, und die Probe „danach kommt nichts mehr“ wäre blind (§8.1ag). Erster Besuch, fünf Häuser + 320/430 px + abends: in jedem Bild mit Hub steht der Schirm davor, Name = `BETRIEB.name` in Bahn und Fenster und als `aria-label` (der Erzeuger setzt ihn ein und bricht laut ab, wenn die Vorlage die zwei Stellen nicht trägt), Pacifico geladen, EINE Zeile (`einpassen`, 26–56 px), ganz im Bild, Begrüßung darunter, Name ≥ 4,5:1, Zierstrich ≥ 3:1. Fortschritt bei 900 ms je Bild: zu erst, wenn JEDES Bild der Stufe 1 beantwortet ist (≥ 10), stetig wachsend mit Zwischenständen, große Fotos erst danach; danach jedes Bild auf Start und Karte vorgeladen, fertig, Deckkraft 1 und ohne neue Anfrage, auch ganz unten; schnelles Netz trotzdem ≥ Mindestdauer; Schirm und Bühne nur opacity/transform. Tiefer Link bekommt den Schirm und landet auf dem Ziel; Neuladen im Besuch nur Schleier (fängt keinen Tipp, ≤ 1,5 s); Vorschau zeigt ihn nicht von selbst, `vorschauZeige("gruss")` ganz geschrieben; Vorführhaus ohne Gruß keiner; reduziert sofort ganz. Auswege: ein Bild antwortet nie / Datenbank schweigt / Karte 500 → offen ≤ 8 s, eingebaute Karte steht. Live: Takt 60 s am `setInterval` (verborgen kein Abruf), Aktionen ebenso; Preis geändert + neues Gericht OBEN + eines weg: dieselben Knoten für Unverändertes, Rolllage hält am Anker, Deckkraft von `#inhalt` in jedem Bild 1, Foto des Neuen vorher geladen (Resource-Timing vor dem Einfügen), nur das neue Bild angefragt, Geändertes/Neues trägt kurz `.live-neu`, danach nicht mehr; gleiche Daten = 0 Mutationen; offenes Detailblatt bleibt, die Änderung kommt nach dem Schließen; Film im Chip bleibt dasselbe Element; reduziert ohne Aufpoppen. Board: keine Gruppe/Kachel/Sprung/Anleitung „Willkommen“. 11 Gegenbeweise auf Kopien von `dist/` (G1 `ladeAttr` ohne `BILD_BEREIT`, G2 Bild-Objekte nicht gehalten, G3 `innerHTML` statt Angleichen, G4 Takt 300 s, G5 kein Vorladen vor dem Einfügen, G6 ohne Mindestdauer, G7 Ausweg 60 s, G8 Detailblatt nicht abgewartet, G9 Schleier fängt Tipps, G10 kein eigener Rollanker, G11 Schirm wartet nicht auf die Bilder), jeder gezielt rot. **Zuerst grün:** G10 — Chromium hält die Rolllage mit seinem eigenen Scroll-Anker; die Probe schaltet ihn jetzt ab (`overflow-anchor:none`, wie Safari), dann misst sie den eigenen Anker. G6 schlug zuerst nur knapp an (1,4 s gegen die Grenze 1,5 s) — die Grenze steht jetzt bei 1,9 s (Schreiben + Ausblenden; regulär rund 2,5 s). **Emoji-Filme (10.11., „geringe Latenz beim Laden der Speisekarte“):** gemessen (CPU 4×, 30 Gerichte) waren nach dem Tipp alle Bilder fertig, aber Datei und Abspieler der bewegten Kategorie-Zeichen kamen erst beim Öffnen (+0,5 s); jetzt holt der Ladeschirm sie mit (`bzVorladen`, Frist 4 s) — Proben „vor dem Schließen geholt“, „beim Öffnen nichts nach“, Gegenbeweis ohne `bzVorladen` 3 rot. **Verworfen nach Messung:** eine im Ladeschirm unsichtbar fertig gebaute Speisekarte (DOM vorgebaut, Kinder beim Tipp umgehängt) war im Versuch schneller, im echten `zeichne()` aber nicht (Median 144 ms gegen 124 ms ohne, je 5 Läufe) — der Rest ist Stilberechnung beim Wechsel Start → Unterseite (Kopf 32–52 ms) und das Einsetzen (61–68 ms); nicht ausgeliefert. Dabei §8.1l erneut getroffen: ein `const` hinter dem ersten `zeichne()`-Aufruf. **Fund beim Bau:** `bilderStufe1()` baut die Seiten als Text, und dabei stieß das Foodroulette sein eigenes Vorladen der großen Fotos an (`edVorladen` in `edFlaecheHTML`) — manchmal liefen große Fotos neben Stufe 1; jetzt `nurProbebau`. **Ehrliche Grenzen:** kopfloses Chromium, kein iPhone; Stufe 1 lädt alle Listenfotos (bei 100 Gerichten rund 2–4 MB) — über Mobilfunk dauert der Schirm entsprechend, gedeckelt bei 8 s; keine Echtzeit-Verbindung zur Datenbank (dafür müsste sie geändert werden), sondern Abfrage jede Minute — rund fünfmal so viele Abrufe wie vorher; die Seiten Auswahl/Bestellt/Formulare bekommen neue Daten erst beim nächsten Seitenwechsel, das Foodroulette zeichnet wie bisher neu |
| Landingpage | `pruefungen/pruef-web.js` (`WEB_DATEI=` für Gegenbeweise) — Ladezeit, Zeitbalken, beide Fenster (das Hub-Fenster ohne Netz: ein Satz statt leerer Fläche); **Aufdecken (11.11.)**: jede Zeile unter „Das Problem“ ist nach dem Rollen da (der alte Stand: 5 von 5 unsichtbar, §4.7); **„Neu im Haus“**: sechs Karten mit Zeichnung, Titel, Satz bei 360/390/820/1440 px, jede Schrift ≥ 4,5:1 auf ihrer Karte, kein Überlauf, einspaltig keine leere Fläche, Lebenszeichen nur transform/opacity und endlich, reduziert sofort da und still. 5 Gegenbeweise (Akzent auf Karte, Keyframe mit `stroke-width`, `1fr` einspaltig, alter Beobachter, endlos), je gezielt rot; **„Fünf Erwartungen“ (14.11.)**: eigener Abschnitt zwischen „Das Problem“ und „Funktionen“ (Anlass: „die Landingpage kann besser sein“, mit §0.1 — die Anregungsseite war nicht abrufbar, gebaut wurde ohne sie); fünf Kapitel mit eigener Zeichnung, Titel, großer Zahl, Erwartung, „Für dich“ und Knopf zu einer ECHTEN Stelle im Telefon (`#funktionen .fn-dia[data-schritt] [data-zeig]`, zweite Quelle), **jede Zahl mit namentlichem Beleg im Verzeichnis** (`EW_BELEGE`: SPRACHEN ohne Deutsch = 11, LICHT_STUFEN = 5, Ladestart ~0,5 s und „EIN Tipp … das Rad dreht“ aus dieser Datei, Hub = `index.html`) — eine Zahl ohne Eintrag ist rot; Kapitel-Leiste nennt jedes Kapitel einmal, Tipp rollt dorthin und markiert, beim Rollen folgt die Markierung (Linie bei einem Viertel der Höhe — bei 40 % markierte sie nach dem Sprung bei 820 px schon das nächste, kurze Kapitel: Fund der Probe), „Im Telefon ansehen“ stellt unter Funktionen genau diese Stelle ein; 360/390/820/1440 px ohne Überlauf, jede Schrift ≥ 4,5:1, Knöpfe ≥ 44 × 44, reduziert sofort da. Die Probe rollt „instant“ (die Seite rollt per CSS weich — sonst misst sie im Gleiten). Gegenbeweise `pruefungen/gegen/web-erwartung.py` E1–E5, je gezielt rot |
| **Landingpage: Funktions-Showcase, echter Demo-Hub im Telefon und im Fenster** | `pruefungen/pruef-web-showcase.js` (braucht `dist/`) — eigener kleiner Server (Landingpage + erzeugte Datei des Vorführhauses, gleiche Herkunft wie live): Karten = `omotenoDemo.schritte` (zweite Quelle, jeder genau einmal); vor dem Abschnitt nichts geholt (gemessen: der erste Beobachter-Rückruf und die Anfangsstellung luden den Hub sonst sofort); Telefon zeigt die ausgelieferte Datei ohne Willkommensschirm; jede Karte → richtige Route im Telefon, Zähler; Pfeil, Pfeiltaste, Rollen der Bahn → Telefon folgt; ein schnell übersprungener Schritt plant nichts nach; nur transform/opacity ≤ 450 ms, reduzierte Bewegung ohne; **echter Tipp auf eine Kachel IM Rahmen bleibt im Rahmen** (§8.1t); „Hinter dem Tresen“ öffnet das Board-Fenster; das Fenster „Demo-Hub“ zeigt denselben Hub ohne zweites Holen; nichts Schreibendes, nichts an die Datenbank, kein Hub-Schlüssel im Speicher der Landingpage; 360/390/768/1280 px kein Überlauf, Knöpfe ≥ 44 px auch in den zurückgesetzten Karten, aktive Karte ≥ 4,5:1, Telefon ganz im Fenster |
| **Vorführhaus (Café Nordstern, `markenblaetter/nordstern.json` mit `demo`), Vorführmodus `OMOTENO_DEMO`** | `pruefungen/pruef-demo.js` (braucht `dist/`) — jedes Haus mit Schalter: nichts Schreibendes UND keine Anfrage an die Datenbank (auch kein GET), echte Wahl des Geräts unsichtbar und danach unverändert, um 3 Uhr offen, jeder Vorführschritt an seinem Ziel, Bestellpass über den echten Knopf bis „fertig“; ohne Schalter: echter Speicher; das Vorführhaus direkt aufgerufen immer vorgeführt, eigene Karte/Lieferung/Aktion/16+-18+ aus `demo`, Englisch aus den Übersetzungen der eigenen Zeilen, kein Wort aus Chocos Gerüst-Karte. Das Vorführhaus merkt sich absichtlich nichts über ein Neuladen hinaus — Neulade-Proben in `pruef-lichtliste`/`pruef-startseite` nehmen es namentlich aus. Erzeuger: `demo` nur mit vollständigen Übersetzungen in allen elf Sprachen und allen drei Karten (sonst bliebe die Gerüst-Karte stehen); `pruef-uebersetzung` hält die Zeilen-Übersetzungen als zweite Quelle; `pruef-lieferung` verlangt `/demo` → `/h/<slug>/` (301, über den nachgestellten Netlify-Weg) |
| Impressum, Datenschutz | `pruefungen/pruef-recht.js` — Ladezeit, Lesbarkeit, Marke |
| Marken-Studio (Bedienung) | `pruefungen/pruef-studio-hand.js` — Rückgängig, Sprung, Schicken, aufklappbare Abteilungen (eine offen, Kopf ≥ 44 px mit Satz), kein Markenblatt-Code ohne `?fachleute=1` (gemessen bei OFFENEM „Fertig?“), Mausklick auf Reiter im schmalen Fenster, Griff zieht trotzdem |
| Auslieferung, Umleitungen | `erzeuger/bauen.js` und dann `pruefungen/pruef-lieferung.js` |
| **Startkacheln, Bereiche, Markenblatt, iconAus-Schalter** | `pruefungen/pruef-kacheln.js` — Kreuzvergleich: kein Hub trägt fremden Text; iconAus schaltet nur das Symbol ab (strikt `=== true`, keine Zeichenkette) |
| **Irgendetwas am Hub** | `pruefungen/pruef-durchgang.js` — geht den ganzen Weg des Gastes |
| **Irgendetwas am Hub** | `pruefungen/pruef-hub-hand.js` — Neuladen, jeder Bereich, jede Sprache, hell/dunkel |
| **Gericht anlegen im Board (Blatt, „Mehr Angaben“, Speichern & nächstes)** | `pruefungen/pruef-gericht-schnell.js` — Ruhelage zugeklappt, Preis mit Komma, erkannte Allergene nur als Vorschlag (nichts von selbst gesetzt, Gegenfall ohne Treffer), Serienanlage behält Karte/Kategorie und leert den Rest, unlesbarer Preis speichert nicht und sagt warum |
| **Rabatt am Gericht, Aktionspreis in der Karte** | `pruefungen/pruef-rabatt-gericht.js` (braucht `dist/`) — Board schreibt in `aktionen` innerhalb jeder Schranke (zweite Quelle `datenbank/stand-aktionen-schranken.sql`), Hub zeigt neuen und alten Preis samt „−20 %“, „+“ legt zum Aktionspreis in den Korb und zieht nach Ende nach, Dauer-Rabatt nicht im Streifen, Plakette lesbar je Haus Tag/Abend |
| **Altersfreigabe 16+/18+ (Board, Hub, Küche)** | `pruefungen/pruef-altersfreigabe.js` (braucht `dist/`) — Alkohol aus dem Namen nur VORGESCHLAGEN, gegen die echten Getränkenamen (§6.1), Frage einmal je Stufe und Sitzung auch über zweiten Weg, „Wieder herausnehmen“ nimmt nur Betroffenes, Schirm entfernt statt versteckt, Küche „Ausweis 18+“ an der Position |
| **Zahlarten (Stripe: Karte/Klarna/PayPal/SEPA, Überweisung), `zahlungen`, `betrieb_zahlarten`, Rückzahlung** | **AUSGELIEFERT AUS (26.10.)** — Omoteno hat keine Erlaubnis nach ZAG, die Rechtslage der Stripe-Anbindung ist offen (`recht/15`, R15): `ZAHLUNG_ONLINE_AN` (`window.OMOTENO_ZAHLUNG === true`) in `hub.vorlage.html` UND `admin.html`, `ZAHLUNG_AN=1` als Secret in beiden Funktionen. Aus heißt: Hub fragt gar nicht nach Zahlarten, im Board weder Gruppe noch Kachel noch Anleitungs-Abschnitt noch Abfrage von `betrieb_zahlarten`/`zahlungen`, die Funktionen antworten „abgeschaltet“ ohne Aufruf. Die Prüfungen schalten es wie ein Entwickler ein; je Ebene eine Probe „ausgeliefert = aus“ (Hub, Board, beide Funktionen), 7 Gegenbeweise auf Kopien. Live am 26.10. gelesen: 0 Zahlarten, 0 Zahlungen — nie benutzt. **Fund beim Schreiben der Anleitung:** im Aufbau fehlt ein Verbindungsschritt (OAuth/Account-Link) — die Nummer `acct_…` allein genügt Stripe nicht. Einschalten nur nach Anwaltsantwort, Schritte in `dokumente/zahlung-anbinden-anleitung.md`. DB (ursprünglicher Stand): `pruefungen/pruef-zahlungen-lokal.sh` (lokales Postgres 16: `datenbank/modell-lokal-zahlung.sql` + die ECHTEN Funktionen aus den Migrationen + `migration-zahlungen.sql` + `datenbank/pruef-zahlungen.sql`, zurückgedreht) — Runner zählt Zeilen gegen Proben (NULL druckt nichts); IBAN-Prüfsumme, Einstellen nur Inhaber + PIN (Formfehler kosten keinen Versuch), kein direktes Schreiben (Recht UND Zeilenzahl), Betrag = Ware + Lieferung − Rabatt in Cent, abgewiesene Aufrufe hinterlassen keine Bestellung, Service-Funktionen nur `service_role`, Webhook-Freigabe nur bei passendem Konto, „abgelaufen“ überschreibt nie „bezahlt“, Rückzahlung bei stornierter/vor-Ort-bezahlter Bestellung, Überweisung nur Inhaber. Gegenbeweise im Worktree (7 Sabotagen). Edge: `pruefungen/pruef-zahlung-edge.js` führt die echten `zahlung-starten`/`stripe-webhook` aus (Unterschrift mit Nodes crypto selbst gerechnet, gefälschter Betrag/Konto/Rückkehradresse, SEPA erst bei `async_payment_succeeded`, DB-Fehler → 500 + Ereignis frei; 8 Sabotagen). Hub: `pruefungen/pruef-zahlung.js` (braucht `dist/`) — beide Häuser: nichts sichtbar ohne Zahlarten/bei 404/500 und genau EINE Anfrage; Wahl am Tisch 2 Wege, Lieferung 3; ≥ 44 px, ≥ 4,5:1 hell/dunkel; Zahlungs-Funktion mit allen alten Feldern + `p_zahlart`, Weiterleitung NUR zu checkout.stripe.com; Wahl eingefroren über Neuladen (§8.1q); Rückkehr `?zahlung=ok|abbruch`; Bankdaten nur als Text; Datenschutz nennt nur vorhandene Anbieter; alle neuen Sätze in elf Sprachen. Board: `pruefungen/pruef-zahlung-board.js` — PIN-Blatt VOR dem Schreiben, Nutzlast, Lesefehler sperrt Speichern (§8.1m), Zahlung-offen-Band ohne freies „Freigeben“, Rückzahlungsliste, Team ohne Geldeingang-Taste. **Ehrliche Grenze:** nie gegen echtes Stripe/Klarna/PayPal gelaufen; DB-Hälfte nur lokal, `migration-zahlungen.sql` ist seit 19.10. live eingespielt und geprüft (Signaturen, Rechte, RLS, Trigger, Aufruf in zurückgedrehter Transaktion) — die Edge Functions `zahlung-starten`/`stripe-webhook` sind live ausgerollt (25.10. im Katalog gelesen: v1, ohne JWT — die Prüfung liegt in der Stripe-Unterschrift); ob die Stripe-Schlüssel als Secrets gesetzt sind, zeigt der Katalog nicht und ist nicht geprüft |
| **Sicherheit: Kopfzeilen, CSP, selbst ausgelieferte Bibliotheken, 429 an den Türen, Polling, offene anon-Funktionen** | `pruefungen/pruef-sicherheit.js` — lokaler Server mit den echten `_headers` (wie Netlify zusammengeführt): CSP/HSTS/DENY, `/lib/` immutable, keine Seite lädt fremdes Skript; elf Seiten ohne `securitypolicyviolation`; manipulierte `/lib/`-Datei wird nicht ausgeführt (integrity); HTTP 429 an Board, Konto, Küche, Master gibt einen Satz und KEINEN Login-Versuch (Gegenfall: erlaubt → Versuch); versteckter Tab fragt zehn Minuten nichts, zurück holt sofort; `connect-src` nennt nur das EIGENE Projekt (Adresse aus dem Board gelesen, kein `*.supabase.co`; Browserprobe: `evilproject.supabase.co` wird gesperrt); jede anon-Funktion aus `datenbank/stand-anon-funktionen.sql` gebremst oder namentlich begründet, und jede Funktion in `migration-schutz-2.sql` trägt ihre Bremse |
| **Speisekarte: Pille „Für mich entscheiden“ über dem Titel, Kategorie-Leiste geht beim Rollen mit, „Zurück“ in der klebenden Leiste** | `pruefungen/pruef-speisekarte-leiste.js` (braucht `dist/`) — beide Häuser 360/390/430 px: Pille erstes Element vor dem `h2`, eine Zeile ≤ 52 px, ≥ 44 px, ≥ 4,5:1, Tipp → Rad; Tipp auf eine Kategorie SPRINGT (filtert nicht — alle Gerichte bleiben), genau ein Chip `.an` mit `aria-current`, ganz im Bild der Leiste, nicht verdeckt (`elementFromPoint`), erstes Gericht direkt unter der Leiste; von Hand gerollt folgt die Markierung, oben wieder „Alle“; klebt die Leiste, steht „Zurück“ IN ihr (getroffen) und die schwebende Pille ist weg (opacity 0, nicht antippbar), kein Chip unter fremdem Element; „Beliebt“ filtert wie bisher; reduzierte Bewegung springt sofort; Arabisch: Zurück rechts, übersetzt. Liefer-Schalter ohne Feder: `pruef-liefern.js` (nur steigend, nie über 44 px, keine Stauchung) |
| **Kachel → Unterseite (seit 11.10. OHNE Übergang), Glas-Knopf „Zurück“** | `pruefungen/pruef-reise.js` (braucht `dist/`) — jede Kachel der echten Startseite über den echten Tipp: Adresse im selben Takt, nie eine `.reise`-Ebene, im ersten Bild deckend (gegen die RUHE gemessen — die 0,85 des Foodroulette-Pfeils ist Gestaltung; Fotos blenden erst nach dem Laden ein und sind ausgenommen), nur eine transform-Bewegung ≤ 220 ms ohne Verzögerung; reduzierte Bewegung: keine Animation; Zurück ohne Ebene; Glas-Knopf je Sprache, ≥ 44 px, Licht nur transform |
| **Wischen zwischen den Unterseiten (nächste/vorige Kachel)** | `pruefungen/pruef-seitenwischen.js` (braucht `dist/`) — echte Touch-Folgen über CDP, beide Häuser: Folge = Reihenfolge der Kacheln auf der gezeichneten Startseite (`sichtbareKacheln()`, EINE Stelle für Startseite und Wischen), mitten im Zug folgt die Seite dem Finger (translateX ≈ Weg) mit Zielpille, links → nächste, rechts → vorige, 40 px → federt zurück, senkrecht rollt, in einer seitlich rollenden Leiste kein Wechsel, Ränder bleiben, nur transform ≤ 300 ms, reduzierte Bewegung ohne Animation, Arabisch gespiegelt. **Ehrliche Grenze:** In Chromium bricht eine rollende Leiste den Zug selbst ab (`pointercancel`); die eigene overflow-Ausnahme ist dort nicht messbar (Gegenbeweis blieb grün) und bleibt als Vorsorge |
| **Gemerkte Auswahl, Extras im Korb, „Wie letztes Mal“** | `pruefungen/pruef-merken.js` (braucht `dist/`) — Neuladen behält Extras und Aufpreis, ungültige Zeile fällt still weg, **Abschicken → Server stumm → Neuladen → zweiter Versuch trägt die Extras von damals** (nicht die neue Wahl), Karte „Nochmal“ mit Summe zum heutigen Preis (Aktion), ein Tipp füllt Korb samt Extras, Chip setzt nichts von selbst, Entfallenes genannt und weggelassen, Englisch, nichts davon im Netz, Uhr UND Öffnungszeiten selbst gesetzt (§8.1j) |
| **Bestellknopf, Zahlteil vor dem Knopf, „inkl. MwSt.“, Liefergebühr, Widerrufshinweis** | `pruefungen/pruef-preisangaben.js` (braucht `dist/`) — alle Häuser 360/430 px, Uhr selbst gesetzt: Knopf „Zahlungspflichtig bestellen“ (§ 312j BGB), Zahlteil ist das Element DIREKT vor dem Knopf mit Betrag und „inkl. MwSt.“, im Liefermodus Liefergebühr und „kein Widerrufsrecht“, Preisnote unter der Karte (auch zzgl. Liefergebühr); nach „+“ ziehen Zahlteil UND „Zu zahlen“ im Korb mit (vorher blieb „Zu zahlen“ stehen), über den Mindestwert getippt → Knopf frei; Top-Runner-Knopf heißt „In den Warenkorb“; Englisch; Kontrast ≥ 4,5:1, ≥ 44 px |
| **Impressum und Datenschutz im Hub, `recht` im Markenblatt, Geräte-Einträge** | `pruefungen/pruef-rechtstexte.js` (braucht `dist/`) — zweite Quelle: jeder Speicherschlüssel der Vorlage (hSchluessel, `"omoteno-…"`, `"tapto-…"`) steht in `SPEICHER_EINTRAEGE` und umgekehrt, zur Laufzeit nach Einschalten/Bestellen jeder Eintrag im Gerät auch; Fußzeile auf Start und Unterseite ≥ 44 px, lesbar, echter Tipp öffnet; Impressum zeigt Markenblatt-Werte oder „Angabe fehlt noch“, Vorführhaus nennt Omoteno; Wert nur als Text (`onerror` wirkungslos); Abschnitte nur bei genutzter Funktion mit Gegenfall; keine Löschfrist, solange `LOESCHFRISTEN_LIVE` aus ist, und der Schalter darf nur an sein, wenn der Kopf von `migration-loeschfristen.sql` nicht mehr „NOCH NICHT EINGESPIELT“ sagt; Links über dem Knopf und am E-Mail-Feld; Englisch |
| **Storno, Restzeit, jede Bestell-Funktion** | `pruefungen/pruef-naht.js` — hält den Wert, den der Hub schickt, gegen die Spalte, über die die SQL sucht |
| **Top-Runner-Streifen, Empfehlung des Hauses, "Sofort bestellen"** | `pruefungen/pruef-sofort.js` (braucht `dist/`) — Klick auf den Streifen öffnet die Vorschau, der Sofort-Knopf bestellt zum AKTIONSPREIS statt zum Kartenpreis, stiller Rückfall ohne anklickbaren Knopf, wenn das Gericht nicht mehr in der Karte steht |
| **Top-Runner als kleiner Knopf unten rechts (Aktion · Gericht · Restzeit), Blatt, `aktionKnopfAbgleichen()`** | `pruefungen/pruef-runner.js` (braucht `dist/`; 152 Proben) — ersetzt seit 26.10. Band, Streifen und Laufschrift in ALLEN Häusern (die Spalte `hub_texte.laufschrift` bleibt, wird nicht mehr gelesen). Knopf ≥ 44 px, ganz im Bild, `inset-inline-end` an der 540-px-Spalte (RTL gespiegelt), nur auf Start und Speisekarte, **über jeder festen Leiste in ihrer ENDLAGE** (Navigation, Auswahl-Leiste, Streifen, Bestellstand-Streifen `wsstreifen` — der fehlte in der Liste, §3.16), höchstens `AKTION_KNOPF_MAX` (3), nach Ende geordnet, Dauer-Rabatt und Abgelaufenes nicht darin; Restzeit am SELBEN Element nachgezogen (§4.2, gemessen: zählt herunter, `zeichne()` nicht neu), nach Ablauf verschwindet der Knopf von selbst; Blatt geschlossen `visibility:hidden` (§3.14), `aria-expanded` folgt, Escape und Tipp daneben schließen; Gerichtname und Titel nur als Text (`<img onerror>` bleibt Text), lange Wörter brechen (`overflow-wrap:anywhere`), kein Überlauf bei 360 px; **Variante A (Rechtsbericht R3): nur der Aktionspreis, kein Streichpreis, kein „−x %“** — im Blatt, in der Karte und im Detail; „+“ legt zum AKTIONSPREIS in die Auswahl (nicht den Kartenpreis); Tipp aufs Gericht öffnet dessen Detailblatt und schließt das Aktions-Blatt, der Knopf tritt zurück, solange das Detailblatt offen ist; Kontrast ≥ 4,5:1 hell/dunkel in fünf Häusern; reduzierte Bewegung. 19 Gegenbeweise auf Kopien von `dist/` (R1–R19), jede rot — **R16 war zuerst „Sabotage kam nicht an“**: der Anker enthielt einen Kommentar, den der Erzeuger aus `dist/` entfernt (§8.1g). **Ehrliche Grenzen:** kopfloses Chromium, kein Gerät; die Position unten rechts ist gegen die Leisten gemessen, nicht auf einem iPhone gesehen; das Board-Feld „Laufschrift“ ist entfernt |
| **Aussehen der Aktion des Tages (`hub_stil.aktion` = `{v,b,g,p,w}`, geteilter Block AKTIONSSTIL: `aktionStilSauber`, `AKTION_*`; Hub `aktionStil`, `aktionSzeneHTML`, `aktionDeko`, `AK_SVG`; `data-ak-v/b/g/p` an `#aktionKnopf`/`#aktionBlatt`; Board `#akAussehen` im Formular „Aktion starten“ und Seite „Aktion“ im Gestalter)** | `pruefungen/pruef-aktion-stil.js` (braucht `dist/`; 175 Proben; `HUB_BASIS=`/`HUB_DIST=`/`ADMIN_DATEI=`/`VORLAGE=`) — Anlass 17.11. (Nutzer: Stil-Vorlagen mit Breite, Größe, Platz; „Funke“: roter Knopf mit langsamem LED-Lauf am Rand, im Blatt das Bild groß mit SALE-Szene, Preis rot mit schnellerem Randlicht, ab und zu fährt etwas aus dem Rand wie elektrisch geladen; dazu drei weitere: Neon, Etikett, Glanz). **Entscheidung des Nutzers: „SALE ohne Zahl“** — Variante A (R3) bleibt: nur der Aktionspreis, kein %, kein Streichpreis; „Aktion“ als ruhigeres Wort wählbar. Block Board = Hub; Positivliste (Auszeichnung, Anführungszeichen, fremde Schlüssel, Text/Liste/Geerbtes → keine Wahl, Vorgaben nicht gespeichert); ohne Wahl und mit Unbrauchbarem Knopf und Blatt in fünf Häusern Zeichen für Zeichen wie der alte Stand; je Vorlage hell und „ganz schwarz“: Foto geladen (Voraussetzung), Wort übersetzt, R3 (kein %, kein −, kein 12,90, nichts durchgestrichen), jede Schrift ≥ 4,5:1 auf ihrer Fläche, Blatt im Bild, keine neue Zeichnung füllt schwarz (§8.1e); ohne Foto eine gezeichnete Fläche mit Grundfarbe; neue Wahl ohne Neuladen; je Vorlage × Breite/Größe/Platz bei 320/390/430 px und RTL: im Bild, ≥ 44 px, über jeder Leiste, am gewählten Platz (links gespiegelt); links/mitte/breit steht die Aktion über der Pille „Anleitung“ (am Bildschirmfoto gefunden — sie lag darauf); nur transform/opacity, Randlicht läuft, Funke: Blitze meist unsichtbar und ab und zu da (40 Proben über 8 s), Preislicht schneller als Knopflicht, Uhr am selben Element, „+“ zum Aktionspreis; reduzierte Bewegung: alles still (**Fund**: die Regeln der Vorlagen waren spezifischer als die Ruhe-Regel — Funkeln und Flackern liefen weiter; jetzt `!important` für alles in den Vorlagen); Board: Wahl färbt die Vorschau mit OFFENEM Blatt (nur nach einer Wahl — beim Öffnen des Formulars bleibt es zu, sonst schloss der erste Tipp des Wirts es wieder; gefunden von `pruef-vorschau`), nichts geschrieben bis „Aussehen speichern“, zusammengeführt, 0 Zeilen → Satz, Team öffnet das Formular nicht; Gestalter-Seite „Aktion“ mit Probe-Aktion, Fokus bleibt, Speichern schreibt die Aktion und NICHT die unveränderte Vorgabe des Schnellzugriffs (**Fund**: vorher stand danach `schnell` in der Spalte). Gegenbeweise `pruefungen/gegen/aktion-stil.py` A1–A8, B1–B2 (`QUELLE_DIST=`/`ADMIN_QUELLE=`/`NUR=`), je gezielt rot — **A3 und A5 waren zuerst grün**: A3, weil die Probe das Wort gegen die dunkle Bühne hinter dem Band maß statt gegen das Foto (jetzt nur gegen eine DECKENDE Bandfläche, sonst Weiß als schlechtester Fall); A5, weil die Sabotage nur den Vergleich änderte und die Zuweisung den Stil weiter trug — der Abgleich baute also trotzdem neu (§8.1g B). **Ehrliche Grenzen:** Stil gilt für das ganze Haus (je Aktion bräuchte eine Spalte); ob schon das Wort „Sale“ eine „bekanntgegebene Ermäßigung“ ist, ist rechtlich offen; das „+“ (`.sofort`) zeichnet seinen Pfad mit Standard-Füllung (Linie ohne Fläche, vorbestehend, nicht gemessen); kopfloses Chromium, Testbilder |
| **Rechtspflichten aus dem Rechtsbericht (AGB/AVV, Aktionspreis, Allergen-Satz, KI-Marke, Mehrweg, Impressum, `--streng`, Vertragsannahme im Konto)** | `pruefungen/pruef-rechtspflichten.js` (braucht `dist/`; Umgebung `SEITEN_DIR`/`HUB_DIST`/`ADMIN_DATEI`/`ERZEUGER_DATEI` für Gegenbeweise auf Kopien) — zweite Quelle ist der Bericht (`dokumente/recht/14-…`, Umsetzung `15-…`): **AGB/AVV** erreichbar, Entwurf-Kasten sichtbar, „Angabe fehlt noch“ SICHTBAR statt leerer Klammer, § 536a-Ausschluss, zwölf Monatsentgelte, nur Unternehmer, KI-Pflichten, keine Aussage zu § 146a/TSE; in `bauen.js`, Sitemap, `_redirects` und jeder Fußzeile verlinkt (Landingpage, Konto, Start, Datenschutz, Impressum); **Konto-Annahme** (`VERTRAEGE_AN` ausgeliefert AUS; Kopie mit Schalter an): Parameter = Signatur in `migration-vertraege.sql`, jeder Grund ein Satz, beide Haken nötig, Haken ≥ 44 px/16 px, Nutzlast mit Fassung, fehlende Funktion/Tabelle → Satz und Konto läuft weiter (§7); **Erzeuger `--streng`** im Wegwerf-Verzeichnis: echtes Haus ohne Anbieter/Anschrift/E-Mail wird abgelehnt, ohne `--streng` nur Hinweis (der Netlify-Bau darf nie alle Hubs vom Netz nehmen), Vorführhaus erlaubt; **Hub** (zwei Häuser): Aktionspreis ohne Streichpreis/„−x %“, Allergen-Satz ohne „Gewähr“ in elf Sprachen (Schlüssel aus `TEXTE`), KI-Marke nur mit `ki`, im Bild, fängt keinen Tipp, ≥ 4,5:1 — **Voraussetzung selbst geprüft: Foto geladen, Bildfeld sichtbar**; Landingpage („Datenbank in Frankfurt“ statt „Server“, netto, Unternehmer, keine DSGVO-Plakette), Datenschutz nennt Stripe, Impressum ohne Schutzbehauptung; **Board**: Mehrweg-Hinweis mit Ausnahme/LUCID, `bild_ki` nur bei vorhandener Spalte. Gegenbeweise `gegen/rechts.py` (16 Sabotagen auf Kopien, Treffer je Sabotage gezählt). **Fund beim ersten Lauf:** die KI-Marke war „hidden“ — nicht im Hub, sondern in der Probe: der Route-Handler ließ `file://` vor dem Foto-Stub durch, `probe.png` fehlte, `onerror` entfernte das Bildfeld (§8.1g). **Ehrliche Grenzen:** AGB/AVV sind Entwürfe ohne Anwaltsprüfung; die Prüfung beweist, dass die Sätze da sind und an den richtigen Stellen stehen, nicht dass sie rechtlich tragen; `migration-vertraege.sql` NICHT live (`migration-bild-ki-marke.sql` seit 11.11. live) |
| **Wörter im Board (Siezen, Technik-Meldungen, „Speichern“, „Gästeseite“, Einzelstellen W7–W40)** | `pruefungen/pruef-board-sprache.py` (statisch; `ADMIN_DATEI=` für Gegenbeweise; Liste der Einzelstellen in `pruefungen/werkzeug/board-sprache-einzel.py`) — zweite Quelle sind die SICHTBAREN Texte des Boards (Beschriftungen, Hilfesätze, Platzhalter, Vorlesetexte, Zeichenketten im Skript, die nach Text aussehen; Kommentare nicht): kein „du/dein/ihr/euer“ und keine du-Befehlsform (Ausnahme namentlich „Dein Team“ = Überschrift im Konto); keine `.sql`-Datei, kein „Supabase“, kein `*_API_KEY`, keine Spaltennamen — außer hinter „(Code: …)“; EINE Stelle `nochNichtFrei(code, was)` für „… ist in Ihrem Konto noch nicht eingerichtet. Bitte geben Sie Omoteno kurz Bescheid. (Code: …)“ (die Codes enthalten die Migrationsdatei, Prüfungen, die sie suchen, bleiben gültig); jeder Knopf mit id `…Sichern` sagt „Speichern“ bzw. „… speichern“, „Übernehmen“ nur an Knöpfen, die in einen Entwurf übernehmen (namentlich); kein „Gast-Hub“/„Hub“, kein „Markenblatt“, kein „scharf“; je Einzelstelle altes Wort weg, neues da. 8 Gegenbeweise (je ein alter Satz zurück), alle gezielt rot. Funde beim Bau: „könnt ihr“, „ihr tippt“, „euer Team“ (Mehrzahl-Duzen, in der ersten Zählung nicht gesucht); W9 gab es schon (Satz unter „Wie verteilen?“); W36 „Ausgabe“ ist die Tagesliste, nicht die Abholung. **Ehrliche Grenze:** der Auszug lässt einzelne Wörter ohne Umlaut und Leerzeichen in Zeichenketten aus (sonst zählte Code mit) — ein Tour-Titel „Ausgabe“ fiel so durch und ist von Hand korrigiert; Konto, Küche und Gästeseite selbst sind nicht Teil dieser Prüfung |
| **Irgendetwas am Board** | `pruefungen/pruef-board.js` — bedient das Board von Hand, und gleicht jedes Filter-Kästchen gegen die Stellen ab, die den Wert wirklich schreiben |
| **Klapp-Felder, Segmente, animierte Auswahl im Board** | `pruefungen/pruef-auswahlfeld.js` — Tapflächen ≥ 44px, echtes Feld bleibt Quelle der Wahrheit, Endzustand ohne Bewegung |
| **Die Zentrale: Kacheln und Unterseiten in „Einstellungen“ UND „Gast-Hub gestalten“, Symbolleiste, Vorschau in der Unterseite** | `pruefungen/pruef-zentrale.js` — beide Reiter, JEDE Kachel mit echtem Tipp (nicht eine stellvertretend): zu jeder Gruppe genau eine Kachel (zweite Quelle: die Gruppen im Reiter), keine führt ins Leere, Ruhelage nur Kacheln (im Gast-Hub weder Kopf noch Vorschau), ≥ 2 Spalten, ≥ 44 px, Symbol je Kachel, **Titel und Satz nicht abgeschnitten** (Satz ≤ 3 Zeilen bei 320 px — die Sätze sind auf 40 Zeichen gekürzt), Lichtrand nur transform; Tipp zeigt GENAU eine Gruppe, Überschrift fokussiert, „Alle …“ ≥ 44 px, zurück mit Fokus auf der Kachel; Gast-Hub: Kopf, Vorschau und aktives Symbol erscheinen in der Unterseite, die Symbolleiste (ein Eintrag je Gruppe — vorher fehlten zwei von 14) wechselt per Tipp ohne Umweg, ein Tipp auf einen Text in der Vorschau öffnet „Alle Texte“; **Rad der Figur nach dem Öffnen** (§8.1u); Escape und Wiedereintritt beginnen bei den Kacheln; Kachelschrift auf Glas ≥ 4,5:1 hell/dunkel; 320/360/390/1280 px; reduzierte Bewegung: kein Lichtrand. **Ordnung (01.11.):** Kacheln in Abschnitten nach dem, wen es betrifft (Einstellungen: Bestellen & Service · Gäste gewinnen · Betrieb & Team · Nur dieses Gerät · Hilfe; Gästeseite: Aussehen · Startseite · Speisekarte · Texte · Projekte), keine Kachel außerhalb, nicht Eingeplantes landet unter „Weitere“; Suche über Titel, Satz UND Inhalt der Gruppe („Lautstärke“ → Melden), ohne Treffer ein Satz und keine leeren Abschnitte; „Zuletzt geöffnet“ als eigene Chips (`data-eu-zuletzt`, KEIN `data-eu-seite` — sonst zählt die Kachelprobe doppelt und der Fokus beim Zurück landet am Chip), höchstens drei je Reiter, nur `localStorage`. Gegenbeweise E1–E5 auf Kopien, rot. Gegenbeweise je Zeile (acht, im Worktree). Wer in einer Prüfung etwas im Board bedient, öffnet zuerst die Unterseite mit `gruppeZu()` aus `pruefungen/werkzeug/zentrale.js`; `pruef-lesbarkeit` misst jede Unterseite beider Reiter |
| **Leiste oben in jeder Unterseite (Rückgängig + Speichern in der Kopfzeile, `RUEK_JS`, `ruekAnpassen`)** | `pruefungen/pruef-leiste-oben.js` (braucht `dist/`; 67 Proben; `ADMIN_DATEI=` für Gegenbeweise) — Anlass 09.11. (Foto „Kacheln“): Speichern soll immer oben als kleiner Knopf mit Symbol stehen, daneben ein Knopf für „letzte Änderung aufheben“. **10.11. (Foto: „passt nicht immer dort oben … markanteres Design, dünne Outline“):** vorher 44-px-Kreise mit −12 px Rand in einer ~20 px hohen Zeile — sie stießen an die Unterkante des Kopfs; Speichern war die Messingfläche von `.knopf`, gesperrt mit `opacity:.4` ausgewaschen. Jetzt EIN Stil: sichtbar 36 px wie `.knopf-rund`, Outline 1,5 px, durchsichtig, Speichern mit Änderung in Messing, zu gedämpft (Rückgängig gestrichelt); die Tippfläche bleibt 44 px über `::after` — **Fund beim Bau:** `.knopf::after` trägt `pointer-events:none`, die geerbte Tippfläche fing nichts, bis die Probe an den vier Rändern des 44-px-Felds tippte; und Farben aus `color-mix()` kommen als `color(srgb 0–1)` (die erste Kontrastmessung las sie als fast Schwarz). Geprüft je Unterseite bei 360/1280 px und 390 px mit „Große Schrift“ 160 %: Kreis 34–38 px, gleich groß, auf einer Höhe, Outline 1–2 px, keine Deckkraft < 0,6, ≥ 3 px Luft oben und unten, Tippfläche ≥ 44 px und an jedem Rand getroffen, nichts über Name/Status; Outline und Symbol ≥ 3:1 gegen den gemischten Grund (hell/dunkel, zu/mit Änderung), Messing nur mit Änderung. 5 Gegenbeweise (alte Maße, Tippfläche aus, `opacity:.4`, Outline `--linie`, Messing in der gesperrten Regel), je gezielt rot — der erste Versuch für Messing (`:not(:disabled)` weg) blieb grün, weil die spezifischere `:disabled`-Regel ohnehin gedämpft malt (§8.1g E). JEDE Unterseite beider Reiter (zweite Quelle: die Kacheln) bei 360 und 1280 px: Leiste in der Kopfzeile, ganz im Bild, Speichern rechts von Rückgängig, beide ≥ 44 px, die Kopfzeile wird nicht höher (±1 px) und läuft nicht über; eine Gruppe mit eigenem „Speichern“ zeigt GENAU diesen Knopf oben (dieselbe id, Sperre, Handler — der Knopf wandert, er wird nicht nachgebaut), unten steht er nicht mehr, nach dem Zugehen wieder an seinem Platz; ohne eigenen Knopf ein gesperrtes Symbol. Rückgängig mit echten Gesten: Segment + Schalter = zwei Schritte, umgekehrt zurück, danach „Speichern“ wieder zu; Tippen eines Satzes = EIN Schritt; neue Kachel (Liste), Farbstufe, Liefertag, Lautstärke (gilt sofort — Rückgängig speichert sie wieder) je zurück; Änderung ohne Geste (Laden, Abgleich) ist kein Schritt; Projekte/Zugriffsrechte ohne Rückgängig (Handlungen); Speichern oben schreibt und zeigt den Satz der Gruppe oben (Horcher in der Fangphase — am Knopf selbst kam er nach dem Handler, der Satz stand schon da); Kontrast hell/dunkel; **Team** (nicht Besitzer): oben kein echter Knopf, beide gesperrt mit „Nur der Besitzer …“, der Knopf bleibt in der gesperrten Gruppe — Fund der Regression (`pruef-farben`): `rolleAnwenden()` sperrt die KINDER der Gruppe (`inert`), ein in die Kopfzeile gewanderter Knopf lag außerhalb und war antippbar. 10 Gegenbeweise auf Kopien, jeder gezielt rot (G1 erst, als BEIDE Stellen der Betriebsprüfung fehlten — zwei Gürtel). **Ehrliche Grenzen:** kopfloses Chromium, kein iPhone; Rückgängig gilt für den Entwurf auf diesem Gerät — was schon gespeichert ist, kommt erst mit erneutem „Speichern“ in den alten Stand; hochgeladene Dateien (Bild, Schriftdatei) werden nicht zurückgenommen, nur ihre Wahl; der Verlauf endet beim Neuladen |
| **Auswertung, Umsatzziele, Export, Einstellungs-Kacheln und Unterseiten, Figuren-Rad, Rundung (`--ecke`)** | `pruefungen/pruef-auswertung.js` — **Kacheln** (seit 18.10.): jede Gruppe des Reiters hat genau eine Kachel (zweite Quelle: die Gruppen), keine führt ins Leere, Ruhelage nur Kacheln, ≥ 2 Spalten bei 390 px, ≥ 44 px, Lichtrand nur transform, Kachelschrift auf Glas ≥ 4,5:1 hell/dunkel (`color(srgb …)` gelesen), echter Tipp zeigt GENAU eine Gruppe und fokussiert ihre Überschrift, „Alle Einstellungen“/Escape zurück mit Fokus auf der Kachel, Reiterwechsel beginnt bei den Kacheln, Stand der Kachel folgt dem Schalter. Wer im Board eine Einstellung bedient, öffnet zuerst ihre Unterseite (`euZu()` in den Prüfungen — versteckt ist jedes Rechteck 0 × 0 und jede Probe grün); `pruef-hell`/`pruef-lesbarkeit` messen jede Unterseite einzeln. Dazu: Rechnung mit gestellten Zeilen (Liefergebühr, Rabatt, storniert UND abgelehnt, Serviceruf), gleich langer Vorzeitraum, „nie bestellt“ gegen die Karte, Schwelle mit Gegenfall, Handeln trifft das richtige Gericht, Ziel „2.800“, CSV, Überlauf/Kachelhöhe/Tapflächen bei 360–1280 px, Schrift auf Glas über dem Schleier, jede Tafel scrollbar, Rad ohne Transition. Dazu `datenbank/migration-auswertung-ziele.sql` (Schranke mit EXECUTE, §2.7) |
| **Auswertung je Gericht (alle Gerichte der Karte im Zeitraum, Filter Renner/Wenig/Nie/Ohne Rezept/Einsatz, Sortierung), Gericht-Blatt (Preis ändern, rechnerische Prüfung, „Aufgabe ans Team“), Rezept-Assistent (`RZ_VORLAGEN`, `rzVorschlaege`, `rezeptur_speichern`)** | `pruefungen/pruef-auswertung-gerichte.js` (97 Proben; `ADMIN_DATEI=` für Gegenbeweise) — Anlass 10.11. (Nutzer: „alle Gerichte sehen, wie oft bestellt, welche nicht … Zeitraum … Gerichte, Preise ändern oder Warenqualität und Rezept prüfen lassen … Rezepte vereinfacht mit umfangreichen Vorschlägen … mit Waren und Einkaufsrechnung“; Vorschläge NUR aus eigenen Daten, keine KI). Über den echten Weg (`betriebWaehlen()`, gestelltes `db` mit Zeitfenster wie PostgREST, Schreibwege mitgeschrieben). **Liste:** jedes Gericht der KARTE genau einmal (zweite Quelle, §8.1b), Zahl = eigene Rechnung über die gestellten Bestellungen (storniert/markiert/Serviceruf zählen nicht), nie bestellte mit 0, nur in Bestellungen → „nicht mehr in der Karte“, Zeitraum ändert die Zahlen, Filter mit Anzahl, Sortierung Stück/Umsatz/A–Z/Einsatz, Pillen aus `gericht_kalkulation`, CSV mit 0-Zeilen und Spalte „In der Karte“. **Blatt:** Preis „13,90“ schreibt GENAU `{preis, geaendert}` an `id`+`betrieb_id` mit `.select("id")`, 0 Zeilen → „Nur der Besitzer …“ und Preis bleibt, Unlesbares schreibt nichts; Prüfregeln je mit Gegenfall (Wareneinsatz > 35 % wie `WE_GRENZE` im Einkauf, Zutat ohne Einkaufspreis, Preissprung ≥ 10 % zur Rechnung davor mit Datum und Lieferant — Cheddar +1,7 % nicht, vegan/vegetarisch gegen tierische Zutat als GANZES Wort — „Reis“ ist kein Ei, „Hafermilch“ pflanzlich, kein Rezept, nie bestellt); Aufgabe: erster Tipp zeigt, was entsteht, zweiter ruft `teamziel_speichern` (Parameter = Signatur in `migration-zugriffsrechte.sql`), dann `teamziel_freigeben`. **Assistent:** Vorschläge in fester Reihenfolge (ähnliches Gericht mit Rezept, Artikel aus Name/Beschreibung, Grundrezept aus `RZ_VORLAGEN` — 32 Gerichtsarten mit üblichen Mengen —, oft eingekauft), keiner setzt etwas von selbst, Grundrezept bildet auf eigene Artikel ab (ganzes Wort vor Wortteil, Vollmilch vor Hafermilch, Menge nur bei gleicher Einheit), Fehlendes steht als „fehlt im Einkauf“ und wird NIE gesendet, Vorschau = Rechnung von `gericht_kosten_portion` (mit Verlust), Speichern = Signatur `rezeptur_speichern`, danach `gericht_kalkulation` neu gelesen (§8.1m), jedes `grund`/`feld` der Migration hat einen Satz. **Rechte:** ohne `kosten_view` (Manager mit Berichten, Team) keine Abfrage von `rezepturen`/`artikel`/`artikel_preise`/`lieferanten`/`gericht_kalkulation` und kein Kostenwert im Dokument; Preis und Rezept nur Besitzer, Aufgabe nur mit `ziele_edit`; fehlende Funktion → Satz mit `migration-einkauf-e3.sql`, die Liste steht. **Maße:** 360/1280 px hell und dunkel (Voraussetzung: Licht angekommen, ≥ 10 Stellen gemessen) ohne Überlauf, Tapflächen ≥ 44, Felder 16 px, Schrift ≥ 4,5:1, kein eigener Scrollbereich. 10 Gegenbeweise (Liste nur aus Bestellungen, Storno zählt, Preis schreibt ganzes Gericht, Preissprung ohne Schwelle, Aufgabe ohne Bestätigung, Vorlage setzt von selbst, Fehlendes wird übersprungen statt angehalten, Rechte-Sperre weg, Vorschau ohne Verlust, Tierwort als Wortteil), je gezielt rot — **G7 war zuerst ein Absturz der Prüfung statt einer roten Probe** (nach dem Speichern gibt es das Meldungsfeld nicht mehr, §8.1g C); die Prüfung liest seither robust. **Ehrliche Grenzen:** kopfloses Chromium; nie gegen die echte Datenbank gelaufen (das Supabase-Werkzeug war am 10.11. nicht erreichbar) — die Funktionen sind seit 25.10. live, die DB-Hälfte prüft `pruef-einkauf-e3.sql`; die Vorschau nimmt den letzten Preis DIESES Betriebs (wie der Einkauf), der Server den der Organisation; Mengen der Grundrezepte sind übliche Werte, keine Messung; im Vorführmodus keine Einkaufsdaten |
| **Warenkorb, „Passt dazu“ (bis 6 Karten, „Im Korb“ mit −/+, „Mach es komplett“, Weg zur Schwelle, Rad am Ende), Liebling-Karte mit Menge** | `pruefungen/pruef-korb-vorschlag.js` (braucht `dist/`) und `pruefungen/pruef-sofort.js` — nichts Doppeltes, nichts ohne Preis, Getränk zuerst, aber nicht nur Getränke, „+“ legt wirklich hinein, getippte Tischnummer bleibt, Englisch; **nach „+“ bleibt die Karte** („Im Korb“, −/+ je ≥ 44 px, zählt in Karte UND Korbzeile, zweimal „−“ nimmt heraus) **und die Reihe ordnet sich nicht um**; „Mach es komplett“ = dringendster Vorschlag + erstes aus der anderen Welt (Getränk ↔ Essen), Summe mit Aktionspreis, „Beides dazu“ legt beide hinein, danach kein zweites Angebot; Schwelle (frei ab / Mindestwert) als Satz mit Rest und Balken im richtigen Anteil, ohne Schwelle oder darüber kein Balken; Rad als letzte Karte öffnet Foodroulette und dreht; Kontrast jeder Schrift in „Passt dazu“ hell und dunkel (mit und ohne Kombi), 360/430 px ohne Überlauf; **Vielfalt**: höchstens eine je Gruppe (auch mit Fotos, ohne Emoji), kein Grund öfter als zweimal, derselbe Korb dieselbe Reihe, andere Körbe andere, „Im Angebot“/„Neu für Sie“ je mit Gegenfall, Satz passt zum Korb; **Details**: Korbzeile und Vorschlagskarte öffnen das Blatt der Karte (Allergene), Herausnehmen im Blatt stimmt nach dem Schließen in der Auswahl; auf der Liebling-Karte liegt kein Text unter dem Knopf (Zeilen-Rechtecke gemessen) |
| **Board oder Küche, Vollbild, Fern-Ansicht** | `pruefungen/pruef-vollbild.js` — beide Boards, drei Schirmgrößen, geteilter Block |
| Meldungen, Service Worker | `pruefungen/pruef-push.js` (`PUSH_WURZEL=` für Gegenbeweise) — sw.js wird ausgeliefert und meldet; **Antippen (10.11., gemeldet: „manchmal landet ein Tipp auf der Landingpage“)**: „melden“ schickte `url:"/"`, ohne offenes Board öffnete `openWindow("/")` die Landingpage. sw.js lässt nur `/admin(.html)` und `/kueche(.html)` derselben Herkunft zu, alles andere ("/", fremd, `javascript:`, leer) → `admin.html` relativ zum Geltungsbereich; ein offenes Board (Pfad oder `admin.omoteno.de`) wird nach vorn geholt, eine offene Landingpage nicht; die Quelle von „melden“ nennt `/admin.html` (zweite Quelle). Gegenbeweis mit der alten sw.js: 9 rot. **Ehrliche Grenze:** kein echter Webpush; die geänderte Edge Function „melden“ ist seit 11.11. ausgerollt (`swift-processor` v8, Quelle nachgelesen) — sw.js fängt eine alte Nachricht trotzdem ab |
| **Rechte, Regeln, Funktionen in der Datenbank** | `datenbank/pruef-rechte.sql` — im SQL-Editor, dreht sich selbst zurück; TEIL 8 **Besitzer/Team** (läuft VOR Teil 7, sonst sieht das Probe-Team ohne PIN nichts): Team ändert Hub-Text/Preis nicht, Pause/Pausentext/Ausverkauft schon (§2.7), legt kein Gericht/keine Aktion/keinen Gutschein/kein Bild/keinen Profi-Foto-Auftrag an, löscht nichts — jeweils erst nachdem die Voraussetzung „Team SIEHT die Zeile“ gemessen ist; Inhaber darf alles, fremder Betrieb 0 Zeilen; TEIL 9 **Gutscheine/Codes**: Team mit Recht über Grenze/Tageslimit/falsche PIN abgewiesen, Code vom Server mit Name aus `auth.uid()`, direkt in die Tabelle abgewiesen, anon rät gebremst ohne Ausnahme, und ob der alte Weg ohne PIN noch offen ist |
| **Bestellwege des Gastes, Bremsen, Quarantäne (`pruefen`)** | `pruefungen/pruef-schutz.js` — Hub zeigt bei Bremse einen lesbaren Satz statt JSON, Küche holt `pruefen` und zeigt Markiertes NICHT als Bon (Kopfzeile „wartet auf Freigabe“), Board gibt über genau diese Spalten frei oder verwirft, Auswertung zählt Markiertes nicht. Die DB-Hälfte: `datenbank/pruef-missbrauch.sql` — zurückgedreht, gestellte Herkunft über `cf-connecting-ip` mit gefälschtem `x-forwarded-for` (§2.3e): Preis aus der Karte statt vom Gast, erfundenes Gericht markiert, Gerät/Netz/Tisch markiert vor abgewiesen, Anfragen/Ereignisse/Reservierungen/Gastzeilen/Adressen je Netz gebremst, und keine IP-Adresse im Zähler |
| **„Service rufen“ als Bedienpult (EIN Tipp je Taste sendet, `serviceSenden`, `svcZustand`), Service Center (`#svcZentrale`, `serviceZentraleZeichnen` — hängt an `vorgangStreifenZeichnen`), ehrliche Stände `V_STUFEN_SERVICE`** | `pruefungen/pruef-service-pult.js` (braucht `dist/`; 144 Proben; `HUB_DIST=` für Gegenbeweise) — Anlass 18.11. (Auftrag „Service-Kommandozentrale“; Entscheidung des Inhabers: ein Tipp sendet, „Bescheid geben“ entfällt). Kein zweiter Speicher, kein zweiter Takt: gesendet über `anServer("service")`, gemerkt in den Vorgängen (neu: `ruf`; alte Vorgänge über den Text zugeordnet), nachgefragt vom EINEN Wecker. Zwei Häuser: Tasten = `rufeSichtbar()`, „rest“ nur mit Schalter; ohne Tisch nichts hinaus und das Feld fokussiert; ein Tipp = genau ein Ruf (Text, Tisch, Quelle), Doppeltipp bei langsamem Server = einer, dieselbe Art danach gesperrt, dieselben Elemente (§4.3); 500 → Satz, kein „Übermittelt“, Taste nach 6 s wieder bereit; Bremse → Satz mit den Minuten des Servers; Stand nur, was das Board meldet: neu „Übermittelt“, arbeit „Vom Team angenommen · ca. n Min“ (Zusage bzw. Restzeit), fertig „Erledigt“ — „unterwegs“/„bei Ihnen“ stehen nirgends mehr (auch nicht im Streifen); Streifen auf der Serviceseite aus, auf der Startseite an; Neuladen behält die Zeilen; 10 Min ohne Annahme → „Nochmal rufen“ (§7); Bewegung nur transform/translate/opacity, reduziert still; Tasten ≥ 64 px, Abstand ≥ 10, kein Überlauf bei 320/390/430 px und in den Layouts kacheln/gross, jede Schrift ≥ 4,5:1 in hell/dunkel/ganz weiß/ganz schwarz (Voraussetzung: Licht-Wahl liegt an); Englisch, Arabisch RTL. **Zweite Runde (18.11., „echte Hardware-Tasten“):** Gehäuse-Mulde, Seitenwand `.svc-wand`, Kappe geht gedrückt 4 px bis auf die Wand (Anschlag, gemessen mit echtem Zeiger, Wand bleibt stehen, Schatten flacher, Lichtkante an) und federt an ihre Stelle zurück; Zündung beim Tipp (`svcRahmen` + `svcImpuls`, einmalig, danach weg), Energie-Ring beim Ankommen (`svcFunke`); „Übermittelt“ und „Vom Team angenommen“ unterscheiden sich in Rahmen, Lichtkante und Wort; Center: Offenes oben, Erledigtes in eigener Liste darunter, ein Wechsel des Stands leuchtet an der Zeile kurz auf; KEIN Erfolgssatz mehr (Taste und Center sagen es — keine Dopplung); Name auf der Kappe ≥ 4,5:1 am schlechtesten Bildpunkt (die Kappe trägt einen Verlauf). **Fund beim Messen:** das Lauflicht von „sendet“ überschrieb die Zündung (gleiche Spezifität, spätere Regel gewinnt) — die Zündung trägt jetzt `[data-zustand]`; die Uhrzeit im Center kam auf der Kachel im Hellen auf 4,15:1 — jetzt `--tinte`. Gegenbeweise `pruefungen/gegen/service-pult.py` P1–P16, je gezielt rot — **P5 blieb zuerst grün**: der Streifen wählt auf der Serviceseite ohnehin keinen Service-Vorgang (zwei Gürtel), belegt erst mit beiden zusammen entfernt. `pruef-anfragen`/`pruef-rest-mitnehmen` gehen jetzt den Ein-Tipp-Weg. **Feinschliff (21.11., iPhone-Foto; jetzt 164 Proben):** Gehäuse leichter (Mulden je Taste nur wenig dunkler als das Gehäuse, Abstand 10 px, hellere Oberkante), die drei Schmuckpunkte entfernt (sie zeigten nichts Lesbares; den Live-Stand trägt das Service Center), das Service Center im selben Gehäuse mit hellem Schirm (`.svc-zschirm`), Kopfzeile hell auf dem Gehäuse. Ein sehr kurzer Tipp drückt sichtbar (`SVC_DRUCK_MIN` 130 ms — das Senden hängt am click und wartet NICHT darauf), die LED wird unter dem Finger sofort größer und heller. LEDs: Bereitschaft atmet langsam (3,4 s) und versetzt, „Übermittelt“ leuchtet einmal auf und steht dann still (vorher Dauerpuls), „Angenommen“ grün mit festem Ring, Fehler warnt dreimal und steht dann rot; im Center dasselbe, ein Wechsel lässt Punkt und Wort einmal aufleuchten. **Funde der Probe:** der Hof der LED blieb unter dem Finger dunkel — die laufende Animation schlug die Angabe, nur Anhalten reichte nicht (`animation:none`); der Kontrast-Leser der Prüfung kannte `color(srgb …)` nicht und maß die Kopfzeile gegen den hellen Seitengrund (1,13:1, Messfehler). Gegenbeweise P17–P23, je gezielt rot — **P19 (Gleichtakt) blieb zuerst grün**: Die Probe maß nach Tasten, die schon gedrückt worden waren, und jeder Druck startet das Atmen neu; danach maß sie `currentTime`, das eine negative Verzögerung nicht kennt (Phase steht in `getComputedTiming().progress`). Jetzt auf frischer Seite über die Phase. **Ehrliche Grenze:** kein WebKit in dieser Umgebung — mobiles Safari ist nicht gemessen; Finger nur über Chromium. **Ehrliche Grenzen:** „Vom Team angenommen“ heißt zugesagt, nicht unterwegs; die Zeit ist die des Geräts beim Absenden; ein gescheiterter Ruf gilt nur für die Sitzung; kein Ton, keine Vibration; kopfloses Chromium, kein iPhone |
| **Servicerufe/Anfragen des Gastes (höchstens 4 in 10 Minuten), gebündelte Rufe im Board** | `pruefungen/pruef-anfragen.js` (braucht `dist/`) — Naht: Grenze 4 und Fenster 10 min in Hub und `migration-anfragen-bremse.sql` gleich, HINT `bremse:<Min>` hier gesetzt und dort gelesen, Serviceruf schickt `p_geraet` (vorher nie) und nur Parameter von `bestellung_aufgeben`, gezählt aus Zeilen statt Zähler (§2.3g); Hub mit gestelltem Server: Ruf 1–4 hinaus, Ruf 5 nicht (auch nach Neuladen), Server-Abweisung → Satz mit SEINEN Minuten, anderer Fehler → alter Satz, Englisch; Board: Rufe eines Tisches gleichen Standes = eine Karte „n Rufe“, Gründe gezählt, Zusage/Fertig schreiben ALLE (eine `.in`-Anfrage), Einzelruf weiter `.eq(id)`, Ausfuhr zählt jede Zeile. DB-Hälfte: zurückgedrehte Probe im Kopf der Migration |
| **Karte als Foto-Kacheln (Panel mit Zählern, Häkchen, ⋯-Menü, „Neues Gericht in …“, Filter, Verschieben, Foto ansehen), Umschalter Kacheln/Liste** | `pruefungen/pruef-karte-raster.js` — eine Kachel je Gericht, ein Abschnitt `.kat[data-kat]` je Kategorie (Kopf EINE Stelle `katKopfHtml()`: Liste und Kacheln zeichnen ihn gleich, Liste Zeichen für Zeichen wie vorher), gestrichelte Kachel zuerst und mit ihrer Kategorie, Panel nur ≥ 900 px (dort wirkt die Panel-Wahl, darunter wird sie ignoriert), **„＋ Neue Kategorie“ am Ende immer sichtbar** (Fund beim Bau: der Knopf stand nur im Panel, unter 900 px unsichtbar — `pruef-kategorien` hat es gefunden, nicht ich); Foto nur https ohne Sonderzeichen (Anführungszeichen öffnet kein Attribut), kleine Fassung `-q320` wo die große `-q1080` ist, Name nur Text, „Foto ansehen“ zeigt die große Fassung; Häkchen = `role=checkbox` (kein `<input>`: `label{display:block;margin-bottom:14px}`) und baut das Raster NICHT neu (dasselbe Element, §4.2), Leiste klebt und liegt obenauf (§3.9), „Alle sichtbaren“ meint die sichtbaren; ⋯-Menü ganz im Bild (Fund: 170 px ragten links 2 px hinaus), obenauf, ein Menü zugleich, Escape/daneben/zweiter Tipp; **Verschieben schreibt je Gericht GENAU `kategorie, kat_sort, kat_emoji, reihenfolge` (+ `geaendert`, bei anderer Karte `karte, karten`) mit `.select("id")` — 0 Zeilen = „kein Recht“ (§2.3b), halb gelungen übernimmt nur das Gelungene**; neue Kategorie bereinigt/≤ 40/übersetzt, „liegt schon dort“ schreibt nichts; **Team: Kachel ist kein `data-bearbeiten`-Knopf** (Fund: `pruef-rollen`), keine Häkchen/Leiste/gestrichelte Kachel, Menü nur „Foto ansehen“; 360/390/1280 px kein Überlauf, Tapflächen ≥ 44 px, gleich hohe Reihen, ≥ 4,5:1 hell und dunkel, bei 1280 px nutzt die Kachelliste > 1000 px. **Vorgabe sind die Kacheln**; gemerkt in `localStorage` (`omoteno-karte-ansicht`, „liste“). Altprüfungen: `pruef-speisekarte-klapp` ist auf die Liste festgelegt (sie prüft aufklappbare ZEILEN); `pruef-karten`, `pruef-rabatt-gericht`, `pruef-rollen` lesen beide Ansichten. **Ehrliche Grenzen:** kein echtes Gerät, keine echten Fotos geladen (die Prüfung bricht Fremdanfragen ab, sie liest die `src`), das Panel hat bei sehr vielen Kategorien keinen eigenen Scrollbereich (§3.8) und rollt mit der Seite |
| **Schalter „Verfügbar“ je Gericht in der Karte (Liste und Kacheln), Schalter „Karte aktiv“ je Karte (`betriebe.karten[].aktiv`)** | `pruefungen/pruef-karte-schalter.js` (braucht `dist/`) — Board: jedes Gericht trägt in BEIDEN Ansichten seinen Schalter (Stand = `verfuegbar`, Antippfläche ≥ 44 px); ein echter Tipp schreibt GENAU `{verfuegbar}` an dieses Gericht und diesen Betrieb (Filter `id` + `betrieb_id`), Netz weg → Schalter springt zurück; „Karte aktiv“ schreibt das ganze Verzeichnis mit `aktiv:false` NUR an der gewählten Karte, Einschalten nimmt den Schlüssel weg (kein `aktiv:true` in der Datenbank), die letzte eingeschaltete Karte bleibt an (Satz), Chip zeigt „aus“; Team: kein Karten-Schalter, Gericht-Schalter bleiben; Hub: `aktiv:false` (strikt) nimmt Kachel, Adresse (Router fällt auf die Startseite) und `alleKarten()` weg — „false“ als Text, 0, null, true, fehlend lassen die Karte stehen. 10 Gegenbeweise im Worktree (S9 blieb grün, weil `karteSauber` und der Schreibweg dasselbe sagen — erst BEIDE entfernt: rot, §8.1g F). **Fund beim Regressionslauf:** die neue Zeile „Karte aktiv“ (72 px) schob die Kacheln um 82 px nach unten, `pruef-karte-raster` wurde an zwei Stellen rot (feste Rollstände, Menü unter dem Schirmrand) — eine Probe, die am Layout davor hängt; jetzt relativ. **Ehrliche Grenze:** nur kopfloses Chromium; ob ein Gast eine ausgeschaltete Karte noch über einen alten Link öffnet, deckt der Router ab (gemessen), nicht der Gerätespeicher |
| **Geführte Tour im Gast-Hub („Anleitung“): geteilte Blöcke `WORTRAD` und `TOUR`, Hub-Definition `tourDef()`, schwebender Knopf beim ersten Besuch, Sätze in elf Sprachen** | `pruefungen/pruef-tour.js` (braucht `dist/`; Werkzeug `start-hub.js` mit `initSkript`; 1168 Proben) — **seit 13.11. mit Wörter-Rad** (Wunsch: drei Wörter übereinander, oben das größte, nach unten kleiner und blasser, hoch/runter wischen): beide Blöcke in beiden Dateien Zeichen für Zeichen gleich, keine Bereichs-Chips, Licht höchstens 8 px Rand (`RAND`); je Schritt jedes Hauses: oben im Rad steht dieser Schritt (Wörter = alle Schritte), Ortszeile „Bereich · Schritt n/N“, Licht eng und **kein fremdes Bedienelement im Licht** (§3.18), Karte nie auf dem Licht (passt sie nirgends, rückt das Ziel nur so weit hoch, wie die Karte braucht); Rad: drei Wörter, kleiner und blasser, das davor unsichtbar, folgt mitten im Fingerzug; Bedienung: Tipp auf das zweite Wort, Weiter/Zurück, Pfeile hoch/runter/links/rechts, Maus- und Finger-Wisch hoch/runter (auf dem Rad und im Raum) = genau ein Schritt, kurzer und waagerechter Zug nichts, vier schnelle Wischer = fünfter Schritt; arabisch Pfeile gespiegelt; Farben: gewähltes Wort, Satz, Ortszeile, Knöpfe ≥ 4,5:1, Karte undurchsichtig. Gegenbeweise `pruefungen/gegen/tour-rad.py` (T1–T8, je gezielt rot; T2 erst rot, seit Ziele mit mehreren Bedienelementen namentlich sein müssen — vorher nahm die Regel das Innere des Ziels aus und sah den Behälter nicht). Vorher — **Block** in `hub.vorlage.html` und `admin.html` Zeichen für Zeichen gleich, Stil und Keyframes IM Block, genau sechs Farbrollen (am Element `#tourWurzel`, nicht in `:root`, §3.2), keine feste Schriftfarbe; **Knopf** in allen fünf Häusern: nur Start und Speisekarte, ganz im Bild, ≥ 44 px, ≥ 4,5:1, **über jeder festen Leiste unten** (Endlage der einfahrenden Auswahl-Leiste, §3.16; Voraussetzung: eine Leiste steht), nichts im Gerät vor dem ersten Tipp (§ 25 TDDDG), nach ✕ genau ein Eintrag `omoteno-tour-<Haus>`, nach Neuladen ohne Knopf; Vorführhaus merkt nichts (✕ gilt nur für diesen Aufruf); nicht über Begrüßungsschirm und Blatt; im Telefon der Landingpage nie; **jeder Schritt jedes Hauses** (390 px): Loch umschließt das Ziel (4 px Abstand zum Bildrand), Karte ganz im Bild und nie auf dem Loch, Bereichsleiste nie auf dem Ziel (Sprachknopf oben → die Leiste wandert nach unten), Hand im Loch, Schritte ohne Ziel namentlich; **Bedienung** mit echten Zeigern: Chip, Weiter/Zurück, Pfeile, Escape, Wischen links/rechts mit Maus UND CDP-Finger, kurzer und senkrechter Zug tun nichts, vier schnelle Wischer enden im richtigen Bereich (§8.1v), arabisch gespiegelt, Ende stellt die Adresse wieder her, Knopf „Anleitung“ auf der Haus-Seite; **Texte**: jeder Satz ein Schlüssel in `TEXTE` mit allen elf Sprachen, keiner bleibt deutsch (außer namentlich: „Start“ pl/nl, „Bestellen“ nl, „Foodroulette“), Sätze mit Knopfnamen nennen den Knopf wie die Sprache ihn nennt; je Sprache die vier längsten Karten bei 360 px im Bild; Farben jede Schrift ≥ 4,5:1 in fünf Häusern × hell/dunkel; Bewegung nur transform/opacity, reduziert läuft nichts endlos. **Fund beim Bau:** `Z.laufNr` auf `null` (Escape in der Wartezeit, §8.1ae), Knopf lag auf der einfahrenden Leiste (§3.16). **Ehrliche Grenzen:** kopfloses Chromium, kein Gerät; die Hand ist eine Zeichnung; Wischen nur mit Maus und CDP-Finger |
| **Tour und Wiki „Anleitung“ im Board (Einstellungen → Anleitung, Eintrag unter „Mehr“), `AN_WIKI`, `boardTourDef()`** | `pruefungen/pruef-tour-board.js` (895 Proben) — **seit 13.11.**: jeder Schritt (32, 390 und 1280 px) mit Rad-Wort, Ortszeile, Ziel im Bild, Licht ≤ 8 px Rand, ≤ 60 % der Höhe (namentlich ausgenommen nur „Der Saalplan“), kein fremdes Bedienelement im Licht; Finger hoch/runter, Tipp aufs zweite Wort, Pfeil runter. Sonst — **Wiki gegen das Board** (zweite Quelle = Quelltext von `admin.html`/`kueche.html`/`einkauf.html` ohne die Wiki-Daten): jede Beschriftung, auf die sich ein Text beruft (`labels`, mindestens 120), steht im Board; jede Gruppe und jeder Reiter, auf den ein Eintrag zeigt, gibt es; **jede Gruppe der Einstellungen und des Gast-Hubs hat einen erklärenden Abschnitt** (Ausnahmen namentlich); jeder Reiter der Leiste hat einen Bereich der Tour; **Bedienung** mit echten Tipps (390 und 1280 px): Kachel → Gruppe, alle Abschnitte, Zeilen ≥ 44 px, Aufklappen, Suche („pausieren“ findet den Bestellstopp, ohne Treffer ein Satz), Kapitel-Chips, Aufgeklapptes bleibt nach Kapitelwechsel offen, „Dorthin springen“ öffnet GENAU die genannte Gruppe bzw. den Reiter, „Im Board zeigen“ startet die Tour im richtigen Bereich und das Ende führt zurück ins Wiki; **jeder Schritt** (31 Schritte, zwei Breiten): Loch, Karte, Leiste, Hand wie im Hub, dazu eine Liste von Schritten, bei denen ein Ziel da sein MUSS (sonst maße die Prüfung mit demselben falschen Selektor, §8.1g C); Eintrag „Anleitung“ unter „Mehr“ (≥ 44 px), Finger-Wischen, schnelle Wischer, Escape führt auf den Reiter zurück, auf dem die Tour begann; Farben hell/dunkel, Bewegung, reduziert. Das Board ist deutsch (kein Wörterbuch). Doku: `dokumente/anleitung-tour.md`. **Ehrliche Grenzen:** Vorführmodus mit gestellten Daten, nicht gegen die Live-Datenbank; die Texte stammen aus den Hinweistexten des Boards — was dort nicht steht, steht auch hier nicht |
| **Statusschreiben in Board und Küche (storniert/abgelehnt bleibt stehen), Altersband im Saal** | `pruefungen/pruef-endstand.js` — die gestellten Gegenstellen werten den Filter WIE PostgREST aus (nicht passende Zeile wird nicht geschrieben und fehlt in der Antwort), sonst bliebe jeder Gegenbeweis grün; Küche: PATCH mit `status` trägt `status=not.in.(storniert,abgelehnt)` und fordert die Zeilen an, inzwischen stornierte Zeile bleibt, Toast OHNE „Erneut“, Neuabfrage; **Filter = `or(status.is.null, status.not.in.(storniert,abgelehnt))`: `status` ist nullbar, `NULL NOT IN (…)` ist „unbekannt“ und schlösse eine Zeile ohne Status aus — die Gegenstelle wertet das wie SQL aus (Gegenbeweis: einfaches `not.in` → rot)**; **PATCH OHNE `status` (stornierten Bon abhaken) trägt keinen Filter** und der Bon zählt nicht mehr als offen; Antwort ohne Liste (204) = gelungen (fail-open, §7); Board: `statusSetzen`, `bestaetigen`, `pruefEntscheiden` über EINE Stelle `bestellungSchreiben()`, Anzeige zurück, Hinweis, Stand wird geholt, Wege ohne `status` ohne Filter, mehrere Zeilen: nur die verlorene; Altersband: erst ab 60 s, nach frischem Stand weg, im Vorführmodus nie, der Plan wird nicht neu gebaut, Kontrast ≥ 4,5:1, 360/1280 px hell/dunkel. 13 Gegenbeweise im Worktree (jede rot, Sabotage per Zählung belegt). **Ehrliche Grenze:** nie gegen die echte Datenbank gelaufen; die Spaltenrechte auf `bestellungen` (34 Spalten schreibbar) sind damit NICHT geschlossen, siehe `dokumente/saal-kueche-integration.md` |
| **Besitzer/Team im Board, „Nur der Besitzer kann das ändern“** | `pruefungen/pruef-rollen.js` — über den ECHTEN Weg (gestelltes `db` antwortet auf `betrieb_mitglieder` mit `rolle`, dann `betriebWaehlen()`); zweite Quelle: JEDE Einstellungsgruppe steht in genau einer Liste (Besitzer/Team), eine neue Gruppe ohne Entscheidung wird rot; Team: Satz in jeder Besitzer-Gruppe, kein Bedienelement erreichbar, echter Tipp auf „Lieferung an“ ändert nichts (Zustand vorher lesbar, §8.1g), Karte ohne Bearbeiten/Verschieben/Anlegen, Kategorienkopf öffnet nichts und sagt warum, „Verfügbar“ schreibt NUR `verfuegbar`, Server-Abweisung als Satz; Küche wie Team, fehlende Rolle wie Inhaber (§7); Wechsel Team-Betrieb → eigener Betrieb hebt jede Sperre auf. Die Durchsetzung selbst: `datenbank/pruef-rechte.sql` TEIL 8 |
| **Manager-Rolle und Rechte je Person (`hat_recht`, `betrieb_mitglieder.rechte`), Reiter „Zahlen“ = Unternehmen · Team & Ziele, Gruppe „Zugriffsrechte“, Einkauf gesperrt ohne Recht, Finanzexport, Teamziele** | DB: `pruefungen/pruef-zugriffsrechte-lokal.sh` (lokales Postgres 16; Modell wie live gelesen + die ECHTEN Funktionen, Tabellen und Lese-Regeln der Einkaufsseite wörtlich aus den Migrationen; Bestand mit Konten aller Rollen, vier Betrieben, einer Kette, einem PIN-Haus, Master; Zeilen exakt aus `datenbank/pruef-zugriffsrechte-erwartet.txt`, 160 Nachher- und 5 Vorher-Zeilen; dazu **Leistung**: 200 001 Lagerzeilen unter 3 s für Manager und Lager-Mitglied, §2.3h): **VOR Teil B liest Team Belege, Rezepturen, Kalkulation (der Anlassfall, gemessen)**, NACH B nichts mehr — über jede der neun Tabellen, die Belegfotos im Speicher und beide Kalkulations-Funktionen; Manager ohne Freigabe sieht keine Finanzzahl, mit `kosten_view` nur den EIGENEN Betrieb (Fremder, Kette, PIN-Haus ohne Sitzung: nichts), `finanz_export` wirkt nur zusammen mit `kosten_view`, **Widerruf gilt für dieselbe angemeldete Sitzung sofort**, Rechte-Spalte von Team/Küche mit allen Rechten vergiftet → trotzdem nichts, Rollenwechsel setzt die Rechte zurück, `team_rechte_setzen` (kein_inhaber/selbst/kein_manager/kein_mitglied/recht_unbekannt/wert, Verlauf mit Namen, Fremde und Manager lesen Liste und Verlauf nicht), Teamziele (Entwurf unsichtbar, Haken nur freigegeben, Fremder kein_zugang, fremde Aufgaben-id, Grenzen 20/12/80/300, Erfolg weg beim Wiederöffnen), anon überall abgewiesen. **Wächter von Teil B** (je eine Kopie der Datenbank): unbekannte Lese-Regel, fehlende bekannte Regel, abweichende Zugriffsstelle in einer Funktion → B bricht laut ab und ändert nichts; A und B ein zweites Mal → dieselbe Ausgabe. Gegenbeweise im Worktree (Sabotagen auf A und B, jede rot, Anker per Zählung; **A01 bleibt grün — die Rollenprüfung in `hat_recht` doppelt `rechte_wirksam`, belegt: beide zusammen entfernt → 42 Meldungen**). Board: `pruefungen/pruef-zugriffsrechte.js` (82 Proben) — Nähte: Katalog im Board = `rechte_katalog()`, jeder Parameter = Signatur, jeder `grund` ein Satz, Rollenliste der Edge Function = Schranke; Besitzer wie vorher; **Manager mit nur Tageszahlen: zwei Kacheln, die Abfrage beginnt heute 0 Uhr, die Umsatzziele werden nicht gelesen, die Behälter sind LEER und kein Betrag von gestern steht irgendwo im Dokument**; Team/Küche: öffnet auf „Team & Ziele“, Schloss am Reiter, keine Auswertungs-Abfrage; Rückfall ohne Antwort des Servers = weniger, nie mehr; Rechte, die während des Betriebs wechseln; Teamziele (Haken ruft genau diese Aufgabe, Editor, Freigeben/Zurückziehen/Archivieren, Abweisung als Satz); Zugriffsrechte (jede Zeile sagt „von der Datenbank erzwungen“ oder „steuert nur die Anzeige“, Export geht mit `kosten_view` zurück, Anzeigename als Text). Einkauf: `pruef-einkauf.js` Abschnitt 10b (Team/Küche/Manager ohne Recht: nur der Satz, kein einziger Zugriff, kein Wert im Dokument; Export-Nutzlast, CSV mit Formelschutz, Standortwechsel räumt auf). **Ehrliche Grenzen:** `kennzahlen_tag`/`berichte_*` steuern NUR die Anzeige (die Bestellungen bleiben für Mitglieder lesbar, Küche und Board brauchen die Bons — das sagt die Oberfläche); `darf_lager`-Mitglieder behalten Lagerwerte; Teil A und B sind seit 25.10. live (Probe live zurückgedreht mit echten Konten: Team 0 Belege, Manager ohne Recht 0, mit `kosten_view` 1, Widerruf gilt in derselben Sitzung sofort 0, Inhaber nur der eigene Betrieb, anon abgewiesen; Katalog nachgelesen: alle neun Lese-Regeln und die Belegfoto-Regel tragen `betriebe_mit_recht`, beide Kalkulations-Funktionen `hat_recht`). Live gab es dabei nur 3 Mitglieder, alle Inhaber — kein bestehendes Konto hat etwas verloren; spätere Team-Konten sehen Zahlen und Einkauf erst, wenn der Besitzer sie zu Managern macht. Nicht gemessen: Belegfoto im Speicher mit echter Datei, der `darf_lager`-Pfad mit Daten, `finanz_export_belege` mit Belegen. Siehe `dokumente/zugriffsrechte.md` |
| **„Dein Team“ im Konto (einladen, Rolle, Gutschein-Recht, entfernen), Edge Function team-zugang** | `pruefungen/pruef-team.js` — zwei zweite Quellen: jeder Grund, den `team-zugang` mit `fehler("…")` zurückgeben kann, hat auf der Seite einen Satz (Ausnahmen namentlich), GRENZEN der Funktion = CHECK `betrieb_mitglieder_grenzen`; Nutzlast je Aktion (Betrieb, Person, Rolle), ohne Mailversand erscheint der Link einmal, Grenze/letzter Inhaber als Satz, eigene Zeile ohne Rolle/Entfernen, Entfernen erst beim zweiten Tipp; Grenzfelder nehmen „7,5“ (Text, kein `type=number`) und schicken leer/unlesbar NIE (sonst stille 0 €) — dieselbe Abwehr in `zahl()` der Funktion, aus ihrem Quelltext geprüft; Team sieht nur einen Satz; 16 px, 44 px, 360 px. Die Datenbankhälfte: zurückgedrehte Probe in `migration-team.sql` |
| **„Wer hat was geändert“ (Protokoll), neue Spalte an betriebe/gerichte/aktionen/gutscheine/rabattcodes** | `pruefungen/pruef-protokoll.js` — zweite Quellen: `datenbank/stand-spalten-protokoll.json` (live gelesene Spalten) — jede hat im Board ein Wort (AE_FELD) oder steht in `v_ruhig` der Migration, sonst stünde „änderte ziel_gericht_name“ im Verlauf; `team-zugang` trägt Einladen/Ändern/Entfernen ein, mit dem GEPRÜFTEN Aufrufer als Person; Board: Sätze statt Spaltennamen (Preis mit €, ausverkauft, Bestellpause, Einladung, Löschen), Name und Ziel als Text (Gegenbeweis: `innerHTML` → `onerror` lief), Abfrage nur dieser Betrieb, neueste zuerst, Gleichstand nach `id` (§2.6), Seiten zu 50, fehlende Tabelle als Satz. Die Trigger selbst: zurückgedrehte Probe in `migration-protokoll.sql` (NUR Mitläufer → keine Zeile, abgewiesene Änderung → keine Zeile, ohne Anmeldung → keine Zeile) |
| **Zweiter Faktor (PIN), PIN-Schirm in Board/Küche/Master** | `pruefungen/pruef-pin.js` — geteilter Block in drei Dateien Zeichen für Zeichen gleich, Felder und Gründe gegen `migration-pin.sql` gehalten, Schirm nach Passwort UND bei gemerkter Sitzung, vor der PIN wird nichts geladen, Master prüft die Rolle erst danach, gesperrt/keine PIN ohne Eingabefeld, Server stumm → kein Schirm; Kontrast, 16 px, Tapflächen, 360 px. Die Erzwingung selbst: `datenbank/pruef-rechte.sql` TEIL 7 (ohne PIN 0 Zeilen, andere Anmeldung 0 Zeilen, §2.7 andere Spalte) |
| Konto, Anfrageformular, **kein Weg zur Registrierung** | `pruefungen/pruef-konto-start.js` — ohne Netz, 16px, tote Links; seit 10.11. („mach das Registrieren komplett raus, ich gebe die Zugangsdaten über Supabase Auth frei“): kein Google-Knopf, kein „Neu hier“, keine Felder für einen Betrieb, kein Satz, der zum Registrieren einlädt (am SICHTBAREN Text — `textContent` las Skript und Kommentare mit), „Noch keinen Zugang?“ führt zu start.html, Anmelden ruft `signInWithPassword` und nie `signUp`/`betrieb_anlegen`, Zugang ohne Betrieb = ein Satz ohne Formular, alter `?anfrage=`-Link belegt nichts vor, Anfrageformular ohne „Konto anlegen und weitermachen“, jedes „Zwei Wochen testen“ der Landingpage führt zu /start.html. Gegenbeweis: neue Prüfung gegen den alten Stand im Worktree → 10 rot. Zugang anlegen: `datenbank/vorlage-kunde-anlegen.sql` (Prüfung `pruefungen/pruef-kunde-anlegen-lokal.sh`, lokales Postgres 16: fehlender Zugang/ungültiger Slug brechen ab, zweiter Lauf legt nichts doppelt an, ein vertippter Slug eines FREMDEN Betriebs bricht ab statt Zugriff zu geben; 3 Gegenbeweise rot). **Ehrliche Grenze:** die eigentliche Sperre ist „Allow new users to sign up = aus“ in Supabase — steht nicht im Verzeichnis, nicht geprüft |
| **Alessia, der Telefonweg (Edge `alessia-bestellung`, `bestellung_telefon`, `alessia_wissen`, Erzeuger je Betrieb)** | `pruefungen/pruef-alessia.js` — führt die ECHTE `index.ts` aus (typescript, gestelltes Deno/fetch, gestellte Vapi-Nachricht): ohne/falsches Geheimnis kein einziger Datenbankaufruf, das Ziel kommt NUR aus der Anrufinfo (ein „gerufene_nummer/betrieb“ vom Sprachmodell wirkungslos, Gegenfall ohne Nummer → keine Bestellung), karte_lesen/bestellen → richtige Funktion, mehrere Aufrufe → je toolCallId, kein Preis vom Telefon, Absagen als Satz; Naht: gesendete Felder = Parameter in `migration-telefonbestellung.sql`, `alessia_wissen` gibt nur öffentliche Felder; je Betrieb aus `erzeuger/erzeuge-alessia.js`: alle Schutzregeln, nur der eigene Name, Begrüßung beginnt mit dem KI-Hinweis samt „wird mitgeschrieben“ (auch mit `--gruss`), Tonaufnahme aus, Regel „auf Nachfrage KI“, Werkzeuge/Argumente = was `index.ts` liest, nur Platzhalter fürs Geheimnis, `dist-alessia/` nie ausgeliefert. Die DB-Hälfte (Trennung der Häuser, Preis, Doppelanruf, Bremse, Wache „nur Master“ mit testweise geöffnetem Recht) steht als zurückgedrehte Probe in der Migration |
| **Einkauf & Kosten (`seiten/einkauf.html`, Belege, Artikel, Lieferanten, Bestand, Kalkulation/Rezepturen)** | `pruefungen/pruef-einkauf.js` — zweite Quelle `migration-einkauf.sql`: jeder `grund` der Beleg-Funktionen hat einen Satz, gesendete Parameter = Signatur, jeder Schlüssel in `p_daten` und in einer Position wird in der SQL gelesen (namentliche Ausnahme `gebinde_text`); PIN vor jeder Abfrage, Sperre über `admin_anmelden`; echter Weg 12 × „0,75 l“ für 54 € → 9 l, 6,00 €/l, `gebinde_basis` 750; „7,5“ → 7,5, leer → null, Unlesbares und Gewicht↔Volumen schicken nichts; gelernte Zuordnung füllt nur leere Felder, sichtbar markiert; Server-Gründe als Satz; Freigegebenes ohne Eingabefeld, Storno erst beim zweiten Tipp; Artikel-Ändern schreibt nie `basiseinheit`; Team nur ansehen; 360/1280 px ohne Überlauf, ≥ 44 px, ≥ 4,5:1. E2: „Rechnung einlesen“ lädt ein Foto als echtes JPEG (erste Bytes FF D8) bzw. PDF unverändert nach `belege/<betrieb>/<uuid>`, Pfad passt auf die Regel aus `beleg-lesen` (zweite Quelle), die Funktion bekommt nur Betrieb + Pfad, doppelt → vorhandener Beleg offen, Lesedienst weg → Satz; „Rechnung ansehen“ über signierten Kurzlink; Inventur in kg/l/Stück, leeres Feld zählt NICHT als 0, Verlust mit Grund; jeder Grund aus beiden Migrationen UND aus `beleg-lesen` hat einen Satz. E3 (Reiter „Kalkulation“): Naht gegen `migration-einkauf-e3.sql` — Signaturen von `rezeptur_speichern`/`gericht_kalkulation`/`wareneinsatz_theoretisch`, jedes `feld` hat einen Satz, jede gelesene Spalte liefert die Funktion; Wareneinsatz je Gericht, Karte und Aktion getrennt, über 35 % markiert, Filter; Editor zeigt die GÜLTIGE Fassung, Vorschau rechnet wie die SQL (Verlust auf einer Zutat MIT Preis geprüft — beim Mehl ohne Preis war der Gegenbeweis grün), Zutat ohne Preis wird gesagt statt als 0 gerechnet, Fokus bleibt beim Tippen; Nutzlast: Komma, leerer Verlust = 0, leere Zeile weg, Server-`pos` auf die Zeile der Seite zurückgerechnet; Preisänderung nennt nur Gerichte mit GÜLTIGER Rezeptur (alte Fassung zählt nicht); Team nur ansehen; ohne E3-Migration ein Satz, Rest der Seite unberührt. E4 (Ketten, Reiter „Standorte“): Naht gegen `migration-einkauf-e4.sql` — Signaturen von `zentrale_vergleich`/`rezeptur_uebertragen`, jeder Grund ein Satz, gelesene Spalten ⊆ Rückgabe von `zentrale_vergleich`/`meine_ketten`, und `lieferanten_artikel` nur mit den Spalten, die das Spaltenrecht noch erlaubt (die gestellte Datenbank merkt ein 42501 nicht — die zweite Quelle ist das `grant select (…)`); Reiter nur mit Kette und erst beim Öffnen geholt, „Letzter Monat“ endet VOR dem 1. (der Server zählt Belege bis einschließlich des Tages von `p_bis`), höchster Wareneinsatz markiert, Standortname als Text; Zentrale ohne eigenen Betrieb sieht nur „Standorte“ und liest KEINE Tabelle; „Übernehmen“ nur bei eigenem Inhaber-Recht im Zielbetrieb derselben Kette und nur mit gültiger Rezeptur. DB-Hälfte: `datenbank/pruef-einkauf.sql`, `pruef-einkauf-e2.sql`, `pruef-einkauf-e3.sql` und `pruef-einkauf-e4.sql` (zurückgedreht, echte Konten: Inhaber, Team, Fremder, Master, Zentrale; Speicherregeln mit echten Zeilen in `storage.objects`) |
| **Edge Function `beleg-lesen` (Rechnung → Entwurf mit Claude)** | `pruefungen/pruef-beleg-lesen.js` — führt die ECHTE `index.ts` aus (typescript, gestelltes Anthropic-SDK, supabase-js, Eimer): Reihenfolge Recht → Datei → Hash → Schlüssel → Kontingent → Claude → Speichern, jede Abweisung vorn kostet weder Kontingent noch Modellaufruf (doppelte Datei eingeschlossen); Endung ohne passende erste Bytes → `typ`; Anfrage: `claude-opus-5-5`, KEIN `tool_choice`/`tools` (Opus 5.5 lehnt erzwungene Werkzeuge ab), `output_config.format` json_schema mit strengem Schema (jedes Objekt `additionalProperties:false`, required = alle Felder), adaptives Denken, `fallbacks:"default"`; Foto als image/jpeg, PDF als document mit genau den Bytes; Arten im Schema = CHECK der Positionen; Zuordnung Lieferant/gelernte Bezeichnung, null bleibt null, unbekannte Art → sonstiges; `p_daten`-Schlüssel ⊆ gelesen in `migration-einkauf-e2.sql` (Ausnahmen `gebinde_text`, `gelernt` namentlich). **Ehrliche Grenze:** ob Claude echte Rechnungen richtig liest, zeigt nur ein Lauf mit Schlüssel |
| **Tabelle `anfragen` (Anfrageformular → Master), `trennungsbericht()` (Master-Reiter „Trennung der Betriebe“)** | `pruefungen/pruef-anfragen-trennung-lokal.sh` (lokales Postgres 16, 28 Proben; `ANFRAGEN=`/`TRENNUNG=` für Gegenbeweise) — NACHTRAG 16.11.: `master.html` verwies auf `supabase-anfragen.sql`/`supabase-trennung.sql`, beide lagen nie im Verzeichnis (§2.3d). `datenbank/migration-anfragen.sql` (Teil 0 Lesefragen, Teil 1 anlegen, Teil 2 Rechte verengen — Ist-Bericht S4) und `migration-trennung.sql`: anon legt nur „neu“ ohne Notiz und begrenzt groß ab (ohne SELECT-Recht), Wirt liest und ändert 0 Zeilen, Master liest und ändert nur Stand/Notiz, TRUNCATE niemandem; Bericht nur für den Master, findet fehlenden Zeilenschutz, `using (true)`, anon-Schreibrecht, Sichten ohne `security_invoker`, `security definer` ohne `search_path`. 12 Gegenbeweise, **zwei erst nach dem Schärfen**: eine Größenregel mit `pg_column_size(NULL)` wies JEDE Anfrage ohne Antworten ab (`coalesce`, Probe AN05b). **Nicht eingespielt, nicht gegen live gelaufen** (Supabase-Werkzeug am 16.11. nicht erreichbar); `migration-reservierungen-cron.sql` ist ein Entwurf. Handout: `dokumente/HANDOUT-OFFENE-FUNKTIONEN.md` |
| **Master-Board „Ketten & Standorte“ (Einkauf E4)** | `pruefungen/pruef-master-ketten.js` — Naht: Parameter und JEDER Grund von `master_organisation_zusammenlegen`/`master_zentrale_setzen` aus der Migration, jedes gelesene Feld baut `master_ketten`; Karte je Organisation (Standorte, Zentrale der Kette), Name nur als Text; Zusammenlegen erst beim zweiten Tipp (ein Wechsel der Auswahl nimmt die Bestätigung zurück), genau die Parameter, Ergebnis mit „umbenannt“; Zentrale hinzufügen (ungültige Adresse schickt nichts) und Entfernen erst beim zweiten Tipp (`p_an=false`, nichts gelöscht); Absage hält das Blatt offen; Kontrast/44 px/16 px bei 390 px; fehlende Migration und kein Recht je als Satz. „Zentrale der Kette“ heißt im Master immer ganz — „die Zentrale“ ist dort das Master-Board selbst |
| **Master-Board „Alessia am Telefon“** | `pruefungen/pruef-master-alessia.js` — Karte je Betrieb (Nummer, Assistent, Ton, Nimmt an/Aus/Keine Nummer, letzte Bestellung, 7 Tage), Name nur als Text, Einrichten mit gespeicherten Werten, Speichern schickt genau Parameter und Schlüssel von `master_alessia_setzen` (aus der SQL gelesen), vergebene Nummer als Satz, fehlende Migration als Satz |
| **Telefonbestellungen** | `pruefungen/pruef-telefonbon.js` — kommt der Bon in der Küche an |
| **Zugesagte Zeit, Countdown in Küche und Hub** | `pruefungen/pruef-zusage.js` (braucht `dist/`) — beide Seiten, und der Fall „Migration fehlt noch"; dazu die Wahl **„Bestellstand beim Gast“** (`hub_stil.restzeit`): „Nur Stand“ zeigt weder im Streifen noch im Kasten Minuten, die Stufen bleiben; strikt boolean (Zeichenkette "false" = an); der Streifen aus dem Gerätespeicher wird nach dem Laden der Wahl neu gezeichnet; Board führt `hub_stil` zusammen (emoji, schrift bleiben) |
| **Kachel-Raster im Hub: Breite, Selbst-Füllen, Farbe, Bildform, ohne Symbol** | `pruefungen/pruef-kachelraster.js` (braucht `dist/`) — Packen als Rechnung (allein → ganz, zwei → halb/halb, Reihen gehen immer auf), Standard wie vorher (drei Säulen), „nur Speisekarte“ zieht sich breit, Positivliste für raster/stil/farbe/breite/bildform (Anführungszeichen MIT Bild), Schrift ≥ 4,5:1 auf jeder Farbe inkl. Mittelgrau, „flaeche“ über rein weißem Foto ≥ 4,5:1, „rund“ ist ein Kreis statt Symbol, ohne Symbol: Strich, größere Schrift, Säule unten bündig (Säule mit Nachbarn, sonst keine Säule), 360–1280 px, zwei Häuser, Uhr fest auf 14 Uhr; **Board**: geteilter Block KACHELRASTER Zeichen für Zeichen gleich (Anordnung rechnet wie der Hub), Zeilen starten zugeklappt und kompakt, Tipp auf den Namen in der Anordnung öffnet genau diese Zeile, Griff mit Maus UND Finger (CDP-Touch, Seite rollt nicht mit), Pfeiltasten, „allein in der Reihe“ wird gesagt, Farbe/eigene Farbe/Bildform/Breite gehen in `kbRoh`, Zuschnitt folgt der Bildform, Zeile bleibt nach einer Wahl offen — geöffnet über den ECHTEN Tipp (über `kbOffen` direkt war der Gegenbeweis grün); **Umsortieren**: langer Druck auf den Namen (Maus UND Finger) tauscht innerhalb der eigenen Gruppe, bleibt an der Gruppengrenze stehen (kein Sprung in eine fremde Gruppe — jede Gruppe ihr eigenes `.kbr-gitter`), ein kurzer Tipp öffnet weiterhin nur die Einstellungen (kein Doppel-Klick nach echtem Zug), Pfeil-Knöpfe als Zweitweg tauschen mit dem Nachbarn und sind an den Gruppengrenzen deaktiviert, `prefers-reduced-motion` überspringt das Nachrücken, Endposition stimmt trotzdem; **Zuschnitt** (Kachel UND Banner) mit zwei echten Fingern (CDP, zwei Kontaktpunkte): hineinzoomen bis 3×, Regler läuft mit, der Bildpunkt unter den Fingern bleibt dort — ABSEITS der Mitte gemessen (in der Mitte bliebe er auch bei naivem Zoom liegen), ein Finger schiebt, Zusammenkneifen lässt keinen Rand, Mausrad zoomt |
| **Rubriken der Startseite (ganze aufklappbare Bereiche verschieben, umbenennen, neu anlegen; `hub_kacheln[].gruppe`)** | `pruefungen/pruef-rubriken.js` (braucht `dist/`) — ohne eigene Wahl schickt `kbRoh()` KEIN Feld `gruppe` und die Reihenfolge bleibt die Vorgabe (alte Häuser ändern sich nicht); echter Tipp auf ▲/▼ im Rubrikkopf der Anordnung verschiebt die GANZE Rubrik an der nächsten SICHTBAREN vorbei, keine Rubrik zerfällt, Fokus bleibt, ≥ 44 px; neue Rubrik über die Auswahl „Rubrik“ der Kachel (höchstens 10), Umbenennen setzt den Namen an jeder Kachel; Rundlauf `kbRoh → kbAusZeile` gleiche Reihenfolge; Name nur gerade Zeichen ≤ 28 in BEIDEN Dateien (`kbGruppeSauber`/`kachelGruppeSauber`, §8.1w), `<img onerror>` bleibt Text; Hub zeichnet die Rubriken in der gespeicherten Reihenfolge; **„nur am Tisch“ hängt an der Kachel-Art (`nurTisch`), nicht am Namen** — eine umbenannte „Jetzt am Tisch“-Rubrik bleibt im Liefermodus weg. Gegenbeweise im Worktree (5 Sabotagen, jede rot). **Ehrliche Grenze:** Schnellzeile, Begleiter, Aktion, Banner und „Nochmal“ stehen weiter VOR den Rubriken; ein eigener Rubrikname wird nicht übersetzt (bleibt, wie getippt) |
| **Seite „Tische“ (Saalplan: 3D-Karte aller Tische, Liste links, Bereiche, einstellbare Leuchtstufen), `tische.x/y/form/plaetze/zone`, `saal_einstellungen`** | `pruefungen/pruef-saalplan.js` — Stand je Tisch am GEMALTEN Bild (Farbe des Abzeichens, Stufe am Ring auf dem Boden (seit 02.11. statt Glühen), gestellte Bestellungen und Uhr, §8.1j): Ruf · Servieren · Neu · Zahlung · In Arbeit, bei mehreren Zuständen leuchtet der dringendste, Stufe wächst mit der Wartezeit, „Gäste da“ ohne Leuchten, jeder Tisch trägt den Zustand als Wort (nie nur Farbe); **Seite (seit 20.10.)**: links Liste „Am Tisch · jetzt“ (nach Stufe geordnet, ≥ 44 px) und Reservierungen, rechts Plan mit Bereichs-Reitern samt Zahl der Tische mit Bedarf; bei 1440 px nebeneinander, am Telefon der Plan oben; Tipp auf eine Zeile links wechselt den Bereich UND wählt; **die Bestellkarten gibt es nur einmal**: mit gewähltem Tisch ziehen `#karten` samt allen Griffen in das Blatt unter dem Plan um (nur dieser Tisch), beim Abwählen, Bereichswechsel oder Seitenwechsel wohnen sie wieder unter „Bestellungen“ und zeigen ALLES; **nichts wird unsichtbar (§7)**: Lieferung/Telefon/nicht eingezeichneter Tisch stehen unter „Außerhalb des Plans“; echter Tipp (Maus) wählt, holt heran, nochmal/„Alle Tische“ zurück; Zoom (Rad, Knöpfe, Pinch über echte Touch-Folgen) — Schrift und Tapfläche behalten ihre Bildschirmgröße (Vektor, ≥ 44 px), Übersicht zeigt jeden Tisch ganz im Bild und lässt rechts Platz für die Knöpfe; Pulsen nur über opacity, kein Neuaufbau bei gleichem Stand (§4.1/§4.2), reduzierte Bewegung ohne Puls; **Einrichten nur Inhaber** in drei Reitern: Tische (ziehen, Form, Stühle, Bereich), Bereiche (umbenennen — die Tische eines NICHT ersten Bereichs ziehen mit, der Fallback verdeckt es beim ersten —, anlegen, entfernen, Sonderzeichen fallen weg), **Leuchtstufen (Farbe und Minuten je Zustand)**: Vorschau am Plan beim Tippen, das Feld behält den Fokus, Zeichen auf der gewählten Farbe wird GERECHNET (≥ 4,5:1, §5.1), Stufe 3 nach Stufe 2 sonst Satz und nichts gesendet, Server „kein Recht“ → Satz statt Erfolg, Nutzlast genau `stufen`/`zonen`, Neuladen liest den gespeicherten Stand (§8.1m); Speichern der Tische: Nutzlast genau x/y/form/plaetze/zone im eigenen Betrieb, 0 Zeilen (RLS) → Satz (§2.3b); fehlende Migration → Satz statt leerem Plan, kein „einrichten“-Knopf, der nicht speichern könnte. Gegenbeweise im Worktree (19 Sabotagen, jede rot). **Rechte OHNE Live-Zugriff:** `pruefungen/pruef-saalplan-lokal.sh` (lokales Postgres 16; `tische` und `betriebe` wie live gelesen, die ECHTEN Funktionen und Migrationen, 38 exakt erwartete Zeilen für Saalplan, Saal-Einstellungen UND Rubriken [`betriebe.hub_kacheln`: Inhaber 1 Zeile, Team von der Wache abgewiesen, Fremder 0 Zeilen, anon abgewiesen]; Gegenbeweise je Schicht — Lese-Regel, UPDATE-Regel und Wache einzeln, sonst hält eine Schicht die andere grün; 8 Sabotagen, jede rot). **Ehrliche Grenze:** gleicher Code, andere Daten — beweist die Regeln, nicht den Live-Bestand. DB: `datenbank/pruef-saalplan.sql` (Lage: Inhaber 1 Zeile, Nummer/Schlüssel/Anlegen/Löschen abgewiesen, Team 0 Zeilen) und `datenbank/pruef-saal-einstellungen.sql` (Funktion `saal_einstellungen_setzen`: 20 ungültige Formen je abgewiesen, Team `kein_recht`, anon abgewiesen, kein direktes Schreiben). **Der Fund beim Bau (§2.3f):** `tische` war für JEDES Teammitglied voll beschreibbar (ALL-Regel) — auch der Untersetzer-SCHLÜSSEL; jetzt nur Inhaber und nur fünf Spalten. **Ehrliche Grenzen:** nie auf einem echten Gerät gesehen (nur kopfloses Chromium); die Küche (`kueche.html`) hat noch KEINEN Saal; die Reservierungen haben keinen Tisch (es gibt keine Zuordnung Reservierung → Tisch) und keine Tagesnavigation |
| **Saalplan mit echten Maßen: Räume in Metern (Reiter „Maße“, 1×1-m-Raster), Theke, Gebäudeumrandung, Herauszoomen aufs ganze Gebäude, Lieferauto mit allen Lieferungen** | `pruefungen/pruef-saal-raeume.js` — alles am GEMALTEN Bild, über eine eigene Umkehr der Projektion (zweite Quelle, nicht `saalWelt()`): Boden 12 × 9 m und 8 × 5 m, 19 Rasterlinien, Abstand 1,00 m, erste Linie 1 m vom Rand, jede fünfte kräftiger; Tischplatten rund Ø 1,05 / lang 1,75 × 0,8 / eckig 1,1 × 1,1 m, Tisch steht bei seinem Anteil des Raumes; Theke 7 × 0,8 m an ihrer Stelle, elf Hocker (0,6 m Abstand, seit 02.11.); Platten über `.sp-oben` in Höhe `SAAL_TISCH_H`; Felder hinter „Genaue Maße eintippen“ (echter Tipp öffnet); Gebäude umschließt beide Räume, Räume 2 m auseinander, hohe Rück- und niedrige Vorderwände; „Ganzes Gebäude“: alle 11 Tische, Gelände, Straße und Auto im Bild (390 und 1280 px), Mausrad bis zur Grenze (Gebäude × 0,8), alle 6 Tische mit Bedarf leuchten (auch auf der Terrasse); Tipp auf Boden/Schild/Tisch eines anderen Raums zoomt dorthin (Tisch: erst der nächste Tipp wählt); Einrichten: 4 Reiter in einer Zeile (Pille ein Viertel breit), Felder 16 px/≥ 44 px, „15,5“ lässt den Boden sofort wachsen (Fokus bleibt), Unsinn/zu klein/zu groß/leer/3 Nachkommastellen ändern nichts und das Feld springt zurück, Tische wandern anteilig mit, Theke anlegen/klemmen/entfernen (höchstens 3), Lage 20/12 m und zurück auf automatisch, Tisch ziehen (Zeiger = gemalter Tisch, Rand klemmt bei 100 %), freier Platz für neue Tische, Bereich anlegen/entfernen zieht die Räume nach; Nutzlast genau `raeume,stufen,zonen` mit `b,t,x,y,theken`, **ohne Maße kein Schlüssel `raeume`** (alter Weg bleibt gangbar), alte Funktion („form“) → Satz mit Migrationsnamen, Neuladen zeigt den Stand; Lieferauto: Maße 4,7 × 1,95 m, keine schwarze Fläche, Schild zählt Lieferungen (Abholung nicht), Tipp/Enter/Leertaste, Knopf in der Werkzeugleiste mit Zahl (auch wenn das Auto außerhalb des Bildes steht), Ring über Klasse (kein Neuzeichnen), Haus ohne Lieferung hat kein Auto, eines mit offener Lieferung schon (§7), Schrift im Schild ≥ 4,5:1, reduzierte Bewegung: nichts läuft, sonst nur ein Puls (opacity). DB: `datenbank/migration-saal-raeume.sql` (nur die Funktion `saal_einstellungen_setzen`, gleiche Signatur, §2.1) mit `datenbank/pruef-saal-raeume.sql` über `pruefungen/pruef-saalplan-lokal.sh` (lokales Postgres 16, 28 Zeilen `RM…`: 17 Formfehler je abgewiesen, Höchstmaß 6 Räume × 3 Theken passt in die Schranke < 3500 Byte, Team `kein_recht`, anon abgewiesen, genau eine Fassung). **Ehrliche Grenzen:** `migration-saal-raeume.sql` seit 11.11. live (Probe live zurückgedreht); kopfloses Chromium, kein Gerät; Theken ohne Kollisionsprüfung (Ziehen seit 02.11.: `pruef-saal-finger.js`); das Gebäude ist ein Rechteck um alle Räume. Siehe `dokumente/saal-raeume.md` |
| **Saal mit dem Finger einrichten (Griffe für Raum, Lage, Theke, Küche, Stühle; Körper ziehen; „Genaue Maße eintippen“ eingeklappt), Bild des Saals (Holz, Stühle 0,42 m, Ring statt Glühen, enge Darstellung ohne Schilder)** | `pruefungen/pruef-saal-finger.js` (1280 px Maus, 390 px CDP-Finger; Gegenbeweise mit `ADMIN_DATEI=`) — am gemalten Bild mit eigener Projektion: Felder eingeklappt (Zusammenfassung ≥ 44 px), offen bleibt offen nach einem Zug; ohne Einrichten keine Griffe; Griffe ≥ 44 px; Küchen-/Theken-Griff ändert die Größe im 10-cm-Raster, endet an der Wand, nicht unter 1 m bzw. 0,4 m, die Lage bleibt; Körper verschieben im Raster, bleibt im Raum; Maßschild und Zeile im Blatt = gemaltes Maß; Raum-Griff 50-cm-Raster, 2–60 m, gemalter Boden folgt; Lage-Griff nur bei mehreren Bereichen; Kamera rahmt während eines Zugs nie neu; Stühle-Griff zählt ab dem Aufsetzen (je 30 cm ein Stuhl, 1–20), gemalte Stühle = Zahl; gemalte Küche schlägt die Trefferfläche eines Tisches daneben; Pfeiltaste ein Schritt, Fokus bleibt; „Speichern“ schickt genau die gezogenen Maße. **S1–S12 (03.11.):** Maßschild nur im Zug und 1,5 s danach (dann opacity 0), Raummaß unter dem Namen nur beim Raum-Griff, im Blatt steht das Maß immer; ↻ dreht Küche/Theke um 90° (Breite ↔ Tiefe um die Mitte, am gemalten Bild; in der Ecke an die Wand geschoben), auch „↻ Drehen“ im Blatt (Fokus bleibt) und „R“ auf dem Körper; Reiter „Tische · Bereiche · Theke & Küche · Signale“ (ids bleiben, Raumgröße beim Bereich), kein altes Wort mehr im Blatt (gefunden: „Ziehen verschiebt“ im Reiter Tische); 7 Gegenbeweise, 6 an ihrer Ziel-Probe rot, „Schild immer“ an der Nachbarprobe (ohne gewählte Sache zeigt auch die Sabotage keins). Bild (hell/dunkel): kein Verlauf, Ring ≤ 0,16 Deckkraft, umschließt die Stühle mit ≤ 0,3 m; so viele Stühle wie Plätze, 0,42 m, ≥ 0,45 m auseinander; langer Tisch mit 10 Stühlen ≥ 2,6 m; warmer Boden; Einrichten ohne Stand außer im Reiter „Stufen“; Maßschild/Griff ≥ 4,5:1; 390 px Gesamtbild ohne Belegungsschilder, herangezoomt mit. **Ehrliche Grenzen:** kopfloses Chromium, kein iPhone; `migration-saal-raeume.sql` seit 11.11. live — gezogene Maße werden gespeichert |
| **Belegung im Saal: Personen je Tisch, „zahlt“/„frei“/„still“, Gäste im Haus, Assistent „Raum anlegen und Tische verteilen“** | `pruefungen/pruef-saal-belegung.js` (53 Proben) — Naht gegen `migration-tisch-belegung.sql` (Parameter, Spalten, Rückgabe, Gründe); Schild am RICHTIGEN Tisch (3/4, 5/6 · zahlt, frei, da, da · still), ungültige Zeilen (Stand, 99 Personen, Nummer als Zahl) fallen weg, ein Tisch nur aus den Bestellungen bekommt nur „still“; Tipp auf den Schildrand wählt den Tisch; Schrift ≥ 4,5:1; „frei“ endet mit einer neueren Bestellung; Liste: Gäste im Haus, Personen je Zeile, „Besetzt · alles gut“ in eigener Klasse `.sp-tr` (Fund beim Bau: als `.sp-tz` brach `pruef-saalplan`, als erstes Kind der Liste auch — §1.1); Blatt mit echten Tipps (genaue Nutzlast, Absage nimmt zurück + Satz, zwei schnelle Tipps: der jüngste gewinnt, Neuladen während eines Tipps überschreibt ihn nicht — der Gegenbeweis war zuerst grün, weil der gestellte Server dieselbe Zahl lieferte, §8.1g); Migration fehlt: nichts gesendet, Datei genannt; Assistent: Grenzen wie die DB, Getipptes übersteht Neuzeichnen, Tische im Raum ≥ 2 m auseinander. DB: `pruef-saalplan-lokal.sh` (Zeilen `TB…`, zweiter Durchgang, `now()` steht in der Transaktion still — „seit“ wird für die Probe zurückgesetzt). **Ehrliche Grenzen:** Migration seit 11.11. live (Probe live zurückgedreht); keine Gerätezahl (eine Sitzung je Tisch). Siehe `dokumente/saal-raeume.md` |
| **Saal von oben einrichten (Draufsicht/3D, Knopf „2D“), Küche als eigener Raum (`kuechenraum`), Türen/Eingang, Wände/Trenner, Reiter „Tische · Räume · Einbauten · Signale“** | `pruefungen/pruef-saal-plan.js` (124 Proben; `ADMIN_DATEI=` für Gegenbeweise) — Anlass 10.11. (Foto: Küche 4 × 3 m mitten im Haupt-Raum; „die Küche … als eigener Raum … so einfach und individuell bedienbar wie möglich“). Eigene Umkehr der Projektion JE Ansicht (zweite Quelle): Bedienen 3D, Einrichten von oben (Boden achsparallel, 12 : 9, Raster 1 m, Tisch bei seinem Anteil), Knopf schaltet um und schreibt nichts; Küchenraum außerhalb jedes Gastraums, 0,5-m-Raster, 2–30 m, Name bereinigt (`<img onerror>` bleibt Text), ↻ tauscht b/t, höchstens eine Küche, Block → Raum behält die Größe, Linie vom Pass an der Küchentür zu einem Tisch in einem ANDEREN Raum, nach „Gebracht“ keine; Türen an die nächste Wand gezogen, über das Wandende geklemmt, über die Ecke auf die andere Wand, Breite 0,6–4 m, Art, von oben Lücke + Schwung, 3D Schwelle, höchstens vier, ↻ nächste Wand; Wände verschieben/verlängern bis an die Wand/quer stellen, 3D 1,1 m (senkrechte Kante gemessen — die erste Messung nahm die Ausdehnung der schrägen Fläche, 1,175); Tippen öffnet den Reiter, Pfeiltasten, „R“, Finger (CDP) bei 390 px; Nutzlast genau die Schlüssel, ohne Neues die alten (keine leeren Listen), alte Funktion → Satz, Neuladen; kaputte Werte bereinigt; 360/1280 hell/dunkel ≥ 44 px, 16 px, ≥ 4,5:1 (Fläche als `color(srgb 0–1)` gelesen — die erste Messung las sie als fast Schwarz, 1,14:1, §8.1g). DB: `pruef-saalplan-lokal.sh` (143 Zeilen, RK01–RK70, 6 Gegenbeweise auf Kopien der Migration). Gegenbeweise G1–G9 (Einrichten in 3D, Umkehr falsch, Tür ungeklemmt, zwei Küchen, Wege nur im eigenen Raum, leere Listen, schräge Wand, kein Reiter, Name roh) je rot. **Funde beim Bau:** die ✕-Knöpfe der Bereichsliste waren 32 px breit (vorbestehend, jetzt 44); „Ziehen verschiebt“ steht auf der Liste alter Wörter (`pruef-saal-finger`) — die Regelzeile ist umformuliert. Die älteren Saal-Prüfungen schalten im Einrichten mit dem echten Knopf auf 3D und stellen den Vorführstand vor dem 10.11. (Küchenblock) selbst ein. **Ehrliche Grenzen:** `migration-saal-raeume.sql` seit 11.11. live; keine Kollisionsprüfung; nur gerade Wände; kopfloses Chromium. Siehe `dokumente/saal-raeume.md` |
| **Aufbau der Startseite aus Blöcken (`hub_bloecke`): ordnen, ausblenden, halb/klein/groß, eigene Textblöcke; Ziehen am Griff** | `pruefungen/pruef-bloecke.js` (braucht `dist/`; Gegenbeweise mit `HUB_DIST`/`VORLAGE`/`ADMIN_DATEI`, Byteprobe mit `HUB_BASIS`) — geteilter Block BLOECKE Hub = Board Zeichen für Zeichen, Zoomwerte JS = CSS, Höchstzahl Hub = Schranke der Migration; Positivliste (unbekannte Kennung, `__proto__`, Rubrikname mit `"<'&`, `an` nur bei echtem `false`, halb nur für lesbare Blöcke, Schnellzugriff nie groß, Text ohne `<>`/`"`, Ziele nur `#/seite` oder https, 40 Einträge); Hub: ohne Aufbau KEINE Hülle und Startseite Zeichen für Zeichen wie der alte Stand (fünf Häuser), Reihenfolge am Dokument gemessen, ausgeblendet fehlt, Ungenanntes hinten, ausgeblendete Rubrik nimmt den Weg zur Karte nicht (Schnellzugriff, Wischfolge), zwei halbe teilen eine Reihe/einer allein steht ganz, Zoom, `<img onerror>`/Anführungszeichen im Textblock laufen nicht, Knopf nur mit gültigem Ziel, ≥ 44 px, Schrift ≥ 4,5:1 (Karte/Band × 3 Häuser × hell/dunkel; **der Knopf nach Farbpaar, nicht nach Pixeln — in den Ecken liegt der Grund, ein Pixelvergleich träfe die Schriftfarbe selbst: 1,00:1 als Messfehler**), kein Überlauf 320–430 px bei langen Wörtern, gemerkt nur das Geprüfte und ohne Netz im ersten Bild; Board: Liste = Vorgabe (zweite Quelle: Rubriken der Anordnung), Liste/Griff `user-select:none`, Doppel-/Dreifachtipp markiert nichts, Ziehen mit Maus UND Finger (CDP; die Seite rollt nicht mit, ein Wisch auf dem Namen rollt sie), Pfeiltasten, „Nach oben/unten“, Schalter, Breite/Größe in `afbRoh`, Rundlauf `bloeckeSauber(afbRoh())`, Textblock anlegen/tippen ohne Fokusverlust/entfernen erst beim zweiten Tipp, Prüfsätze, Vorschau bekommt den Aufbau erst nach dem Lesen (§8.1m) und der Hub zeigt ihn am gezeichneten Bild, Lesefehler sperrt „Übernehmen“, 0 Zeilen = „nur der Besitzer“ (§2.3b), Rubrik-Pfeile gesperrt solange ein eigener Aufbau gilt, Umbenennen zieht den Block mit. DB: `pruefungen/pruef-bloecke-lokal.sh` (lokales Postgres 16, echte Wache aus `migration-rollen.sql`, 16 Zeilen exakt, Zählung gegen Proben; 7 Sabotagen auf Kopien der Migration, jede rot). **Ehrliche Grenzen:** Vorführhaus nimmt keinen Aufbau; Hub-Projekte sichern ihn noch nicht; Textblöcke nicht übersetzt; nur kopfloses Chromium. Siehe `dokumente/startseite-bloecke.md` |
| **Bilder in eigenen Textbausteinen (`hub_bloecke[eigen].bild/bildform`: oben 16:9, seite 1:1, hinter 4:3 mit Schleier; `blockBildSauber`/`BLOCK_BILDMASS` im geteilten Block BLOECKE, `blockEimer()` je Datei; Board `ebZuschnitt…`, Blatt `#ebBlatt`; `zuschnittPlatz()` für alle Zuschnitt-Rahmen)** | `pruefungen/pruef-bloecke-bild.js` (braucht `dist/`; 72 Proben; `HUB_DIST=`/`ADMIN_DATEI=`/`VORLAGE=` für Gegenbeweise) — Anlass 11.11. (Foto „So sieht es der Gast“: „bei den Textbausteinen eigene Bilder mit drei Formatierungen, manuell zuschneiden“). Keine Migration (die Schranke von `hub_bloecke` < 10 000 Byte reicht). Bild nur aus dem Eimer „gerichte“ DIESES Projekts, Ordner `<Betrieb>/bloecke/`, festes Namensmuster — wie Kopfbild/Logo. Hub, zwei Häuser × 360/430 px: jede Form am gemalten Bild (Verhältnis, Lage zum Titel, ganze Breite, kein Überlauf), „hinter“ auf einem REIN WEISSEN Foto Titel und Text ≥ 4,5:1 am schlechtesten Bildpunkt (Element vorher ins Bild gerollt — außerhalb warf das Bildschirmfoto), Knopf ≥ 44 px und nicht über die ganze Breite, nur Bild ohne Text, Bilder in der Vorlade-Liste des Ladeschirms (`bilderStufe1`); halb breit: „seite“ über dem Text, und neben einem höheren Nachbarn beginnt der Baustein mit dem Bild OBEN (gefunden am Bildschirmfoto: `.sblock-reihe .sblock-eigen{justify-content:center}` setzte einen leeren Streifen darüber); 8 ungültige Adressen (fremder Server, http, anderer Ordner, Anführungszeichen, javascript:, data:, fremdes Projekt, `..`) → kein Bild und keine Anfrage, unbekannte Form → „oben“; Bild lädt nicht → Baustein wie ohne Bild (keine weiße Schrift auf der Karte). Board: drei Formen ≥ 44 px, „Bild wählen“ öffnet den Zuschnitt im Verhältnis der Form, Rahmen ganz im Bild, Zoom/Schieben ohne Rand, „Übernehmen“ lädt GENAU ein JPEG nach `<Betrieb>/bloecke/` (600 × 600 bzw. 600 × 450 gemessen am hochgeladenen Bild), Adresse und Form im Entwurf, „Speichern“ schreibt sie in `hub_bloecke`, Formwechsel → Satz „neu wählen“, „Bild entfernen“, fremde Adresse im Entwurf geht nie hinaus, Vorführmodus lädt nichts hoch (Satz). `hub-vergiftet.js` vergiftet seit 11.11. auch `hub_bloecke` (Titel, Text, Knopf, Ziel, Bild, Form). **Fund beim Bau, vorbestehend:** jeder Zuschnitt-Rahmen (Kachel, Banner, Kopfbild/Logo) rechnete `clientWidth - 4` — `clientWidth` enthält den Innenabstand, der Rahmen ragte auf dem Telefon 14 px über den Schirm; jetzt EINE Stelle `zuschnittPlatz()`. Die Kneif-Probe in `pruef-kachelraster` setzte den ersten Finger 120 px links der Mitte auf — das lag nur im Rahmen, solange er überstand; jetzt prüft sie zuerst, dass beide Finger im Rahmen aufsetzen. **Ehrliche Grenzen:** das Bild wird nicht neu zugeschnitten, wenn nur die Form wechselt (der Satz sagt es; das Original liegt nicht vor); kein Alternativtext (Zierbild, `alt=""`); kopfloses Chromium, neutrale Testbilder |
| **Beilagen und Extras JE GERICHT (Gericht-Blatt „Beilagen & Extras dieses Gerichts“, „Vorschlag“ je Zutat, `betriebe.optionen` unter `g-<id8>-<Name>`, `optionen_form_ok`)** | `pruefungen/pruef-extras-gericht.js` (braucht `dist/` UND das lokale Postgres 16; Gegenbeweise mit `EXTRAS_DB` je Lauf) — die Naht am Stück (§8.1i): **Hub** (seit 03.11.: nur ein Vorschlag OHNE Aufpreis ungetippt gewählt, einer MIT Aufpreis heißt „Empfohlen“ und ist nicht gewählt; „genau eine“ startet auf dem freien Vorschlag, sonst auf der ersten freien Zeile, Etikett nur an Vorschlägen und nur bis die Gruppe angefasst ist, Wahl des Gastes schlägt den Vorschlag — auch eine LEERE —, Neuladen behält die Wahl, Bestellung trägt „Burger (Pommes)“ bzw. die angetippten Zeilen und den Preis, `vor` nur als echtes `true`, bei „genau eine“ höchstens ein Vorschlag); **Board** (alles mit echten Tipps: Anlegen, Titel, Zutaten, Aufpreis „1,50“, Vorschlag bei „genau eine“ zieht um, Fokus bleibt; Speichern schreibt ERST `betriebe.optionen`, DANN das Gericht [Reihenfolge der Schreibzugriffe gemessen], neues Gericht mit id vorab, Schlüssel ≤ 24 unter `g-<id8>-`, Pflicht bei „genau eine“+Vorschlag, gemeinsame Gruppen und Gruppen ANDERER Gerichte bleiben; unberührt gespeichert → KEIN Schreiben an `optionen` und `opt` unverändert; Reihenfolge von `opt` bleibt [der Editor zeigt die Gruppen in der Reihenfolge des Gastes, nicht in der der Spalte]; Kopie legt unter neuer id neu an, Entfernen und Löschen räumen auf; unlesbarer Preis/Klammer/leere Gruppe → Satz, nichts geschrieben; 0 Zeilen → „Nur der Besitzer“ und das Gericht wird NICHT angelegt (§2.3b); frisch gelesen vor dem Schreiben [Gruppe eines anderen Geräts bleibt]; vor dem Lesen gesperrt [§8.1m]; 6 je Gericht, 60 insgesamt; Haus-Editor zeigt Gerichts-Gruppen nicht und lässt sie stehen; 360/430/1280 px, Tapflächen ≥ 44 px, 16 px, kein eigener Scrollbereich, gewählter Knopf ≥ 4,5:1 hell/dunkel, Haken statt nur Farbe); **Naht zum Server**: die vom Board geschriebenen Gruppen → Hub → Bestellung → ECHTE `positionen_pruefen` (lokal aufgebaut mit `pruef-extras-lokal.sh`, `NUR_AUFBAU=1`): gleicher Betrag, gefälschter Betrag korrigiert, dasselbe Wort an anderem Gericht kostet dort sein Geld. `pruef-extras-lokal.sh`: Schranke vor/nach der Migration (19 Fälle alt|neu), 15 Preisproben gegen die echte Funktion. Gegenbeweise auf Kopien des committeten Stands (25 Sabotagen, jede per Zählung belegt). **Ehrliche Grenzen:** Titel/Zutaten dieser Gruppen werden nicht übersetzt; der Entwurf-Speicher des Blatts sichert sie nicht; Hub-Projekte enthalten `optionen` nicht; 60 Gruppen für das GANZE Haus; nie mit einem echten Konto gegen die Live-Datenbank gelaufen. Siehe `dokumente/extras-je-gericht.md` |
| **Alle Beilagen & Extras bearbeitbar (03.11.): Gruppen der Vorlage `OPT_VORLAGE` im Board, EINE Liste im Gericht-Blatt („Nur für dieses Gericht ändern“, „Vorhandene dazunehmen“, „Entfernen“), Vorschlag vom letzten Gericht, beim Gast nur Freies vorgewählt + „Wie beim letzten Mal“** | `pruefungen/pruef-extras-alle.js` (braucht `dist/`; 80 Proben; `ADMIN_DATEI=`/`HUB_DIST=`/`VORLAGE=` für Gegenbeweise) — Anlass: die festen Gruppen der Vorlage („Favorite Sauce on top“, „Make it extra sweet“) hingen an Gerichten, das Board zeigte sie nicht (`fOptFremd`). **Naht:** geteilter Block OPTIONEN-VORLAGE Hub = Board Zeichen für Zeichen. **Haus-Editor:** genutzte Vorlagen-Gruppen stehen da (ungenutzte nicht, Gerichts-Gruppen nicht), je Gruppe Herkunft und „an N Gerichten“, ohne Änderung „Übernehmen“ zu; bearbeitet → genau ihr Schlüssel in `betriebe.optionen`, eine UNVERÄNDERTE Vorlagen-Gruppe wird nicht kopiert, Fremdes bleibt; Entfernen erst beim zweiten Tipp (mit Zahl), dann ZUERST `gerichte.opt` je Gericht (`id`+`betrieb_id`, `select("id")`), DANN die Spalte; 0 Zeilen → Satz, Spalte unberührt (§2.3b). **Gericht-Blatt:** Reihenfolge des Gastes (eigen, Vorlage, geteilt), geteilt bearbeitet → `optionen.<k>` mit frischem Lesen, `opt` bleibt; „Nur für dieses Gericht ändern“ → Kopie an derselben Stelle mit dem schon Getippten, die geteilte bleibt für die anderen; „Entfernen“ + „dazunehmen“ ändern nur `opt`. **Vorschlag:** neues Gericht (auch „Speichern & nächstes“) startet mit den Gruppen des zuletzt gespeicherten (eigene als Kopie unter NEUEM Schlüssel), Band mit „Leeren“ (≥ 44 px); gemerkt nur die id (`localStorage`); vor dem Lesen gesperrt. **Maße:** 360/1280 px hell/dunkel ohne Überlauf, Knöpfe ≥ 44 px, Felder 16 px, neue Sätze ≥ 4,5:1 (Element vorher ins Bild gerollt — außerhalb maß die Probe 1,00:1, §8.1g). **Hub:** bezahlter Vorschlag nicht gewählt („Empfohlen“), freier schon; nach einer Bestellung sind nur die FREIEN Zeilen von damals vorgewählt (Satz „Wie beim letzten Mal vorgewählt“), der Chip nennt den Betrag („+4,00 €“) und setzt alles; eigene Wahl schlägt die Vorwahl; beide Sätze in elf Sprachen. Gegenbeweise G1–G8 (Board-Kopie) und H1–H3 (Hub-Kopie), alle 11 gezielt rot. **Ehrliche Grenzen:** § 312a Abs. 3 BGB ist die vorsichtige Lesart, kein Anwaltsrat; unveränderte Vorlagen-Gruppen rechnet der Server weiter nur mit Obergrenze nach (erst eine bearbeitete genau); kopfloses Chromium |
| **Kacheln, Symbole, Banner, Baukasten im Board** | `pruefungen/pruef-baukasten.js` (braucht `dist/`) — zweite Quelle, Zuschnitt, Schrift nie auf dem Bild |
| **Besuchsbild, Sterne, Foto** | `pruefungen/pruef-besuchsbild.js` (braucht `dist/`) — Sterne auf der Leinwand, Bild aus der Karte |
| **Fenster, Blätter, Wischgeste** | `pruefungen/pruef-wischen.js` (braucht `dist/`) — Hub, Board und Küche, auch mit reduzierter Bewegung; dazu mit echtem Finger (CDP-Touch): kein zweiter Scrollbereich im Kategorie-Blatt, Wische rollen bis „Sichern", gescrollt schließt ein Wisch nach unten NICHT, oben schließt er auch auf einem Knopf, Antippen wählt weiterhin, Schleier rollt das Board nicht, im Hub zählt ein Wisch nicht zusätzlich als „Zurück" — **alle Blätter des Boards** (seit 26.10.): die Prüfung geht über JEDES `<div class="blatt…" id=…>` in `admin.html` und verlangt einen Eintrag in `blaetterWischbar()` (§8.1b: eine Liste prüft nur, was in ihr steht — der Anlass war `#kvBlatt` „Karten“, `#bnBlatt`, `#teamBlatt` ohne Eintrag: man blieb darin hängen); Fingerprobe für `#kvBlatt` (Zug am Griff schließt, Zug am Feld nicht) |
| **Härtungen (Push-Endpunkte, mailto im Master, </script> im Markenblatt, „constructor“ in der Küche, Personenzahl, Fotos von fremden Servern)** | `pruefungen/pruef-haertung.js` (braucht `dist/`) — je Fall der frühere Durchgänger UND der Gegenfall: Push nur https + Chrome/Firefox/Safari/Edge-Dienste (12 Fremdfälle inkl. `fcm.googleapis.com@evil`, `:8443`, `169.254.169.254`); `mailto:` nur schlichte Adresse; Markenblatt-Wert mit `</script><img onerror>` in einer Kopie des Erzeugers, im Browser läuft nichts; echte `alterVon` aus der Datei geschnitten; Reservierung mit Nutzlast in `personen`; Hub mit zwei Gerichten, eines mit Foto von `fremd.example`, eines aus dem eigenen Speicher: 0 Anfragen an den Fremden (Gäste-IP), eigenes Foto geladen. Gegenbeweis auf dem alten Stand: 8 von 16 rot. Der Erzeuger gibt für alle fünf Häuser bytegleiche Hubs (bis auf den Zeitstempel) |
| **Eingeschleuster Code aus Live-Spalten (Gerichtname, Beschreibung, Kategorie, Aktion, Pausentext, Wörter, Übersetzungen, Kacheln, Banner …), neue Spalte, die jemand außer dem Bauer schreibt** | `pruefungen/pruef-einschleusung.js` (braucht `dist/`) — Werkzeug `pruefungen/werkzeug/hub-vergiftet.js` stellt die Datenbank nach, JEDES Feld trägt eine eigene Marke, die Nutzlast ruft `__x.push(Marke)`; fünf Arten (Tag, JS-String, Attribut mit " und ', javascript:-URL) × de/en; Voraussetzung: Mindestmenge von 10 Feldern kam im DOM an (sonst grünes Nichts, §8.1g); Gegenbeweis im Worktree auf dem alten Stand: html 4 Felder, attr 1 Feld feuern. Grenze: WLAN, Lieferung, hub_stil nur als Positivliste gelesen |
| **CSV-Export im Board** | `pruefungen/pruef-csv-schutz.js` — Gast-Notiz/Gastname/Telefon mit = + - @ Tab: keine Zelle der erzeugten Datei beginnt mit einem Formelzeichen (Telefonnummern „+49 …“ bleiben), `awCsvFeld` ebenso. Grenze: ob Excel ausführt, nicht gemessen |
| **Fehler aus dem Kundentest (schnelles Rollen, Kartenwisch-Fotos, doppelte Rechtslinks, Fußzeile hinter der Leiste)** | `pruefungen/pruef-kundenweg.js` (braucht `dist/`) — echter Finger (CDP): 8 Runden hoch/runter + Zug nach unten am oberen Rand bleibt in der Speisekarte (Voraussetzung: scrollY 0); sieben Karten gewischt mit nachgestellten, 900 ms langsamen Fotos: keine Karte blendet ihr Foto ein, wenn sie schon vorn liegt (`edPos` = 7 selbst geprüft); Warenkorb: leer ein Link je Art, gefüllt genau einer (Zahlteil), Fußzeile ausgeblendet; letzte Zeile der Fußzeile endet über der Auswahl-Leiste auf fünf Unterseiten. `HUB_DATEI=` für den Gegenbeweis im Worktree (3 von 12 rot auf dem alten Stand) |
| **Notizen des Teams (Board, Küche), Nachricht an den Gast, Reservierung mit Nummer** | `pruefungen/pruef-notizen.js` (braucht `dist/`) — Naht als Quelltext gegen `migration-notizen.sql` (Parameter, Gründe, Spaltenrechte), Board: Stufe 1 sendet NICHTS, Stufe 2 genau den Vorschautext, `text_anders` zeigt den neuen Stand, Bearbeiten ohne Bestätigung lässt den Gast die alte Fassung sehen, Tipp ändert keinen Status, 44 px; Küche dasselbe am Bon; Hub: Streifen „Neue Nachricht“, Text nie als Auszeichnung, Englisch nur der Rahmen, Reservierung zeigt Stand und Nachricht. Die DB-Hälfte: zurückgedrehter Probelauf, 24 Proben |
| **Storno, Frist, Ton in der Küche** | `pruefungen/pruef-storno.js` (braucht `dist/`) — Gast, Küche, und die Migration |
| **Erster Anstrich: Ladeschirm, gemerkte Licht-Wahl im Hub, Licht in Board und Küche, alles, was beim Laden die Farbe oder einen Schirm bestimmt** | `pruefungen/pruef-erster-anstrich.js` (braucht `dist/`; `HUB_DIST=`/`ADMIN_DATEI=`/`KUECHE_DATEI=` für Gegenbeweise; 73 Proben) — CPU 6-fach, jedes Bild: Hub erster Besuch in fünf Häusern: in jedem Bild mit Hub steht der Schirm davor, an den Rändern ist jedes GEMALTE Bild Hausfarbe (Screencast), der Name steht im Schirm, er geht von selbst und ist danach entfernt (seit 10.11. kein Tipp mehr); zweiter Besuch × jede Licht-Wahl × Choco/Blend: `<html>`, `body` und `color-scheme` in jedem Bild schon am Endwert; tiefer Link bekommt den Schirm (10.11.), zweiter Besuch höchstens den Schleier, Vorschau und Demo ohne Gruß keinen; Hauptskript wirft → der Schirm geht nach `LADE_MAX` von selbst (auch wenn `load` nie kommt); Board/Küche je Wahl × Gerät jedes Bild am Endwert. 6 Gegenbeweise auf Kopien, jede rot. **Ehrliche Grenze:** kopfloses Chromium, kein iPhone; bevor der Antrieb hinter `#willkommen` gelesen ist, steht nur die Fläche in Hausfarbe |
| **Vor jeder Übergabe, wenn mehrere Blöcke zusammenkommen** | `pruefungen/pruef-zusammenspiel.js` (braucht `dist/`) — der ganze Weg des Gastes am Stück, beide Häuser |
| **Nur dieses Gerät: Ruhezeit, Klang für Servicerufe, Bereiche je Gerät, kompakte Karten, große Uhr, Rand leuchtet, Schwelle für Servicerufe, Wiederholtakt, Titel blinkt, Gerätename, Selbsttest, Neu laden** | `pruefungen/pruef-geraet.js` (39 Proben; `ADMIN_DATEI=` für Gegenbeweise) — beschädigter Gerätespeicher fällt auf die Vorgabe (Zeit, Klang, Takt, Schwelle, Schalter nur echtes true/false, Name ohne `<>"` und ≤ 24, als Text im Kopf); Ruhezeit über Mitternacht (23:30/06:59 ruhig, 07:00/12:00 nicht, gleiche Zeiten = nie), in der Ruhe KEIN Ton, die Meldung zählt trotzdem (§7); Ruf → eigener Klang, Bestellung → normaler; Bereiche: nur Tische dort klingeln, Tisch außerhalb des Plans, Lieferung, unbekannter Tisch IMMER; kompakte Karten am gemessenen Rand, Uhr HH:MM ohne Überlauf bei 360 px, Rand leuchtet nur über opacity und fängt keinen Tipp (reduziert: still); Servicerufe mit eigener Schwelle, „Einmal“ bleibt einmal, „Alle 2 Min“ nach 30 s still und nach 2 Min erneut; Titel nur bei VERBORGENEM Tab (dreimal über 2,5 s gelesen — einmal gelesen war die Probe blind, G8); Selbsttest je Zeile; „Neu laden“ erst beim zweiten Tipp; 360 px: Knöpfe ≥ 44 px, Felder 16 px. Gegenbeweise G1–G10 auf Kopien, gezielt rot. **Fund beim Bau:** `gtZeichnen()` lief vor `const SAAL` — schon `typeof SAAL` wirft in der TDZ (§8.1l); und `type=time` fehlte in der Grundregel (§3.5). **Ehrliche Grenze:** ob ein Klang hörbar anders ist, misst keine Probe; der Selbsttest misst die Uhr nur, wenn der Server ein Datum schickt |
| **Betrieb (Hub-Adresse kopieren/teilen, QR-Aushang, heute geöffnet), „Wer hat was geändert“ (Filter Person/Bereich, CSV), Zugriffsrechte (Vorlagen, Übertragen, Tabelle), Anleitung („Neu im Board“, Merkliste, Drucken)** | `pruefungen/pruef-c2-betrieb.js` (81 Proben; `ADMIN_DATEI=` für Gegenbeweise) — Adresse aus dem Slug (nur a–z 0–9 -), Kopieren legt genau sie ab, Teilen schickt Name und Adresse (ohne Web Share: neuer Tab), **QR-Aushang aus dem Druckrahmen mit jsQR zurückgelesen** = Adresse, Name als Text, Druck aus dem Rahmen (§8.1d), QR-Bibliothek mit derselben Prüfsumme wie im Hub; heute geöffnet aus `markenblatt.zeiten` (Sonntag zuerst wie ZEITEN), Ruhetag, ohne Zeiten ein Satz, ohne `<>"`; Protokoll: Person und Bereich als eq-Filter an die Datenbank (die gestellte Datenbank wertet sie aus), Namen der Auswahl als Text und bleiben beim Filtern, leere Auswahl als Satz, CSV mit Formelschutz; Rechte: Vorlagen und Übertragen = Folge von `team_rechte_setzen`, erster Tipp schreibt nichts, Reihenfolge Export vor Einkauf weg / Einkauf vor Export dazu, Fehlschlag hält an und nennt „n von m“, Tabelle Personen × Rechte rollt in ihrer Hülle; Anleitung: jede Neuigkeit zeigt auf einen Abschnitt in AN_WIKI, Merkliste übersteht Neuladen und verwirft Unbekanntes/Doppeltes/Kaputtes, Drucken schreibt genau den Abschnitt. 360/390/1280 px ohne Überlauf, ≥ 44 px, 16 px. Gegenbeweise G1–G12 auf Kopien. **Fund beim Bau:** der Vorlesetext der Tabelle (`position:absolute` ohne positionierten Vorfahren) dehnte die Seite auf 612 px — die Hülle der Tabelle trägt jetzt `position:relative`. **Ehrliche Grenzen:** die Öffnungszeiten lassen sich im Board nicht einstellen (sie stehen im Markenblatt); der QR-Lader im Board ist mit dem des Hubs gleich gebaut, aber in der Probe wird die Bibliothek vorab eingesetzt — das Nachladen mit `integrity` misst `pruef-wlan` im Hub |
| **Lieferung (30 Min pausieren, geschlossene Tage, Liefergebiet prüfen), Bestellstand (Satz bei Verzögerung, Vibration, große Bestellnummer)** | `pruefungen/pruef-c2-bestellen.js` (braucht `dist/`; 81 Proben; `ADMIN_DATEI=`/`HUB_DIST=` für Gegenbeweise) — Hub: `liefer.pause_bis` höchstens 6 h voraus blendet die Lieferung aus und nennt die Uhrzeit („Wir liefern wieder ab 14:30 Uhr.“, übersetzt), vergangen/zu weit/Zahl/Unsinn/Liste → keine Pause (§7); `liefer.zu` mit dem heutigen Tag → „Heute liefern wir nicht.“, andere Schreibweisen und Auszeichnung zählen nicht; `hub_stil.verzug` nur aus einer festen Liste übersetzter Sätze und nur, wenn die Zeit um ist (`__proto__`/`constructor`/freier Text → kein Satz), `vibration` nur beim WECHSEL auf „fertig“ und nur bei echtem true, `nummerGross` nur bei echtem true, ohne Wahl trägt der Pass keine neue Klasse. Board: Pause liest `liefer` FRISCH, schreibt nur `pause_bis` zusammengeführt, verlängert vom alten Ende, nie über 6 h, 0 Zeilen → Satz; geschlossene Tage im Formular (vergangene, kaputte, doppelte fallen weg, erst „Übernehmen“ schreibt); PLZ-Prüfer rechnet aus den Feldern wie `lieferGebuehrFuer` im Hub (Naht gegen den echten Hub), schreibt nichts; Bestellstand-Wahlen frisch gelesen und zusammengeführt, `null` nimmt den Schlüssel weg, Sätze im Board = Sätze im Hub. Gegenbeweise H1–H5 (Hub-Kopie) und B1–B10 (Board-Kopie). **Fund beim Bau:** sechs Lieferfelder hatten kein `type` und fielen aus der Grundregel (15 px, feste weiße Fläche, §3.5) — jetzt `type="text"`; weitere Felder ohne `type` (Kartenverwaltung, Saal, Kacheln, Umsatzziele) haben eigene Regeln und sind NICHT angefasst. **Ehrliche Grenzen:** der SERVER kennt Pause und geschlossene Tage nicht — eine Bestellung an der Oberfläche vorbei ginge durch und stünde beim Team (§7); „Liefergebühr je Postleitzahl“ aus dem Plan ist ersetzt durch den Prüfer, weil die Gebühr der Server rechnet und der Gast sonst einen anderen Preis sähe, als er zahlt; Vibration funktioniert auf dem iPhone nicht (Safari erlaubt sie Webseiten nicht) |
| **Gäste gewinnen: Newsletter (Gerichte wählen, Vorschau Telefon/Desktop, HTML herunterladen), Rabattcodes (Filter Aktiv/Eingelöst/Abgelaufen, Code kopieren, Als Vorlage), Gutscheine (Vorlagen, Filter, CSV, Druckliste)** | `pruefungen/pruef-c2-gaeste.js` (62 Proben; `ADMIN_DATEI=` für Gegenbeweise) — gestelltes `db` über `betriebWaehlen()`: drei Auswahlfelder (16 px, ≥ 44 px), Vorschau 375 px bzw. ≤ 640 px und gemerkt (Unsinn → Telefon), gewählte Gerichte stehen in der Vorschau zuerst (geparster srcdoc), dasselbe zweimal zählt einmal, „Edel“/„Klassisch“ zeigen keine Gerichte und der Satz sagt es (gemessen am Ergebnis der Vorlage, nicht an einer Liste), „Übernehmen“ führt `hub_stil` bis in `newsletter` zusammen (Fremdes bleibt — vorher ersetzte die Wahl das ganze Objekt), < 2500 Byte, Klaviyo bekommt dieselben Gerichte, Neuöffnen zeigt die Wahl (§8.1m), gelöschtes Gericht lässt keine Lücke, Download = `nlvHtml`; Rabattcodes/Gutscheine: Einteilung mit Zahlen, „Beenden“ nur bei aktiven, Kopieren genau der Code, Vorlage ohne Aufruf, CSV der gezeigten Auswahl mit Formelschutz, Druck nur der offenen und nur als Text; 360/390/1280 px hell und dunkel ohne Überlauf, Filterknöpfe ≥ 4,5:1. Gegenbeweise N1–N6, R1–R3, G1–G3 auf Kopien, jede gezielt rot. **Ehrliche Grenzen:** die Gerichte-Wahl wirkt nur auf Mails, die das Board baut („Übernehmen“ → Klaviyo; `newsletter-vorlage-setzen` seit 11.11. ausgerollt, ohne Klaviyo-Schlüssel antwortet sie „kein_schluessel“); einen QR-Aushang für Rabattcodes gibt es nicht, weil der Hub keinen Code aus der Adresse übernimmt; höchstens 200 Codes bzw. Gutscheine in der Liste |
| **Gast-Hub gestalten · Aussehen: Kopf & Logo (Bildausschnitt, Abdunkeln, Logogröße), Figur (Größe des Begleiters, wo er begleitet, Stimmung am Abend), Bewegte Emojis (Tempo, Ort, nur einmal) — `hub_stil.kopf.lage/dunkel/logoGroesse`, `hub_stil.figur`, `hub_stil.emojiTempo/emojiWo/emojiEinmal`** | `pruefungen/pruef-c3-aussehen.js` (braucht `dist/`; 75 Proben; `ADMIN_DATEI=`/`HUB_DIST=` für Gegenbeweise) — Hub mit gestellter Antwort: ohne Wahl UND mit ungültigen Werten (Anführungszeichen, `__proto__`, Zahl als Text, „true“ als Text) ist `#inhalt`, `body`-Attribute, Kopfbild und Logo in fünf Häusern Zeichen für Zeichen gleich; Ausschnitt über `object-position`, Abdunkeln am GEMALTEN Bild (Helligkeit sinkt mit der Stufe) und ohne Tippfang; Logo klein/normal/groß in allen drei Kopfarten (klassisch ohne Bild, mit Bild — Mitte auf der Bildkante ±1 px —, Premium), groß bei 320 px ohne Überlauf, Unterseiten-Leiste unverändert; Begleiter 40/48/60 px (Breite ohne das Atmen gemessen), „Startseite“/„Nirgends“ (Bestellstand behält sein Bild), Abendstimmung nach der Uhr des Hauses, NICHT nach der Lichtwahl des Gastes; Emojis: Abspielgeschwindigkeit 0,6, Filme nur am gewählten Ort (Ort steht im Schlüssel des Platzes), „einmal“ = genau ein Durchlauf in 16 s (Voraussetzung: ohne Wahl ≥ 2), ein Tipp spielt wieder; Emoji-Dateien über `routen` in `werkzeug/start-hub.js` von der Platte. Board mit gestelltem `db`: Ausschnitt/Abdunkeln nur mit Kopfbild, gespeicherter Stand gewählt, ein Tipp färbt den echten Hub im Rahmen, „Übernehmen“ liest frisch (`hubStilTeilSichern`) und führt zusammen (Stand eines anderen Geräts bleibt), Vorgaben (Mitte, Aus, Normal, Überall) stehen nicht in der Spalte, Figur-Auftritt nur geschrieben, wenn angefasst, 0 Zeilen → „Nur der Besitzer …“, < 2500 Byte, 360/1280 px hell und dunkel ≥ 4,5:1 ohne Überlauf. Gegenbeweise H1–H9 (Hub-Kopie) und B1–B6 (Board-Kopie), jede per Zählung belegt und gezielt rot — **B4 war zuerst grün**: die Probe hatte vorher selbst auf „Mitte“ zurückgestellt (§8.1g). **Fund der Regression, nicht der eigenen Prüfung:** die Schieber der neuen Segmente standen vor dem ersten Laden an Stelle 0, gewählt war „Normal“ — 1,07:1 (`pruef-lesbarkeit`). **Ehrliche Grenzen:** kopfloses Chromium; der Emoji-Schalter selbst führt weiter mit dem Stand im Speicher zusammen (nicht frisch gelesen)
| **Gast-Hub gestalten · Schrift und Farben: Textgröße (`hub_stil.schrift.groesse`), Schriftpaare, Probesatz; Paletten, Kontrast-Ampel, Farben aus dem Logo** | `pruefungen/pruef-c3-schrift-farben.js` (braucht `dist/`; 62 Proben; `ADMIN_DATEI=`/`HUB_DIST=` für Gegenbeweise) — Hub: Textgröße als Faktor auf die Größe des Markenblatts (0,95/1,05/1,1 aus EINER festen Liste in Hub UND Board), gemessen an der Schrift des `body`; ungültig (1.2, „1.1“, `__proto__`, −1, null, Liste) = wie ohne Wahl, dann ist sogar das `style`-Attribut am `<html>` gleich; „Groß“ bei 360 px ohne Überlauf (Start und Speisekarte). Board mit gestelltem `db` und dem echten Hub im Rahmen: gespeichert UNGÜLTIGER Wert wird weder gezeigt noch zurückgeschrieben; „Groß“ in der Vorschau 17,6 px; ein Paar setzt GENAU Überschriften und Text (Textschrift nur mit Rolle „text“), zeigt es in der Vorschau, schreibt nichts; Probesatz nur als Text, auch ein vergifteter GESPEICHERTER Wert (zwei Gürtel: `<>` fällt weg UND `sicher()`; der Gegenbeweis nimmt beide zusammen weg — einzeln ist das nicht gemessen); vier Paletten Tag UND Abend lesbar (`farbLesbar` leer), ein Tipp setzt beide Fassungen und schreibt nichts; Ampel je Zeile mit Verhältnis UND Wort, „zu schwach“ genau dann, wenn `farbLesbar` diese Rolle meldet (zweite Quelle), Grenzen 4,5/5,5; Logo-Farben aus einem Testlogo Rot/Blau mit Weiß und Schwarz = genau diese zwei Vorschläge, Tipp setzt lesbar; ohne Logo, graues Logo, Logo ohne CORS-Freigabe je ein Satz; Schrift und Farben lesen vor dem Schreiben frisch (`hubStilTeilSichern`), 0 Zeilen → „Nur der Besitzer …“; 360/1280 px hell/dunkel ohne Überlauf, Knöpfe ≥ 44 px, Feld 16 px, Ampel-Schrift ≥ 4,5:1. Gegenbeweise H1–H2, B1–B10 auf Kopien, jede gezielt rot — **B10 war zuerst grün** (die Probe lud nie einen ungültigen gespeicherten Wert, §8.1g). **Fund beim Bau:** eine Antwort aus `route.fulfill` OHNE eigene CORS-Angabe war im Canvas lesbar — die Probe „ohne Freigabe“ braucht eine Freigabe für eine FREMDE Herkunft, sonst prüft sie nichts. `pruef-farben`/`pruef-schriften`: Attrappen beantworten frisches Lesen und `update…select` wie PostgREST. **Ehrliche Grenzen:** ob Supabase Storage das Logo mit CORS-Freigabe ausliefert, ist nicht gemessen (fehlt sie, steht ein Satz); die Textgröße wirkt nur auf Schrift, die vom `body` erbt; kopfloses Chromium |
| **Gast-Hub gestalten · Startseite: Textblock mit Zeitraum, duplizieren, Vorlagen Café/Restaurant/Bar (`hub_bloecke[].von/bis`), Kacheln „Neu“ bis / wieder zeigen ab / duplizieren (`hub_kacheln[].neuBis/zeigenAb`), Banner-Laufzeit, duplizieren, Wechseltempo (`hub_banner[].von/bis`, `hub_stil.bannerTakt`), Willkommen: nochmal abspielen, Szene am Abend, Zufall (`hub_stil.ladeAbend/ladeMix`)** | `pruefungen/pruef-c4-startseite.js` (braucht `dist/`; 87 Proben; `ADMIN_DATEI=`/`HUB_DIST=` für Gegenbeweise, `HUB_BASIS=` = dist des alten Stands) — Uhr fest auf den 10.10.2026 (§8.1j). Hub: ohne neue Felder die Startseite in fünf Häusern Zeichen für Zeichen wie der alte Stand (HUB_BASIS); ungültige Tage (31.02., „morgen“, Monat 13, deutsches Datum, Zahl), Takt „5“ als Text, Zufall als Zeichenkette → wie ohne Feld; EIN Tag-Prüfer `tagSauber`/`tagGilt` im geteilten Block BLOECKE (beide Dateien), „bis“ einschließlich, „bis“ vor „ab“ = gilt nicht (§7: zeigen); Textblock vor/erster/letzter/nach Tag; „Neu“-Plakette (die vorhandene des Tischquiz) bis zum Tag, ≥ 4,5:1 in vier Häusern hell/dunkel; Kachel ruht bis zum Tag davor; Banner nur in der Laufzeit; Takt 5/8 s am `scrollLeft` gemessen (0,1,2,0), Berührung hält für den Besuch, außer Sicht (Voraussetzung: Rad aus dem Bild gerollt) und bei reduzierter Bewegung nichts, nach zweimal Neuzeichnen genau ein Schritt; Szene am Abend nach der Abendstunde, Merkwert „Tag|Abend“ (alter Wert unverändert, wenn kein Abend gewählt), Zufall: zehn Besuche nur aus der Auswahl, beide kommen vor, nur eine gültige Szene → feste Szene, gemerkte Szene des nächsten Besuchs wird gezeigt (kein Sprung). Board mit gestelltem `db` und dem echten Hub im Rahmen: Datumsfelder 16 px/≥ 44 px, Kopfzeile nennt den Zeitraum, Duplizieren direkt darunter, die Grenze von 10 Textblöcken gemessen (die Grenzen 12 eigene Kacheln / 12 Banner stehen im Code, sind aber nicht gemessen), Vorlage „Bar“ ordnet nur den Entwurf (nichts geschrieben, nichts fehlt), feste Karten-Kachel → eigene Karten-Kachel, geleertes Feld → kein Schlüssel, Takt in der Vorschau sofort, `hubStilTeilSichern` frisch gelesen (Fremdes bleibt), „Aus“/eine Szene nehmen die Schlüssel weg, „Nochmal abspielen“ baut die Szene als NEUE Elemente, Zufall braucht zwei, 0 Zeilen → „Nur der Besitzer …“, 360/1280 px ohne Überlauf. Gegenbeweise H1–H10 (Hub-Kopie) und B1–B8 (Board-Kopie), alle 18 gezielt rot. **Ehrliche Grenzen:** „heute“ ist das Datum im Gerät des Gastes; der Takt hat keine eigene Pause-Taste (er hält bei Berührung); kopfloses Chromium |
| **Gast-Hub gestalten · Projekte („Was ändert sich?“, in der Vorschau ansehen, als Datei), Stil der Speisekarte (Vorschau Telefon/Tablet, `hub_stil.preisKurz`, `hub_stil.beschreibung`), Extras & Beläge (Vorlagen, Duplizieren, „Welche Gerichte?“)** | `pruefungen/pruef-c5-board.js` (braucht `dist/`; 86 Proben; `ADMIN_DATEI=`/`HUB_DIST=` für Gegenbeweise) — Hub: ohne Wahl und mit ungültigen Werten („true“ als Text, 1, Liste, `__proto__`, Auszeichnung) ist `#inhalt` der Speisekarte in fünf Häusern Zeichen für Zeichen gleich; „Preise ohne ,00“ nur in der Karte (8,00 → 8 €, 10,90 bleibt), die Auswahl zeigt weiter 8,00 € (Preisangaben); Beschreibung „ganz“ zeigt alles (in der klassischen Liste schon vorher — dort gleich hoch), „kurz“ ≤ 2 Zeilen, Raster unverändert. Board mit gestelltem `db` und dem echten Hub im Rahmen: gespeicherter Stand gewählt, ein Tipp ändert die Vorschau (am Zustand des Hubs im Rahmen gelesen: `kartenStil()`, `preisKurzAn()`), nichts geschrieben, „Speichern“ über `hubStilTeilSichern` (Fremdes und Stand eines anderen Geräts bleiben, Vorgaben fallen aus der Spalte), ungelesen kein Entwurf, 0 Zeilen → Satz; Tablet: 768 px Seite verkleinert auf den Telefonrahmen, nur `localStorage`, Unsinn → Telefon; Projekte: Name nur Text, Vergleich je Bereich (Speisekarte = karte/beschreibung/preisKurz), Ansehen zeigt das Projekt und Zurück den Stand — **jeder hub_stil-Schlüssel, den nur eine Seite kennt, steht als null im Entwurf** (Fund beim Bau: der Hub übernimmt nur, was im Entwurf steht, der Stil des Projekts blieb nach „Zurück“ stehen), Daten einmal gelesen, JSON ohne ids; Extras: vier Vorlagen bestehen `eoNachDb` (keine Klammern), Duplizieren direkt darunter ohne Schlüssel mit Fokus, Grenze 24 mit Satz, Gerichtsnamen als Text; 44 px (Wippe an ihrer Tippfläche `::before`), 360/1280 px hell/dunkel ≥ 4,5:1 ohne Überlauf. Gegenbeweise H1–H4 (Hub-Kopie) und B1–B10 (Board-Kopie). **Ehrliche Grenzen:** die Tablet-Vorschau ist verkleinert, nicht in echter Tablet-Größe; die Datei lässt sich (noch) nicht wieder einlesen; kopfloses Chromium |
| **Gast-Hub gestalten · Foodroulette (`hub_stil.frOhne/frBeliebt/frStart`), Ihre Worte (Beispielsätze, Sondergruß `hub_stil.gruss {text,von,bis}`, Vorschau auf Englisch), Texte & Schrift (Ersetzen in eigenen Texten, CSV)** | `pruefungen/pruef-c5-gaeste.js` (braucht `dist/`; 72 Proben; `ADMIN_DATEI=`/`HUB_DIST=` für Gegenbeweise) — Hub, Uhr fest: ohne Wahl und mit ungültigen Werten (Zeichenkette statt Liste, „true“, „Karten“, `__proto__`, Gruß ohne/mit falschem Tag, bis vor von) in fünf Häusern dieselben Kandidaten, Lust-Chips, Startansicht und derselbe Gruß; `frOhne` nimmt Kategorien vom Rad UND aus den Lust-Chips (Erwartung aus `alleKarten()` gelesen, nicht aus einer Liste), bliebe weniger als zwei, gilt die Wahl nicht (§7); `frBeliebt` am Ziehen gemessen (4000 Züge, zwei Gerichte, eines „Beliebt“: ohne Wahl ≈ 2/3, mit ≈ 4/5 — nur diese Regel trennt die Anteile, §8.1g F); `frStart` gilt beim ersten Besuch, die gemerkte Wahl des Gastes schlägt sie; Sondergruß nur mit beiden Tagen im Zeitraum (einschließlich), `< >` fallen weg. Board mit gestelltem `db` und dem echten Hub im Rahmen: Kategorien als Chips (Name nur Text, lange Namen brechen um — Fund: 51 px Überlauf bei 360 px), gespeicherter Stand gewählt, ein Tipp ändert die Vorschau, „Speichern“ frisch gelesen und zusammengeführt, Vorgaben fallen weg, ungelesen zu, 0 Zeilen → Satz; Beispielsatz füllt das Feld über dasselbe `input`-Ereignis (Vorschau folgt), Sondergruß in der Vorschau sofort auch vor seinem Zeitraum, „bis“ vor „vom“ → Satz und nichts geschrieben, Entfernen nimmt den Schlüssel weg; Englisch nur im Rahmen (der Rahmen teilt die Herkunft mit dem Hub — nichts in `tapto-sprache`); Ersetzen nur in eigenen Texten, erst beim zweiten Tipp, als Entwurf zum Übersetzen; CSV mit Formelschutz; 44 px, 16 px, 360/1280 px. Gegenbeweise HB1–HB8 (Hub-Kopie) und BB1–BB9 (Board-Kopie). **Ehrliche Grenzen:** der Sondergruß wird nicht übersetzt (eigener Satz des Hauses); Ersetzen unterscheidet Groß-/Kleinschreibung; kopfloses Chromium |
| **Hub für den Gast · Zuletzt angesehen (Startseite), Auswahl (Rückgängig, Als Text teilen, Pro Person), Bestellpass (Noch ein Getränk?, Personal rufen, Beleg kopieren)** | `pruefungen/pruef-c6-hub-a.js` (braucht `dist/`; 42 Proben; `HUB_DIST=` für Gegenbeweise) — Startseite ohne angesehene Gerichte in fünf Häusern OHNE neuen Teil und ohne Speicher; nach fünf Detailblättern (das erste über einen echten Tipp) höchstens vier, das jüngste zuerst, Chip ≥ 44 px öffnet genau dieses Blatt, nur `sessionStorage` (Eintrag `omoteno-gesehen-` in `SPEICHER_EINTRAEGE`), Vorschau zeigt nichts, kaputte/unbekannte Einträge fallen still weg; Auswahl: − bei 1 entfernt mit Streifen (≥ 44 px, ≥ 4,5:1), ein Tipp bringt Menge UND Extras (`optWahl` bleibt) zurück, nach 5 s ist er weg; Teilen über Web Share (Posten, Preise, Zwischensumme), sonst Zwischenablage mit Satz; Pro Person 2–12, auf Cent, Rest genannt (19,40 € / 3 = 6,46 €, 2 Cent); Bestellpass: „Noch ein Getränk?“ nur mit Getränk (`karteIstGetraenk` über `gerichtOrt`), legt genau dieses in die Auswahl, KEINE Bestellung abgeschickt (§7), „Personal rufen“ nur am Tisch, Beleg = Nummer, Tisch, Posten, Summe; Englisch/Arabisch, 360 px ohne Überlauf. Gegenbeweise A1–A11 auf Kopien. **Ehrliche Grenzen:** „Teilen“ steht auf der Haus-Seite (C6b), nicht auf der Startseite — die Startseite bleibt ohne Gesehenes bytegleich; „Sortieren“ in der Speisekarte ist NICHT gebaut (der Filter der Karte wird von `pruef-kartenstil` bytegleich bewacht; ein eigener Block) |
| **Hub für den Gast · Haus (morgen markiert, Adresse kopieren, Seite teilen), Reservieren (mögliche Zeiten aus den Öffnungszeiten, Anlass, .ics), Mein Tisch (Gutscheine nach Ablauf, Lieblinge in die Auswahl), Service (Wasser, Besteck, „seit n Min“), Datenschutz (Löschen je Eintrag im Gerät)** | `pruefungen/pruef-c6-hub-b.js` (braucht `dist/`; 29 Proben; `HUB_DIST=` für Gegenbeweise) — Uhr fest (Samstag 14:00, §8.1j): morgen als Wort markiert; Adresse = Name + Anschrift in der Zwischenablage, Seite teilen mit Web Share (Name, Adresse des Hubs) oder Zwischenablage; Zeit-Chips NUR aus `ZEITEN` (14:00 → 14:30/15:00/15:30; 23:50 → morgen ab 10:30; Ruhetag → morgen; ohne Zeiten weder Chips noch Überschrift), ein Tipp füllt Datum und Uhrzeit; Anlass genau einmal; Kalender-Knopf erst nach dem Senden, `.ics` zurückgelesen (DTSTART = Wahl, zwei Stunden, Komma maskiert); Gutscheine nach Ablauf, Gleichstand nach Titel, ohne Datum zuletzt; „Lieblinge in die Auswahl“ nur, was es noch gibt; zwei neue Rufgründe übersetzt (der Server nimmt den Grund als `p_notiz`); Ruf ohne Zusage „seit n Min“ erst ab einer Minute; „Löschen“ genau an den Einträgen von `SPEICHER_EINTRAEGE`, die WIRKLICH im Gerät liegen (zweite Quelle: Storage), ein Tipp löscht genau diesen. Gegenbeweise B1–B11 auf Kopien. **Ehrliche Grenzen:** die Zeiten kennen die Belegung nicht (die Überschrift sagt „nach unseren Öffnungszeiten“); der Erfolgsweg der Reservierung ist nicht gegen den Server gefahren (Kalender über den gesetzten Stand geprüft); „Ruf zurücknehmen“ ist NICHT gebaut — es gibt keine geprüfte Server-Funktion dafür, eine Rücknahme nur im Gerät würde lügen; die Gerätedaten stehen auf der Datenschutzseite, nicht unter „Mein Tisch“ (dort nur sichtbar, wenn eingeschaltet) |
| **„Rest zum Mitnehmen“ (hub_stil.restMitnehmen, Ruf „rest“ in SERVICE.rufe, Knopf im Bestellpass, Schalter `#vzRest` in „Bestellstand beim Gast“)** | `pruefungen/pruef-rest-mitnehmen.js` (braucht `dist/`; 33 Proben; `HUB_DIST=`/`ADMIN_DATEI=` für Gegenbeweise) — Anlass 11.11. (Nutzer: „als Gast angeben können, ob man den Rest zum Mitnehmen haben möchte; der Kunde kann es anbieten und an oder aus schalten“). Gebaut als Serviceruf (Satz als `p_notiz`, wie „Wasser“/„Besteck“) — keine Spalte, keine Migration. Hub, zwei Häuser: ohne Wahl und bei „true“ als Text, 1, {} kein Ruf und kein Knopf, die übrigen Gründe = `SERVICE.rufe` ohne „rest“ (zweite Quelle); mit `true` Knopf ≥ 44 px mit Satz und Zeichen, echter Tipp + „Bescheid geben“ schickt genau den Satz als Serviceruf, Englisch übersetzt; Bestellpass am Tisch „Rest zum Mitnehmen“ ≥ 44 px führt zu „Service rufen“ mit vorgewähltem „Rest“ (die Vorwahl gilt einmal), ohne Tisch / aus kein Knopf. Board: Schalter ohne Wahl aus, an schreibt `restMitnehmen:true` frisch gelesen und zusammengeführt, aus nimmt den Schlüssel weg, 0 Zeilen → „Nur der Besitzer“, gespeicherter Stand gezeigt („true“ als Text = aus). 4 Gegenbeweise (nicht strikt, ohne Filter, Vorwahl verworfen, „aus“ schreibt true), je gezielt rot. **Ehrliche Grenze:** keine Verpackungsgebühr; der Wunsch ist ein Ruf, keine Position auf der Rechnung |
| **Social-Kanäle unten auf der Startseite (`hub_stil.sozial`, geteilter Block SOZIAL: `sozialName`, `sozialSauber`, `sozialFarben`; Hub `sozialHTML()`; Board-Gruppe `gh-sozial`)** | `pruefungen/pruef-sozial.js` (braucht `dist/`; 79 Proben; `HUB_DIST=`/`ADMIN_DATEI=` für Gegenbeweise) — Anlass 14.11. (Nutzer: „alle sozialen Netzwerke unten am Ende der Startseite in den Farben der Plattform, im Board nur Nutzername oder Link — mit Link wäre es sicherer“). Beides: das Board nimmt Namen ODER Link und liest daraus den Namen; gespeichert wird NUR der Name, den Link baut der Hub aus einer festen Vorlage je Plattform (Instagram, TikTok, Facebook, YouTube, X, Threads, Pinterest, LinkedIn). Keine Migration. Block Hub = Board Zeichen für Zeichen; Hub, fünf Häuser: ohne Wahl, mit nur Unbrauchbarem (Auszeichnung, `javascript:`, fremde Adresse, Zahl, fremder Schlüssel) und mit Text statt Objekt dieselbe Startseite, nichts läuft; alle acht: Reihenfolge = SOZIAL, jede Adresse GENAU die Profilseite (zweite Quelle: eigene Liste in der Prüfung), neuer Tab mit noopener, ≥ 44 px, Schrift ≥ 4,5:1 und Zeichen ≥ 3:1 am Element (YouTube-Rot, Instagram-Rosa und Facebook-Blau werden dafür Schritt für Schritt abgedunkelt, §5.1), am Ende der Startseite, hell/dunkel, 360 px mit 30/50-Zeichen-Namen ohne Überlauf, Englisch; eine gespeicherte Adresse oder ein „@“ in der Spalte wird nicht übernommen; Vorführhaus ohne Reihe (keine Live-Daten). Board: acht Felder 16 px/≥ 44 px, ungelesen gesperrt (§8.1m), Link → „Führt zu: …“, Unterdomain der Plattform (de.linkedin.com) gilt, fremder Link → Satz und gesperrt, „Speichern“ schreibt nur `hub_stil` frisch gelesen und zusammengeführt, alles leer → Schlüssel weg, 0 Zeilen → „Nur der Besitzer“, Tippen geht an die Vorschau. `hub-vergiftet.js` vergiftet `hub_stil.sozial` mit. Gegenbeweise `pruefungen/gegen/sozial.py` H1–H3, B1–B3, je gezielt rot. **Fund beim Bau:** `aussehenFp()` kannte die Kanäle nicht — ein nachgeladener Stand hätte die Reihe erst beim nächsten Neuzeichnen gezeigt. **Ehrliche Grenzen:** keine Logos der Plattformen (Markenrecht, §0.1) — Name plus eigenes neutrales Zeichen; ob ein Nutzername wirklich existiert, prüft niemand (die Seite der Plattform sagt es dem Gast); Profile mit Nummer statt Name (facebook.com/profile.php?id=…) werden abgewiesen |
| **Schnellzugriff frei belegen (`hub_stil.schnell` = `{l, w:[{z,t,u,k,s,e,b}]}`, geteilter Block SCHNELL: `schnellSauber`, `SCHNELL_*`; Hub `schnellWahl`/`schnellWege`, neue sgq-Zeichnungen Kalender/Haus/WLAN/Stern/Note/Münze)** | `pruefungen/pruef-schnellzugriff.js` (braucht `dist/`; 115 Proben; `HUB_BASIS=` = dist des alten Stands, `HUB_DIST=` für Gegenbeweise) — Anlass 17.11. (Nutzer: Blöcke der Schnellauswahl einzeln anpassen und verschieben, Grundfunktionen frei wie ein Link zuordnen). Ohne Wahl und mit acht Arten Unbrauchbarem ist die Startseite in fünf Häusern und Choco Premium Zeichen für Zeichen wie der alte Stand; Positivliste (Ziel nur Muster/vorhandene Kachel, Texte ohne `<>"`` ` ``, Kunst/Stil/Effekt nur aus der Liste, Vorgaben werden nicht gespeichert, höchstens 8, unter 2 → Vorgabe, §7); Reihenfolge = Wahl, nicht verfügbares Ziel fällt weg (Serviceruf im Liefermodus), echter Tipp landet auf der Route, https-Ziel im neuen Tab; Layouts raster/gross/liste/kompakt bei 320/390 px, Reihen gehen auf; Stil × Kunst × Haus: Titel ≥ 4,5:1, Zeile mit eigener Mischung gemessen (`messen.js` liest `color(srgb … / a)` nicht), keine Schwarzfläche, Kunst fängt keinen Tipp und reicht nicht unter den Titel (32 %, gemessen — bei Blend 430 px lag der Kalender sonst unter „Tisch anfragen“, 1,76:1); Effekte lebendig/ruhig/aus, reduzierte Bewegung; RTL; klassisches Haus ohne Kunst; Live-Weg ohne Neuladen. Gegenbeweise `pruefungen/gegen/schnellzugriff.py` Q1–Q8 (`NUR=`/`QUELLE_DIST=`), je gezielt rot — **Q7 war zuerst grün**: die Live-Probe änderte auch das Kopfbild, und das zeichnete schon neu (§8.1g F); die Antwort ändert jetzt nur die Wahl. **Ehrliche Grenzen:** `hub_stil` < 2500 Byte (acht volle Blöcke passen, mit vielen anderen Wahlen eng); kopfloses Chromium |
| **Layouts je Seite (`hub_stil.seiten`, `SEITEN_LAYOUTS`/`seitenSauber` im Block SCHNELL, `seitenLayoutSetzen()` → `body[data-seitenlayout]`)** | `pruefungen/pruef-seitenlayouts.js` (braucht `dist/`; 155 Proben; `HUB_BASIS=`/`HUB_DIST=`) — Service (Liste · Kacheln · Groß), Haus (Mitte · Bild 4:3 · Logo links), WLAN/Kontakt (Standard · Mitte), Mein Tisch (Standard · Kompakt); nur Attribut + CSS, kein zweites Markup. Ohne Wahl kein Attribut und jede Seite Zeichen für Zeichen wie vorher (zwei Häuser); mit Wahl derselbe Inhalt; jedes Layout bei 320/390/430 px und RTL ohne Überlauf, Bedienelemente ≥ 44 px, Überschrift ≥ 4,5:1, Wirkung am Bild (Haus MIT Kopfbild, Mein Tisch MIT eingeschaltetem Stammgast — sonst bestünden die Proben leer, §8.1g); Attribut nur auf seiner Seite; Live-Weg: auf „Haus“ sofort, auf Formularseiten beim nächsten Seitenwechsel (`sanftNachzeichnen` lässt den Gast in Ruhe). **Fund beim Bau:** `liveAnwenden` gleicht nur den Inhalt an — das Attribut blieb auf „Haus“ alt; jetzt EINE Stelle `seitenLayoutSetzen()` für beide Wege. Gegenbeweise `pruefungen/gegen/seitenlayouts.py` S1–S5 (`NUR=`/`QUELLE_DIST=`), je gezielt rot — **S5 war zuerst grün**, dieselbe Falle wie Q7: die Live-Antwort ließ das Kopfbild weg. **Ehrliche Grenze:** Speisekarte/Foodroulette haben eigene Wahlen (`karte`, `frStart`); kein freier Seitenbaukasten |
| **Gestalter im Vollbild (`#gwk`, Einstieg „Im Vollbild gestalten“ neben „Ordnen starten“; `GWK`, `gwkAuf/gwkZu`, `gwkOrdnenFertig/Tipp`; Rahmen `data-hv="gestalter"`; im Hub `vorschauOrdnen(an, "schnell")`, `vorschauSchnellWahl`, `ordnenNahe`), Team-Schnellwege (`team_modus.schnell`, `TSW`, `tswSauber`, `#tswLeiste` oben in „Bestellungen“)** | `pruefungen/pruef-gestalter.js` (braucht `dist/`; 88 Proben; `ADMIN_DATEI=`/`HUB_DIST=`/`VORLAGE=`, `GWK_FOTOS=<Ordner>` legt Bilder ab) — Anlass 17.11. (Nutzer: Blöcke einzeln anpassen und verschieben, Grundfunktionen wie Links zuordnen, fertige Layouts, „wie ein Grafikprogramm … Drag and drop im vollen Fenster, das man wieder verlassen kann“). Über den echten Weg (gestelltes `db`, `betriebWaehlen()`, die ECHTE Hub-Datei im Rahmen): Block SCHNELL Board = Hub; echter Tipp auf den Einstieg, das Fenster deckt alles, dahinter `inert`; unverändert sind Speichern und Rückgängig zu (auch ohne gespeicherte Wahl — die Vorgabe ist keine Änderung); Ziehen mit Maus UND CDP-Finger ordnet Vorschau und Entwurf, ein unsichtbarer Weg in der MITTE (Kachel, die es nicht mehr gibt) behält seinen Platz (§7 — der Serviceruf taugt dafür nicht, die Vorschau zeigt ihn), ein Tipp wählt (Zeile markiert, Rahmen im Hub), nichts geschrieben; jedes Feld (Ziel, Titel, Bild, Farbe, Bewegung, Breite, Anordnung, fertige Sätze, Layout je Seite) wirkt sofort im Rahmen, Tippen behält den Fokus, Text ohne `<>"`; Rückgängig je Schritt; „＋ Block“ bis 8; Entfernen erst beim zweiten Tipp; Alt+Pfeil als zweiter Weg; Speichern schreibt NUR `hub_stil` bzw. NUR `team_modus`, frisch gelesen und zusammengeführt (Stand eines anderen Geräts bleibt), zu groß und 0 Zeilen je ein Satz; Escape verlässt nur das Vollbild (§8.1d), Fertig fragt bei Ungespeichertem; Team: Einstieg gesperrt, selbst geöffnet keine Änderung; Team-Board: Mockup statt Hub, Reiter aus `RSB_TAFELN` (zweite Quelle), Leiste nur mit Wahl, für die Rolle ausgeblendete Reiter fehlen, Unbekanntes/Doppeltes fällt weg; 360/390/1280 px hell UND dunkel (Voraussetzung gemessen) ohne Überlauf, ≥ 44 px, 16 px, ein Scrollbereich, ≥ 4,5:1. **Funde beim Bau:** (1) Der Abgleich nach dem Laden (`hvAnwenden` nach 1,6 s) zeichnete den Hub mitten im ersten Zug neu — das gehaltene Element war ersetzt, der Zug ging ins Leere (ein „Wackler“ der Finger-Probe, §8.1r); und `vorschauZeige` rollte die Vorschau mitten im Zug. Jetzt setzen `vorschauSetzen` und `vorschauZeige` während eines Zugs aus (Proben stoßen mitten im Zug an). (2) „Speichern“ leuchtete beim Öffnen ohne Änderung (am Bild gesehen). Gegenbeweise `pruefungen/gegen/gestalter.py` G1–G15 (`ADMIN_QUELLE=`/`QUELLE_DIST=`/`NUR=`). **Ehrliche Grenzen:** kopfloses Chromium, Vollbild gestellt; kein freier Seitenbaukasten (Seiten haben feste Layouts); Team-Schnellwege nur zu Reitern, nicht zu einzelnen Einstellungen (die Gruppen haben keine festen Kennungen); `hub_stil` < 2500 Byte — Entwurf `datenbank/migration-hub-stil-groesser.sql` NICHT eingespielt |
| **Was Personal und Manager sehen (`betriebe.team_modus.bereicheAus`, `RSB`, `rsbSauber`, `rsbAnwenden`, Gruppe `e-bereiche`)** | `pruefungen/pruef-bereiche-rollen.js` (33 Proben; `ADMIN_DATEI=` für Gegenbeweise) — Anlass 14.11. (Nutzer: „der Betreiber soll einstellen können, welche Bereiche das Personal sehen darf und welche der Manager“). Gespeichert werden die AUSGEBLENDETEN Reiter je Rolle (Personal = team + kueche, Manager) in `team_modus` — die Spalte lesen Mitglieder, nicht anon, schreiben darf nur der Besitzer; keine Migration. Über den echten Weg: je Reiter der Leiste ein Schalter (zweite Quelle: die Reiter aus der Datei), Personal und Manager getrennt, der letzte sichtbare bleibt (Satz), „Speichern“ liest `team_modus` frisch und führt zusammen, alles sichtbar → Schlüssel weg, 0 Zeilen → „Nur der Besitzer“; „Bestellungen verteilen“ speichern lässt `bereicheAus` stehen (vorher ersetzte es die ganze Spalte); der Besitzer sieht immer alles; team/kueche/manager: genau die eigenen Reiter fehlen in Leiste oben, unten und „Mehr“, ein Aufruf eines ausgeblendeten landet auf dem ersten sichtbaren, ein ausgeblendeter Startreiter ebenso; Lesefehler/Unsinn/alles ausgeblendet/Liste statt Objekt → nichts ausgeblendet (§7). Gegenbeweise `pruefungen/gegen/bereiche-rollen.py` R1–R7, je gezielt rot — **R2 war zuerst „grün“, weil die Sabotage die Seite mit einem Syntaxfehler tötete und die Prüfung abbrach** (der Runner meldet einen Abbruch jetzt eigens, §8.1g); R7 brauchte eine eigene Probe „Besitzer mit gespeicherten Sperren“. **Ehrliche Grenze:** das ist die ANZEIGE — wer am Board vorbei die Datenbank fragt, bekommt, was die Wachen und Rechte erlauben (Finanzzahlen des Managers: „Zugriffsrechte“, dort fest gesperrt); vor dem ersten Laden des Stands sieht Personal kurz alle Reiter |
| **Bestellzeiten im Board (`hub_stil.bestellzeiten` je Wochentag, `hub_stil.heute` nur für einen Kalendertag; geteilter Block BESTELLZEITEN: `bestellzeitenSauber`, `heuteSauber`, `fensterAm`; Hub `wirksameZeiten`/`wirksamHeute`/`zeitenWoche`; Board-Gruppe „Bestellzeiten“, Zeile `#bzKurz` unter dem Bestellstopp)** | `pruefungen/pruef-bestellzeiten.js` (braucht `dist/`; 59 Proben; `HUB_DIST=`/`ADMIN_DATEI=`/`VORLAGE=` für Gegenbeweise) — Anlass 11.11. (Nutzer: „im Admin Board einstellen, ab wann Bestellungen angenommen werden, falls man länger macht oder früher anfängt“). Vorher galt allein das Markenblatt (`ZEITEN`, beim Erzeugen eingebrannt). Keine Migration (die Schranke von `hub_stil` verlangt nur ein Objekt < 2500 Byte). Gilt für Bestellen UND Anzeige: Pille, „Öffnet …“, Haus-Seite, Reservierungs-Zeiten laufen über EINE Stelle `fensterAm(datum, zeiten, heute)`. Hub, zwei Häuser, Uhr fest (§8.1j): ohne Wahl Markenblatt; Woche 08:00–22:00 → 9 Uhr offen, Pille „bis 22:00“ schon nach dem ersten Laden (Live-Weg über `aussehenFp`); heute bis 01:00 → 23:30 offen, 00:30 am Folgetag offen (Nachtschicht), 01:05 zu; Ausnahme mit gestrigem Datum wirkt nicht; früher anfangen; 12 ungültige Werte (25:00, sechs Zeilen, Text, Objekt, Auszeichnung, von = bis, „8:00“, 31.02., deutsches Datum, Liste) → Markenblatt, nichts läuft; Haus-Seite und Reservieren folgen; Grundeinstellung (12.11., Foto: jeder Tag „Ruhetag“): zuerst `/h/<slug>/zeiten.json` (vom Erzeuger, `bauen.js` legt sie neben den Hub), dann die Kopie in `betriebe.markenblatt.zeiten`, sonst UNBEKANNT — nie „Ruhetag“: Felder leer und offen, ein Satz, „Speichern“ erst bei voller Woche; dieselbe Quelle für die Zeile unter dem Bestellstopp und „Betrieb · heute geöffnet“; „Ruhetag“ blendet die Felder aus; Safari-Modell bei 360 px nichts aus der Karte; Überschrift der Unterseite ohne Fokusring; 6 Gegenbeweise (Ruhetag-Rückfall, `min-width:0`, Ring, `zeiten.json` übergangen, Felder bei Ruhetag, halbe Woche), je gezielt rot. Vorführhaus bleibt rund um die Uhr (Voraussetzung DEMO selbst geprüft — `start-hub.js` überschreibt `ZEITEN` nach dem Laden für JEDES Haus, die Probe stellt das Vorführhaus selbst wieder her); Vorschau übernimmt den Entwurf. Block Hub = Board Zeichen für Zeichen. Board mit gestellter Datenbank: Kachel öffnet die Gruppe (echter Tipp), Zeile unter dem Bestellstopp nennt das heutige Fenster und springt, Felder 16 px/≥ 44 px, Woche vorbelegt aus `markenblatt.zeiten` (Montag zuerst), unverändert gesperrt, „Speichern“ schreibt NUR `hub_stil` zusammengeführt (frisch gelesen), von = bis → Satz und nichts geschrieben, „Zurück zur Grundeinstellung“ nimmt den Schlüssel weg, „Nur heute“ vorbelegt, „1 Std länger/früher“ verschiebt (über Mitternacht), schreibt `heute` mit dem heutigen Datum, „Heute wie immer“ nimmt ihn weg, „Betrieb · heute geöffnet“ folgt, 0 Zeilen → „Nur der Besitzer kann die Bestellzeiten ändern.“, gespeicherter Stand gezeigt, ungültiger gespeicherter → Grundeinstellung; 360/1280 px hell/dunkel ohne Überlauf, Schrift ≥ 4,5:1. **Ehrliche Grenzen:** der SERVER prüft keine Uhrzeit (wie vorher, §7) — eine Bestellung an der Oberfläche vorbei ginge durch; „heute“ ist das Datum im Gerät des Gastes; vor dem ersten Laden der Daten gilt einen Augenblick das Markenblatt; die Lieferung hat eigene Zeiten (`liefer.zeiten`); kopfloses Chromium |
| **Abstände, Überstand, Überlappung, gequetschte Texte im Board (jede Unterseite beider Reiter, Kachel-Übersichten, Hauptreiter)** | `pruefungen/pruef-board-luft.js` (rund 200 Proben — saubere Flächen zählen je eine Zeile; `ADMIN_DATEI=` für Gegenbeweise, `LUFT_FOTOS=<Ordner>` legt je Fund ein Bild ab, `LUFT_BREITEN=` schränkt ein) — Anlass 12.11. (zwei iPhone-Fotos „Bestellzeiten“, Auftrag „unregelmäßige Abstände, gequetschte Texte und Objekte im Board“). Gegenstück zu `pruef-gast-luft`. Jede Unterseite über ihre Kachel (zweite Quelle, ≥ 25, heute 28), dazu Kachel-Übersichten und die Hauptreiter, 360/390/1280 px, hell und dunkel, und das **Safari-Modell** (Zeitfelder ≥ 180 px als `@layer`): nichts ragt über den Inhaltsrand seiner Karte (rollende Bereiche ausgenommen), keine zwei Bedienelemente überdecken sich (> 2 px; absolut aufgelegte Häkchen/Menüs auf einer Kachel ausgenommen), kein Wort breiter als seine Box (Bindestrich und `hyphens:auto` sind Trennstellen), kurze Beschriftungen (≤ 24 Zeichen) höchstens zweizeilig (Zeilen am gesetzten Text gezählt, nicht an der Höhe) und nie mit „…“ gekürzt (lange Zusammenfassungen dürfen), nichts ohne „…“ abgeschnitten, gerahmte Kästen einer Spalte ≥ 4 px auseinander, gleichartige Nachbarn mit Abständen ±4 px, Knöpfe ≥ 44, Felder ≥ 40 px, keine Seite rollt waagerecht. **Messfallen, alle in der ersten Fassung getroffen:** Kinder zugeklappter Bereiche (`overflow:hidden`, Höhe 0) und eines geschlossenen `<details>` haben Maße, werden aber nicht gemalt — gemessen wird das von jedem Vorfahren mit `overflow ≠ visible` beschnittene Rechteck; ein 44-px-Knopf mit kleiner Schrift ist EINE Zeile (die Höhe zählte drei); Überschriften mit Inhalt dazwischen sind keine Nachbarn. Behoben (12.11.): Bestellzeiten (Safari-Breite, Ruhetag-Zeile), Sondergruß von/bis, `.eknoepfe` (zwei Knöpfe untereinander, wenn die Beschriftung sonst dreizeilig würde), `.wahlreihe` (jede Wahl mindestens so breit wie ihr Wort, die Reihe bricht um — `#frOhneWahl` bleibt Raster), Figur-Zeilen ohne Luft, Kachel-Namen „Speiseka…“ (zweizeilig, der Aufklapp-Pfeil fällt am Telefon weg), „Automatisch“ bei 360 px, Zeile „Bestellungen heute“ klebte an „Bestellungen verteilen“, „85 %“ brach vor dem Zeichen. Gegenbeweise L1–L7 + L5b auf Kopien, je gezielt rot — **L5 blieb zuerst grün** (nur den Aufklapp-Pfeil zurückgeholt: er trägt allein nichts, der zweizeilige Name genügt), **und L5b („…“ zurück) ebenfalls**: die Prüfung ließ jedes „…“ durch, also genau den Anlass „Speiseka…“; erst die Regel „kurze Beschriftung ohne …“ macht sie rot (§8.1g). **Ehrliche Grenzen:** kopfloses Chromium, kein WebKit — die Safari-Breite ist nachgestellt, nicht gesehen; dieses Chromium trennt Deutsch nicht („Öffnungszeiten“ bricht bei 360 px ohne Strich, iOS trennt mit Strich); offene Blätter (Gericht, Zuschnitt …) und Küche/Einkauf/Konto/Master sind nicht Teil der Messung |
| **Jeder Knopf: Rückmeldung beim Drücken, Dauer, Kurve, Tippfläche, iOS-`:active` (Gästeseite, Board, Küche, Landingpage, Start, Konto, Master, Einkauf, Rechtstexte)** | `pruefungen/pruef-knoepfe.js` (braucht `dist/`; rund 125 Zeilen — saubere Flächen fassen sich zusammen; `HUB_DIST=`/`ADMIN_DATEI=`/`SEITEN_DIR=`/`KUECHE_DATEI=` für Gegenbeweise, `KNOPF_TEIL=hub,board,kueche,seiten,ruhig` schränkt ein) — Anlass 13.11. (Nutzer, Bild „20 Principles of UX & Animation“: „alle Button-Animationen und Funktionen scannen und verbessern“). Gemessen, was an einem Knopf messbar ist: jeder sichtbare Knopf (button, a, role=button/tab/switch/…, summary) zeigt beim Drücken eine Änderung an sich oder in sich (CDP `CSS.forcePseudoState(:active)`, Übergänge abgeschaltet; Eindrücken per Skript `.druck` über echtes `pointerdown`); Hineindrücken über transform/scale ≤ 200 ms, keine Verzögerung, nichts über 500 ms, keine lineare Kurve, kein `transition: all`, nichts auf Layout/box-shadow/filter; Tippfläche ≥ 44 × 44 (mit ::before/::after; Links im Fließtext ausgenommen, WCAG 2.5.8); jede Seite hat einen touchstart-Horcher am Dokument; reduzierte Bewegung: Rückmeldung bleibt (Tönung). Gästeseite zwei Häuser × zehn Seiten + Detailblatt + Sprachliste, Board alle Reiter und jede Unterseite (Reiter zuerst gezeigt), Küche mit gestellten Bons, neun statische Seiten. Ausnahme namentlich: Tische/Bereiche im Saal-SVG (Tipp wählt sofort, Ziehen beim Einrichten). Behoben (13.11.): Druck-Block je Datei (`scale`), Wippen dehnen ihren Knopf beim Drücken (Quetschen & Dehnen), Küche „Alles/Küche/Theke“ ohne `transition: all` und 44 hoch, Master 280 → 90 ms, „Zeig’s mir“ ohne 90 ms Verzögerung, Chips/Mengen-/Personentasten/Siegel/Schließen/Symbolwahl/Pfeile/Zeitbalken/Fußzeilen auf 44, Logo ohne 0,9-s-Schatten-Übergang, leerer Anruf-Knopf in „Tisch reservieren“ (Haus ohne Telefon) entfernt. 10 Gegenbeweise `pruefungen/gegen/knoepfe.py` (Worktree für die Vorlage, Kopie für Seiten), je gezielt rot. **Ehrliche Grenzen:** Hick/Miller/Jakob/Postel sind Urteile, keine Messung — hier nicht geprüft; kopfloses Chromium, ob iOS das `:active` jetzt zeigt, ist auf keinem iPhone gesehen; offene Blätter des Boards und Konto/Master/Einkauf hinter der Anmeldung nicht gemessen |
| **Langer Tipp ohne Verzögerung (iOS Link-Vorschau, Textauswahl, Doppeltipp): Regel „Tippen ohne Warten“ oben in jeder Seite** | `pruefungen/pruef-tippen-sofort.js` (braucht `dist/`; 73 Proben; `SEITEN_DIR=`/`HUB_DIST=` für Gegenbeweise) — zweite Quelle: jede Datei unter `seiten/` (≥ 12) und der Hub zweier Häuser auf Start, Speisekarte, Auswahl: Regel im Quelltext (`-webkit-touch-callout:none`, Chromium kann es nicht messen), `<html>` touch-action `manipulation`, JEDES sichtbare Bedienelement user-select `none`, Eingabefelder und Links im Fließtext auswählbar; Finger 80/600/1000 ms auf einer Kachel → Seitenwechsel < 120 ms nach dem Loslassen. Gegenbeweis (Regel aus Board-Kopie und Choco-Kopie entfernt): 10 rot. **Ehrliche Grenze:** die Verzögerung entsteht nur in Safari auf iOS, kopfloses Chromium zeigt sie nicht; belegt ist, dass die Abhilfe überall greift |
| **Flüssigglas (schwebende Knöpfe: Zurück, Kopfleiste, Teller-Pfeile, Anleitung, Auswahl-Leiste, Navigation), kleines Glas in der Auswahl („− 1 +“, „Pro Person“, „Als Text teilen“), rollender Teller im Speisekarten-Stil „Teller“ (`tlZeigen`, `.tl-geist`)** | `pruefungen/pruef-fluessigglas.js` (braucht `dist/`; 155 Proben; `HUB_DIST=` für Gegenbeweise) — Anlass 13.11. (Foto, Teller-Stil: „die Kugel ist zu schnell weg … smooth aus dem Bild“, „der Hintergrund soll klar zu sehen sein, verzerrt und verschwommen; Licht, das sich leicht bewegt“; dann „Auch diese Buttons“). **Teller** (CDP-Finger, beide Richtungen): ein Abbild des alten Tellers rollt weiter — entfernt sich in jedem Bild, bleibt bis 80 % des Weges deckend, liegt am Ende ganz außerhalb, Drehung = Weg / Radius, danach entfernt; der neue rollt von der anderen Seite herein (gezählt erst ab dem ersten Bild mit Abbild — davor zieht der Finger den Teller selbst); nur transform/opacity, kein Seitenüberlauf, Pfeile über dem Abbild, reduziert kein Abbild. **Glas**: 45–80 % deckend, Weichzeichner ≤ 10 px, Sättigung ≥ 180 %, Lichtfleck `::before` atmet nur über opacity, wandert beim Rollen (`--glas-x`); der Hintergrund kommt DURCH (Fläche dahinter Rot → Blau färbt das Glas am gemalten Bild); ohne `window.chrome` keine SVG-Verzerrung, mit ihr `url(#glasLinse)` im `backdrop-filter`; reduzierte Transparenz deckend. **Kleines Glas** (zwei Häuser × hell/dunkel × reduzierte Transparenz): Weichzeichner, durchscheinend, Lichtfleck wandert, Schrift ≥ 4,5:1 auf dem Glas über ihrer Karte, Tippfläche ≥ 44 px. Schrift auf großem Glas: `pruef-glas` (gegen Schwarz UND Weiß dahinter — „Zurück“ brauchte 78 % statt 62 %), Schürze: `pruef-blatt-zu`, Navigation/Leiste: `pruef-start-premium` (beide lesen seither `color(srgb … / a)`). Gegenbeweise `pruefungen/gegen/fluessigglas.py` F1–F5 (kein Abbild, Navigation deckend, Licht atmet nicht, Mengenwahl ohne Glas, ohne Licht), je gezielt rot. **Fund in der eigenen Probe:** die Rot-Blau-Fläche lag zuerst ans Ende des `body` gehängt UNTER einem deckenden Nachbarn — das Glas sah den Nachbarn, „rot = blau“ (§8.1g); sie steht jetzt direkt vor dem Glas auf seiner Stufe. **Text beim Tellerwechsel (15.11., Foto: „der nächste Text soll langsam erscheinen, smooth und dezent statt plump aufploppen“)**: der alte Text bleibt als Abbild (`.tl-schatten`, inert, ohne Ziele) und weicht in 220 ms nach oben aus; der neue kommt gestaffelt — Name Wort für Wort (`.tl-wort`, wachsende Verzögerung), dann Beschreibung, Preis, Beläge —, nur transform/opacity, jede ≤ 700 ms, nach ≤ 1,3 s ruhig und ganz sichtbar; zwei schnelle Wechsel → ein Abbild, richtiger Name; reduziert sofort da. Gegenbeweise `pruefungen/gegen/teller-text.py` T1–T4, je gezielt rot. **Ehrliche Grenzen:** kopfloses Chromium; Safari kennt die Verzerrung nicht (dort nur Weichzeichner, Farbe, Rand und Licht); auf keinem iPhone gesehen |
| **Ladeschirm als Brücke: nach dem Schirm lädt nichts mehr nach (Bilder, Zeichen, Abspieler, Schriften), Film-Lager, kein Neuaufbau beim Rollen (`STUFE1_FOLGE`, `LADE_SCHLEIER_VOR`, `bzEinlagern`/`bzAusLager`/`bzAnlauf`, `aktionAnzeigen`)** | `pruefungen/pruef-app-gefuehl.js` (36 Proben; `HUB_DIST=` für Gegenbeweise, `APP_NUR_MESSEN=1` druckt nur die Tabelle, `APP_GERICHTE=100` eine große Karte) — Anlass 15.11. (Nutzer: „der Ladebildschirm ist keine Deko, er soll als Brücke dienen … wie eine App … beim Scrollen wird immer neu geladen“). Der WEG eines Gastes, CPU 4-fach, Antworten über CDP `Fetch` mit Cache-Control: erster Besuch UND Neuladen im Besuch, zwei Häuser, nach dem Schirm jede Seite öffnen und bis unten rollen. Vorher (gemessen, Schleier-Weg): 13–26 Bild-Anfragen beim ersten Wechsel, ~70 beim Rollen, 6–9 von 10 Zeichen ohne Film nach 300 ms. Jetzt: 0 Bild- und 0 Zeichen-Anfragen, jedes sichtbare Zeichen belebt, derselbe Film läuft nach der Rückkehr weiter, keine Datenabfrage auf dem Weg. Gegenbeweise `pruefungen/gegen/app-gefuehl.py` A1–A4, je gezielt rot — **A5 (Hausschriften abwarten) blieb GRÜN** und ist gestrichen: die gestellten Schriften sind beim Schließen ohnehin da, das Abwarten ist also nicht einzeln als tragend belegt (§8.1g). **Gemessen und verworfen:** ein Seiten-Zwischenspeicher — der Neuaufbau einer Seite kostet bei CPU 4-fach 20–50 ms. **Funde beim Bau:** die Probe zählte Chips, die seitlich außerhalb des Bildes liegen (und nie starten); die eingebauten Beispielfotos liegen lokal nicht vor (nur Bilder aus dem Eimer zählen); ein `1 von 3`-Flackern des 300-ms-Werts unter Last. **Ehrliche Grenzen:** kopfloses Chromium, gestellte Antworten, kein Mobilfunk, kein iPhone |
| **Kategorien-Leiste bleibt beim Hinzufügen stehen (`katSpion`, `katLetzte`, `CHIPS_LAGE`)** | `pruefungen/pruef-speisekarte-leiste.js` Abschnitt „Die Leiste bleibt beim Hinzufügen stehen“ (`HUB_DIST=` für Gegenbeweise) — Anlass 13.11. (Fotos: „die Kategorien-Leiste rollt immer nach rechts, wenn man etwas ausgewählt hat“). Gemessen: Leiste von Hand gewischt, Gericht geöffnet, „Zur Auswahl“ → 0 → 707 px. Drei Schichten, jede einzeln belegt: `katSpion()` rollt nur bei echtem Wechsel von Kategorie oder „klebt“ (L1), misst nicht bei offenem Blatt — `body.fest` stellt die Seite fest, „oben“ ist dann eine andere Kategorie (L2, gemessen in Choco: Sprung auf „Für die Runde“, 842 px), ein Neuaufbau von `#inhalt` behält die Lage (EIN Beobachter, §4.5; L3). Probe: Leiste auf 150 px, dann „+“, Blatt, frische Leiste, 8 px Rollen — in JEDEM Bild 900 ms lang 150 (rAF), beide Häuser, 360 px; die Kategorie der Probe ist die längste der hinteren Hälfte (bei einer kurzen wäre schon nach 8 px Rollen die nächste „oben“), nur der Blatt-Weg nimmt die kurze achte, an der gemessen wurde. Gegenbeweise `pruefungen/gegen/leiste-steht.py` L1–L3, je gezielt rot — L2 seit der neuen Sperre (15.11.) zwei Gürtel: die Seite bewegt sich unter dem Blatt nicht mehr; belegt, indem die Ausnahme UND die alte Sperre zusammen zurückgehen. **Zittern beim Rollen (15.11.)**: Abschnitt „Die Leiste zittert nicht beim Rollen“ — zwei Häuser × 360/390 px mit Liefer-Schalter (`kw-eng`, wie auf dem Foto): eine fremde Änderung unter `#inhalt` setzt die Lage DERSELBEN Leiste nicht zurück (gemerkte Lage absichtlich anders, Setter gezählt); CDP-Finger mit Schwung über ~4000 px: die klebende Leiste steht in jedem Bild an derselben Höhe, rollt seitlich nur vorwärts, nichts setzt `scrollLeft` von außen, nichts wird an `<html>` geschrieben (Voraussetzung: die Geste rollt, die Leiste klebt). Gegenbeweise `pruefungen/gegen/leiste-zittert.py` Z1 (alter Beobachter), Z2 (Licht an `<html>`, auch in `pruef-fluessigglas`), je gezielt rot. **Zweite Meldung (16.11.)**: Abschnitt „Kein Flattern an der Klebekante, kein Glas auf dem Telefon, kein Messen je Bild“ — Lage pendelt 40 Bilder 1–3 px um die Kante: „klebt“ schaltet nie um, die Breite bleibt, 30 px davor klebt sie nicht mehr; 60 Rollbilder ohne Kategorie-Maß und ohne Stil der Leiste (Voraussetzung: erst ganz durchgerollt — ein nachladendes Foto ändert eine Zeilenhöhe, das ist berechtigtes Neumessen); `?glas=aus` → nichts Klebendes mit backdrop-filter, ohne Angabe und `?glas=an` bleibt das Glas. Gegenbeweise Z3 (kein Spiel), Z4 (Messen je Bild), Z5 (Glas auf dem Telefon). **Dritte Meldung (18.11.)**: kein Streifen hinter der Leiste (keine Fläche, kein Glas, kein Schatten), sie klebt unter Pille und Zentrale über die ganze Breite, „Zurück“ springt nie hinein; vor, an und hinter der Klebekante ändern sich Leiste, body, Breite, Grund und Pille nicht; ein Sprung hält sein Ziel bis `scrollend`. Gegenbeweise Z3 (Umschalten zurück), Z5 (Streifen zurück), Z6 (Ziel nur 900 ms), Z7 (kein Nachrollen), je gezielt rot. **Vierte Meldung (21.11., Video vom iPhone, Sägezahn ≈ 4 px)**: Abschnitt „Kein verschobener Vorfahr einer klebenden Leiste“ — zwei Häuser, nach einem echten Seitenwechsel (die Einfahrt läuft) und gerollt: jedes klebende Element in `#inhalt` ohne eigene Verschiebung, jeder Vorfahr bis `<html>` ohne transform, will-change: transform, filter und Animation; Gegenbeweise Z8 (Einfahrt wieder `both`), Z9 (`translateZ(0)` an der Leiste). **Zweiter Fund derselben Messung:** ein Sprung zu einer fernen Kategorie landete eine zu weit — während des Gleitens fielen oben Fotos weg (Seite ~1000 px kürzer), das vorher berechnete Ziel stimmte nicht mehr, die Leiste rollte 150 → 844 px. Beim Ende des Gleitens prüft `scrollend` jetzt, ob die angetippte Kategorie oben steht, und rollt EINMAL nach; stößt die Seite unten an, hält die Markierung den angetippten Chip, bis der Gast selbst rollt. **Ehrliche Grenze:** am iPhone nicht gesehen; ein Seitenwechsel beginnt die Leiste wie bisher vorn; Safari kennt `scrollend` erst in neueren Fassungen — dort gibt ein Finger oder spätestens 2,5 s das Ziel frei |
| **Anmeldung, Sperre, Board-Zugang** | `pruefungen/pruef-admin-login.js` — drei Fehlversuche, richtiges Passwort bleibt trotzdem draußen, Freischaltung, und der Fall „Migration fehlt noch" |
| **Anmeldung an Küche, Konto, Master; Rolle im Master; „Neues Passwort“ nach dem Reset-Link** | `pruefungen/pruef-sperre-ueberall.js` — jede Tür fragt die Sperre VOR dem Login (gesperrt/falsch → kein Login-Versuch, fehlt → niemand ausgesperrt), Master wirft Nicht-Master hinaus (auch bei gemerkter Sitzung), der Reset-Link zeigt in Board, Konto UND Master das Passwort-Formular — Adresse und Ereignis EINZELN geprüft; Master: „Passwort vergessen?“ auf der Seite selbst (Rücksprung auf diese Adresse, kein Versand ohne Adresse, „not authorized“ als Satz), nach dem Link nie das Dashboard vor dem neuen Passwort, keine echte Adresse als Platzhalter auf irgendeiner Seite (§8.1n) |
| **Master-Board: Zugänge-Übersicht (`master_zugaenge`)** | `pruefungen/pruef-master-zugaenge.js` — echte Zugangs-Zeilen (Betrieb, E-Mail, Rolle, letzter Login, Status) erscheinen als Karten, Login- UND PIN-Sperre je eigens benannt aber gleich dringlich einsortiert, unbestätigt/Master/ohne-Betrieb einzeln erkennbar, leere Antwort zeigt einen Satz statt „0 Konten“ oder Absturz, fehlende Migration (`42883`) zeigt, welche fehlt, statt der rohen Postgres-Meldung |
| **Startgrafik (Maskottchen, Wunderbox, Teller, Sticker, Botschaft), Schweben der Auswahl, Glas-Knopfzeile, Speisekarte mit Kopfkarte/Highlights/Pillen, Board „Kopf der Speisekarte“, „Beliebt“-Schalter** | `pruefungen/pruef-startgrafik.js` (braucht `dist/`) — **Erzeuger** im Wegwerf-Verzeichnis: unbekannte Figur/`__proto__`/fremder Schlüssel (auch in `karte`)/Sticker über 26/Tag in Botschaft und Text/Zeichenkette statt Objekt/ohne Premium → laut abgelehnt, geschrieben wird genau figur/sticker/botschaft/karte, ohne Angabe nichts; **Startseite** 360/430 px: Grafiken da, keine schwarze Fläche (SVG füllt ohne Regel mit Schwarz, §8.1e), das Maskottchen nicht im Kreis des Siegels (gemalte Fläche, nicht der Rahmen), Kunst fängt keinen Tipp, Kachelschrift ≥ 4,5:1 am Textrechteck, kein Titel bricht im Wort; **Schweben**: Fotos schweben, nur transform/opacity, Einflug nur bei neuem Stand (§4.1), neues Gericht → wieder, reduziert nichts; **Glas**: Weichzeichner ≥ 16 px und ≤ 45 % Fläche über dem Kopfbild, ≥ 85 % nach dem Wegrollen, Zeichen ≥ 3:1; **Speisekarte**: Kopfkarte = Markenblatt UND `hub_texte.karte_*` schlägt das Markenblatt, Tag bleibt Text, gekürzt auf die Grenzen der Migration (zweite Quelle: CHECK-Text), Highlights jedes Gericht genau einmal, Abzeichen nur bei `beliebt:true`, Pillen mit Zeichen (Allergen-Klartext aus `ALLERGEN_NAMEN`, höchstens zwei plus „+n“, Cola ohne Angabe = keine Pille), Preis über dem Plus; **Sprachen** en/ar: Sticker, Botschaft, Kopfkarte, Kopfzeile aus dem Wörterbuch (zweite Quelle `TEXTE`), RTL; **Board**: vier Felder mit maxlength = CHECK der Migration, Tippen → Vorschau auf der Speisekarte, „Übernehmen“ behält Slogan/WLAN/eigene Texte, leeres Feld entfernt den Schlüssel, „Auf Vorgabe zurück“ lässt das WLAN; **Beliebt-Schalter nur, wenn die Spalte in den gelesenen Zeilen vorkommt**. Gegenbeweise im Worktree (20 Sabotagen, jede per Zählung belegt). **Ehrliche Grenzen:** die Grafiken sind Nachzeichnungen des Entwurfs, nicht seine Originale; kopfloses Chromium, neutrale Testbilder, kein Gerät (Glas-Look nicht auf einem iPhone gesehen); `gerichte.beliebt` und der CHECK `hub_texte_karte` (`migration-karte-kopf.sql`) sind seit 25.10. live; bis ein Gericht im Board als „Beliebt“ markiert ist, zeigt eine echte Karte keine Highlights; der Name im Kopf der Unterseite wird bei schmalen Telefonen mit „…“ gekürzt (die Leiste braucht Platz); ein Haus ohne Startgrafik hat auf einem rein weißen Kopfbild weiter kein Polster hinter dem Slogan (vorbestehend) **Schnellzugriff-Kunst (16.11., Nutzer: „wirken wie die Zeichnung von einem kleinen Kind“):** Rad (Foodroulette), Tischglocke (Serviceruf), Gedeck (Karte ohne Foto) und Herz (Auswahl ohne Foto) in EINER Sprache — keine Gesichter, Hände, Schilder oder Sterne, Metall und Akzent aus dem Haus (`--sgq-*` auf `.sgq-art`, aus Bandschrift/Gold/Band/Rot: Choco rosé, Blend cyan), eigene ids/Klassen `sgq…` (`sgkG` gehört der Krone — §1.1). Abschnitt „3b“ der Prüfung: alle vier da, kein `<text>`, keine Hex-Farbe im Zeichnungstext, Akzent je Haus verschieden, Kachelschrift ≥ 4,5:1 und höchstens ein Zehntel des Titels überdeckt (Kunst ist 38 % breit; bei 46 % lag der Rand des Rads unter „Foodroulette“), nur transform/opacity, ≤ 6 laufende, jede ≥ 3 s, Einflug nur beim ersten Zeichnen (§4.1, Flag `sgqEingeflogen` über `animationend`; bei offenem Ladeschirm erst nach `ladeschirm-zu`), Drücken senkt den Knopf 3 px, reduzierte Bewegung still. Gegenbeweise `pruefungen/gegen/schnellkunst.py` S1–S8, je gezielt rot. **Fund beim Bau:** die Probe maß während des Einflugs 1,83:1 (Herz noch unterwegs) — sie wartet ihn jetzt ab; das Gedeck erscheint nur, wenn es im ganzen Haus kein Foto gibt (die Gerüst-Karte trägt Beispielfotos), die Probe stellt `karteFoto` dafür um. **Folge für `pruef-startlayout`:** seit dem Vorladen aller Seiten (Foodroulette zeigt dieselben Adressen) sagt „geladen“ nichts mehr über die Speisekarte — „produktbild aus“ misst jetzt, ob ein Foto Fläche belegt. **Ehrliche Grenze:** „seriös“ ist ein Urteil — belegt sind Einheitlichkeit, Farbbindung, Lesbarkeit, Ruhe; Maskottchen, Sticker, Krone und Erdbeer-Riegel der Botschaft sind NICHT umgezeichnet |
| **Abholen als dritte Bestellart (Board-Schalter, Küche, Hub-Chip, Warenkorb, `bestellung_abholen`)** | `pruefungen/pruef-abholen.js` (braucht `dist/`) — Naht gegen die Signatur in `migration-abholen.sql`, Reihenfolge Abholen · Lieferung · Vor Ort, nur Premium und nie am Tisch, Zeitfenster geprüft, Zahlung nur vor Ort, Bestellpass „bitte abholen“, Küche/Board-Karte mit Name/Telefon/Zeit, Board schreibt `liefer.abholen` ohne fremde Schlüssel zu löschen (`lfSichern`), Herkunft Abholung ≠ Lieferung; 18 Gegenbeweise im Worktree (S1–S18, jede rot). DB: `pruefungen/pruef-tischpflicht-lokal.sh` (lokales Postgres 16, echte Funktionen, Tischpflicht-Befund §2.3i) |
| **Lieferung, Liefereinstellungen, /liefern** | `pruefungen/pruef-liefern.js` (braucht `dist/`) — Board, die drei Absagen im Hub, die Naht, der **Liefer-Schalter im Kopf** (echter Tipp schaltet liefermodus UND das Adressformular im Warenkorb, Name blitzt auf und verschwindet, Tipp auf das Gewählte ändert nichts, Pfeiltasten, Name passt in jeder Sprache, am Tisch/ohne Lieferung kein Schalter, außerhalb der Zeit nennt er die Uhrzeiten), die Bewegung (nur transform/opacity, Symbolkopie im Daumen MITTEN im Gleiten deckungsgleich, schnelle Tipps: der letzte gewinnt, reduzierte Bewegung sofort am Ziel), Kontrast von Symbol und Name je Haus, Tag und Abend (Spur mit dem Grund darunter GEMISCHT, `color(srgb …)` gelesen) — **Name im geschlossenen Zustand (26.10.)**: die Pille misst, was `lwNameText("liefern")` je Sprache wirklich setzt (Voraussetzung: Lieferung ist zu), nicht ein Wort, das die Probe kennt; der Satz ist KURZ gehalten („Zurzeit zu“, nicht „Gerade geschlossen“) |
| **Kopf als Kommandozentrale (fest oben rechts), Öffnungs-Pille unter dem Siegel (schlicht, EINE Farbe), kein Glanz, wenig Text** | `pruefungen/pruef-kopfzentrale.js` (braucht `dist/`) — alle Häuser 320–1280 px, Uhr UND Zeiten fest (§8.1j): Licht/Bestellart/Sprache in EINER Leiste mit eigenem Rand und Glas, Knöpfe darin randlos ≥ 44 px; seit 17.10. fest oben rechts an der Spalte (bleibt nach dem Rollen stehen), deckt weder Siegel, Pille noch Slogan; kein `.glanzflug`; Gruß nicht im Bild (h1 bleibt für Vorleser), Slogan sichtbar; Pille mittig unter dem Siegel, rund, ≥ 34 px; die Kategorie-Leiste der Speisekarte endet vor der Leiste (`--kw-frei`, `pruef-speisekarte-leiste`: kein Chip darunter); geschlossen: hohler Ring, Anteil der Linie aus ZEITEN nachgerechnet (07:30 zwischen 00:30 und 10:30 = 0,7, zwei Stunden später 0,9) UND am gemalten `scaleX` abgelesen; offen: Punkt atmet (nur transform/opacity), ein Satz ohne Einzelbuchstaben; **EINE Farbe** (Wunsch 10.10.: „ohne rgb colors“): jede gemalte Farbe der Box — Schrift, Grund, Rand, auch `::before/::after` — hat den Farbton der Bandschrift; ein Verlauf nur, wenn JEDER Halt Bandschrift oder durchsichtig ist (das umlaufende Licht der Pille) (Gegenbeweis: Gold statt Bandschrift → rot); Schrift ≥ 4,5:1; Arabisch oben links; reduzierte Bewegung: nichts läuft |
| **Aufklappende Flächen (Sprachliste, Detailblatt, Foodroulette-Ergebnis), Kopf, Guss/Laternen, neue z-index-Ebenen** | `pruefungen/pruef-ueberdeckt.js` (braucht `dist/`) — alle Häuser 360–1280 px, Tag/Abend, Arabisch: jede sichtbare Textzeile der Fläche wird an ihrer Mitte gegen die MALREIHENFOLGE gemessen (`pointer-events:auto` für die Messung, sonst übersieht `elementFromPoint` den Guss), weggerollte Zeilen ausgenommen; jede Fläche über den echten Griff geöffnet und „ist offen“ selbst geprüft |
| **Premium-Startseite (Markenblatt `startstil:"premium"`): Foto-Kopf, Bestellart-Chips, Bildkarten, Auswahl-Leiste mit Vorschau, Hauptnavigation** | `pruefungen/pruef-start-premium.js` (braucht `dist/`; Werkzeug `pruefungen/werkzeug/start-hub.js` stellt Kopfbild, Kachel-Foto, Gerichte mit Foto, Korb, Lieferung, Uhr UND Zeiten, §8.1j) — Choco (Schalter im Markenblatt), Blend (nur für die Probe), Nordstern als Kontrolle ohne Schalter: Hierarchie Siegel < Pille < Slogan < Chips < erste Karte, nur echte Wege (Chips nur bei Lieferung und ohne Tisch, kein „Abholen“; Service-Karte nur am Tisch), Zahl/Summe/Fotos aus dem Korb und der Karte, leerer Korb ohne Zahl/Foto; echte Tipps auf Chips (auch Pfeiltaste), Pille → „Alles über uns“, Karten, Tabs (aktiver Tab folgt); Navigation nur auf Start/Karten/Bestellungen/Mein Tisch; **Kontrast hinter Slogan, Pille und Chip am gemalten Bild** (Schrift unsichtbar, schlechtester Bildpunkt, helles UND dunkles Testbild × Tag/Abend); 320–1280 px: kein Überlauf, Karten ganz im Bild, Chips ≥ 44 px, **ganz unten endet der Inhalt über Leiste UND Navigation** (Messfühler an den Inhaltselementen — an der Fußzeile selbst gemessen zeigte die erste Fassung einen Wert, den der Rand der Box bestimmte), Streifen über der Navigation; Arabisch (übersetzt, gespiegelt), Englisch; reduzierte Bewegung; fremde/http-Banner-Adresse und Anführungszeichen nicht übernommen, Foto lädt nicht → Fläche bleibt; Schalter aus → keine Premium-Teile. **Altprüfungen und das Haus mit Schalter:** `pruef-kopfbild`, `pruef-kartenstil` („liste“ bytegleich), `pruef-liefern` (Schalter im Kopf) und `pruef-bewegte-zeichen` messen Choco in KLASSISCHER Form (`MARKENBLATT.startstil="klassisch"` nach dem Laden — die klassische Geometrie bleibt bewacht, der Premium-Kopf gehört dieser Prüfung); `pruef-startseite`, `pruef-kopf` und `pruef-speisekarte-leiste` kennen die Premium-Struktur (Bildkarten ohne Glas, Titel in der Kopfkarte); `pruef-lichtliste` wählt für „Tipp daneben“ einen Punkt im Slogan außerhalb der offenen Liste; `pruef-uebersetzung` führt `startstil` namentlich als Nicht-Text. Fund beim Regressionslauf: Gruppenüberschrift mit `margin-top:4px` stand wegen des 8-px-Spielraums von `katJetzt()` schon oben als „aktuell“ (`pruef-speisekarte-leiste`), Kopf mit Verlauf ohne `background-color` lieferte der Lesbarkeitsprüfung den Seitengrund. Klassische Häuser: Auszeichnungstext der Startseite vor/nach bytegleich (einmalig verglichen, Basisstand im Worktree). Gegenbeweise im Worktree. **Ehrliche Grenzen:** neutrale Testbilder statt echter Fotos, kopfloses Chromium, keine Geräte; Safe-Area-Abstand unten nur als `env()` gerechnet, nicht auf einem iPhone gesehen; die Referenz-Illustrationen (Maskottchen mit Schokolade, Wunderbox, Sticker) sind keine Projekt-Assets und nicht nachgebaut |
| **Speisekarte der Premium-Startseite: Kopfkarte, Suche als Pille, Kategorie-Chips, Produktkarten, Allergen-Pille, Mengen** | `pruefungen/pruef-speisekarte-premium.js` (braucht `dist/`; Messhelfer `pruefungen/werkzeug/messen.js`; Datenzeilen über `opt.zeilen` in `start-hub.js`) — Choco und Blend (nur für die Probe): Preise, Namen, Merkmale und Allergene werden aus den **nachgestellten Zeilen** gelesen und im Bild verglichen (Preise bewusst NICHT die Vorgabe); Kategorien dynamisch (Alle · Süßes · Getränke); **Allergen-Pille nur aus der Zeile** (zwei → „Allergene · 2“, eines → sein Name, title nennt alle, Zeile ohne Angabe → KEINE Pille, Detailblatt „noch nicht hinterlegt“ ohne einen Stoff); Suche (Treffer, kein Treffer → Satz, Löschen-Kreuz **nach dem Tippen** angeklickt, §3.12), Filter Vegan/Vegetarisch/Zurücksetzen; „+“ legt hinein, Regler 1→2, Summe = Zeilenpreise × Menge, zweimal „−“ nimmt heraus, Leiste kommt und geht; Detailblatt auf/zu per Escape; Kopfkarte mit Banner der Kachel, ohne irgendein Foto kein Bildkasten, http-/fremde Adresse nicht übernommen; **Titel und Zeile ≥ 4,5:1 am schlechtesten Bildpunkt auf hellem UND dunklem Foto, Tag UND Abend**; Fotos laden nicht / Datenbank 500 → Karten und Suche bleiben, keine JS-Fehler; 320–1280 px: kein Überlauf, Chips ≥ 44, Suchfeld ≥ 48, Filterknopf 44 × 44, Plus/Regler ≥ 44 und in der Karte, Textspalte ≥ 100 px, ganz unten über Leiste und Navigation; gerollt: Chips kleben und jeder ist antippbar; Arabisch gespiegelt; reduzierte Bewegung; Schalter aus → Titel als h2 wie vorher, keine Pillenreihe. **Ehrliche Grenzen:** neutrale Testbilder, kopfloses Chromium, kein Gerät; die Live-Zeilen kennen kein „Beliebt“ (nur das Gerüst) — der Chip erscheint also nur im Gerüst; der Name der Kopfkarte kommt aus der Kachel und wird nur übersetzt, wenn er im Wörterbuch steht; die Stile Bühne/Raster/Flink behalten ihr altes Bild |
| **Layout je Haus (`startlayout`: Profile standard/bistro/cafe/bar, sieben Regler), Premium-Aufbau je Kunde** | `pruefungen/pruef-startlayout.js` (braucht `dist/`) — Regler und Profile aus dem Gerüst gelesen (zweite Quelle, nichts abgeschrieben); **Standard = unverändert**: ohne Angabe, mit `{}`, mit `profil: standard`, mit lauter Standardwerten und mit „bistro, aber jeder Regler zurück auf Standard“ kein Attribut `data-pl-…` und dieselben Maße wie ohne Angabe (Startseite und Karte); jeder Regler am gemalten Bild: Ecken (Wege-Karte, Begleiter, Chips, Suche, Kategorien, Speisekarte, Bildecke, Auswahl-Leiste, Tab), Kopf (niedriger, Logo 76 px, Knopfzeile deckt nichts), Wege (Bildfläche 64/56 px), Dichte (Polster 9, Abstand 8, Bild 76; Plus bleibt ≥ 44 px in der Karte), Produktbild rechts/oben/aus (kein Überlapp; bei „aus“ werden die Fotos nicht geladen — am `<img>` gemessen, nicht an den Anfragen, weil Auswahl-Leiste und Kopfkarte dasselbe Foto laden), Chips aus (der klassische Schalter oben ist da, ≥ 44 px, und ein echter Tipp schaltet auf Lieferung), Navigation schlank (Name bleibt für Vorleser, nicht `display:none`; Reserve folgt `--nav-h`) und aus; Profile = nur die Abweichungen vom Standard; ein Regler schlägt das Profil; **ungültig setzt nie ein Attribut** (Anführungszeichen, `__proto__`, `constructor`, Zahl, Liste, fremder Schlüssel, Groß-/Kleinschreibung, null, Zeichenkette/Liste statt Objekt; ein ungültiger Teil fällt auf das PROFIL zurück); klassischer Hub und „Premium aus“ tragen nichts; jedes Profil × Start/Karte × 360/390/430/1280 px: kein Überlauf, Tapflächen ≥ 44 px, nichts abgeschnitten, der Name liegt nie unter dem Plus; Arabisch spiegelt „rechts“; **Erzeuger** (in einem Wegwerf-Verzeichnis): lehnt unbekanntes Profil/Wert/Schlüssel/Nicht-Objekt/fehlendes Premium laut ab, schreibt genau das Angegebene, ohne Angabe steht nichts im Hub. Gegenbeweise im Worktree (14 Sabotagen, jede rot). Klassische Häuser und Choco ohne Angabe: Auszeichnungstext vor/nach bytegleich. **Ehrliche Grenzen:** kopfloses Chromium, neutrale Testbilder, kein Gerät; die Profile sind Vorbelegungen für den Betreiber, im Board stellt der Wirt sie nicht ein |
| **KI-Nutzung (Token, Bilder, Euro) je Betrieb, Budget, Preise; Master-Board „KI-Nutzung“; `uebersetzen` mit wählbarem Modell** | DB: `pruefungen/pruef-ki-nutzung-lokal.sh` (lokales Postgres 16: Modell + `migration-ki-nutzung.sql` + `datenbank/pruef-ki-nutzung.sql`, zurückgedreht, 53 Proben, Runner zählt Zeilen gegen Proben) — kein Recht von anon/authenticated auf die drei Tabellen (alle sieben Rechte), fünf Funktionen nur für authenticated, genau eine Fassung je Funktion, Betrieb kommt aus der Mitgliedschaft (fremder Betrieb → 0 Zeilen), Preis vom Server (Preiswechsel rechnet nur Offenes nach), Form (Funktion, Modell mit Anführungszeichen, 400 001 Token, negativ, 5 Bilder, NULL), Budget (weich/hart/Warnung/ohne, nie Beträge an den Betrieb, Vormonat zählt nicht), Master-Auswertung (Zeitraum, Filter, kein Recht), Cascade. Edge: `pruef-ki-nutzung-edge.js` führt die echten `uebersetzen`/`gericht-bild` aus, `pruef-beleg-lesen.js` Abschnitt 5 `beleg-lesen` — Standardmodell: Anfrage **Zeichen für Zeichen** die von vor der Änderung (`git show 83ad407`); jedes Modell aus `MODELLE` einzeln (Opus 5.5/Sonnet 5.5/Haiku 5.5 ohne erzwungenes Werkzeug, Haiku ohne Ersatz), sieben ungültige Werte → Standard; Reihenfolge Recht → Budget → Kontingent → Claude → Buchung; Token beider Anläufe summiert, auch bei Ablehnung; Buchungsfehler blockiert nie, meldet `gebucht:false`; Naht zur SQL (Parameter, Preis-Seed). Board: `pruef-master-ki.js` — Zeitraum mit Uhr fest (Jahreswechsel, 31.3.), Summe/Aufrufe/Token, fünf Stände, Balken, Name nur als Text, Budget „7,5“/leer/Unlesbares nie gesendet, Preise (Eingabe und Ausgabe gehören zusammen), CSV mit Formelschutz, fehlende Migration als Satz; Kontrast ≥ 4,5:1 (daran fielen `.z-meta`, `.stand.s-aus`, `.stand.s-gesperrt` auf Glaskarten, 3,78/3,25/4,13:1 — mitgezogen für das ganze Master-Board). Gegenbeweise im Worktree (DB 8, Edge 14, Board 11, jede rot; Sabotage per Zählung belegt). **Ehrliche Grenzen:** nie gegen echte Anthropic-/fal-API gelaufen; Migration seit 25.10. live (Lesefragen vorher, Signaturen/Rechte nachgelesen, Probe live zurückgedreht: Buchen im eigenen Betrieb ok, fremder Betrieb/falsche Funktion/Modell mit Anführungszeichen/zu große Menge als Grund statt Ausnahme, Master-Funktionen für Inhaber `kein_master`, Tabellen für authenticated und anon zu); Funktionen `uebersetzen` v9, `beleg-lesen` v3, `gericht-bild` v3 ausgerollt (das vorherige `gericht-bild` v2 stammte von vor dem CORS-Fix `x-client-info`); Preise stehen leer (Euro, vom Master einzutragen); Token-Kosten der Anleitung sind Schätzungen |
| **Spaltenrechte auf `bestellungen` (Kürzung von UPDATE auf die Zustands-Spalten), Wegeliste der Schreibwege** | `pruefungen/pruef-bestellungen-schreibwege.js` — hält Quelltext (Board, Küche, Hub, Edge) ↔ Wegeliste ↔ GRANT der Migration gegeneinander **in beide Richtungen**: jede Spalte, die ein Weg setzt, steht im GRANT; jede Spalte im GRANT wird von einem Weg gesetzt; die Zählung der Schreibstellen (3 im Board, 1 in der Küche, 0 im Hub/Edge) wird rot, sobald eine neue dazukommt. DB: `pruefungen/pruef-bestellungen-spaltenrechte-lokal.sh` (Modell mit UPDATE auf die ganze Tabelle wie live, 21 Proben): neun Spalten ja (Zeilenzahl 1), zehn verbotene nein (permission denied UND Wert unverändert), gemischter Satz ganz abgewiesen, fremder Betrieb 0 Zeilen, Team nur Zustand, anon nichts, security-definer-Funktion ändert weiter die Summe, Trigger des Aufrufers braucht kein Spaltenrecht, „Rückgängig“ stellt her; Gegenbeweise im Worktree (6 DB, 5 Quelltext, jede rot). **Migration `migration-bestellungen-spaltenrechte.sql` ist seit 25.10. live** — die Lesefragen wurden vorher live gestellt (34 UPDATE-Spalten, alle fünf Trigger `security definer`, keine invoker-Funktion mit UPDATE), danach in zurückgedrehter Transaktion mit einem echten Inhaber gemessen: die neun Zustandsspalten 1 Zeile, `summe`/`positionen`/`betrieb_id` und ein gemischter Satz `permission denied`, anon abgewiesen. **Ehrliche Grenze:** „fremder Betrieb schreibt 0 Zeilen“ war nicht messbar (live hat nur ein Haus Bestellungen); die lokale Probe deckt es ab |
| **Prototyp Pizza-Willkommen (`dokumente/prototypen/pizza-willkommen/`, drei gemalte Richtungen, NICHT ausgeliefert)** | `pruefungen/pruef-pizza-prototyp.js` (39 Proben; `PROTO_DATEI=` für Gegenbeweise) — Umschalter wechselt Richtung, Bild und Beschreibung, „Nochmal abspielen“ baut neue Elemente (§4.1); Keyframes nur transform/opacity; jede Animation endlich und vor 3,5 s vorbei; Endbild nach `finish()` = Bild bei reduzierter Bewegung (Lage und Deckkraft jedes Teils — **Fund beim Bau:** der Dampf endete 38 px über seiner Ruhelage, unsichtbar, aber nicht im Grundzustand); Öl-Pizza rollt ohne Rutschen (Weg = Winkel × Radius, mitten im Lauf gemessen); Name/Gruß/Knopf ≥ 4,5:1, Knöpfe ≥ 44 px, 360 px ohne Überlauf. Gegenbeweise auf Kopien (Rollwinkel, endlos, `width` im Keyframe) je gezielt rot. **Ehrliche Grenzen:** KI-Bilder (Figma), Nutzungsbedingungen ungeprüft (Register 02); kopfloses Chromium |
| **KI-Kennzeichnung der Gerichtfotos (`kiMarken()`, `KI_PROFI`, `.kichip`; Newsletter `KI_FOTO`/`kiZeile`), Art. 50 Abs. 4 KI-VO** | `pruefungen/pruef-ki-marke.js` (braucht `dist/`; 51 Proben; `HUB_DIST=` für Gegenbeweise) — Anlass 09.11. (Nutzer: „Brauchen die Bilder eine KI-Kennzeichnung … für alle Anwendungsbereiche“). Bewertung `dokumente/recht/16-…`: Profi-Foto = realistisches KI-Produktbild → Pflicht. Vorher hing die Marke nur an `bild_ki` (Migration damals nicht live, seit 11.11. live) — live erschien sie nie. Jetzt erkannt an `bild_ki` ODER der Adresse `<Betrieb>/<Zeit>-profi.jpg`; EIN Beobachter markiert jedes solche Bild, wo immer es erscheint. Geprüft: Choco Premium und Blend klassisch, Karte in allen vier Stilen, Startseite, Detailblatt, Foodroulette — jedes KI-Foto genau eine Marke im Bild, ≤ 18 px, fängt keinen Tipp, ≥ 4,5:1, **deckt nichts außer dem Foto** (Fund am Bildschirmfoto, nicht an der ersten Probe: in der Kopfkarte lag sie auf dem Zierherz); Profi-Foto ohne `bild_ki` UND Foto mit `bild_ki` je einzeln gesehen; eigene Fotos und Freisteller ohne Marke; Detailblatt „KI-bearbeitet“; Englisch „AI“; Vorführhaus ohne. Newsletter: Kampagne/Persönlich/Edel schreiben „Foto mit KI bearbeitet“ nur bei KI-Foto, ≥ 4,5:1 am gerenderten Bild in 5 Häusern × 3 Varianten × 2 Arten, „klassisch“ unverändert. Gegenbeweise K1–K7 auf Kopien von `dist/`, jeder gezielt rot (K3 nur der Ladeweg: dann fehlt „KI-bearbeitet“ im Detailblatt; K4 beide Erkennungswege). **Ehrliche Grenzen:** die Leitlinien der Kommission sind nicht am Originaltext gelesen (Netz gesperrt), Bewertung aus Kanzlei-Zusammenfassungen; ein neu hochgeladenes Profi-Foto umgeht die Adress-Erkennung |
| **Fremde Betriebe und Gestaltungsvorbilder (Wettbewerber, Ketten, Lieferportale, Gestalter) in Code und Dokumenten** | `pruefungen/pruef-fremdnamen.js` (6 Proben; `FREMD_WURZEL=` für Gegenbeweise) — Anlass 09.11. (Nutzer: Omoteno soll als eigenes Produkt verkauft werden, „andere Betriebe … bitte alles von den Anmerkungen verschwinden lassen“). Zweite Quelle ist `git ls-files` (jede Textdatei, die git verwaltet), nicht eine Ordnerliste; dazu der Text jeder PDF (`pdftotext`). Die Liste der Namen steht NUR in dieser Datei (namentlich, §8.1g D); `pruef-bewegte-zeichen` ruft sie. Ausgenommen namentlich: gelieferte Bibliotheken und die Prüfung selbst. Bleiben dürfen (nicht in der Liste): benutzte Dienste, die die Datenschutzerklärung nennen muss, technische Namen (`-apple-system`, Push-Hosts), Social-Links der Betriebe, die Kassensysteme der Frage „Welche Kasse nutzen Sie?“. Voraussetzungen selbst gemessen (> 200 Dateien gelesen, PDFs gelesen, jeder Name auf einer Probezeile gefunden, „sides“/Wortteile kein Treffer). Gegenbeweise auf einer Kopie (ein Lieferportal in den sichtbaren Board-Satz, ein Anbieter in Großbuchstaben in einen Kommentar) je rot. **Ehrliche Grenzen:** die Versionsgeschichte enthält ältere Fassungen mit Namen (umschreiben hieße Force-Push) — für einen Verkauf Option (g) in `dokumente/eigentum-und-rechte/13_…`; Bilder (PNG) werden nicht gelesen; Namen, die nicht in der Liste stehen, findet sie nicht |
| **Leere Auswahl und „noch nichts bestellt“ (`leerBildHTML()`, Szene: Servicekraft mit Block am gedeckten Tisch, freier Stuhl, Lampe)** | `pruefungen/pruef-leer-auswahl.js` (braucht `dist/`; 211 Proben; `HUB_DIST=` für Gegenbeweise) — Anlass 09.11. (iPhone-Foto „Bestellungen“ ohne Bestellung: nur Überschrift und Knopf; Stilvorlage: flache Illustration). Alle Häuser × 360/430 px × hell/ganz schwarz × `#/bestellt` und `#/auswahl`: Szene ganz im Bild, ≥ 200 px, kein Überlauf, `aria-hidden`; Titel, Satz, darunter „Zur Karte“; Schrift ≥ 4,5:1; jede der Formen mit eigener Füllung (§8.1e: ohne Regel füllt SVG schwarz); die Gegenstände behalten ihre eigenen Farben und stehen deshalb auf einer festen cremefarbenen Karte — die dunklen Teile ≥ 3:1 darauf, auch abends (§8.1 J); Bewegung nur transform/opacity, endlich, vorbei vor 2 s, Endbild = Bild bei reduzierter Bewegung, reduziert läuft nichts; Gegenfälle: mit Bestellung bzw. mit Gemerktem keine Szene; Englisch übersetzt. Gegenbeweise L1–L6 auf Kopien von `dist/` (Form ohne Füllung, endlos, dunkle Karte, Satz unübersetzt, Endbild anders, zu breit). **Ehrliche Grenzen:** die Szene ist eine eigene Zeichnung im Stil der Vorlage, keine Kopie; kopfloses Chromium |
| **Gästeseite: Emojis in den Kategorie-Chips, kein Emoji vor oder über einem Essensbild, Luft zwischen Blöcken und Kacheln, alle Bereiche offen** | `pruefungen/pruef-gast-luft.js` (braucht `dist/`; 46 Proben; `HUB_DIST=` für Gegenbeweise) — Anlass 09.11. (drei iPhone-Fotos von Choco Premium): Chips mit Strichsymbol statt bewegtem Emoji und der Schalter wirkte nicht; ein Emoji lag auf dem Teller und als Abzeichen auf der Foodroulette-Karte; „gequetscht“; der untere Bereich war immer zu. **Chips**: bei bewegten Emojis trägt jeder Chip das Zeichen seiner Kategorie (Wahl des Wirts `kat_emoji` schlägt die Automatik), mindestens ein Film läuft; Emojis aus → Strichsymbol. **Kein Emoji über Essen**: in jedem Stil (Teller, Flink, Liste, Bühne, Raster), mit Freisteller und in der Foodroulette-Karte liegt kein `.bz`/`.ed-emo` auf einem GELADENEN Foto (Rechtecke, im Stapel nur Zeichen derselben Karte — eine hintere Karte ist verdeckt); Gegenfall ohne Foto: das Zeichen steht; Bild lädt nicht (404) → `zeichenStattBild()` setzt ein RUHIGES Zeichen, keine leere Fläche. **Luft**: fünf Häuser × 360/390/430 px, Blöcke ≥ 20 px, Kacheln ≥ 12 px (waagerecht und senkrecht), Kopf → Kacheln ≥ 10 px, kein Überlauf. **Offen**: jeder Bereich offen, letzte Kachel antippbar, Zuklappen übersteht das Neuzeichnen, nichts im Gerät, ein alter Wert `omoteno-bereiche` wirkt nach dem Neuladen nicht. **Aufbau wie auf dem zweiten Foto** (eigene Reihenfolge: Bereich → Banner-Rad → Bereich → „Nochmal“ → Schnellzugriff, 360/390 px, fünf Häuser; Voraussetzung Banner und „Nochmal“ stehen da — das Vorführhaus nimmt keine Banner und ist dort namentlich ausgenommen): jeder Abstand ≥ 20 px. Ursache des Fotos: `.sbereich` hatte nur OBEN Rand, Banner-Rad und „Nochmal“ nur UNTEN — direkt hinter einem Bereich lagen sie Kante an Kante (0–1 px); die erste Messung sah es nicht, weil ohne Banner und letzte Bestellung diese Nachbarschaft nie entsteht (§8.1g). Gegenbeweise G1–G9 auf Kopien von `dist/` (Chip-Ausnahme, Teller-Zeichen immer, Abzeichen, `gap:9px`, „die ersten zwei“, alter Merkschlüssel, `onerror` entfernt nur, Bereich ohne Rand unten, alter Rand an Banner/„Nochmal“) — jeder gezielt rot. **Fund der Regression:** 14 px Abstand im Premium-Schnellzugriff schob bei 360 px die Wunderbox unter „Foodroulette“ (1,88:1, `pruef-startgrafik`) — dort bleibt es bei 12 px. **Fund der Regression, vorbestehend:** `pruef-bewegte-zeichen` erwartete fest drei Rufknöpfe, seit C6 sind es fünf — jetzt aus der Seite gezählt. **Fund beim Bau:** ein tiefer Link auf `#/entdecken` mischte den Stapel, bevor die Live-Zeilen da waren — behoben am selben Tag (`pruef-foodroulette.js`), die Probe geht jetzt direkt über den tiefen Link. **Ehrliche Grenzen:** kopfloses Chromium, kein iPhone; „Pizza-Rad“ als Stil „Teller“ gelesen |
| **Startseite: aufklappbare Bereiche, Schnellzeile, Reihenfolge bei laufender Bestellung** | `pruefungen/pruef-startseite.js` (braucht `dist/`) — alle Häuser, Uhr und Zeiten fest: jeder Gruppenkopf ein Knopf ≥ 44 px mit `aria-expanded`, Anzahl = Kacheln; Ruhelage seit 09.11. JEDER Bereich offen (vorher die ersten zwei); echter Tipp schließt/öffnet (gemessene Höhe 0), das Zuklappen übersteht das Neuzeichnen, nach dem Neuladen ist wieder alles offen und nichts gemerkt; Liefermodus ohne „Jetzt am Tisch“, nächste Gruppe offen; Schnellzugriff (seit 18.10. Glas-Felder in zwei Spalten, Reihenfolge Auswahl · Karte · Foodroulette · Serviceruf) ≥ 2 Wege ≥ 44 px, Karten-Weg = Ziel der ersten Kartenkachel (echter Tipp), echte Tipps auf Foodroulette und Serviceruf landen dort, Serviceruf nur am Tisch, „Ihre Auswahl“ immer da — leer mit „Noch nichts ausgewählt“, gefüllt mit Zahl UND Summe des Korbs, Foodroulette genau bei `foodrouletteAn()`, ungerade Zahl → letztes Feld über die ganze Breite, laufende Bestellung als Pille obenauf ohne einen Weg zu verdrängen, jedes Feld mit backdrop-filter, Lichtrand nur transform, sonst nichts in Bewegung (Glanz nur beim Tippen), reduzierte Bewegung: kein Lichtrand; laufende Bestellung vorn, Empfehlung hinter dem ersten Bereich; Board-Vorschau alles offen; Kontrast ≥ 4,5:1 Tag/Abend, kein Überlauf 360–1280 px, Arabisch übersetzt, reduzierte Bewegung ohne Animation. **Wer Kacheln misst, öffnet zuerst die Bereiche** (`.sb-kopf[aria-expanded="false"]`) — sonst haben sie keine Höhe |
| **Lichtknopf im Hub, Helligkeitsstufen für den Gast (Automatisch, Hell, Ganz weiß, Dunkel, Ganz schwarz)** | `pruefungen/pruef-lichtliste.js` (braucht `dist/`) — alle Häuser, über den echten Tipp: Liste öffnet, fünf Stufen in Reihenfolge, ≥ 44 px, gültige markiert, ganz im Bild (auch 320 px + Arabisch, übersetzt); je Stufe Grund am Wurzelelement (weiß #FFF, schwarz #000, hell/dunkel = Markenblatt), Phase, `color-scheme`, jede Schrift der Startseite ≥ 4,5:1 — gemessen NACH der 0,9-s-Überblendung des `body` (vorher maß die Probe einen Zwischenton); Neuladen behält die Wahl, „lila“ → Automatisch, Escape/Tipp daneben/Sprachliste schließen; Board-Farben + „Ganz weiß“ = #FFF. Überdeckung der offenen Liste: `pruef-ueberdeckt.js`; geschlossen ist sie `display:none` (sonst 82 px Seitenüberlauf auf Unterseiten, `pruef-hub-hand.js`) |
| **Kopfzeile, Sprachknopf, Knopfzeile im Kopf** | `pruefungen/pruef-kopf.js` (braucht `dist/`) — seit 17.10.: Öffnungsstand als Pille mittig UNTER dem Siegel (Ort, nicht Länge — die hinge an der Uhr), Knopfzeile `position:fixed` oben rechts an der 540-px-Spalte (RTL oben links), deckt weder Siegel, Name, Stand noch Slogan (Rechtecke), Unterseiten-Name endet vor ihr, 320 px mit Liefer-Schalter (Voraussetzung gemessen); Unterseite als flache Leiste (≤ 120 px, Siegel/Name/Knöpfe auf einer Höhe, ohne Adresse/Slogan/Stand); alle Häuser, 320–1280 px und RTL: Knopfzeile mittig auf 1 px, Sprachknopf ein Kreis 44–48 px ohne Text, Lichtknopf auch bei 320 px, Liste im Bild und aktive Sprache sichtbar markiert, aria-label folgt dem Wechsel |
| **Einzelne Gerichte fertig melden (Küchenboard-Knopf je Zeile, „Zum Abholen“ nach Gerichten, „Servieren ×n“, Küche auf dem Saalplan)** | `pruefungen/pruef-gericht-fertig.js` (braucht kein `dist/`; Gegenbeweise mit `ADMIN_DATEI=`/`KUECHE_DATEI=`) — **Küche** mit gestelltem Server, der `gericht_fertig_setzen` wie die Datenbank ausführt (nur ergänzen, Gebrachtes bleibt): jede Zeile ein Knopf ≥ 44 px (Endzustand abgewartet, nicht der Einflug), Tipp mitten im Bon sendet genau diese Nummer, zweiter Tipp nimmt zurück, kein PATCH, Gebrachtes gesperrt und ruft nichts, ein zweiter Koch erscheint nach dem nächsten Abruf, „Abholbereit“ meldet nur noch OFFENE Gerichte UND schreibt weiter beide Spuren, „Wieder öffnen“ nimmt Gebrachtes nicht zurück, Netz weg/storniert/404 → Knopf zurück + Satz (404 nennt die Migration), fehlende Spalte (400) → Küche lädt trotzdem, stornierter Bon ohne Knopf; **Board** (1280/390 px): „Zum Abholen“ nur gemeldete Gerichte („1 von 3 fertig“), Liste/Text/Schlüssel „x“/Nummer außerhalb stürzen nichts ab, Name nur als Text, Marke und „Bitte servieren“ ≥ 4,5:1 dunkel UND hell (**mit echter Mischung der Alpha-Ebenen** — die erste Fassung ignorierte die Deckkraft und meldete 2,15:1), Ton einmal je jüngerer Meldung (zurückgenommen klingelt nicht), „Gebracht“ sendet genau die Nummern am Schirm und schreibt `gebracht_um` nicht selbst, Absage/Funktion fehlt → Zustand zurück + Satz am echten Element `#meldung` (die erste Fassung las `body` und wäre auch ohne Satz grün gewesen); **Saal**: „Servieren ×2“ zählt Gerichte, Küche 1,4 × 1,5 m am gemalten Bild (eigene Umkehr der Projektion), Linie nur zu Tischen im Raum der Küche, nach „Gebracht“ keine, Einrichten (Felder 16 px/≥ 44 px, „3,5“ wächst sofort, Unsinn springt zurück, bleibt im Raum, Nutzlast `kueche` nur im Raum mit Küche, nur EINE im Gebäude). Gegenbeweise auf Kopien: 21 im Browser (K1–K9 Küche, B1–B12 Board/Saal) und 6 in der DB (D1–D6), jede per Zählung belegt und rot — **vier erst nach dem Schärfen der Probe** (§8.1g): B6/B7 prüften zu früh bzw. mit Daten, die nicht zählten; K6 blieb grün, weil die zweite Rückfallstufe alles auffängt (zwei Gürtel) — jetzt fragt die Probe, dass die erste Stufe NUR die fehlende Spalte weglässt; D6 setzte einen Schlüssel (`extra`), den die Probe nie schickt (sie nimmt `farbe`). DB: `pruefungen/pruef-gericht-fertig-lokal.sh` (34 Proben) und `pruef-saalplan-lokal.sh` (76 Zeilen). **Ehrliche Grenzen:** beide Migrationen (`migration-gericht-fertig.sql`, `migration-saal-raeume.sql`) seit 11.11. live (Probe live zurückgedreht); kopfloses Chromium; Gleichzeitigkeit zweier Köche nur über die Funktion belegt, nicht mit zwei Verbindungen. Siehe `dokumente/gericht-fertig.md` |
| **Töne in Board, Küche und Master (geteilter Block TONWERK: `TOENE`, `TON_WAHL`, `tonSpielen`), Klangwahl „Melden“, Dateien `KLAENGE`** | `pruefungen/pruef-toene.js` (73 Proben; `ADMIN_DATEI=`/`KUECHE_DATEI=`/`MASTER_DATEI=` für Gegenbeweise) — Anlass 09.11. (Nutzer): „klingen billig und übersteuern … futuristisch, alarmierend, nicht nervig, keine schrillen hohen Töne“. Gemessen vorher: Abholton 53 % der Energie über 2 kHz (1568/2093 Hz), Storno 10 % (ungefiltertes Rechteck), Dateien des iPhone-Wegs Spitze 0,65–0,70 bei 100 %, kein Filter, kein Begrenzer, die Küche baute je Ton einen neuen AudioContext. Jetzt: Block Zeichen für Zeichen gleich in drei Dateien und selbsttragend; jeder Klang offline gerendert: Spitze ≤ −3 dBFS und hörbar, über 2 kHz ≤ 5 %, kein Grundton über 1000 Hz, weiches Einschwingen (relativ gemessen AB DEM EINSATZ — der Begrenzer schaut 6 ms voraus; die erste Fassung maß in die Stille davor und war blind, §8.1g), Ausklang endet (Echo schaukelt nicht); Abholton teilt keine Note mit den Bestellklängen, Storno fällt; `KLAENGE` = frisch aus dem Block gerendert (`pruefungen/werkzeug/toene-rendern.js --schreiben`, Vergleich mit Toleranz — das Rendern ist nicht bitgenau wiederholbar); Board: fünf Klänge (Ruhig, Moderat, Stark, Puls, Orbit), Tipp merkt und spielt genau diesen, Servicerufe mit eigenem Klang, kaputter gespeicherter Wert → moderat, Abholton ohne Web Audio über SEINE Datei; Küche über den echten Schalter: „moderat“, EIN Tonkontext. Gegenbeweise T1–T9 auf Kopien (Filter umgangen, Pegel ×2, alter Abholton, Block ungleich, harter Einsatz, Echo schaukelt, Klang ungeprüft, Abhol-Datei, Kontext je Ton), jeder gezielt rot. **Ehrliche Grenzen:** ob es „hochwertig“ klingt, entscheidet ein Ohr, keine Probe; auf keinem iPhone-Lautsprecher gehört; der Stummschalter des iPhones bleibt stumm |
| **„Abholbereit“ in der Küche, „Zum Abholen“ im Board, Abholton, Bestellliste nach Stand** | `pruefungen/pruef-abholbereit.js` — Küche: Hauptknopf „Abholbereit“ schreibt `kueche_fertig_um` (PATCH gemessen); Board über den ECHTEN Weg (`live_anmelden` mit gestelltem Kanal UND `nachholen()` mit gestellter Antwort, nur die Spur ändert sich): neu fertige Spur → Leiste + Abholton genau einmal, Geladenes klingelt nicht, zweite Spur klingelt erneut, „Gebracht“ schreibt NUR `gebracht_um` dieser Zeile, später fertige Spur holt sie zurück, Serviceruf/Storniertes nie; Ton über gestelltes `tonWerk` gezählt (vier Dreieckstöne, nicht der Dreiklang; „Ton aus“ = nichts), Noten in keinem Bestellklang; Überschriften Zu prüfen · Neu · In Arbeit; Kontrast dunkel UND hell (kopflos startet das Board hell — die dunkle Fassung wird ausdrücklich gesetzt), 44 px, 390 px. DB: `migration-abholbereit.sql` |
| **Bestellkarten im Board: Restzeit der Zusage, Klappen, Wischen, Team-Modus; Nochmal-Karte im Hub** | `pruefungen/pruef-bestellkarten.js` — geteilter Block RESTZEIT Board = Küche Zeichen für Zeichen, Küche zeigt dieselbe Zahl; Uhr fest: „Noch 12 Min“, Vorwarnung im letzten Fünftel, „Überzogen +5 Min“, Balken per scaleX, ohne Bestätigungszeit keine Restzeit; mit AUSGESCHALTETER Mahnung zieht der eigene Takt die Zahl am selben Element nach (das Neuzeichnen je Minute hängt an der Mahnung); „In Arbeit“ nach knappster Zusage; mehr als `B_KLAPP_AB` offen → nur „In Arbeit“ zu, echter Tipp öffnet, Wahl übersteht `zeichneAlles()`, Gegenfall wenige; echter Finger (CDP): Wisch links → genau eine Anfrage status=arbeit, zweiter → fertig, kurzer federt zurück und schreibt nichts, senkrecht rollt, Wisch über einem Minuten-Knopf setzt KEINE Zusage, „Zu prüfen“ nicht wischbar, „Rückgängig“, nur transform/opacity, reduzierte Bewegung; 360/1280 × dunkel/hell/schwarz/weiß ≥ 4,5:1, ≥ 44 px; Team-Modus: Naht gegen `migration-teammodus.sql` (Arten ⊆ CHECK, Parameter, Spalten), Wahl nur aus dem Dienst, Umhängen schreibt genau `zugewiesen`, „Nur meine“, Besitzer schreibt `team_modus`, niemand im Dienst → Satz, Team gesperrt, Gerätenummer übersteht Neuladen, fehlende Migration → Satz; Küche: Marke am Bon, ohne Spalte (400) lädt sie wie vorher. DB-Hälfte: lokale Probe im Kopf der Migration. Nochmal-Karte (ab 4 Gerichten aufklappbar): `pruef-merken.js` B7 |
| **Annahme-Leiste für neue Bestellungen im Board** | `pruefungen/pruef-annahme.js` — auffälligere Rahmung nur bei status="neu", In-Arbeit-ohne-Zusage bleibt bei der stillen Zeile, Tapflächen ≥44px, Kontrast Tag/Abend |
| **Leisten im Board, Filter, Reiterleiste** | `pruefungen/pruef-leisten.js` — Geometrie auf Telefon und Tresen, gemessen mit `elementFromPoint`; **feste Leiste unten bei kürzerem Layout-Viewport** (nachgestellter `visualViewport`, 120 px weiter: die Leiste rückt genau 120 px nach unten, 1 px Rundung, Tastatur und fokussiertes Feld bewegen nichts; **ehrliche Grenze: auf einem Gerät nicht gesehen**); dazu „Mehr“ auf Karte, Bestellungen und Reservierungen: jede Zeile mit dem Finger erreichbar (§3.9) — **Zoom (26.10.)**: bei `scale > 1` setzt `leisteAnkern()` die Leiste nicht mehr auf 0, sondern folgt dem sichtbaren Rand (`--vv-kehr`, `--vv-x`, Skalierung 1/scale), rechnet nach `touchend`, `gestureend`, `orientationchange` nach (150/400 ms Nachlauf), die Tastatur-Ausnahme gilt nur für echte Textfelder (`GH_TIPPFELD`, nicht Checkbox/Range); die Probe stellt einen ECHTEN EventTarget (sonst wird die Verdrahtung nie geprüft). **Ehrliche Grenze:** auf einem Gerät nicht gesehen; die Leiste im Hub folgt dem Zoom nicht |
| **Ball-Übergang der Reiterleiste (`.leiste-pille`)** | `pruefungen/pruef-leistenpille.js` — Ruhelage, Stauchung in der Mitte, Landung, Unterbrechbarkeit, Überlauf-Rückfall auf „Mehr", `prefers-reduced-motion`, Größenwechsel ohne veralteten Sprung |
| **Zeit-/Datumsfelder, Tagesknöpfe, Preis-Paare im Board** | `pruefungen/pruef-symmetrie.js` — Ränder, gleich breite Zeilen, drei Bildschirmbreiten |
| **Animationen, Übergänge, Blätter** | `pruefungen/pruef-bewegung.js` — nur `transform`/`opacity`, Endzustand, Ausgang, Geste |
| **Edge Functions (Übersetzer, Alessia, Klaviyo-Newsletter)** | `pruefungen/pruef-edge.js` — `tsc --strict`, kein Schlüssel im Quelltext, und jede vom Browser gerufene Funktion erlaubt im Vorflug jede Kopfzeile, die supabase-js schickt (zweite Quelle: `stand-supabase-cors.mjs` aus dem Paket; Anlass: Übersetzer mit nur `OPTIONS` in den Logs). Der einzige automatische Griff darauf: Beide Playwright-Prüfungen **stellen** die Serverantwort |
| **Schwebende Fußleisten, Karte-Knöpfe** | `pruefungen/pruef-kartenknoepfe.js` — fixiert unter 760px, Fluss darüber, Endzustand nach Animation, letzte Zeile nicht verdeckt (erst nach dem Scrollen ans Ende gemessen) |
| **Glas-Flächen (backdrop-filter), neue durchscheinende Bedienoberfläche** | `pruefungen/pruef-glas.js` — backdrop-filter an jeder Glas-Fläche (admin/kueche/Hub), `prefers-reduced-transparency` fällt wirklich auf die feste Fläche zurück (nicht nur eine spätere, gleich spezifische Regel im selben Blatt), Kontrast der Schrift auf Glas gegen Schwarz UND Weiß dahinter gerechnet, je Haus im Hub |
| **Aktions-Banner-Rad (hub_banner), Board-Bedienung oder Gast-Karussell** | `pruefungen/pruef-banner-rad.js` — BANNER_SEITEN als zweite Quelle zwischen admin.html und hub.vorlage.html gegeneinander gehalten, bnAusZeile()-Rundlauf für alle vier Zieltypen + unbekannten Wert + unsicheres Bild, Anlegen/Umsortieren/Löschen im Board, im Hub: alle vier Zieltypen lösen ihr Ziel richtig auf (ungültiges Ziel bleibt sichtbar, aber nicht klickbar), ein aktion-Banner zeigt nachweislich den LIVE-Stand aus `aktionen` statt des gespeicherten, Kontrast der Bannerschrift gegen den ungünstigsten Fall (fast weißes Foto) gerechnet; Breite: Karte so breit und bündig wie die Kachelreihe, Nachbarkarte lugt ≥ 8 px herein, kein Überlaufen bei 360–1280 px; **Neuöffnen**: `betriebeHolen` liest `hub_banner`, das Rad zeigt den gespeicherten Stand, eine frische Abfrage zieht den Stand eines zweiten Geräts nach (ohne getippte Eingabe zu überschreiben), und ohne gelesenen Stand schreibt „Übernehmen“ nichts (§8.1m) |
| **Rabattcode-Einlösung, Gäste-Newsletter im Board** | `pruefungen/pruef-rabatt-board.js` — Eingabefeld auf/zu, ehrliche Meldung im Vorführmodus; die eigentliche RPC-Logik (unbekannt/abgelaufen/bereits eingelöst/kein Zugriff) steht in `datenbank/pruef-rechte.sql` Teil 3 |
| **Klaviyo: Besuche melden, Vorlagen, „Gäste & Newsletter“-Übersicht, Vorrat auffüllen** | `pruefungen/pruef-klaviyo.js` — zweite Quellen: jedes Feld, das das Board aus der Übersicht liest, baut `gaeste_uebersicht()` (migration-gaeste-uebersicht.sql); jeder Grund von `newsletter-uebersicht` hat einen Satz (Ausnahmen namentlich); `newsletter-vorrat-auffuellen` prüft den Klaviyo-Schlüssel VOR dem ersten `rabattcode_anlegen`; Besuchs-Trigger nur bei Erhöhung, Bestell-Trigger ohne Markiertes/Serviceruf; `person\|lookup` der Vorlagen ⊆ Eigenschaften aus `klaviyo-profil-melden`; erzeugte Vorlagen mit Coupon-Tag, Abmeldelink und Schrift ≥ 4,5:1 im gerenderten Bild (Klaviyos `{% %}` ausgenommen); Hub-Satz am E-Mail-Feld nennt Klaviyo in elf Sprachen, Datenschutz führt Klaviyo; kein „wöchentlich“ im Board. Board mit gestelltem `db` über `betriebWaehlen()`: Zahlen, Abläufe mit Stand und Link, Lücke Supabase↔Klaviyo als Warnung, fehlender Schlüssel → Zahlen bleiben + Satz, Netz weg/Migration fehlt → Satz, Team ruft nichts, Wert aus Klaviyo nie als Auszeichnung, 360/1280 px hell und dunkel (Glas als `color(srgb …)` gelesen) |
| **Newsletter-Varianten (Klassisch, Kampagne, Persönlich, Edel), Wahl im Board unter „Gäste & Newsletter“, Edge `newsletter-vorlage-setzen`** | `pruefungen/pruef-newsletter-varianten.js` — geteilter Block NEWSLETTER-VARIANTEN `erzeuger/newsletter-varianten.js` = `admin.html` Zeichen für Zeichen; „klassisch“ ist bytegleich die Mail von vorher (aus `git show` des alten Erzeugers, fünf Häuser × zwei Arten); jede Variante × Art × Haus trägt Code-Tag des EIGENEN Hauses, Abmeldelink und das Lieblingsgericht nur im `{% if %}`; kein `<script>`/`on…=`/`javascript:`, Bilder nur https; **Eingeschleustes am geparsten DOM** (ein Textmuster kann „maskiert im alt-Wert“ nicht von „echtem Attribut“ trennen — die erste Fassung meldete beides falsch): Name `Probe" onerror=…` am Foto bleibt alt-Text, nichts läuft, mit Voraussetzung „der vergiftete Name kommt an“ je Variante; gerendert bei 360/600 px kein Überlauf, jede Schrift ≥ 4,5:1 (Klaviyo-Tags durch Beispielwerte ersetzt, sonst sprengt der lange Platzhalter die Breite); Board mit gestelltem `db`: Karten ≥ 44 px, Vorschau als `srcdoc` mit leerem `sandbox`, frisch lesen vor dem Schreiben (§8.1m), geschrieben wird NUR `hub_stil` zusammengeführt, 0 Zeilen → „Nur der Besitzer“ und kein Aufruf an Klaviyo, Funktion fehlt → Wahl gespeichert + Satz mit „HTML kopieren“, ungelesen gesperrt; Edge mit gestelltem fetch: kein Inhaber/ohne Schlüssel/ohne Abläufe/Mail ohne Pflicht-Tag, mit Skript, mit fremdem Code, zu groß → je ein Grund und KEIN Aufruf an Klaviyo. Gegenbeweise N1–N6 auf Kopien (Block ungleich, Kontrast fest, https weg, Positivliste weg, `esc` ohne Anführungszeichen, Edge ohne Skriptprüfung), jede gezielt rot. **Ehrliche Grenzen:** `newsletter-vorlage-setzen` seit 11.11. ausgerollt (v1, verify_jwt), aber nie gegen Klaviyo gelaufen — ob ein Ablauf nach dem Ersetzen der Vorlage die neue Mail verschickt (Klaviyo kopiert Vorlagen in Abläufe), zeigt erst der echte Aufruf; die Varianten sind eigene Aufbauten, keine Kopie fremder Marken oder Bilder |
| **Eigene Rabattcodes anlegen (Prozent/Betrag, ganze Rechnung/Gericht)** | `pruefungen/pruef-rabattcode-ziel.js` — Segmente Art/Ziel, Vorsilbe-Bereinigung (kein selbst gewählter Code mehr), Gerichtauswahl aus der echten Speisekarte, PIN-Blatt VOR dem Anlegen, Abbrechen legt nichts an, Code vom Server (Vorsilbe + 10 Zeichen ohne 0/O/1/I); mit gestelltem `db`: Konto ohne PIN → „PIN festlegen“ mit zweitem Feld, `pin_falsch` öffnet das Blatt wieder (das verzögerte Schließen darf es danach nicht verstecken, §8.1p), Nutzlast ohne `p_code`, alter Weg `rabattcode_team_anlegen` nie gerufen, Grenze des Servers als Satz mit Einheit; die zielbewusste, gedeckelte `rechnung_rabattieren()` und der GRANT-Fund (§2.3f) stehen in `datenbank/pruef-rechte.sql` TEIL 3b und TEIL 9 |
| **Gutscheine/Codes nicht ausnutzbar: Recht je Mitglied, PIN je Ausstellung, Prüfung beim Gast** | `pruefungen/pruef-gutschein-sicher.js` (braucht `dist/`) — zweite Quelle: jeder Grund der Ausstell-Funktionen in `migration-gutschein-sicher.sql` hat im Board einen Satz, jeder Grund von `rabattcode_pruefen` im Hub; Board als Team über den ECHTEN Weg (`betriebWaehlen()`): ohne Recht beide Gruppen gesperrt, mit Recht GENAU diese beiden offen (jede andere Besitzer-Gruppe bleibt zu), Rahmen steht da, nach erneutem Öffnen weiter offen, Beenden über `gutschein_beenden`; Hub: Code VOR dem Abschicken geprüft — ungültig/falsches Gericht/zu viele/keine Antwort je ein Satz und KEINE Bestellung (die Warteschlange wiederholte eine Ablehnung zehn Minuten still), gültig → genau eine Prüfung, Bestellung mit Code, Naht Hub-Schlüssel = Parameter der Funktion, Englisch. DB-Hälfte: `datenbank/pruef-rechte.sql` TEIL 9 und der Kopf der Migration (Teil 3 „SCHARF“ erst beim Merge) |
| **Gutscheine für Stammgäste im Board, „Mein Tisch" beim Gast** | `pruefungen/pruef-gutschein-board.js` — Grenzen gegen die CHECK-Schranke, längster Server-Code passt in die Code-Schranke, Anlegen mit PIN/Beenden, kein direktes Schreiben in `gutscheine`, gesendete Parameter = Parameter von `gutschein_ausstellen` in `migration-gutschein-sicher.sql`, kein rohes JSON, Datumsfeld in der Karte, und die Naht Funktion → `gast_melden` → Hub gegen `datenbank/stand-gast-melden.sql` (bytegleiche Kopie der Live-Funktion); dazu `pruef-gastkonto.js` für den Kontrast der Karten je Haus, Tag und Abend |
| **Bildvorschau im Board (Tiefeneffekt, Zuschnitt-Vorschau)** | `pruefungen/pruef-bildschau.js` — Vignette und Schatten an `.bildschau` und `#bildCropContainer`, dabei bleibt das Zuschnitt-Rechteck selbst unverändert |
| **Aufklappbare Gerichte-Zeilen in der Speisekarte** | `pruefungen/pruef-speisekarte-klapp.js` — Ruhelage nur Name/Preis, Aufklappen zeigt Beschreibung, „Bearbeiten" öffnet weiterhin das echte Blatt (eigene Geste), Zustand übersteht ein Neuzeichnen (Suche), Tapflächen ≥44px, `prefers-reduced-motion` |
| **Bewegte Emojis, Speisekarte mit Korbknopf, Foodroulette (Rad, „Für mich entscheiden“, Lust-Chips, „Neu für Sie“), Feier nach dem Bestellen** | `pruefungen/pruef-bewegte-zeichen.js` (braucht `dist/`) — zweite Quelle: jeder im Hub genannte Codepunkt liegt als Datei in `auslieferung/emoji/`; Ruhebild in Pixeln nachgezählt; Kategorie→Emoji gegen die echten Namen; Schalter strikt boolean (Board vor Markenblatt); ohne Netz steht das Geräte-Emoji; „+“/Regler/Flug; Symmetrie bei 360 und 430 px mit `getBoundingClientRect` (1 px), Stapel und Stempel spiegelbildlich; **Karten wischen** (gemerkte Art „karten“): Nachrücken als DASSELBE Element mit laufender Transition, Wurf mindestens mit Fingertempo, Karte folgt dem Finger 1:1, Abschluss statt leerer Fläche; dazu Rad, Zeiger und „Drehen“ mittig und beide Knöpfe nach der Landung gleich breit; Bildlücken ≤ 50 ms (auch beim Drehen); kein fremder Markenname im Verzeichnis (ruft `pruef-fremdnamen.js`, dort steht die Liste); Foodroulette-Knopf ganz oben in der Speisekarte (nur EIN Weg), jedes Feld des Rads mit dem Zeichen seiner Kategorie, gelandete Wahl gegen die Karte gehalten, „Details“ öffnet das Blatt (dort die Allergene), Lust-Chip gegen `gerichtOrt`, Neues vor Bestelltem, „probiert“ nach echtem Abschicken; nach jedem Neuzeichnen (Chip, Suche, fremdes `innerHTML`) laufen die Filme wieder (§4.5); eigene Zeichen (`BZ_EIGEN`, z. B. Crêpe) liegen als Datei vor und stehen in `LIZENZEN.txt`; **Takt**: der Film (Knopf „Für mich entscheiden“) spielt nach dem ersten Durchlauf WIEDER (≥ 2 Anläufe in 9 s), wartet außer Sicht auf dem Ruhebild und läuft beim Zurückrollen sofort weiter, bei reduzierter Bewegung kein Film |
| **Kategorien bearbeiten (Name, Zeichen, neu, zusammenlegen, auflösen, löschen), Emoji-Wahl je Kategorie, eigene Zeichen (Soda)** | `pruefungen/pruef-kategorien.js` (braucht `dist/`) — zweite Quelle: KAT_ZEICHEN im Board = BZ_WAHL im Hub, jede Wahl als Datei, Automatik-Regeln (BZ_KATEGORIE/BZ_KARTE) Zeichen für Zeichen gleich, Schranke aus `migration-kategorie-emoji.sql` lässt jede Wahl zu; Board von Hand mit eigener Karte (die Vorführkarte hat nur eine Kategorie): alle Gerichte umbenannt, Zusammenlegen hängt hinten an, Umzug in eine Kategorie OHNE Zeichen nimmt das alte nicht mit; Hub mit nachgestellten Zeilen: Wahl schlägt Automatik, unbekannter Wert fällt still zurück, Änderung NUR am Zeichen ändert den Fingerabdruck. Dazu `pruef-bewegte-zeichen.js` für die Ruhebilder neuer Filme |
| **Profi-Foto und Freisteller (Edge Function gericht-bild), Pop-Ansicht im Hub** | `pruefungen/pruef-profifoto.js` (braucht `dist/`) — die Naht als Quelltext: Tarif-Liste Board = Edge Function ⊆ CHECK in `migration-bild-ki.sql`, jeder Fehlergrund hat einen Satz, gesendete = gelesene Felder, Antwortfelder, gleicher Speicherordner, Reihenfolge angemeldet → gezählt → erst dann fal; Board mit gestellter Funktion: Knopf nur bei eigenem Foto und Tarif, nichts ohne Blick ersetzt, Übernehmen einzeln, „Sichern“ schreibt bild_frei; Hub mit nachgestellter Zeile und echtem PNG: schwebt ohne Rahmen, nur https, kaputter Freisteller → Foto, Detailblatt zeigt das Profi-Foto, Aufdecken springt heraus (nicht bei reduzierter Bewegung). Dazu `datenbank/pruef-rechte.sql` TEIL 5 |

Und danach, immer:

- Verhält sich das Ergebnis wie behauptet? Kopflos durchspielen, nicht
  nur die Syntax prüfen.
- Hat sich etwas verändert, das sich **nicht** verändern sollte? Alte
  und neue Werte gegenrechnen.
- Versionsparameter am Skript hochzählen (`?v=…`) wegen `sw.js`.

---

## 9 · Wie berichtet wird

- **Erst der Befund, dann die Lösung.** „Das Wackeln kommt aus Zeile
  227" ist mehr wert als „habe die Animation verbessert".
- **Gefundene Fehler nennen, auch die eigenen.** Der Kontrasttest hat
  einen 1,16:1-Knopf gefunden — das gehört in den Bericht, nicht unter
  den Tisch.
- **Nicht behauptbare Dinge nicht behaupten.** „Ich bin kein Anwalt,
  lass es vom Lebensmittelüberwachungsamt gegenlesen."
- **Widersprechen, wenn der Plan falsch ist.** Der Nutzer wollte eine
  harte Sperre; die richtige Antwort war eine Markierung — samt
  Begründung, warum.
- **In Blöcken arbeiten.** Zwei Eingriffe in dieselbe Funktion in einem
  Zug sind nicht mehr prüfbar.

---

## 10 · Was hier nicht hingehört

Diese Datei sammelt **Fehlerklassen**, keine Projektstände. Keine
Spaltennamen, keine Migrationsnummern, keine Aufgabenlisten — die
veralten und machen die Datei unbrauchbar. Neue Regel nur, wenn ein
echter Fehler dahintersteht, mit Vorfall.
