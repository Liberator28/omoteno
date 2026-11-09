# 07 · Designschutz

**Stand:** 09.11.2026 · Quelle: Audit 08.11.2026, Abschnitt F 3–4 · **Keine Rechtsberatung.**

## Eigene Gestaltungen (zur Fachprüfung)

| Asset | Fundstelle | Herkunft | Eigenständig? |
|---|---|---|---|
| Omoteno-Logo/Wortbild | `seiten/start.html`, `seiten/omoteno-web.html` (SVG) | KI-gestaltet, Abnahme Betreiber | [ungeprüft] |
| Figuren/Begleiter (Erdbeere, Croissant, Donut, Taco, Ramen …) | FIGUR-Block in `vorlagen/hub.vorlage.html` (geteilt mit `seiten/marken-studio.html`) | KI-gezeichnet | [ungeprüft] |
| Willkommen-Szenen (Pizza, Sushi, Kurier …) | Block WILLKOMMEN-SZENEN, `vorlagen/hub.vorlage.html` / `seiten/admin.html` | KI-gezeichnet | [ungeprüft] |
| Startgrafik (Maskottchen, Wunderbox, Teller, Sticker) | `vorlagen/hub.vorlage.html`; laut `CLAUDE.md` „Nachzeichnungen des Entwurfs“ | **Herkunft des Entwurfs offen** (R6) | [ungeprüft], Nähe zu fremdem Entwurf prüfen |
| Untersetzer/Aufsteller (QR/NFC) | `seiten/admin.html` (Druckzeichnungen) | KI-gezeichnet | [ungeprüft] |
| Eigene Emojis Crêpe, Soda u. a. | `auslieferung/emoji/*.json`, `erzeuger/erzeuge-*-zeichen.py` | KI-geschriebene Erzeuger | [ungeprüft] |
| Kopfband-Varianten (Balken, Laternen, Trikolore; Guss nur Choco) | `vorlagen/hub.vorlage.html`, Markenblätter | KI-gezeichnet; Guss für Kunden | Eigentum Guss offen (R3) |
| Karten-Stile (Bühne, Raster, Flink, Teller) | `vorlagen/hub.vorlage.html` | nach Referenzfotos fremder Apps (`CLAUDE.md`) | **Nähe prüfen** (R6) |
| Newsletter-Varianten | `erzeuger/newsletter-varianten.js` | eigene Aufbauten; bis 09.11. als „Anlehnung“ an den Aufbau großer Anbieter beschrieben (Namen seither entfernt) | **Nähe prüfen** (R6) |
| Pizza-Prototyp (gemalt, Figma) | `dokumente/prototypen/pizza-willkommen/` | KI-Bild (Figma) | Nutzungsrechte **[ungeprüft]**, nicht ausgeliefert |

## Schutzwege
- **Nicht eingetragenes Gemeinschaftsgeschmacksmuster:**
  - Es entsteht mit der ersten Veröffentlichung in der EU und gilt 3 Jahre **[ungeprüft], ob die Voraussetzungen
    vorliegen**.
  - Das Veröffentlichungsdatum ist über Git und Netlify-Deploys belegbar; diese Daten sichern.
- **Eingetragenes Design (EUIPO, Sammelanmeldung):** nur für wirklich eigenständige Elemente (Figuren, Untersetzer),
  und erst nach Klärung von R6.
- **Wo ein fremdes Vorbild sichtbar ist** (Startgrafik, Karten-Stile, Newsletter): Fachvergleich, notfalls neu
  gestalten. Ein „Nachzeichnen“ schützt nicht und kann fremde Rechte verletzen.

## Vom Betreiber zu ergänzen
- [Betreiber] Woher stammt der Entwurf, den die Startgrafik nachzeichnet? Woher die Referenzfotos der Karten-Stile?
