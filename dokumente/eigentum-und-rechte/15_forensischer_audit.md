# 15 · Forensischer Code-Audit: Urheberrecht, Lizenzen, Design, KI-Verordnung

**Stand:** 10.11.2026 · Prüfgegenstand: Repository `omoteno`, Zweig `claude/landingpage-design-integration-r000h9`,
Stand `08d4938` · **Kein Rechtsgutachten.**

Dieser Bericht ist eine technische Bestandsaufnahme. Er soll einer späteren anwaltlichen Prüfung als Arbeitsgrundlage
dienen und ersetzt sie nicht.

**Markierungen:**
- **[F]** Tatsache, mit Befehl oder Fundstelle belegt.
- **[W]** Wertung dieses Berichts.
- **[A]** Annahme, nicht belegt.

Prozentwerte für die Wahrscheinlichkeit einer Rechtsverletzung werden nicht angegeben.

**Verhältnis zur bestehenden Akte:** Die Akte `01`–`14` in diesem Ordner sammelt Rechte, Register und offene Risiken
(R1–R16). Dieser Bericht prüft nach. Er misst neu, wo das möglich war, und verweist im Übrigen auf die Akte.

---

## A · Gesamtübersicht

| Punkt | Befund |
|---|---|
| Dateien im Projekt (`git ls-files`) | **667** [F] |
| Davon Text (`file --mime-encoding` ≠ binary) | 575 [F] |
| Davon binär | 92 [F]: 78 Schriftdateien `.woff2`, 5 JPG, 4 PNG, 3 WebP, 2 PDF |
| Tatsächlich untersucht | **667** [F]. Jede Textdatei wurde mit den Suchläufen unten durchsucht. Jede Binärdatei wurde einzeln untersucht (Typ, Metadaten, Herkunft per `git log`, Hash- oder Quellvergleich). |
| Nicht untersucht | 0 Dateien ausgelassen. **Nicht prüfbar** ist dagegen ein Ähnlichkeitsvergleich des eigenen Codes mit öffentlichem Code im Ganzen; dafür fehlt hier ein Suchindex (siehe B 4). |
| Dateien nach Endung | js 196 · sql 132 · json 103 · woff2 78 · md 74 · html 18 · ts 14 · py 13 · sh 10 · txt 9 · jpg 5 · png 4 · webp 3 · pdf 2 · toml/mjs/css/gitignore je 1 [F] |
| Sprachen | JavaScript (Browser, Node), TypeScript (Deno Edge Functions), SQL (PostgreSQL/PL/pgSQL), HTML/CSS, Python, Bash [F] |
| Ausgelieferte Drittbibliotheken | supabase-js 2.117.3, eruda 3.4.3, qrcode-generator 2.0.4 (`auslieferung/lib/`); lottie_light 5.13.0 (`auslieferung/emoji/`) [F] |
| Abhängigkeiten der Edge Functions | `npm:@supabase/supabase-js@2` (8×), `jsr:@supabase/supabase-js@2` (1×), `npm:@anthropic-ai/sdk` (2×, **ohne Version**), `npm:web-push@3.6.7` (1×) [F] |
| Nur in Prüfungen | jsQR 1.4.0 (`pruefungen/werkzeug/`), Playwright/TypeScript aus der Umgebung [F] |
| Externe Dienste im Code | Supabase, Netlify, Anthropic, fal.run, Vapi, Klaviyo, Stripe (abgeschaltet), OpenPLZ API, Push-Dienste von Google, Mozilla und Apple [F] |
| Externe Ressourcen beim Gast | Keine. Schriften, Bibliotheken und Emojis liegen im eigenen Ordner; `pruef-schriften.js` prüft „KEINE Seite lädt von Google“. Bilder kommen aus dem eigenen Supabase-Speicher. Fremde Foto-Adressen lädt der Hub nicht (`pruef-haertung.js`). [F] |
| Gesamtbewertung | **BEDINGT FREIGABEFÄHIG** (Begründung in G) |

**Durchgeführte Messungen** (alle am 08.–10.11.2026, Befehle im Abschnitt „Nachvollziehbarkeit“):

1. **Bibliotheken:** Jede ausgelieferte Bibliothek wurde mit `npm pack` aus dem öffentlichen npm-Register geholt und
   per Hash verglichen. Alle sind **bytegleich** mit dem Original [F].
2. **Emojis:** Die 88 animierten Noto-Emojis wurden gegen die Google-Quelle (Noto Animated Emoji) verglichen. Alle
   sind **bytegleich** [F].
