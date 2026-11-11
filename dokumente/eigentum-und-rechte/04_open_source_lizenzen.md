# 04 · Open-Source- und Fremdlizenzen

**Stand:** 09.11.2026 · Quelle: Audit 08.11.2026, Abschnitt E · **Keine Rechtsberatung.**

Zwei Spalten werden bewusst getrennt: **„laut Datei“** ist das, was die mitgelieferte Lizenzdatei sagt.
**„rechtlich bestätigt“** heißt, dass jemand mit Fachkenntnis es geprüft hat. Bisher ist nichts davon rechtlich
bestätigt.

## Ausgeliefert (im Hub, Board oder auf den Seiten)

| Komponente | Version | Lizenz laut Datei | Fundstelle | rechtlich bestätigt |
|---|---|---|---|---|
| supabase-js | 2.117.3 | MIT | `auslieferung/lib/LIZENZEN.txt` | nein |
| qrcode-generator | 2.0.4 | MIT | `auslieferung/lib/LIZENZEN.txt` | nein |
| lottie-web (Build `lottie_light`, Datei `auslieferung/emoji/lottie-5.13.0.min.js`) | 5.13.0 | MIT | `auslieferung/emoji/LIZENZEN.txt` | nein (bytegleich mit dem npm-Paket, Audit [15](15_forensischer_audit.md)) |
| eruda (nur Master-Fehlersuche) | 3.4.3 | MIT | `auslieferung/lib/LIZENZEN.txt` | nein |
| Schriften (~80 Familien) | je Datei | OFL 1.1, Urheberzeile je Familie | `auslieferung/schriften/LIZENZEN.txt`; Prüfung `pruefungen/pruef-lizenzen.py` | nein |
| Noto Animated Emoji | — | CC BY 4.0 (Namensnennung) | `auslieferung/emoji/LIZENZEN.txt`; Nennung im Hub-Impressum laut `pruef-lizenzen.py` | nein |

## Nur Prüfwerkzeug (nicht ausgeliefert)
| Komponente | Version | Lizenz laut Datei | Fundstelle |
|---|---|---|---|
| jsQR | 1.4.0 | Apache-2.0 | `pruefungen/werkzeug/LIZENZEN.txt` |
| Playwright, TypeScript (global installiert, kein `package.json`) | — | Apache-2.0 **[ungeprüft]** | — |

## Edge Functions (beim Ausrollen geladen)
| Import | Fundstelle | Hinweis |
|---|---|---|
| `npm:@supabase/supabase-js@2` (8×), `jsr:@supabase/supabase-js@2` (1×) | `supabase/functions/*` | Hauptversion gepinnt, Unterversion nicht (R7) |
| `npm:@anthropic-ai/sdk` (2×) | `supabase/functions/*` | **ungepinnt** (R7) |
| `npm:web-push@3.6.7` | Edge „melden“ | **MPL-2.0**, bestätigt am 10.11.2026 über `npm view web-push@3.6.7 license` (Audit [15](15_forensischer_audit.md)); unverändert importiert, Datei-Copyleft greift nur bei Änderung (R8 erledigt) |

Nachzählen: `grep -rhn "npm:\|jsr:" supabase/functions`

## Hinweise
- „QR Code“ ist eine Marke von DENSO WAVE. Das Wort nur beschreibend benutzen, nicht als Produktname (R12).
- Ein Lizenz- und Ähnlichkeitsscan des KI-erzeugten Codes (z. B. ScanCode) ist **nicht gelaufen** (R5).
- Secrets: In der ganzen Git-Historie steht **kein** Wert in der Form eines echten Schlüssels
  (`sk_live_…`, `sk-ant-…`).
  - Die Textstellen mit diesen Präfixen sind Anleitungen und Suchmuster in Prüfungen.
  - Nachprüfen, ohne Werte auszugeben: `git log --all -p | grep -cE "sk_live_[A-Za-z0-9]{16,}|sk-ant-[A-Za-z0-9_-]{20,}"`
