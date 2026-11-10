# 12 · Offene Rechtsrisiken

**Stand:** 09.11.2026 · Quelle: Audit 08.11.2026, Abschnitt B · **Keine Rechtsberatung.** Prioritäten:
- **P0** = vor dem nächsten Kunden bzw. vor jeder Investition klären
- **P1** = in den nächsten Wochen
- **P2** = Hinweis

| # | Prio | Risiko | Fundstelle | Begründung | Maßnahme | Prüfer | Status |
|---|---|---|---|---|---|---|---|
| R1 | **P0** | Wort „Omoteno“ ungeschützt, Kollision unbekannt | gesamt | keine Markenrecherche | Recherche DPMA/EUIPO/WIPO (Kl. 9, 35, 42, ggf. 43), Domain-/Firmencheck → [05](05_markenrecherche.md) | Markenanwalt | offen |
| R2 | **P0** | Eigentum der Konten nicht nachweisbar | [08](08_infrastruktur_eigentum.md) | Repo zeigt Nutzung, nicht Inhaber | Inhaber, Rechnungsadresse, 2FA je Konto dokumentieren | Betreiber | offen |
| R3 | **P0** | Kundenmarken im Repo ohne schriftliche Nutzungserlaubnis; Choco-Siegel/Guss: wem gehört es? | `markenblaetter/*.json` | fremde Kennzeichen | Klausel im Kundenvertrag (Einräumung, Rückgabe); Eigentum Siegel klären | Anwalt + Betreiber | offen |
| R4 | **P0** | KI-Bedingungen nicht in der Akte | `dokumente/entwicklungsnachweis.md` | Output-Eigentum, Training, Freistellung je Plan verschieden | Bedingungen mit Datum archivieren → [02](02_ki_werkzeug_register.md) | Betreiber | offen |
| R5 | P1 | Kein Lizenz-/Ähnlichkeitsscan des erzeugten Codes | gesamt | KI kann lizenzgebundenen Code wiedergeben | ScanCode-/FOSSA-Lauf, Ergebnis ablegen | Techniker | offen |
| R6 | P1 | Design-„Nachzeichnungen“ und „Anlehnungen“ | `CLAUDE.md` (Startgrafik, Karten-Stile, Newsletter) | Herkunft des Entwurfs unbekannt | Quelle klären, Fachvergleich, ggf. neu gestalten → [07](07_designschutz.md) | Anwalt Design/UWG | offen |
| R7 | P1 | Edge Functions laden ungepinnte Pakete | `supabase/functions/*` | Lizenz/Version beim Ausrollen nicht fix | Versionen pinnen, Lizenz je Version → [04](04_open_source_lizenzen.md) | Techniker | offen |
| R8 | P1 | `web-push@3.6.7` Lizenz ungeprüft (vermutlich MPL-2.0) | Edge „melden“ | Datei-Copyleft bei Änderung | Lizenz bestätigen, unverändert nutzen | Techniker | **erledigt 10.11.**: MPL-2.0 bestätigt, unverändert importiert ([15](15_forensischer_audit.md)) |
| R17 | P1 | Profi-Foto ohne **maschinenlesbare** KI-Markierung (Art. 50 Abs. 2 KI-VO), falls Omoteno Anbieter dieses KI-Systems ist | `supabase/functions/gericht-bild/index.ts` | Datei trägt kein C2PA/IPTC/XMP; sichtbare Marke (Abs. 4) ist umgesetzt; widerspricht der Annahme in `recht/16` | Rolle anwaltlich klären; ggf. IPTC „digital source type“ beim Speichern setzen → [15](15_forensischer_audit.md) E 2 | Anwalt | offen |
| R18 | P2 | Vertriebsunterlagen zeigen Kundenmarke und den alten Streichpreis „−31 %“ | `dokumente/handout/`, `dokumente/newsletter/*.png` | Produkt zeigt seit R3-A keinen Streichpreis mehr | Bilder mit dem Vorführhaus neu aufnehmen → [15](15_forensischer_audit.md) B 5 | Betreiber | offen |
| R9 | P1 | Altname „tapto“ | `vorlagen/hub.vorlage.html` (3 Speicherschlüssel), Dokumente | Rechte Dritter/Verwechslung | Bedeutung klären; Umstellung nur mit Rückfall | Betreiber | offen |
| R10 | P1 | Entwicklungsnachweis unvollständig | `dokumente/entwicklungsnachweis.md` | zentrale Frage bei Verkauf/Beteiligung | Betreiber-Abschnitte mit Datum füllen → [03](03_codeherkunft.md) | Betreiber | offen |
| R11 | P2 | CC BY 4.0 Namensnennung Noto-Emoji | `auslieferung/emoji/LIZENZEN.txt`; Hub-Impressum | Nennung muss angemessen sein | Nennung im Hub besteht (Prüfung `pruef-lizenzen.py`); fachlich bestätigen | Techniker | teilweise erledigt |
| R12 | P2 | „QR Code“ ist Marke von DENSO WAVE | `auslieferung/lib/LIZENZEN.txt` | nur als Produktname relevant | beschreibend verwenden | Betreiber | Hinweis |
| R14 | P1 | KI-Kennzeichnung von Bildern (Art. 50 Abs. 4 KI-VO) | Hub, Newsletter, Prototyp | Profi-Foto = KI-Produktbild | „KI“ an jedem Profi-Foto, Zeile in der Mail, Prototyp gekennzeichnet → [`recht/16`](../recht/16-ki-kennzeichnung-stand-0911.md); Leitlinien am Originaltext prüfen; `migration-bild-ki-marke.sql` einspielen | Anwalt + Betreiber | umgesetzt 09.11., Bewertung offen |
| R15 | **P0** | Keine Freistellung durch den KI-Anbieter: Pro/Max-Bedingungen geben Outputs „as is“, ohne Gewähr für Nichtverletzung, Rechte nur „if any“ | [13](13_urheberrecht_und_verkauf.md) §3 | Risiko fremder Rechte im Code trägt der Betreiber; ein Käufer wird es einpreisen | Lizenz-/Ähnlichkeitsscan (R5), künftig unter kommerziellen Bedingungen entwickeln (Option f3), Kaufvertrag ohne Urheberrechtsgarantie (Option e) | Anwalt + Betreiber | offen |
| R16 | P1 | Urheberschutz am Code unsicher, Beweislast beim Betreiber | [13](13_urheberrecht_und_verkauf.md) §2, [14](14_prompts_und_beitraege.md) | rein KI-erzeugt = nicht geschützt (AG München 142 C 9786/25) | Geschäftsgeheimnis + Vertrag als Schutz (Optionen a, b), Entwicklungstagebuch (R10, Option f1) | Anwalt | offen |
| R13 | P2 | Plan „Einkauf“ aus einem ChatGPT-Entwurf | `dokumente/plan-einkauf.md` Z. 3 | einziger Beleg für ChatGPT | Plan/Bedingungen zum Zeitpunkt klären → [02](02_ki_werkzeug_register.md) | Betreiber | offen |

## Offene Fragen an den Betreiber (aus dem Audit, Abschnitt I)
1. Welche KI-Pläne genau, seit wann, Training abgeschaltet?
2. Wie entstanden die Dateien vom 26./27.08.?
3. Woher stammen der Entwurf der Startgrafik und die Referenzfotos der Karten-Stile?
4. Inhaber der Konten (GitHub, Supabase, Netlify, Domain, Postfach, API-Konten)? Rechnungsadresse? 2FA?
5. Rechtsform, Gewerbe; Gründung einer Gesellschaft geplant?
6. Verträge mit den Kunden (Markennutzung, Siegel-Eigentum)?
7. Haben andere Menschen mitgewirkt?
8. Bedeutung und Rechte am Altnamen „tapto“?
9. Bleibt das Repository privat?
10. Markenstrategie: DPMA oder EUIPO, Budget?

## Pflege
Jede Zeile bekommt bei Änderung Datum und Kürzel in der Spalte „Status“ (z. B. „erledigt 12.11. EF“). Erledigte
Zeilen bleiben stehen.