3. **Schriften:** `pruefungen/pruef-lizenzen.py` hält die NAME-Tabelle jeder Schriftdatei gegen
   `auslieferung/schriften/LIZENZEN.txt`. Ergebnis „Alles sauber (48)“ [F].
4. **Symbole:** Jeder SVG-Pfad mit mindestens 6 Zahlen (Zahlenfolge auf 2 Nachkommastellen) wurde gegen 47 612 Formen
   aus 10 Symbolbibliotheken verglichen, Skript `icon_vergleich.py`. Ergebnis: **2 Treffer**, beide geometrische
   Grundformen (siehe B 2) [F].
5. **Herkunftsmarker:** `git grep` nach Herkunftszeichen in allem außer den gelieferten Bibliotheken:
   - „copyright“, „@license“, „@author“, „SPDX“, „licensed under“, „(c) JJJJ“
   - „stackoverflow“, „gist.github“, „codepen“, „jsfiddle“, „css-tricks“, „w3schools“
   - „copied from“, „adapted from“, „based on“, „übernommen von“

   Kein Treffer in eigenem Code [F]. Die einzigen Treffer stehen in jsQR (Prüfwerkzeug, mit Lizenz) und in einem
   Wörterbuchsatz („based on our opening hours“).
6. **Fremde Adressen:** Alle Hosts im Code wurden ausgezählt. Fremde Inhalte werden nur in Prüfungen erwähnt und dort
   abgefangen (siehe D) [F].
7. **Fremde Betriebe:** `pruef-fremdnamen.js`: 6/6 grün, 0 Treffer [F].

---

## B · Kritische Fundstellen

**Ergebnis vorweg:** Es fand sich **keine** Fundstelle der Stufen KRITISCH oder HOCH. Kein Codeabschnitt ließ sich
einer fremden Quelle zuordnen [F]. Unten stehen alle Funde ab NIEDRIG und die nicht prüfbaren Bereiche, jeweils mit
den acht verlangten Angaben.

### B 1 · Ungepinnte Abhängigkeit `@anthropic-ai/sdk` — **NIEDRIG**
1. **Datei:** `supabase/functions/uebersetzen/index.ts`, `supabase/functions/beleg-lesen/index.ts`
2. **Stelle:** die `import`-Zeile mit `"npm:@anthropic-ai/sdk"`
3. **Passage:** Import ohne Versionsangabe
4. **Quelle:** npm-Paket `@anthropic-ai/sdk`. Zum Prüfzeitpunkt war 1.7.0 aktuell, Apache-2.0 laut `npm view` [F].
5. **Vergleich:** Es wird keine Kopie ausgeliefert. Beim Ausrollen lädt Deno die jeweils neueste Fassung.
6. **Einordnung:** Apache-2.0 ist mit kommerzieller Nutzung vereinbar [F]. Das Risiko ist formal: Version und Lizenz
   sind beim Ausrollen nicht festgelegt (R7) [W].
7. **Stufe:** NIEDRIG
8. **Empfehlung:** Version pinnen (`npm:@anthropic-ai/sdk@<geprüfte Version>`) und die Lizenz je Version in `04`
   vermerken. `supabase-js@2` ebenso auf eine Unterversion pinnen.

### B 2 · Zwei SVG-Pfade gleichen Pfaden aus lucide — **UNAUFFÄLLIG**
1. **Datei:** `seiten/admin.html`
2. **Stellen:** Zeile 4328 und Zeile 20915 (Stand `08d4938`)
3. **Passagen:**
   - Zeile 4328: `M9 14L4 9l5-5`, ein Pfeil, die Hälfte des Rückgängig-Zeichens
   - Zeile 20915: `m6 9 6 6 6-6`, ein Winkel „nach unten“
4. **Quelle:** lucide (ISC-Lizenz), `undo-2`/`corner-up-left` und `chevron-down`. Der Winkel steht auch in tabler-icons
   (MIT) [F].
5. **Vergleich:** Die Zahlenfolge ist gleich. Es sind 3 bzw. 5 Koordinaten, die jede Zeichnung eines solchen
   Winkels ergibt, wenn sie auf ein 24er-Raster gelegt wird [F/W].
6. **Einordnung:** Eine geometrische Grundform ohne individuelle Gestaltung erreicht die Schöpfungshöhe nach § 2 UrhG
   nicht [W]. Selbst bei Übernahme erlauben ISC und MIT die Nutzung; der Lizenzvermerk ist dort für „substantial
   portions“ verlangt [W].
7. **Stufe:** UNAUFFÄLLIG
8. **Empfehlung:** keine Maßnahme. Wer jeden Zweifel ausschließen will, nennt lucide in `04`.

