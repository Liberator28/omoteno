# 16 · KI-Kennzeichnung von Bildern — Stand 09.11.2026

**Keine Rechtsberatung.** Arbeitsnotiz zur Frage des Betreibers: „Brauchen die Bilder eine KI-Kennzeichnung, weil sie mit KI
erstellt wurden — für alle Anwendungsbereiche, auch das Foto-Studio?“ Vor einer verbindlichen Entscheidung anwaltlich prüfen.
Markierung: **[B]** belegt durch Quelle, **[W]** Wertung dieser Notiz, **[ungeprüft]** nicht am Originaltext gelesen.

## 1 · Rechtsrahmen
- **Art. 50 Abs. 4 KI-VO (Betreiber):** Wer ein KI-System einsetzt, das Bild-, Ton- oder Videoinhalte erzeugt oder manipuliert,
  die ein **Deepfake** sind, muss offenlegen, dass sie künstlich erzeugt oder manipuliert wurden. Deepfake = Inhalt, der
  existierenden Personen, **Gegenständen**, Orten, Einrichtungen oder Ereignissen ähnelt und fälschlich als echt erscheinen würde
  (Art. 3 Nr. 60) **[B]**. Gilt seit 2.8.2026 **[B]**; Durchsetzung laut Quellen ab 2.12.2026 **[B, Sekundärquelle]**.
- **Art. 50 Abs. 2 (Anbieter):** maschinenlesbare Markierung — trifft die **Anbieter** der Modelle (fal.ai/Bria, Figma),
  nicht Omoteno und nicht den Betrieb (Bericht 14, §2.3) **[B]**.
- **Leitlinien der Kommission zu Art. 50** (C(2026) 5054, nicht bindend, Auslegungsmaßstab der Aufsicht) **[ungeprüft am
  Originaltext — die Seiten waren aus dieser Umgebung nicht erreichbar]**. Laut Kanzlei-Zusammenfassungen: eine **KI-erzeugte
  Produktabbildung** ist ausdrücklich als Beispiel für einen Deepfake genannt; die Bewertung ist kontextabhängig; Täuschungsabsicht
  ist nicht nötig; für offensichtlich künstlerische, kreative oder fiktionale Werke beschränkt sich die Pflicht auf eine
  angemessene Offenlegung; Kennzeichnung am oder im Inhalt (z. B. Ecke des Bildes), Symbole „AI generated“ / „AI modified“ **[B,
  Sekundärquellen]**.
- **Unabhängig davon:** Irreführung nach **§ 5 UWG** und **Art. 7 LMIV**, wenn ein Bild das Gericht besser zeigt, als es serviert
  wird (Bericht 14, R8) **[B]**.

## 2 · Anwendungsbereiche im System

| Bereich | Was die KI tut | Deepfake? | Kennzeichnung | Stand |
|---|---|---|---|---|
| **Profi-Foto** (Board → Gericht-Blatt → „Profi-Foto erstellen“, Edge `gericht-bild`, fal.ai/Bria) | setzt das echte Gericht in eine **erzeugte** Studioszene (Hintergrund, Licht, Schatten) | **ja** [W]: realistisches Produktbild, das echt wirken kann — genau das Beispiel der Leitlinien | **Pflicht** | umgesetzt: „KI“ an jedem Ort im Hub, „KI-bearbeitet“ im Detailblatt, Zeile in der Mail |
| **Freisteller** (nur Hintergrund entfernt, `bild_frei`) | Standardbearbeitung, das Gericht bleibt unverändert | eher **nein** [W]: zeigt das echte Gericht, erzeugt nichts Falsches | keine Pflicht [W] | keine Marke aus der Adresse; setzt das Board `bild_ki`, erscheint sie trotzdem (unschädlich) |
| **Eigenes Foto** des Betriebs | — | nein | keine | keine Marke |
| **Pizza-Prototyp** (Figma, `dokumente/prototypen/pizza-willkommen/`) | Bild vollständig erzeugt | Gouache und Öl wirken **fotorealistisch** → im Hub **ja** [W]; Papierschnitt erkennbar illustriert → **nein** [W] | Gouache/Öl: „KI“; Papierschnitt: keine | Prototyp zeigt die Marke; nicht ausgeliefert |
| **Gezeichnete Grafiken** (Leere Auswahl, Willkommens-Szenen, Figuren, Startgrafik — SVG im Code) | von Hand bzw. als Code geschrieben, keine Bild-KI | nein: offensichtlich Illustration, wirkt nicht wie ein echtes Foto | keine | — |
| **Übersetzungen** (Edge `uebersetzen`) | Text | Art. 50 Abs. 4 Satz 2 gilt nur für Texte zur Information über Angelegenheiten von öffentlichem Interesse; Speisekarten nicht [W]; Übersetzungen laut Kanzlei-Analyse der Endfassung ausgenommen [B, Sekundärquelle] | keine | — |
| **Alessia** (Telefon) | spricht mit Menschen | Art. 50 Abs. 1 | Hinweis im Gruß | umgesetzt (`pruef-alessia.js`) |
| **Rechnung lesen** (Edge `beleg-lesen`) | intern, nichts wird veröffentlicht | — | keine | — |

