# Anleitung: Tour und Wiki (Gast-Hub und Board)

Wunsch vom 25.10.2026 (Umbau mit Wörter-Rad am 13.11.): ein Tutorial-Modus im Gast-Hub und im Board — Schritt für Schritt durch alle Funktionen, oben der Bereich, in
dem man gerade ist, Wischen durch die Schritte (seit 13.11. hoch/runter), direkt in der Seite mit Hervorhebung und einer Vorführung der Geste; im Hub ein
schwebender Knopf beim ersten Besuch; im Board zusätzlich ein Wiki unter Einstellungen.

## Was es gibt

| Teil | Wo | Was |
|---|---|---|
| Maschine | Blöcke `WORTRAD` und `TOUR` in `vorlagen/hub.vorlage.html` **und** `seiten/admin.html` (wortgleich, `pruef-tour.js` vergleicht) | Dunkler Raum, nur die gezeigte Funktion im Licht (höchstens 6 px Rand). Karte mit fester Grundfarbe in der freien Hälfte des Schirms: oben Ort und Schritt („Speisekarte · Schritt 5/17“) und ✕, darunter das **Wörter-Rad** mit allen Schritten (das aktuelle Wort groß, die nächsten zwei kleiner und blasser), die Geste als Wort, der Satz, Zurück/Weiter. Hoch- und Runterwischen (auf dem Rad oder irgendwo im Raum), Tipp auf ein Wort, Pfeiltasten, Escape. Stil entsteht im Block, die Seite liefert sechs Farbrollen am Element `#tourWurzel`. Seit 13.11. (vorher: Bereichs-Chips oben, Wischen nach links/rechts, 22 px Licht). |
| Hub | `tourDef()`, `tourStarten()`, `tourPilleAbgleichen()` in der Vorlage | Bereiche: Start · Speisekarte · Ihre Auswahl · Foodroulette (nur wenn das Haus sie hat) · Am Tisch (nur mit Serviceruf/„Mein Tisch“) · Bestellung. Sätze im Wörterbuch `TEXTE`, elf Sprachen. |
| Hub, Einstieg | schwebender Knopf `#tourPille`; Knopf „Anleitung“ auf der Haus-Seite (Logo antippen) | Knopf nur auf Start und Speisekarte, solange nie angetippt/ausgeblendet. **Gemerkt wird erst nach dieser Handlung** (`omoteno-tour-<Haus>`, § 25 TDDDG); das Vorführhaus merkt nichts. |
| Board | `boardTourDef()`, `boardTourStarten()` | Bereiche: Bestellungen · Karte · Verfügbar · Tische · Zahlen · Ausgabe · Gast-Hub · Einstellungen · Einkauf. Deutsch, kein Wörterbuch. |
| Board, Wiki | Gruppe „Anleitung“ unter Einstellungen (`#anGruppe`), Daten `AN_WIKI` | Abschnitte nach Kapiteln, durchsuchbar, aufklappbar; „Im Board zeigen“ startet die Tour im Bereich, „Dorthin springen“ öffnet die Gruppe bzw. den Reiter. Unter „Mehr“ gibt es zusätzlich den Eintrag „Anleitung“. |

## Ziele und Sätze

Jeder Schritt zeigt auf **eine** Funktion — nie auf einen Behälter (die ganze Liste, alle Kacheln). Ist die Funktion eine Liste,
leuchtet ihr erster Eintrag. Die Prüfungen messen am gemalten Bild, dass kein fremdes Bedienelement im Licht liegt (CLAUDE.md
§3.18). Ton der Sätze: Sie-Form, kurz, ganz normale Sprache wie beim Service, ohne Fremdwörter („Tippen Sie …“, „Keine Sorge:
Bestellt ist damit noch nichts.“).

## Speisekarten-Stil „Rad“

Dasselbe Rad gibt es als Stil der Speisekarte (`hub_stil.karte = "rad"`, im Board unter Gästeseite → Stil der Speisekarte):
statt der Kategorie-Chips klebt oben ein Wörter-Rad mit „Alle“ und den Kategorien, darunter stehen nur die Gerichte der gewählten
Kategorie. Die Gerichte selbst sehen aus wie bei „Liste“; „Liste“ und die übrigen Stile sind unverändert.

## Wer etwas am Board ändert

Jeder Eintrag in `AN_WIKI` trägt `labels`: die Beschriftungen, auf die sich der Text beruft („Pausieren“, „Karte aktiv“ …).
`pruefungen/pruef-tour-board.js` hält jede gegen das Board (Quelltext von `admin.html`, `kueche.html`, `einkauf.html`, ohne die
Wiki-Daten selbst) — **ein umbenannter Knopf macht die Prüfung rot, bevor die Anleitung still falsch wird**. Dasselbe für jede
Gruppe, auf die ein Eintrag zeigt (`gruppe:`), und jede Gruppe der Einstellungen / des Gast-Hubs: Sie braucht einen erklärenden
Abschnitt (Ausnahmen stehen namentlich in der Prüfung). Neue Gruppe → neuer Eintrag; neuer Reiter → neuer Bereich in
`boardTourDef()`.

Wer im Hub einen Satz der Tour ändert, ändert den Schlüssel in `TEXTE` mit (die Sätze der Tour sind die deutschen Schlüssel);
`pruef-tour.js` prüft, dass jeder Satz alle elf Sprachen hat und dass Sätze, die Knöpfe nennen, den Namen tragen, der in der
Sprache auf dem Knopf steht.

## Ehrliche Grenzen

- Kopfloses Chromium, kein Gerät: Wischen ist mit Maus und CDP-Finger gemessen, nicht auf einem iPhone.
- Die Geste steht als Wort in der Karte, keine Aufzeichnung.
- Die Übersetzungen der neuen Sätze sind selbst geschrieben, auf Vollständigkeit und Länge geprüft, nicht von Muttersprachlern gelesen.
- Das Board ist nur im Vorführmodus (gestellte Beispieldaten) geprüft; die Tour bedient nichts, was Daten schreibt.
- Texte des Wikis stammen aus den Hinweistexten des Boards und dem Quelltext; was dort nicht steht, steht auch hier nicht.
