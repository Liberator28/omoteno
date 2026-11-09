# 03 · Codeherkunft

**Stand:** 09.11.2026 · Quelle: Audit 08.11.2026, Abschnitte A und C, Zahlen am 09.11. neu gezählt ·
**Keine Rechtsberatung.**

## Zahlen (nachprüfbar)

| Größe | Wert am 09.11.2026 | Befehl |
|---|---|---|
| Commits gesamt (alle Zweige) | 444 (vor dem Commit vom 09.11. abends) | `git log --all --format=%H \| sort -u \| wc -l` |
| davon Autor „Claude“ | 416 | `git log --all --format=%an \| sort \| uniq -c` |
| davon Autor „Liberator28“ | 28 (3 Inhalts-Commits, Rest PR-Merges) | `git log --all --no-merges --author=Liberator28 --format='%h %ad %s' --date=short` |
| Co-Authored-By Opus 5.5 / Sonnet 5.5 / Opus 5 / Sonnet 5 | 222 / 100 / 45 / 13 | `git log --all --format='%(trailers:key=Co-Authored-By,valueonly)'` |
| Dateien im Repository | 666, davon 190 Prüfskripte | `git ls-files \| wc -l` |

Die Zahlen steigen mit jedem Commit. Maßgeblich ist der Befehl, nicht die Zahl in dieser Tabelle.

## Was belegt ist
- **[belegt] Menschlich eingebrachte Inhalte:** die Inhalts-Commits von Liberator28.
  - 26.08.2026 „Initial commit“ und „Erste Einrichtung“: `CLAUDE.md`, README, Erzeuger, Hub-Vorlage, zwei
    Markenblätter, Prüfskripte, Wettbewerbsanalyse.
  - 27.08.2026 „Next Steps“: Konto, Marken-Studio, Landingpage.
- **[ungeprüft]** Ob diese Dateien selbst schon mit KI entstanden sind, ist offen; vermutlich ja. Die Datei
  `CLAUDE-2.md` aus dem Commit vom 27.08. wurde am 31.08. verschoben bzw. entfernt (Commit 9c9992d).
- **[belegt] KI-verfasst:** praktisch alle späteren Seiten, Erzeuger, Migrationen, Edge Functions, Prüfungen und
  Dokumente (Commit-Autor „Claude“).
- **[belegt] Menschliche Steuerung:**
  - Merges der Pull Requests #1–#30
  - Vorfälle „gemeldet vom Nutzer mit Bildschirmfoto“ in `CLAUDE.md`
  - Entscheidungen in `dokumente/recht/11-offene-angaben.md`
  - Gestaltungswünsche in den Markenblättern
- **Nicht belegbar:** der Anteil menschlich getippter Zeilen innerhalb der Claude-Commits. Git trennt das nicht.
- **[belegt] Eigene Assets:** `auslieferung/emoji/crepe.json`, `soda.json` und weitere Zeichen. Sie sind mit den
  KI-geschriebenen Skripten `erzeuger/erzeuge-*-zeichen.py` erzeugt.

## Entwicklungsnachweis
`dokumente/entwicklungsnachweis.md` hat Abschnitte „[Betreiber ergänzt]“, die **leer** sind (R10). Bei Verkauf,
Beteiligung oder Streit ist das die zentrale Frage: Was hat der Mensch beigetragen, also Konzept, Auswahl,
Ablehnungen und Abnahme?

## Vom Betreiber zu ergänzen
- [Betreiber] Wie entstanden die Dateien vom 26./27.08.? Mit KI? Mit wem? Eigene Zeichnungen oder Entwürfe?
- [Betreiber] Entwicklungsnachweis: Konzept, Auswahlentscheidungen, abgelehnte Vorschläge, jeweils mit Datum.
