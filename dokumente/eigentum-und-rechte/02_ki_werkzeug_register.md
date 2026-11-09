# 02 · KI-Werkzeug-Register

**Stand:** 09.11.2026 · Quelle: Audit 08.11.2026, Abschnitt D · **Keine Rechtsberatung.** Alle Angaben zu Plänen
und Bedingungen sind **[ungeprüft]**, bis die Fassung mit Datum hier abgelegt ist.

Warum das zählt: Ob dem Betreiber der Output gehört, ob Eingaben zum Training genutzt werden und ob der Anbieter
freistellt, hängt vom **Plan** ab (Verbraucher-Abo, Team, Enterprise, API). Ohne die Fassung zum Zeitpunkt der Nutzung
lässt sich das später nicht belegen.

| Werkzeug | Anbieter | Beleg im Repo | Zeitraum (Repo) | Plan | AGB-Fassung (Datum, Ablage) | Training aus? | Fehlende Nachweise |
|---|---|---|---|---|---|---|---|
| Claude Code (Opus 5/5.5, Sonnet 5/5.5) | Anthropic | [belegt] 416 Commits mit Autor „Claude“, Co-Authored-By-Trailer, Sitzungslinks | 27.08.–09.11.2026 | Pro oder Max (privat), Angabe des Betreibers 09.11. | Consumer Terms „Effective Oct 8, 2025“, am 09.11. gelesen; Kernsätze zitiert in [13](13_urheberrecht_und_verkauf.md) §3 — PDF noch ablegen | [Betreiber] | Rechnung/Plan, Bedingungen mit Datum |
| Claude API im Produkt (Übersetzer, Beleg-Lesen, Alessia) | Anthropic | [belegt] `supabase/functions/uebersetzen`, `beleg-lesen`, `alessia-bestellung` | laufend | [Betreiber] (API) | [Betreiber] | [Betreiber] | Konto-Inhaber, Auftragsverarbeitungsvertrag |
| ChatGPT | OpenAI | [belegt] einziger Hinweis `dokumente/plan-einkauf.md` Z. 3 („Entwurf aus ChatGPT“) | unbekannt | [Betreiber] | [Betreiber] | [Betreiber] | Plan, welche Inhalte übernommen |
| Codex | OpenAI | **kein Beleg** | — | [Betreiber] | — | — | Angabe, ob genutzt |
| Gemini | Google | **kein Beleg** | — | [Betreiber] | — | — | Angabe, ob genutzt |
| fal.ai (Bild-KI im Produkt) | fal | [belegt] `supabase/functions/gericht-bild` | laufend | [Betreiber] | [Betreiber] | — | Nutzungsrechte generierter Bilder; Kennzeichnung seit 09.11. umgesetzt („KI“ an jedem Profi-Foto, `dokumente/recht/16-…`) |
| Figma (Bildgenerierung über MCP) | Figma | [belegt] drei Bilder `gouache.webp`, `oel.webp`, `papier.webp` in `dokumente/prototypen/pizza-willkommen/` — erzeugt am 09.11.2026 mit `generate_image` (Modellangabe des Werkzeugs: gpt-image-2.5-flare), danach per Chroma-Key freigestellt und auf 480 px verkleinert | 11/2026 | [Betreiber] | [Betreiber] | — | Nutzungsrechte generierter Bilder (Figma-Bedingungen und die des Bildmodells), Kennzeichnungspflicht prüfen; bisher NICHT im ausgelieferten Hub, `bauen.js` kopiert `dokumente/` nicht |

## Ablage
- Bedingungen als PDF mit Abrufdatum unter `dokumente/eigentum-und-rechte/anlagen/` (Ordner bei Bedarf anlegen),
  Dateiname `JJJJ-MM-TT_anbieter_dokument.pdf`.
- Je Wechsel des Plans eine neue Zeile, die alte bleibt stehen.

## Offene Fragen an den Betreiber
1. Welche Pläne genau (Claude Pro/Max/Team/API, ChatGPT-Plan, Codex, Gemini) und seit wann?
2. Ist die Nutzung von Eingaben zum Training abgeschaltet, und ab wann?
3. Welche Inhalte aus ChatGPT wurden übernommen (nur Plan-Entwurf Einkauf oder mehr)?
