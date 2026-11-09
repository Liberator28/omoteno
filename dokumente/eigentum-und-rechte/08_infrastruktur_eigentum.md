# 08 · Infrastruktur und Konten

**Stand:** 09.11.2026 · Quelle: Audit 08.11.2026, Abschnitt E · **Keine Rechtsberatung. Keine Zugangsdaten in
dieser Datei.**

Klassifikation:
- **kontrolliert** heißt, dass das Repository die Kontrolle durch den Betreiber belegt.
- **unklar** heißt, dass der Inhaber nicht belegt ist.
- **extern** heißt, dass es sich um eine Abhängigkeit von einem Dritten handelt.

| System | Zweck | Beleg im Repo | Klassifikation |
|---|---|---|---|
| GitHub `Liberator28/omoteno` | Quellcode | [belegt] Remote, Merges durch Liberator28 | kontrolliert (Personenbezug Konto ↔ Betreiber [ungeprüft]) |
| Supabase-Projekt (Frankfurt) | Datenbank, Auth, Speicher, Edge Functions | [belegt] Seiten, CSP, `.mcp.json` (nur Platzhalter) | unklar (Organisation, Rechnungsadresse) |
| Netlify | Auslieferung | [belegt] `netlify.toml`, `erzeuger/bauen.js`; Checks mehrerer Sites | unklar (Team-Inhaber, Zahl der Sites) |
| Domain `omoteno.de` | Adressen, Kunden-Subdomains | [belegt] `dokumente/ANLEITUNG.md` (IONOS) | unklar (Whois) |
| E-Mail `hallo@omoteno.de` | Impressum, Auth-Mails | [belegt] Impressum | unklar (Anbieter, Postfach-Inhaber) |
| Anthropic API | Übersetzer, Beleg-Lesen, Alessia | [belegt] Edge Functions | extern |
| fal.ai | Profi-Foto/Freisteller | [belegt] `gericht-bild` | extern |
| Klaviyo | Newsletter | [belegt] Edge Functions | extern |
| Vapi | Telefon (Alessia) | [belegt] `alessia-bestellung` | extern |
| Stripe | Zahlungen (ausgeliefert AUS) | [belegt] `zahlung-starten`, `stripe-webhook` | extern |
| openplzapi.org | PLZ-Prüfung | [belegt] CSP | extern |
| Figma | Bildgenerierung (Prototyp) | [belegt] `dokumente/prototypen/pizza-willkommen/` | extern |

## Checkliste je Konto (vom Betreiber auszufüllen, ohne Passwörter)

| Konto | Inhaber (Person/Firma) | Rechnungsadresse | 2FA an | Notfall-Admin | Wiederherstellungscodes offline | geprüft am |
|---|---|---|---|---|---|---|
| GitHub | | | | | | |
| Supabase | | | | | | |
| Netlify | | | | | | |
| IONOS (Domain) | | | | | | |
| E-Mail-Postfach | | | | | | |
| Anthropic | | | | | | |
| fal.ai | | | | | | |
| Klaviyo | | | | | | |
| Vapi | | | | | | |
| Stripe | | | | | | |
| Figma | | | | | | |

## Ziel
Alle Konten auf **einen** Rechteträger (heute der Betreiber, später ggf. die Gesellschaft, siehe [09](09_rechteuebertragung.md)).
Zusätzlich ein Notfall-Admin, 2FA überall und Wiederherstellungscodes offline. GitHub besser als Organisation statt
als Privatkonto.

## Offene Frage
- [Betreiber] Ist das Repository privat? Die Sichtbarkeit wurde im Audit nicht geprüft.