### B 3 · KI-erzeugter Code ohne Freistellung des Anbieters — **MITTEL** (rechtlich prüfen lassen)
1. **Datei:** gesamtes Repository
2. **Stelle:** —
3. **Passage:** —
4. **Quelle:** Laut Git-Metadaten stammen 377 von 401 Commits vom Autor „Claude“, 24 von „Liberator28“ [F]. Die
   Bedingungen des KI-Anbieters geben Ausgaben ohne Gewähr der Nichtverletzung heraus (Akte `13`, R15) [F laut Akte,
   hier nicht neu gelesen].
5. **Vergleich:** Der Code wurde auf Herkunftsmarker, Symbolpfade, Bibliotheks-Hashes und fremde Adressen geprüft,
   **ohne Fund** (A 1–7) [F]. Ein Abgleich mit öffentlichem Code im Ganzen (z. B. ScanCode oder ein
   Snippet-Scanner gegen GitHub) ist **nicht gelaufen** [F].
6. **Einordnung:**
   - Ein reines KI-Erzeugnis ist nach herrschender Ansicht nicht urheberrechtlich geschützt (Akte `13`, R16). Das
     berührt die eigene Schutzfähigkeit, nicht eine fremde Verletzung [W].
   - Aus dem Programmierstil lässt sich keine Herkunft ableiten; dieser Bericht versucht das ausdrücklich nicht.
7. **Stufe:** MITTEL, weil die Lizenzlage nachweisbar gut ist, die Ähnlichkeit zu fremdem Code im Ganzen aber nicht
   prüfbar war.
8. **Empfehlung:**
   - Vor einem Verkauf oder einer Beteiligung einen Snippet-Scan durchführen (ScanCode Toolkit oder einen
     kommerziellen Dienst) und das Ergebnis ablegen.
   - Den Entwicklungsnachweis (`dokumente/entwicklungsnachweis.md`, Akte `14`) mit Datum ergänzen.

### B 4 · Ähnlichkeit zu fremdem Code im Ganzen — **NICHT PRÜFBAR**
Ohne Suchindex über öffentliche Quellen lässt sich nicht feststellen, ob längere Blöcke einem fremden Projekt gleichen.
Stichprobe: Die allgemeinsten Algorithmen sind:
- der CSS-Kommentarentferner `erzeuger/kompakt.js`
- der Karten-Zerleger in `seiten/admin.html`
- die Projektion des Saalplans

Alle drei tragen projekteigene Namen, Kommentare und Vorfälle (CLAUDE.md §6, §8.1aa) und keinen Fremdvermerk [F]. Das
ist ein Indiz, kein Beweis [W]. Maßnahme: siehe B 3.

### B 5 · Vertriebsunterlagen zeigen den Kundennamen und einen überholten Preisstil — **NIEDRIG**
1. **Dateien:**
   - `dokumente/handout/bilder/hub-karte.png` und `Omoteno-Handout-2026.pdf`
   - `dokumente/newsletter/skizze-*.png`
2. **Stelle:** Bildschirmfotos
3. **Passage:**
   - Name und Gestaltung des Kunden „Choco L'AMouR“.
   - Ein durchgestrichener Preis mit „−31 %“ im Top-Runner. Das Produkt zeigt seit der Umsetzung des Rechtsberichts
     (R3, Variante A) **keinen** Streichpreis mehr (`pruef-runner.js`) [F].
4. **Quelle:** eigene Bildschirmfotos des eigenen Produkts [F].
5. **Vergleich:** —
6. **Einordnung:**
   - Kundenmarke in Werbematerial ohne schriftliche Erlaubnis (R3) [W].
   - Das Handout bewirbt eine Darstellung, die nicht mehr ausgeliefert wird (§ 5 UWG gegenüber Gastronomen) [W].
7. **Stufe:** NIEDRIG
8. **Empfehlung:** Handout-Bilder neu aufnehmen, vorzugsweise mit dem Vorführhaus „Café Nordstern“. Die Erlaubnis des
   Kunden für Referenzen einholen.

---

## C · Lizenzübersicht

