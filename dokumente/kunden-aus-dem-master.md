# Kunden aus dem Master · Einrichtung und Ablauf (21.12.2026)

Danach reicht im Master ein Tipp auf „Neuen Kunden anlegen“: Betrieb, Inhaber-Konto, Gästeseite und
Adresse `<name>.omoteno.de` entstehen in einem Durchgang.

## Einmal einrichten (etwa 15 Minuten, geht am iPhone)

| # | Wo | Was genau |
|---|---|---|
| 1 | Supabase → SQL Editor | `datenbank/migration-lieferwagen.sql`, dann `datenbank/migration-kunden-infrastruktur.sql` einfügen und ausführen |
| 2 | Supabase → Edge Functions | `master-kunde` ausrollen (Inhalt: `supabase/functions/master-kunde/index.ts`, „Verify JWT“ AN) |
| 3 | Netlify → User settings → Applications → Personal access tokens | „New access token“, Name `omoteno-master`. Den Wert kopieren |
| 4 | Netlify → Projekt `peppy-crepe-6d4201` → Build & deploy → Build hooks | „Add build hook“, Name `master`, Branch `main`. Adresse kopieren |
| 5 | Supabase → Edge Functions → Secrets | `NETLIFY_TOKEN` = Wert aus 3 · `NETLIFY_SITE_ID` = `34c52153-3fb1-4a8c-836d-8a2c5d805a0d` · `NETLIFY_BAU_HOOK` = Adresse aus 4 |
| 6 | IONOS → omoteno.de → DNS | CNAME, Host `*`, Ziel `peppy-crepe-6d4201.netlify.app`. Vorhandene Einträge (admin, blend …) bleiben und gehen vor |
| 7 | Master → „Einrichtung“ | „Neuen Bau-Schlüssel erzeugen“, Wert kopieren |
| 8 | Netlify → Projekt → Environment variables | `OMOTENO_BAU` = Wert aus 7 |

„Einrichtung“ im Master zeigt für 1, 2, 3 und 4, ob es steht. IONOS und die Netlify-Variable sieht der Master nicht.

## Was beim Anlegen passiert

1. `master_kunde_anlegen` schreibt den Betrieb (Testphase), sein Markenblatt und die Adresse.
2. `master-zugang` legt das Konto an, sofort gültig, ohne Bestätigungsmail.
3. `master-kunde` löst den Bau aus. `erzeuger/kunden-holen.js` holt dabei alle Kunden aus der Datenbank,
   `bauen.js` erzeugt ihre Hubs und schreibt ihre Zeilen in `_redirects`.
4. `master-kunde` hängt die Adresse bei Netlify an. Zertifikat und Bau brauchen ein paar Minuten.

Scheitert ein Schritt, bleiben die davor bestehen; „Offene Schritte wiederholen“ macht nur den Rest.

**Eigene Domain des Kunden** (`bestellen.restaurant.de`): im Kunden unter „Adressen“ dazunehmen, der Kunde setzt
bei seinem Anbieter den CNAME, dann „Verbinden“ und „Hub neu bauen“.

## Ausfälle

- Datenbank beim Bau nicht erreichbar oder Schlüssel falsch → Abbruch, die vorige Fassung bleibt online.
- Ungültiges Markenblatt → dieser eine Kunde wird übersprungen (im Bau-Protokoll „ACHTUNG“), alle anderen laufen.

## Grenzen

- Netlify, DNS und Supabase Auth sind in den Prüfungen gestellt; der erste echte Kunde ist der Beweis.
- Die vier Stile sind Startpunkte. Fein gestaltet wird wie bisher im Board unter „Gästeseite“.
- Speisekarte kommt über „Karte einlesen“ im Board; bis dahin ist die Karte des Kunden leer.
- Wer `OMOTENO_BAU` neu erzeugt, muss ihn sofort bei Netlify eintragen, sonst bricht jeder Bau ab.

Prüfungen: `pruefungen/pruef-kunden.js`, `pruefungen/pruef-lieferwagen-lokal.sh`.
