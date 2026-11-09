# 14 · Ihre Vorgaben gegen den Code — wo der menschliche Anteil steckt

**Stand:** 09.11.2026 · **Zweck:** Beleg für [13](13_urheberrecht_und_verkauf.md), §4. Ein Urheberschutz an Software,
die mit KI geschrieben wurde, kommt nur in Betracht, wenn **menschliche Entscheidungen das Ergebnis prägen**, und wer
ihn behauptet, muss das belegen. Dieses Dokument sammelt die Belege, die das Repository selbst liefert.

> **Keine Rechtsberatung.** Ob die Belege reichen, entscheidet im Streit ein Gericht. Diese Liste ordnet sie nur.
> **Keine privaten Daten:** Wünsche sind gekürzt und ohne Namen, Adressen oder Kontaktdaten wiedergegeben.

## 1 · Gemessen (zum Nachprüfen)

| Größe | Wert | Befehl |
|---|---|---|
| Commits, Autor „Claude“ (alle Zweige) | 416 | `git log --all --format=%an \| sort \| uniq -c` |
| Commits, Autor „Liberator28“ (alle Zweige) | 28 — davon 3 Inhalts-Commits vom 26./27.08., der Rest Zusammenführungen | `git log --all --no-merges --author=Liberator28 --format='%h %ad %s' --date=short` |
| Stellen mit „Wunsch“ oder „Anlass“ und Datum | **220** an **23** Tagen (13.09.–09.11.) | `git ls-files \| … \| xargs grep -ohE '(Wunsch\|Anlass)[^0-9]{0,30}[0-9]{1,2}\.[0-9]{1,2}\.'` |
| Stellen, die auf ein Foto oder eine Meldung von Ihnen zurückgehen | **122** | `… grep -ohE '(gemeldet vom (Nutzer\|Betreiber)\|Foto vom Nutzer\|Nutzer, iPhone-Foto\|Bildschirmfoto)'` |
| Zeilen in `CLAUDE.md` mit „Anlass“ oder „gemeldet vom“ (Regeln und Prüfungen, die auf Sie zurückgehen) | 35 | `grep -c 'Anlass\|gemeldet vom' CLAUDE.md` |
| Ihre Aufträge in dieser Sitzung (03.–09.11.) | 13, mehrere davon mit Bildschirmfotos oder Vorlagebildern | Transkript der Sitzung |

**Grenze:** Ältere Sitzungen liegen nicht im Verzeichnis. Ihre früheren Nachrichten sind nur dort belegt, wo der Code
sie zitiert („Wunsch 10.10.: …“). Git trennt nicht, welche Zeile ein Mensch getippt hat ([03](03_codeherkunft.md)).

## 2 · Arten Ihres Beitrags

| Art | Was es ist | Gewicht für einen Schutz [Wertung] |
|---|---|---|
| **A · Konzept und Auswahl** | was es gibt und was nicht (Tisch-Hub statt App, Saal mit Räumen in Metern, Foodroulette, Abholung, Rechte je Person) | mittel — die Idee ist frei, die konkrete Auswahl und Anordnung kann zählen |
| **B · Gestaltungsvorgabe** | wie es aussieht und sich bewegt (Stil, Anordnung, Bewegung, Klang), oft mit Vorlagebild | **hoch**, wenn die Umsetzung erkennbar Ihrer Vorgabe folgt |
| **C · Korrektur nach Bildschirmfoto** | „hier hängt etwas“, „das ist gequetscht“ — Abnahme und Ablehnung | **hoch** als Beleg der Steuerung; einzeln gering |
| **D · Eigene Inhalte** | Name „Omoteno“, Texte, Markenblätter, Fotos, Tarife | hoch für die Inhalte selbst |
| **E · Fehlerfund** | Sie finden, was keine Prüfung fand | gering für den Schutz, hoch für die Qualität |

## 3 · Auswahl belegter Vorgaben

Jede Zeile mit Fundstelle. Vollständig ist die Liste über die Befehle in §1.