| Komponente | Version | Ort | Lizenz | Herkunft geprüft | Pflichten erfüllt? | Stufe |
|---|---|---|---|---|---|---|
| supabase-js | 2.117.3 | `auslieferung/lib/` | MIT | bytegleich mit `npm pack` [F] | Vermerk in `auslieferung/lib/LIZENZEN.txt` [F] | UNAUFFÄLLIG |
| eruda | 3.4.3 | `auslieferung/lib/` | MIT | bytegleich [F] | Vermerk [F] | UNAUFFÄLLIG |
| qrcode-generator | 2.0.4 | `auslieferung/lib/` | MIT | bytegleich [F] | Vermerk [F] | UNAUFFÄLLIG |
| lottie-web (`lottie_light.min.js`) | 5.13.0 | `auslieferung/emoji/` | MIT | bytegleich mit dem Paket [F] | Vermerk in `auslieferung/emoji/LIZENZEN.txt` [F] | UNAUFFÄLLIG |
| Noto Animated Emoji (88 Dateien) | Quelle Google Fonts | `auslieferung/emoji/` | CC BY 4.0 | bytegleich [F] | Namensnennung in `LIZENZEN.txt` und im Impressum des Hubs (`pruef-lizenzen.py`) [F] | UNAUFFÄLLIG |
| Eigene Emojis (Crêpe, Soda u. a.) | — | `auslieferung/emoji/` | eigen | erzeugt von `erzeuger/erzeuge-*-zeichen.py` [F] | — | UNAUFFÄLLIG |
| Schriften (48 Familien/Schnitte) | je Datei | `auslieferung/schriften/` | SIL OFL 1.1 | NAME-Tabelle = Lizenzblock [F] | voller OFL-Text je Familie [F] | UNAUFFÄLLIG |
| web-push | 3.6.7 | Edge `melden` (Import) | **MPL-2.0** (`npm view` [F]; in `04` bisher „[ungeprüft]“) | Import vom Register, unverändert [F] | Copyleft nur bei Änderung der Dateien selbst [W] | UNAUFFÄLLIG |
| @supabase/supabase-js | `@2` | Edge Functions | MIT | Import, Unterversion offen [F] | — | NIEDRIG (pinnen) |
| @anthropic-ai/sdk | ohne | Edge Functions | Apache-2.0 (1.7.0) [F] | Import, Version offen [F] | NOTICE-Pflicht nur bei Weitergabe [W] | NIEDRIG (B 1) |
| jsQR | 1.4.0 | `pruefungen/werkzeug/` | Apache-2.0 | mit Lizenzdatei [F] | nicht ausgeliefert (`bauen.js` kopiert `pruefungen/` nicht) [F] | UNAUFFÄLLIG |
| Playwright, TypeScript, fonttools | Umgebung | nur Prüfungen | Apache-2.0 / Apache-2.0 / MIT [A: Standardlizenzen, hier nicht nachgelesen] | nicht im Repository | — | UNAUFFÄLLIG |

**Nicht in der Liste, weil nicht vorhanden** [F]:
- `package.json`
- `node_modules`
- CDN-Einbindungen (die CSP erlaubt nur eigene Quellen, `pruef-sicherheit.js`)
- Google-Schriften zur Laufzeit

---

## D · Design- und Asset-Audit

