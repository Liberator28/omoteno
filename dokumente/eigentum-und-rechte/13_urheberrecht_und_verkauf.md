# 13 · Wie weit gehört mir Omoteno — und kann ich es verkaufen?

**Stand:** 09.11.2026 · **Anlass:** Frage des Betreibers: „wie weit habe ich Urheberrecht an den Programmen … inwieweit
ich Omoteno besitze und verkaufen kann. Passt es nicht, aber es gibt eine andere Möglichkeit, dann zeige sie mir als
Option.“ · **Grundlage:** Recherche vom 09.11. (Quellen unten), Abgleich mit dem Repository, Dokument
[14](14_prompts_und_beitraege.md) (Ihre Vorgaben gegen den Code), Vorarbeit
[`recht/14`](../recht/14-ki-software-hessen-stand-2510.md) vom 25.10.

> **Keine Rechtsberatung.** Arbeitsunterlage für das Gespräch mit einer Fachanwältin oder einem Fachanwalt für IT- und
> Urheberrecht. Die Rechtslage zu KI-Erzeugnissen ist neu; es gibt nur Entscheidungen unterer Instanzen, keine des BGH
> oder EuGH zu KI-Code.
>
> **Kennzeichnung:** **[belegt]** = Fundstelle (Gesetz, Urteil, Vertragstext oder Repository) gelesen ·
> **[Sekundärquelle]** = über Kanzleiseiten, nicht im Originaltext · **[Wertung]** = Einschätzung dieser Unterlage ·
> **[anwaltlich prüfen]** = vor einer Entscheidung vorlegen.

## 1 · Die kurze Antwort

| Frage | Antwort |
|---|---|
| Darf ich Omoteno nutzen, vermieten und verkaufen? | **Ja.** Kein Gesetz verbietet, mit KI geschriebene Software zu verkaufen; die Bedingungen von Anthropic übertragen Ihnen deren Rechte am Output [belegt, §3]. |
| Habe ich ein Urheberrecht am ganzen Code? | **Wahrscheinlich nicht.** Code, den das Modell geschrieben hat, ist ohne prägenden menschlichen Beitrag in Deutschland nicht geschützt [Sekundärquelle, §2]. |
| Woran habe ich wahrscheinlich Rechte? | An dem, was Sie selbst geprägt haben: Konzept und Ablauf in seiner konkreten Ausformung, Auswahl und Anordnung, Ihre Texte, Namen, Bilder, Markenblätter — und an allem, was nicht Urheberrecht braucht: Marke, Domains, Kundenverträge, Geschäftsgeheimnis [Wertung, §4]. |
| Was heißt das für einen Verkauf? | Verkauft wird kein „Urheberrecht am Code“, sondern ein **Paket**: Software mit allen etwa bestehenden Rechten, Know-how, Marke, Domains, Kunden, Geheimnisse. Ein Käufer prüft das in einer Due Diligence; zusichern dürfen Sie nur, was belegt ist [Sekundärquelle, §5]. |
| Was ist die stärkste Option? | **Lizenz statt Verkauf des Codes** (heutiges Abo-Modell), dazu **Marke anmelden**, **Geheimnis schützen**, **eine Gesellschaft als Rechteträger** — und künftig unter Bedingungen entwickeln, die eine Freistellung enthalten [Wertung, §6]. |

**Hessen** hat kein eigenes Urheber- oder Markenrecht; es gelten Bundes- und EU-Recht. Hessisch ist nur der Gerichtsort
(z. B. LG Frankfurt am Main für Urheber- und Markensachen) [Wertung].

## 2 · Die Rechtslage in Deutschland

1. **Software ist geschützt, wenn sie die eigene geistige Schöpfung eines Menschen ist** (§ 69a Abs. 3 UrhG, § 2 Abs. 2
   UrhG). Eine Maschine ist kein Urheber [belegt: Gesetzeswortlaut nach Kanzleiquellen].
2. **Rein KI-erzeugte Erzeugnisse sind nicht geschützt.**
   - **AG München, Urteil vom 13.02.2026, Az. 142 C 9786/25**: drei KI-Logos waren trotz detaillierter Prompts nicht
     geschützt. Das Gericht schließt aber nicht aus, dass ein prägender menschlicher Einfluss Schutz begründen kann; wer
     Schutz behauptet, muss ihn darlegen und beweisen [Sekundärquelle].
   - **OLG Düsseldorf, Beschluss vom 02.04.2026, Az. 20 W 2/26**: kein Unterlassungsanspruch gegen ein KI-erzeugtes Bild
     [Sekundärquelle].
   - Das **BMJ** (FAQ, März 2024) vertritt dieselbe Linie [Sekundärquelle].