## 3 · Umsetzung (09.11.)
- **Hub:** `kiMarken()` — EIN Beobachter sieht jedes Bild; ein Gerichtfoto mit `bild_ki === true` **oder** mit der Adresse eines
  Profi-Fotos (`<Betrieb>/<Zeit>-profi.jpg`, so legt `gericht-bild` es ab) bekommt oben in der Ecke eine kleine Marke „KI“
  (Englisch „AI“, Vorlesetext „Mit KI bearbeitet“, 11 Sprachen). Das Detailblatt zeigt „KI-bearbeitet“. Vom Betrieb nicht abschaltbar.
  **Wichtig:** vorher hing die Marke nur an der Spalte `bild_ki`, deren Migration (`migration-bild-ki-marke.sql`) **nicht live** ist —
  live erschien sie nie. Die Erkennung an der Adresse gilt sofort.
- **Newsletter:** Varianten Kampagne, Persönlich, Edel schreiben unter ein KI-Foto „Foto mit KI bearbeitet“; „Klassisch“ zeigt keine
  Gerichtfotos.
- **Board:** Hinweis am Profi-Foto: „Gäste sehen am Profi-Foto eine kleine Marke ‚KI‘ — das verlangt die KI-Verordnung …“
- **Prüfung:** `pruefungen/pruef-ki-marke.js` (51 Proben, 7 Gegenbeweise); Prototyp: `pruef-pizza-prototyp.js`.

## 4 · Ehrliche Grenzen und offene Punkte
- Die Leitlinien selbst konnten hier nicht gelesen werden (Netz gesperrt); die Aussage „Produktbild = Beispiel für Deepfake“ stützt
  sich auf Kanzlei-Zusammenfassungen. Bei Zweifel wurde **für** die Kennzeichnung entschieden (§7: eine Marke zu viel kostet nichts,
  eine fehlende kann ein Bußgeld oder eine Abmahnung kosten).
- Ein Betrieb, der ein Profi-Foto herunterlädt und als eigenes Foto neu hochlädt, umgeht die Erkennung an der Adresse. Dagegen hilft
  nur `bild_ki` nach dem Einspielen von `migration-bild-ki-marke.sql` — und die Pflicht des Betriebs bleibt (AGB § 4 Abs. 2: KI-Bilder vor der Veröffentlichung prüfen, kein Bild besser als serviert).
- Kleine Vorschaubilder (Auswahl, „Passt dazu“) tragen die Marke ebenfalls; ob die Leitlinien bei Wiederholung desselben Bildes
  jedes Vorkommen verlangen, ist offen — gekennzeichnet ist jedes.
- Ob ein Freisteller in einem Einzelfall doch ein Deepfake ist (z. B. wenn das Modell das Gericht verändert), entscheidet der Betrieb;
  die Marke lässt sich dann über `bild_ki` setzen.

## Quellen
- [CMS – Deepfakes, Chatbots & Co.: die neuen Transparenzpflichten der KI-VO](https://cms.law/de/deu/legal-updates/deepfakes-chatbots-co.-die-neuen-transparenzpflichten-der-ki-vo)
- [LAUSEN – AI Act Kennzeichnungspflicht: Neue Leitlinien 2026](https://lausen.com/art-50-ai-act-kennzeichnungspflicht-leitlinien/)
- [Heidrich Rechtsanwälte – Deepfake-Recht, Art. 50 AI Act](https://deepfake-recht.de/)
- [Cortina Consult – Deepfake-Kennzeichnungspflicht](https://cortina-consult.com/ki-compliance/wissen/deepfake-kennzeichnungspflicht/)
- [WBS – Ist jedes KI-Bild als Deepfake zu kennzeichnen?](https://www.wbs.legal/allgemein/eu-vorgaben-verschaerft-warum-bald-fast-jedes-ki-bild-als-deepfake-gekennzeichnet-werden-muss-87088/)
- [Art. 50 KI-VO (Text)](https://ai-act-law.eu/de/artikel/50/) · [Bundesnetzagentur – Leitlinie](https://www.bundesnetzagentur.de/DE/Fachthemen/Digitales/KI/4_Transparenzpflichten/Leitlinien/start.html)
- [gastgewerbe-magazin – KI-Kennzeichnung seit 2. August](https://gastgewerbe-magazin.de/ki-kennzeichnung-seit-2-august-wo-gastgeber-seit-dem-2-august-kennzeichnen-muessen-73239) ·
  [Tageskarte – AI Act ab August 2026](https://www.tageskarte.io/technologie/detail/ai-act-ab-august-2026-was-hotels-und-restaurants-jetzt-kennzeichnen-muessen.html)