| Bestandteil | Fundstelle | Herkunft | Befund | Stufe |
|---|---|---|---|---|
| Testbilder (5 JPG) | `pruefungen/werkzeug/testbilder/` | eigen erzeugt (Verläufe und Kreise, Kommentar in `start-hub.js`) [F] | Ansicht geprüft: abstrakte Kreise, kein Foto [F]; keine Metadaten [F]; nicht ausgeliefert | UNAUFFÄLLIG |
| Handout-Bildschirmfotos (2 PNG) | `dokumente/handout/bilder/` | eigene Bildschirmfotos [F] | Kundenname, alter Preisstil (B 5) | NIEDRIG |
| Newsletter-Skizzen (2 PNG) | `dokumente/newsletter/` | gerendert aus den eigenen `skizze-*.html` [F] | Kundenname (R3) | NIEDRIG |
| PDFs (Handout, Fahrplan) | `dokumente/` | Chromium/Skia aus eigenem HTML [F] | wie oben | NIEDRIG |
| Pizza-Prototyp (3 WebP) | `dokumente/prototypen/pizza-willkommen/` | KI-Bilder aus Figma `generate_image` vom 09.11.2026 (Akte `02`) [F] | Nutzungsbedingungen von Figma und vom Bildmodell nicht gelesen; **nicht ausgeliefert** [F]; KI-Marke im Prototyp [F] | **NICHT PRÜFBAR** |
| Symbole (SVG im Code) | Board, Hub, Küche | eigen gezeichnet | 2 Grundformen wie lucide (B 2), sonst kein Treffer unter 47 612 Formen [F] | UNAUFFÄLLIG |
| Figuren, Begleiter, Untersetzer, Leere-Auswahl-Szene | FIGUR-Block u. a. | als SVG-Code geschrieben (KI-gestützt) [F] | kein Fremdvermerk; Eigenständigkeit gestalterisch nicht fachlich geprüft | NICHT PRÜFBAR (Fachvergleich) |
| Startgrafik (Maskottchen, Wunderbox, Teller, Sticker) | `vorlagen/hub.vorlage.html` | laut `dokumente/startgrafik-abholen-speisekarte.md` Z. 35 „Nachzeichnungen des Entwurfs“ [F]; Herkunft des Entwurfs **unbekannt** | Nachzeichnung eines fremden Entwurfs wäre eine Bearbeitung (§ 23 UrhG) [W] | **MITTEL** (R6) |
| Karten-Stile (Bühne, Raster, Flink, Teller) | `vorlagen/hub.vorlage.html` | laut Akte `07` nach Referenzfotos fremder Apps | Layout-Ideen sind meist nicht geschützt, eine nahezu identische Gestaltung kann es sein (Geschmacksmuster, § 4 Nr. 3 UWG) [W] | **MITTEL** (R6) |
| Newsletter-Varianten | `erzeuger/newsletter-varianten.js` | bis 09.11. als „Anlehnung“ an große Anbieter beschrieben (Akte `07`) | eigene Aufbauten ohne fremde Bilder oder Marken [F] | NIEDRIG (Fachvergleich) |
| Kundenmarken (Choco-Siegel, Guss, Paletten, Social-Links) | `markenblaetter/*.json` | vom Kunden | ohne schriftliche Erlaubnis im Repository (R3) | **MITTEL** (vertraglich) |
| Omoteno-Logo und Wortbild | `seiten/start.html`, `seiten/omoteno-web.html` | KI-gestaltet | Marke ungeschützt, Kollision unbekannt (R1, Akte `05`) | **MITTEL** (Recherche) |
| Produktnamen „Foodroulette“, „Alessia“ | Hub, Board, Edge | eigen | Markenrecherche nicht gelaufen (Akte `05`) | NICHT PRÜFBAR |
| Slogans der Häuser | `markenblaetter/*.json`, Landingpage | vom Betrieb bzw. eigen | `pruef-fremdnamen.js` 0 Treffer [F]; kein Abgleich mit Werberegistern | UNAUFFÄLLIG im Prüfumfang |
| Fremde Bildadressen | `pruefungen/pruef-banner-rad.js` Z. 284–386 | Adressen von images.unsplash.com als Testdaten [F] | jede Anfrage wird in der Prüfung abgebrochen (`route … abort`) [F]; nichts wird geladen oder ausgeliefert | UNAUFFÄLLIG |
| Farb- und Gestaltungssystem | Markenblätter, CSS-Variablen | eigen | allgemeine Gestaltungsmittel | UNAUFFÄLLIG |

**Abgrenzung:** Allgemeine Gestaltungsideen sind nicht geschützt; geschützt sein kann eine konkrete, nahezu
identische Gestaltung. Dazu gehören Bildkarten mit Foto links, Kategorie-Chips, eine Leiste unten und Glasflächen [W].
Wo eine Vorlage nachgezeichnet wurde (Startgrafik), entscheidet ein Fachvergleich mit dem Original. Ohne das Original
ist er **nicht durchführbar** [F].

---

## E · Prüfung nach der KI-Verordnung (VO (EU) 2024/1689)

**Zeitliche Geltung** [F, Art. 113]:
- Verbote und KI-Kompetenz (Art. 4/5) gelten seit 2.2.2025.
- Die Pflichten für Modelle mit allgemeinem Verwendungszweck gelten seit 2.8.2025.
- Die Transparenzpflichten des Art. 50 und der überwiegende Rest gelten seit **2.8.2026**.
- Die Aufsicht setzt laut Sekundärquellen ab 2.12.2026 durch (Akte `recht/16`) [F laut Notiz, Sekundärquelle].

### E 1 · Drei Ebenen getrennt
| Ebene | Befund | Pflicht |
|---|---|---|
| **KI-erzeugter Quellcode** (Entwicklung) | Großteil der Commits mit KI erzeugt [F] | **Keine Kennzeichnungspflicht** auf der Website: Quellcode ist kein Inhalt im Sinne von Art. 50 Abs. 2/4, der Personen angezeigt wird [W]. Folgen nur für Urheberschaft und Gewähr (B 3). |
| **KI-Funktionen im Produkt** | Übersetzer, Rechnung lesen, Profi-Foto/Freisteller, Alessia (Telefon) [F] | je Funktion unten |
| **KI-Inhalte, die Nutzern angezeigt werden** | Profi-Fotos im Hub und in Mails, übersetzte Texte, die Stimme von Alessia [F] | Art. 50 Abs. 1, 2, 4, je Rolle |

