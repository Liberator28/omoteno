# Adressen ans Hauptprojekt hängen (Aufgabe #136)

Stand 16.11.2026. **Das steht schon im Verzeichnis:** Die Regeln für `demo.omoteno.de`, `omoteno.de/demo` und das ruhende `admin.omoteno.de` stehen in `auslieferung/_redirects` (Prüfung: `pruefungen/pruef-lieferung.js`). **Was fehlt, liegt bei Netlify und beim Domain-Anbieter** — das kann ich von hier nicht sehen und nicht ändern. Diese Datei ist dafür die Anleitung.

## Warum es noch nicht geht
Netlify wendet `_redirects` nur auf Adressen an, die als **Domain-Alias** an *dasselbe* Projekt hängen. `blend.omoteno.de`, `admin.omoteno.de` und `demo.omoteno.de` waren früher eigene, alte Netlify-Seiten (Stand 08.08./25.08.). Solange eine Adresse zu einer anderen Seite zeigt, trifft keine unserer Regeln — Besucher sehen den alten Stand.

## Schritte (je Adresse: `demo`, `blend`, später `admin`)
1. **Netlify → das Hauptprojekt** (das, an dem `omoteno.de` hängt, Name `peppy-crepe-6d4201`) → *Domain management* → *Add a domain alias* → `demo.omoteno.de` eintragen.
   - Meldet Netlify „Domain wird schon von einer anderen Seite genutzt“: zuerst in der **alten** Seite (Domain management) die Adresse entfernen, dann hier hinzufügen.
2. **Auf das Zertifikat warten** (Domain management → HTTPS → *Verify DNS / Provision certificate*). Das dauert bis zu einigen Minuten. Erst danach weitermachen.
3. **DNS prüfen** (bei IONOS): Der CNAME der Adresse zeigt auf `peppy-crepe-6d4201.netlify.app`. Er bleibt, wie er ist, wenn er schon darauf zeigt.
4. **Nachprüfen** (im Browser oder Terminal):
   - `https://demo.omoteno.de/` → zeigt das Vorführhaus Nordstern.
   - `https://omoteno.de/demo` → leitet (301) auf `/h/nordstern/`.
   - `https://blend.omoteno.de/` → zeigt den Hub von Blend (nicht die Landingpage).
5. **Alte Netlify-Seite löschen**, wenn nichts mehr daran hängt (Site configuration → Delete site). Vorher einen Blick in ihre *Deploys*: Liegt dort etwas, das nur dort existiert?
6. **`admin.omoteno.de` zuletzt:** Die Regeln sind vorbereitet, aber ruhend. Erst wenn der Alias steht und `https://admin.omoteno.de/` das Board zeigt, dürfen die Links in `seiten/konto.html` von `omoteno.de/admin` auf `admin.omoteno.de` umgestellt werden — ein Bauauftrag an mich.

## Woran man einen Fehler erkennt
| Beobachtung | Ursache |
|---|---|
| `demo.omoteno.de` zeigt die Landingpage | Alias fehlt oder Regel greift nicht — Schritt 1 |
| Zertifikatswarnung | Zertifikat noch nicht ausgestellt — Schritt 2 |
| `blend.omoteno.de` zeigt eine alte Seite | die alte Netlify-Seite hält die Adresse noch — Schritt 1, Hinweis |
| Meldung „Page not found“ von Netlify | DNS zeigt noch auf die alte Seite — Schritt 3 |

## Ehrliche Grenze
Ich kann DNS und Netlify-Konten nicht lesen. `pruef-lieferung.js` beweist, dass die **Regeln** stimmen (jeder erzeugte Hub hat eine Adresse, die auf ihn zeigt) — nicht, dass die **Adresse** bei Netlify hängt.