3. **Was einen Schutz begründen kann** (nach den Kanzleiquellen): Der Mensch bestimmt die schöpferischen Entscheidungen
   — Struktur, Aufbau, Auswahl, Anordnung, Ablauf, Gestaltung — und das Modell setzt sie nur um. Ein Prompt allein
   („mach mir X“) reicht nicht. Eine Kette aus Vorgaben, Auswahl, Ablehnung, Korrektur und Abnahme kann reichen, wenn sie
   im Ergebnis sichtbar ist [Sekundärquelle, Wertung].
4. **Das Urheberrecht selbst ist nicht übertragbar** (§ 29 Abs. 1 UrhG). Übertragen werden **Nutzungsrechte** (§ 31 UrhG)
   — und zwar nur, soweit sie bestehen [belegt: Gesetzeswortlaut nach Kanzleiquellen].
5. **Wo kein Urheberrecht besteht, ist der Code gemeinfrei** — aber nur für den, der ihn hat. Wer an den Quellcode nicht
   herankommt, kann ihn nicht nutzen. Darum tragen hier Geheimnis und Vertrag (§6) [Wertung].

## 3 · Die Bedingungen von Anthropic (Claude Pro/Max)

Gelesen am 09.11.2026 im Originaltext: *Consumer Terms of Service*, „Effective Oct 8, 2025“
(https://www.anthropic.com/legal/consumer-terms) [belegt]. Claude Code mit einem Pro- oder Max-Abo fällt nach diesem
Text unter diese Bedingungen [Wertung — ob für EU-Konten eine eigene Fassung gilt, ist **[anwaltlich prüfen]**].

| Punkt | Wortlaut (Auszug) | Bedeutung für Omoteno |
|---|---|---|
| **Rechte am Output** | „Subject to your compliance with our Terms, we assign to you all of our right, title, and interest—if any—in Outputs.“ | Anthropic gibt Ihnen alles, was es selbst hat. **„if any“**: Gibt es kein Recht (weil kein Urheberrecht entsteht), wird auch keins übertragen. Ein Anspruch von Anthropic auf Ihren Code besteht nicht [Wertung]. |
| **Ihre Eingaben** | „you retain any right, title, and interest that you have in the Inputs you submit“ | Ihre Vorgaben, Texte, Bilder bleiben Ihre [belegt]. |
| **Verbotene Nutzung** | u. a. „To develop any products or services that compete with our Services“ | Omoteno ist ein Gastronomie-System, kein KI-Modell und kein Ersatz für Claude — nach dem Wortlaut kein Konkurrenzprodukt [Wertung, **anwaltlich prüfen**]. |
| **Gewähr** | „The Services, Outputs, and Actions are provided on an ‚as is‘ … basis … without warranties of any kind … non-infringement“ | **Keine Gewähr**, dass der Code fremde Rechte nicht verletzt, und **keine Freistellung** durch Anthropic. Dieses Risiko tragen Sie [belegt]. |
| **Richtigkeit** | „You should not rely on any Outputs … without independently confirming their accuracy.“ | Ihre Prüfungen (über 600 Prüfskripte, Gegenbeweise) sind genau diese eigene Bestätigung [Wertung]. |
| **Recht, Gericht** | Recht von Kalifornien, Gerichte in San Francisco | Für Verbraucher in der EU können zwingende Regeln vorgehen [Wertung, **anwaltlich prüfen**]. |

**Unterschied zu kommerziellen Bedingungen:** Für die API und Team/Enterprise gelten die *Commercial Terms*. Dort sagt
Anthropic nach Kanzlei- und Fachquellen eine Verteidigung gegen Ansprüche Dritter wegen Rechtsverletzung durch
Outputs zu [Sekundärquelle, **anwaltlich prüfen**]. Für den Code von Omoteno, geschrieben unter Pro/Max, gibt es diese
Zusage nicht.

## 4 · Was an Omoteno wem gehört

Gemessen am Repository (Stand dieses Commits, Zählbefehle in [03](03_codeherkunft.md)):

- **416 Commits** mit Autor „Claude“ auf allen Zweigen.
- **28 Commits** mit Autor „Liberator28“. Davon sind drei Inhalts-Commits (26./27.08.), der Rest sind Zusammenführungen.
- **220 Stellen** im Code und in den Dokumenten nennen einen Wunsch oder Anlass von Ihnen mit Datum, an 23 Tagen vom
  13.09. bis 09.11.
- **122 Stellen** gehen auf ein Foto oder eine Meldung von Ihnen zurück.

Einzeln in [14](14_prompts_und_beitraege.md).

| Teil | Wer hat ihn geprägt | Schutz | Kennz. |
|---|---|---|---|
| **Produktkonzept** (Tisch-Hub statt App, Board, Küche, Saal, Foodroulette, Alessia, Einkauf, Tarife) | Sie: Idee, Funktionsauswahl, Reihenfolge, Abnahme | Ideen sind frei. Geschützt ist höchstens die **konkrete Ausformung**, nicht der Gedanke | [Wertung] |
| **Gestaltung der Oberflächen nach Ihren Vorgaben** (Anordnung, Abläufe, Korrekturen nach Bildschirmfotos) | Sie bestimmen, das Modell setzt um | **möglich**, wenn die Entscheidungen erkennbar Ihre sind. Belege in [14](14_prompts_und_beitraege.md) | [Wertung, anwaltlich prüfen] |
| **Quellcode** (HTML, JS, SQL, Edge Functions, Prüfungen) | überwiegend das Modell | **wahrscheinlich nicht geschützt**, soweit es reine Umsetzung ist | [Sekundärquelle, Wertung] |
| **Eigene Texte, Namen, Fotos, Markenblätter**, Rechts- und Arbeitsdokumente mit Ihrer Prägung | Sie (teils mit KI) | geschützt, soweit von Ihnen formuliert; KI-Texte wie Code | [Wertung] |
| **Datenbank des Produkts** (Karten, Übersetzungen, Prüffälle) | gemischt | ggf. Datenbankherstellerrecht (§ 87a UrhG) bei wesentlicher Investition | [Wertung, anwaltlich prüfen] |
| **Fremde Bestandteile** (Bibliotheken MIT, Schriften OFL, Emojis CC BY) | Dritte | gehören Ihnen nicht, dürfen nach Lizenz genutzt werden → [04](04_open_source_lizenzen.md) | [belegt] |
| **Kundenmarken** (Siegel, Namen, Fotos der Betriebe) | die Betriebe | gehören den Betrieben → R3 in [12](12_offene_rechtsrisiken.md) | [belegt] |
| **Marke „Omoteno“, Domains, Konten, Kundenverträge** | Sie | kein Urheberrecht nötig: Markenrecht (nach Anmeldung), Vertrag, Eigentum am Konto → [05](05_markenrecherche.md), [06](06_markenstrategie.md), [08](08_infrastruktur_eigentum.md) | [Wertung] |
| **Know-how und Quellcode als Geheimnis** | Sie | Geschäftsgeheimnis (GeschGehG), **nur** mit angemessenen Maßnahmen → [11](11_geschaeftsgeheimnisse.md) | [Sekundärquelle] |

**Anderen Betrieben (Wettbewerber, Vorbilder)** stand bis 09.11. an Stellen im Code und in Dokumenten. Das ist entfernt;
die Prüfung `pruefungen/pruef-fremdnamen.js` wacht darüber. Die **Versionsgeschichte** enthält die älteren Fassungen
weiter (sie zu ändern hieße, die Geschichte umzuschreiben) → Option (g) [belegt].

## 5 · Kann ich Omoteno verkaufen?

**Ja.** Drei Wege, ohne Urheberrecht am Code vorauszusetzen [Sekundärquelle, Wertung]:

1. **Lizenz/Abo** (heute): Betriebe zahlen für die Nutzung; der Code verlässt Sie nie. Schutz aus AGB (Nutzungsrecht,
   Weitergabeverbot) und Geheimnis. **Kein Urheberrecht nötig.**
2. **Asset-Deal** (Verkauf der Bestandteile): Der Kaufvertrag beschreibt das Paket so, dass er auch ohne Urheberrecht
   trägt: „Quellcode und Dokumentation samt aller etwa bestehenden Schutzrechte und Nutzungsrechte, Know-how und
   Geschäftsgeheimnisse, Marke ‚Omoteno‘, Domains, Kundenverträge, Konten“. Die Gewährleistung beschränkt sich auf
   Belegtes: „Ich habe keine Rechte Dritter wissentlich verletzt; die Open-Source-Bestandteile sind in Anlage X
   genannt“. Eine pauschale Zusicherung „alle Urheberrechte liegen bei mir“ wäre falsch und das größte Haftungsrisiko
   des Verkaufs.
3. **Share-Deal** (Verkauf von Anteilen): Liegen alle Rechte in einer GmbH/UG, kauft der Käufer Anteile; die Rechte
   bleiben in der Gesellschaft. Voraussetzung: Sie bringen vorher alles ein → [09](09_rechteuebertragung.md).

**Was der Käufer prüft** (Due Diligence nach CMS, ADVANT Beiten) [Sekundärquelle]:
- welche KI-Werkzeuge mit welchen Bedingungen genutzt wurden → [02](02_ki_werkzeug_register.md)
- welcher Anteil menschlich ist und wie das belegt ist → [03](03_codeherkunft.md), [14](14_prompts_und_beitraege.md)
- Open Source und Lizenzpflichten → [04](04_open_source_lizenzen.md)
- ob Code fremdem Code ähnelt (Ähnlichkeitsscan; fehlt noch, R5)
- Kontoinhaber → [08](08_infrastruktur_eigentum.md)

Fehlende Belege drücken den Preis oder führen zu Garantien und Einbehalten.

## 6 · Optionen — was Sie tun können, damit es trägt

| # | Option | Wirkung | Aufwand | Nächster Schritt | Empfehlung |
|---|---|---|---|---|---|
| a | **Geschäftsgeheimnis sichern** (GeschGehG) | schützt den Code auch ohne Urheberrecht gegen Weitergabe und Nachbau aus geleaktem Quellcode | gering | Repository privat lassen, Zugriffe begrenzen (GitHub, Netlify, Supabase), Geheimhaltung in AGB und mit jedem Helfer, Liste der Maßnahmen in [11](11_geschaeftsgeheimnisse.md) führen | **sofort** |
| b | **Lizenz statt Codeverkauf** (Abo-Modell beibehalten) | der Code muss nie übertragen werden; Wert liegt in Kunden, Marke, Betrieb | keiner | AGB fertig prüfen lassen (Nutzungsrecht, Weitergabeverbot, Geheimhaltung) | **Grundmodell** |
| c | **Marke „Omoteno“ anmelden** | stärkstes übertragbares Recht; schützt den Namen unabhängig vom Code | DPMA-Grundgebühr für bis zu 3 Klassen [nicht recherchiert — beim DPMA nachsehen] | erst Recherche → [05](05_markenrecherche.md), dann Anmeldung **durch Sie** (hier wird nichts angemeldet) | **vor dem ersten zahlenden Kunden** |
| d | **Gesellschaft gründen und Rechte einbringen** (UG/GmbH) | ein Rechteträger, Haftung begrenzt, Anteile verkaufbar | Notar, Stammkapital, Steuerberatung | Entwurf der Einbringung → [09](09_rechteuebertragung.md) | **vor einem Verkauf oder Investor** |
| e | **Asset-Deal mit ehrlicher Beschreibung** | Verkauf ohne Urheberrechts-Garantie, die nicht hält | Anwalt | Paketbeschreibung und Anlagen aus dieser Akte | bei Verkauf |
| f1 | **Menschlichen Anteil belegen** | stärkt einen möglichen Urheberschutz an Gestaltung und Struktur | laufend | Entwicklungstagebuch führen (R10): je Woche Ihre Entscheidungen, verworfene Varianten, Bildschirmfotos; Dokument [14](14_prompts_und_beitraege.md) fortschreiben | **ab sofort** |
| f2 | **Kernmodule selbst überarbeiten** | Ihr eigener schöpferischer Anteil an zentralen Stellen | hoch | z. B. Ablauf Bestellung → Küche → Saal als eigene Spezifikation schreiben und den Code danach gezielt umbauen | optional |
| f3 | **Künftig unter kommerziellen Bedingungen entwickeln** (Team/Enterprise/API) | Freistellung durch den Anbieter gegen Ansprüche Dritter [Sekundärquelle] | Mehrkosten | Bedingungen vergleichen, Wechsel datieren, im Register [02](02_ki_werkzeug_register.md) festhalten | **vor dem Wachstum** |
| f4 | **Ähnlichkeits- und Lizenzscan** | belegt, dass kein fremder Code übernommen wurde | gering | Lauf mit einem Lizenzscanner, Ergebnis ablegen (R5) | vor Verkauf |
| g | **Export ohne Versionsgeschichte** bei Übergabe | der Käufer bekommt den Stand, nicht alte Fassungen mit Fremdnamen oder privaten Angaben | gering | frisches Repository aus dem letzten Stand; die alte Geschichte bleibt bei Ihnen als Beleg | bei Verkauf |

**Empfehlung in einem Satz [Wertung]:** Behandeln Sie den Code als **Geschäftsgeheimnis** im Abo-Modell. Melden Sie die
**Marke** an und gründen Sie vor einem Verkauf eine **Gesellschaft**, in die alles eingebracht wird. Belegen Sie Ihren
**Anteil** fortlaufend. Und versprechen Sie einem Käufer nie ein Urheberrecht, sondern das, was Sie belegen können.

## 7 · Fragen an die Anwältin oder den Anwalt

1. Reichen die belegten Vorgaben, Auswahlentscheidungen und Korrekturen ([14](14_prompts_und_beitraege.md)) für einen
   Urheberschutz an Struktur und Gestaltung einzelner Module? Welche Belege fehlen?
2. Gelten für ein deutsches Pro/Max-Konto die oben zitierten Consumer Terms oder eine EU-Fassung? Was folgt aus „if
   any“ und dem Ausschluss der Gewähr für die Gewährleistung beim Verkauf?
3. Ist Omoteno nach dem Wortlaut „products or services that compete with our Services“ unbedenklich?
4. Wie wird ein Asset-Deal ohne Urheberrechtsgarantie formuliert (Paketbeschreibung, Gewährleistung, Haftungsgrenze)?
5. Genügen die Maßnahmen in [11](11_geschaeftsgeheimnisse.md) als „angemessene Geheimhaltungsmaßnahmen“ (§ 2 Nr. 1 b
   GeschGehG)?
6. Datenbankherstellerrecht (§ 87a UrhG) an Wörterbuch und Übersetzungen — besteht es, und wem steht es zu?
7. Einbringung in eine UG/GmbH: Sacheinlage oder Lizenz, Bewertung, steuerliche Folgen (mit Steuerberatung).

## Quellen

- **Anthropic** – [Consumer Terms of Service, Effective Oct 8, 2025](https://www.anthropic.com/legal/consumer-terms)
  (am 09.11.2026 im Originaltext gelesen)
- **Rechtslage KI-Code:**
  - [CMS – KI-generierter Softwarecode in der Due Diligence](https://cms.law/de/deu/legal-updates/ki-generierter-softwarecode-in-der-due-diligence)
  - [SRD Rechtsanwälte – KI in der Softwareentwicklung: Rechte und Haftung](https://www.srd-rechtsanwaelte.de/blog/ki-softwareentwicklung-rechte-haftung)
  - [Kanzlei Kramarz – Urheberrecht für KI-generierten Code: eine Frage der Beweislast](https://kanzlei-kramarz.de/urheberrecht-fuer-ki-generierten-code-eine-frage-der-beweislast/)
  - [maisch.law – Vibe Coding und Urheberrecht](https://www.maisch.law/blog/vibe-coding-und-urheberrecht-wem-gehoert-ki-generierter-code/)
- **AG München 13.02.2026, 142 C 9786/25:**
  - [beyer.law](https://www.beyer.law/2026/03/20/urheberrecht-bei-ki-logos-amtsgericht-muenchen-verneint-schutz-trotz-detaillierter-prompts/)
  - [Tröber](https://www.troeber.de/de/news/it-recht/urheberrechtlicher-schutz-von-ki-generierten-erzeugnissen-ag-munchen-endurteil-v-13.02.2026-142-c-9786-25/)
- **OLG Düsseldorf 02.04.2026, 20 W 2/26:**
  - [beyer.law](https://www.beyer.law/2026/04/20/olg-duesseldorf-keine-urheberrechtsverletzung-durch-ki-generiertes-bild/)
  - [CMS – zwei Gerichte entscheiden über KI-Inhalte](https://cms.law/de/deu/legal-updates/urheberrechtsschutz-oder-frei-verfuegbar-zwei-gerichte-entscheiden-ueber-ki-inhalte)
- **Unternehmenskauf:** [ADVANT Beiten – KI-generierte Software in M&A-Transaktionen](https://www.advant-beiten.com/aktuelles/ki-generierte-software-in-ma-transaktionen-neue-anforderungen-fuer-due-diligence-und-vertragsgestaltung)
- **Vorarbeit im Verzeichnis:** [`recht/14`](../recht/14-ki-software-hessen-stand-2510.md) (25.10.), Akte 01–12

**Ehrliche Grenzen:**
- Gesetzestexte und Urteile sind über Kanzleiseiten gelesen, nicht im amtlichen Wortlaut.
- Die Commercial Terms von Anthropic sind nicht im Originaltext geprüft.
- Die DPMA-Gebühr ist nicht recherchiert.
- Ob ein Gericht Ihre Vorgaben als schöpferisch wertet, kann diese Unterlage nicht vorhersagen.