### E 2 · Je Funktion
| Funktion | Technik [F] | Rolle von Omoteno [W] | Einschlägige Pflicht | Umsetzung [F] | Stufe |
|---|---|---|---|---|---|
| **Alessia** (Bestellung am Telefon) | Vapi und Sprachmodell; Edge `alessia-bestellung` | bietet das System unter eigenem Namen an, also eher **Anbieter** eines KI-Systems (Art. 3 Nr. 3). Der Betrieb ist Betreiber. | Art. 50 Abs. 1: Personen werden informiert, dass sie mit KI sprechen | Pflichtsatz im Gruß „…die KI-Assistentin von …, wird … als Text mitgeschrieben“ (`erzeuger/erzeuge-alessia.js` Z. 74 f.), nicht abschaltbar; Regel „auf Nachfrage wahrheitsgemäß KI“ (Z. 69); Tonaufnahme aus (`recordingEnabled:false`, Z. 134); geprüft durch `pruef-alessia.js` | UNAUFFÄLLIG |
| **Profi-Foto** (Studiobild aus echtem Gericht) | Edge `gericht-bild`, fal.run (Bria) | Der Betrieb veröffentlicht das Bild, also ist er **Betreiber** nach Art. 50 Abs. 4. Omoteno ist möglicherweise **Anbieter** des KI-Systems „Profi-Foto“ nach Art. 50 Abs. 2. | Abs. 4: Offenlegung bei Deepfake (realistische Produktabbildung) · Abs. 2: **maschinenlesbare** Markierung durch den Anbieter des Systems | Abs. 4: sichtbare Marke „KI“ an jedem Profi-Foto in Hub und Mail (`kiMarken()`, `pruef-ki-marke.js` 51/51) · Abs. 2: Die gespeicherte Datei trägt **keine** maschinenlesbare Markierung (kein C2PA/IPTC/XMP in `gericht-bild/index.ts`, `grep` ohne Treffer) | **MITTEL** |
| **Freisteller** (nur Hintergrund weg) | Edge `gericht-bild` (birefnet) | wie oben | Abs. 2 kennt eine Ausnahme für Standardbearbeitung, die die Eingabe nicht wesentlich verändert [F, Art. 50 Abs. 2 Satz 3] | keine Marke (Akte `recht/16`) | NIEDRIG |
| **Übersetzer** (Speisekarte in 11 Sprachen) | Edge `uebersetzen`, Anthropic | Anbieter eines Systems, das Text erzeugt (Abs. 2) [W, strittig] | Abs. 4 Satz 2 (Text) nur bei Themen von öffentlichem Interesse; eine Speisekarte gehört nicht dazu [W]. Für Abs. 2 kann die Ausnahme „unterstützende Funktion für Standardbearbeitung“ greifen [W]. | keine Kennzeichnung | NIEDRIG (prüfen lassen) |
| **Rechnung lesen** | Edge `beleg-lesen`, Anthropic | interne Datenerfassung | keine Transparenzpflicht, nichts wird veröffentlicht [W] | — | UNAUFFÄLLIG |
| **KI-Kompetenz** (Art. 4) | alle | Anbieter und Betreiber | „ausreichendes Maß an KI-Kompetenz“ des Personals | nicht dokumentiert [F: keine Datei dazu] | NIEDRIG (dokumentieren) |

### E 3 · Verbotene Praktiken und Hochrisiko
- **Verbote (Art. 5):** keine. Es gibt keine unterschwellige Beeinflussung, kein Social Scoring, keine biometrische
  Kategorisierung und keine Emotionserkennung [W nach Durchsicht der Funktionen].
- **Hochrisiko (Anhang III):** keine Funktion in einem gelisteten Bereich [W].
  - „Team & Ziele“ und „Zugriffsrechte“ verteilen Aufgaben, aber **ohne KI** [F]. Damit fällt Anhang III Nr. 4 (KI
    bei Beschäftigung und Aufgabenzuweisung) nicht an.
  - Würde dort künftig KI über Personal entscheiden, wäre das neu zu prüfen.
- **Ist das Produkt selbst ein KI-System?** Nein im Ganzen. Es ist eine Bestell- und Verwaltungssoftware mit
  einzelnen KI-Funktionen [W].