| Datum | Ihre Vorgabe (gekürzt) | Art | Umgesetzt in |
|---|---|---|---|
| 26./27.08. | erste Dateien und Einrichtung | A, D | Inhalts-Commits Liberator28 ([03](03_codeherkunft.md)) |
| 25.09. | Tarife (Starter/Pro …), PIN als zweiter Faktor für jedes Admin-Konto, Zugang zum Master | A | `datenbank/migration-tarife.sql`, `migration-pin.sql`, `supabase/functions/master-zugang` |
| 26.09. | Schriften und Texte sollen vom Betrieb angepasst werden können | A, B | `seiten/admin.html` (Texte & Schrift), `vorlagen/hub.vorlage.html` |
| 30.09. | „alles eher mittig“, Platz sparen | B | Kopf des Hubs, `vorlagen/hub.vorlage.html` |
| 07.10. | Gerichte „viel einfacher anlegen“, bis zu 20 Karten, Kategorien | A, B | Gericht-Blatt, `pruef-gericht-schnell.js` |
| 10.10. | „ohne RGB colors“ — Öffnungs-Pille in EINER Farbe | B | `pruef-kopfzentrale.js` |
| 10.10. | „mehr Figuren und Animationen“, „echte Pancakes, die sich stapeln“ | B | FIGUR-Block, `erzeuger/erzeuge-pancakes-zeichen.py` |
| 10.10. | Küche meldet „Abholbereit“ an den Service | A | `migration-abholbereit.sql`, `pruef-abholbereit.js` |
| 10.10. | WLAN-Passwort soll nicht auf der Seite stehen, nur kopierbar und als QR | A, B | `pruef-wlan.js` |
| 11.10. | „mehr Helligkeitsstufen für den Hub“ | B | Lichtliste, `pruef-lichtliste.js` |
| 11.10. | Bestellkarten ab 4 Gerichten aufklappbar, Koch und Service getrennt | A, B | `pruef-bestellkarten.js`, `pruef-merken.js` |
| 20.10. | Gerichte als Foto-Kacheln wie die Vorlage | B | `pruef-karte-raster.js` |
| 25.10. | „jeder neue Hub hat auch einen Guss im Header — das war nur für Choco“ (Foto) | C | Kopfband, `pruef-kopfband.js` |
| 26.10. | „Gerade zu“ → ruhig-professionelle Gast-Texte, Sie-Form, elf Sprachen | B, D | `pruef-uebersetzung.js`, `pruef-liefern.js` |
| 31.10. | Anleitung „wie in einem LED-Raum: das Licht kommt vom Bereich, der Rest ist abgedunkelt“ | B | TOUR-Block, `pruef-tour.js` |
| 31.10. | Willkommen-Szenen „sharper, cleaner, smoother … Animationen, die einladen, etwas zu essen“ | B | WILLKOMMEN-SZENEN, `pruef-willkommen-szenen.js` |
| 01.–03.11. | Saal: Küche, Theke, Räume, Tische mit dem Finger ziehen; Maßschild nur beim Ziehen; Drehen um 90° | A, B, C | `pruef-saal-finger.js` |
| 03.11. | „vor der Willkommensanimation sieht man kurz einen leeren Hub … beim Admin Board … kurz grau“ | C | `pruef-erster-anstrich.js` |
| 09.11. | Speichern als kleiner Knopf oben rechts, daneben „letzte Änderung aufheben“ (Foto) | B, C | `pruef-leiste-oben.js` |
| 09.11. | Emojis in der Schnellauswahl, kein Emoji vor dem Essen, mehr Luft, Bereiche offen (drei Fotos) | B, C | `pruef-gast-luft.js` |
| 09.11. | Töne: „billig, übersteuern … futuristisch, alarmierend, nicht nervig, keine schrillen hohen Töne“, zwei neue | B | TONWERK-Block, `pruef-toene.js` |
| 09.11. | leere Auswahl mit Grafik im Stil einer mitgeschickten Illustration | B | `leerBildHTML()`, `pruef-leer-auswahl.js` |
| 09.11. | KI-Kennzeichnung prüfen und dezent „KI“ anzeigen | A | `kiMarken()`, `recht/16`, `pruef-ki-marke.js` |
| 09.11. | Fremdnamen aus Code und Dokumenten entfernen | A | `pruef-fremdnamen.js` |

**Fehlerfunde von Ihnen**, die keine Prüfung gefunden hatte (Art C/E), u. a.:
- Stornieren ging nicht
- der Google-Knopf führte ins Leere
- Sperre der Zentrale ohne Rückweg
- „Siegel wie ein Ei“
- Sprachliste unter dem Guss
- Leiste hängt nicht unten fest

Jeweils mit Vorfall in `CLAUDE.md` §1–§8.

## 4 · Einschätzung

- **Steuerung ist belegt** [belegt]: Über mehr als zwei Monate stammen Richtung, Auswahl, Gestaltung und Abnahme von
  Ihnen. 220 datierte Vorgaben und 122 Korrekturen nach Fotos stehen im Code selbst.
- **Die Umsetzung ist überwiegend vom Modell** [belegt]. Für den Quellcode als solchen ist ein Urheberschutz darum
  unsicher.
- **Am stärksten** sind die Belege bei sichtbarer Gestaltung, die einer konkreten Vorgabe folgt (B mit Vorlagebild,
  C nach Foto): Kopf und Leisten des Hubs, Willkommen-Szenen, Anleitung, Saal, Töne, leere Auswahl [Wertung,
  **anwaltlich prüfen**].
- **Ab jetzt** stärkt jede Woche Entwicklungstagebuch den Beleg:
  - Ihre Entscheidung
  - verworfene Varianten
  - Foto vorher und nachher

  (→ R10, Option f1 in [13](13_urheberrecht_und_verkauf.md)).

## Pflege
Neue Vorgaben werden wie bisher im Code mit „Wunsch TT.MM.: …“ zitiert. Dieses Dokument wird bei größeren Blöcken
um eine Zeile ergänzt, die Zählungen in §1 werden mit den Befehlen neu gemessen.
