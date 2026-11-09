# 11 · Geschäftsgeheimnisse

**Stand:** 09.11.2026 · Quelle: Audit 08.11.2026, Abschnitt G · **Keine Rechtsberatung.**

Das Geschäftsgeheimnisgesetz (GeschGehG) schützt nur, was durch **angemessene Geheimhaltungsmaßnahmen** geschützt
ist. Die Maßnahmen müssen nachweisbar sein; deshalb steht hier, was getan ist und was fehlt.

## Was als Geheimnis gilt (Vorschlag)

| Gegenstand | Fundstelle | Warum wertvoll |
|---|---|---|
| Prüfkatalog (186 Prüfskripte, Gegenbeweis-Methode) | `pruefungen/` | Qualitätsvorsprung, schwer nachzubauen |
| Arbeitsweise und Fehlerklassen | `CLAUDE.md` | gesammelte Erfahrung |
| Erzeuger und Markenblatt-Format | `erzeuger/`, `markenblaetter/` | Kern der Mandanten-Erzeugung |
| Datenbank-Rechte und Schutzfunktionen | `datenbank/` | Sicherheitsarchitektur |
| Preise, Kalkulation, Kundenliste | `dokumente/handout`, `dokumente/fahrplan` **[ungeprüft], ob Preise darin stehen** | wirtschaftlich |
| Kundendaten | Datenbank (nicht im Repo) | zusätzlich Datenschutz |

## Maßnahmen

| Maßnahme | Stand |
|---|---|
| Repository privat | **[ungeprüft]** — Sichtbarkeit bestätigen |
| Kennzeichnung „nicht zur Weitergabe“ | [belegt] `dokumente/urhebervermerk.txt` |
| Zugriffsliste (wer hat Zugang zu Repo, Supabase, Netlify) | fehlt → Liste in [08](08_infrastruktur_eigentum.md) |
| NDA mit Kunden, Testern, Freelancern | fehlt → Klauseln [10](10_entwicklervertraege.md) |
| Keine Secrets im Code | [belegt] nur öffentliche Schlüssel; Prüfung `pruefungen/pruef-edge.js` |
| Ausgeliefertes enthält keinen Prüfkatalog | [belegt] `erzeuger/bauen.js` liefert nur `seiten/`, Hubs, `auslieferung/` |
| Protokoll, wer wann Zugriff bekam/verlor | fehlt |

## Vom Betreiber zu ergänzen
- [Betreiber] Wer hat heute Zugang (Namen, Rolle)?
- [Betreiber] Wurde der Code oder der Prüfkatalog je außerhalb gezeigt (Investoren, Kunden, Wettbewerbe)?