### E 4 · DSGVO bei den KI-Funktionen
| Punkt | Befund | Stufe |
|---|---|---|
| Telefonmitschrift | Transkript bis 8000 Zeichen wird an die Bestellung gespeichert (`alessia-bestellung/index.ts` Z. 78, 104) [F]; Hinweis im Gruß [F] | NIEDRIG: Speicherdauer festlegen |
| Löschfristen | Schalter `LOESCHFRISTEN_LIVE = false` (`vorlagen/hub.vorlage.html` Z. 17183) [F]; die Migration ist nicht eingespielt [F laut Prüfregel] | **MITTEL**: Speicherbegrenzung nach Art. 5 Abs. 1 lit. e noch nicht technisch umgesetzt |
| Drittland | Die Datenschutzerklärung nennt Netlify, Supabase und Klaviyo mit Sitz in den USA und hat einen Abschnitt „Übermittlung in Drittländer“ (`seiten/datenschutz.html` Z. 206, 483 ff.) [F]. Ob Verträge zur Auftragsverarbeitung und Garantien (DPF/SCC) mit Vapi, Anthropic und fal bestehen, steht nicht im Repository [F]. | NICHT PRÜFBAR |
| Daten an Anthropic | Gerichtstexte (Übersetzer) und Rechnungen von Lieferanten (beleg-lesen); keine Gastdaten [F nach Code] | NIEDRIG |
| Gerätespeicher (§ 25 TDDDG) | Gerätekennung nur auf Wunsch (`pruef-gastkonto.js`), jeder Schlüssel in `SPEICHER_EINTRAEGE` (`pruef-rechtstexte.js`) [F] | UNAUFFÄLLIG |

---

## F · Maßnahmenplan

**Sofort beheben**
- Keine Maßnahme der Stufe KRITISCH oder HOCH offen [F].

**Vor kommerzieller Veröffentlichung beheben**
1. Abhängigkeiten der Edge Functions pinnen: `@anthropic-ai/sdk` und `supabase-js` (B 1, R7).
2. Herkunft des Startgrafik-Entwurfs klären. Ohne Erlaubnis des Urhebers die Grafiken neu und eigenständig gestalten
   (D, R6).
3. Erlaubnis der Kunden für ihre Kennzeichen im Produkt und in Referenzmaterial einholen, als Klausel im Kundenvertrag
   (R3). Handout und Newsletter-Skizzen mit dem Vorführhaus neu aufnehmen (B 5).
4. Löschfristen einschalten (Migration plus Schalter), sobald die Abläufe geklärt sind (E 4).
5. Markenrecherche „Omoteno“ durchführen (R1, Akte `05`).

**Rechtlich überprüfen lassen**
6. Ob Omoteno für „Profi-Foto“ **Anbieter** nach Art. 50 Abs. 2 ist und deshalb eine maschinenlesbare Markierung
   (z. B. C2PA/IPTC „digital source type“) in die gespeicherte Datei gehört (E 2). Das widerspricht der bisherigen
   Notiz `recht/16` („Pflicht trifft die Modellanbieter“) und ist daher offen.
7. Übersetzer und Art. 50 Abs. 2 (Ausnahme Standardbearbeitung) (E 2).
8. Freistellung und Output-Rechte in den Bedingungen der KI-Anbieter (R15, B 3).
9. Nutzungsrechte der Figma-Bilder, falls der Prototyp je ausgeliefert wird (D).
10. Verträge zur Auftragsverarbeitung und Drittlandgarantien mit Vapi, Anthropic, fal und Klaviyo (E 4).
11. AGB/AVV (Entwürfe, Akte `recht/05`, `06`).

**Dokumentieren**
12. Snippet-Scan (ScanCode o. ä.) und Ergebnis ablegen (B 3/B 4).
13. KI-Kompetenz nach Art. 4: wer geschult ist, wann, womit.
14. Entwicklungsnachweis mit Datum ergänzen (R10).
15. `04_open_source_lizenzen.md`: web-push MPL-2.0 als bestätigt führen. Erledigt am 10.11., siehe dort.

**Keine Maßnahme erforderlich**
- Ausgelieferte Bibliotheken, Noto-Emojis, Schriften, eigene Emojis, Testbilder, Symbole (außer B 2, freiwillig),
  Gerätespeicher, Alessia-Transparenz, KI-Marke an Profi-Fotos (Abs. 4).

---

## G · Abschließende Freigabeempfehlung

1. **Gibt es konkrete Hinweise auf kopierten oder möglicherweise rechtsverletzenden Code?**
   Nein, im Prüfumfang nicht. Kein Herkunftsmarker, keine fremde Adresse, Bibliotheken unverändert und lizenziert,
   Symbole bis auf zwei Grundformen eigen [F]. Ein Abgleich mit öffentlichem Code im Ganzen ist **nicht gelaufen**
   (B 4).
2. **Gibt es ungeklärte Open-Source-Lizenzrisiken?**
   Keine inhaltlichen. Formal sind zwei Importe ohne feste Version offen (B 1).
3. **Gibt es problematische Grafiken, Logos, Icons oder Texte?**
   Möglicherweise:
   - die Startgrafik als Nachzeichnung eines Entwurfs unbekannter Herkunft (MITTEL)
   - Karten-Stile nach fremden Referenzen (MITTEL)
   - Kundenkennzeichen ohne schriftliche Erlaubnis (MITTEL)
   - Prototyp-Bilder mit ungelesenen Bedingungen (NICHT PRÜFBAR, nicht ausgeliefert)

   Keine Icon-, Schrift- oder Emoji-Probleme [F].
4. **Gibt es relevante KI-Transparenzpflichten?**
   Ja. Art. 50 Abs. 1 (Alessia) ist umgesetzt. Art. 50 Abs. 4 (Profi-Fotos) ist sichtbar umgesetzt. Offen ist, ob
   Omoteno als Anbieter auch die **maschinenlesbare** Markierung nach Abs. 2 schuldet. Für den Quellcode selbst gibt es
   **keine** Kennzeichnungspflicht.
5. **Was verhindert aktuell eine verantwortbare kommerzielle Veröffentlichung?**
   Kein einzelner Befund verhindert sie zwingend. Vor dem Vertrieb an weitere Kunden sollten die Punkte 1–5 aus F
   erledigt sein, und die Punkte 6, 8 und 11 sollte ein Anwalt geprüft haben.
6. **Welche Bereiche sind nachweislich geprüft, welche nicht?**
   - **Geprüft** [F]: Inventar (667 Dateien), Herkunftsmarker in allen Textdateien, ausgelieferte Bibliotheken
     (Hash), Emojis (Hash), Schriften (NAME-Tabelle), Symbolpfade (47 612 Formen), Binärbilder (Ansicht, Metadaten,
     Git-Herkunft), fremde Adressen, fremde Betriebsnamen, KI-Transparenz am Code und an den Prüfungen.
   - **Nicht geprüft:**
     - Ähnlichkeit zu öffentlichem Code im Ganzen
     - gestalterischer Fachvergleich der Grafiken mit Originalen
     - Markenregister
     - Bedingungen der KI- und Bildanbieter am Originaltext
     - bestehende Verträge zur Auftragsverarbeitung
     - der Live-Zustand der Datenbank (die Verbindung zum Supabase-Werkzeug war am 10.11. gestört)

**Abschlussbewertung: BEDINGT FREIGABEFÄHIG.** Erkennbar ist kein kritisches Problem. Offen sind Prüfungen und
Einschränkungen (F 1–14). Diese Bewertung ist keine Garantie rechtlicher Unbedenklichkeit und kein Rechtsgutachten.

---

## Nachvollziehbarkeit (Befehle)

```bash
git ls-files | wc -l                                           # 667
git ls-files | xargs -d '\n' file --mime-encoding | grep -c binary   # 92
npm pack <paket>@<version> && sha256sum …                      # Bibliotheken bytegleich
git grep -n -I -i -E 'copyright|@license|@author|SPDX-License|licensed under' -- . ':!auslieferung/lib' …
git grep -n -I -i -E 'stackoverflow|gist\.github|codepen|jsfiddle|adapted from|based on' -- . ':!auslieferung/lib' ':!dokumente'
git grep -h -o -I -E 'https?://[a-zA-Z0-9.-]+' -- . ':!auslieferung/lib' | sort | uniq -c
python3 icon_vergleich.py 6                                     # 47 612 Formen, 2 Treffer
python3 pruefungen/pruef-lizenzen.py                            # Alles sauber (48)
node pruefungen/pruef-fremdnamen.js                             # 6/6, 0 Treffer
identify -verbose <bild> ; pdfinfo <pdf>                       # keine Fremdmetadaten
grep -n -i -E 'c2pa|xmp|exif|iptc' supabase/functions/gericht-bild/index.ts   # kein Treffer
```

Das Vergleichsskript für Symbole und die heruntergeladenen Symbolbibliotheken liegen nicht im Repository. Sie waren
Arbeitsmaterial der Prüfsitzung, weil fremde Bibliotheken nicht ins Projekt gehören.
