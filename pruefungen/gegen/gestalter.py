#!/usr/bin/env python3
"""Gegenbeweise: Gestalter im Vollbild (17.11.; CLAUDE.md §8.1g, §8.1k) — je eine Schicht auf einer KOPIE zurückgestellt
(Board: admin.html, Hub: dist/chocolamour), pruef-gestalter.js muss an der genannten Probe rot werden.

    NODE_PATH=$(npm root -g) python3 pruefungen/gegen/gestalter.py          NUR=G1,G3 fährt nur die genannten.
"""
import os, shutil, subprocess, sys, tempfile
OBEN = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
ADMIN = os.environ.get("ADMIN_QUELLE") or os.path.join(OBEN, "seiten", "admin.html")
DIST = os.environ.get("QUELLE_DIST") or os.path.join(OBEN, "dist")
SABOTAGEN = [
    ("G1 Hub greift den Schnellzugriff nicht", "hub", 'const q = e.target.closest && e.target.closest(".schnellzeile [data-sz-i]");', 'const q = null;', "Maus: Ziehen"),
    ("G2 Unsichtbares rückt nach", "board", "plaetze.forEach((p, j) => { neu[p] = w[reihe[j]]; });", "reihe.forEach((r, j) => { neu[j] = w[r]; });", "behält seinen Platz"),
    ("G3 Seiten-Layouts werden nicht gespeichert", "board", "hubStilTeilSichern({ schnell: schnellRaus, seiten: r.seiten || undefined, aktion: r.aktion || undefined })", "hubStilTeilSichern({ schnell: schnellRaus, aktion: r.aktion || undefined })", "genau der geprüfte Entwurf"),
    ("G4 Escape schließt", "board", "  e.stopPropagation();\n  if(GWK.wahl >= 0){", "  e.stopPropagation();\n  GWK.fertigFrage = true; gwkZu();\n  if(GWK.wahl >= 0){", "der Gestalter bleibt offen"),
    ("G5 Tippen zeichnet neu", "board", "  $(\"#gwkZurueck\").disabled = !GWK.verlauf.length;\n  $(\"#gwkSichern\").disabled = !gwkGeaendert() || !GWK.gelesen;\n  gwkVorschau();", "  gwkZeichnen();\n  gwkVorschau();", "der Fokus bleibt im Feld"),
    ("G6 Team darf ändern", "board", "  if(!istInhaberRolle()){ gwkSag(NUR_INHABER_SATZ); return; }\n  GWK.verlauf.push", "  GWK.verlauf.push", "keine Änderung möglich"),
    ("G7 Vorgabe gilt als Änderung", "board", "GWK.basis = s ? gwkFp({ schnell:s, seiten:se }) : gwkFp({ schnell: schnellSauber(GWK.e.schnell), seiten:se });", "GWK.basis = gwkFp({ schnell:s, seiten:se });", "gilt als unverändert"),
    ("G8 Dahinter nicht inert", "board", "GWK.inert.forEach(x => { x.inert = true; });", "", "alles dahinter ist inert"),
    ("G9 Fertig ohne Rückfrage", "board", "if(gwkGeaendert() && !GWK.fertigFrage){", "if(false){", "erst ein Satz"),
    ("G11 Neuzeichnen mitten im Zug", "hub", "  if(ORDNEN.s) return;\n  zeichne();", "  zeichne();", "auch wenn mitten im Zug"),
    ("G12 Rollen mitten im Zug", "hub", "function vorschauZeige(ziel){\n  if(!VORSCHAU) return;\n  if(ORDNEN.s) return;", "function vorschauZeige(ziel){\n  if(!VORSCHAU) return;\n  if(false) return;", "auch wenn mitten im Zug"),
    ("G13 Team-Leiste übergeht bereicheAus", "board", "w = (TSW || []).filter(id => aus.indexOf(id) < 0);", "w = (TSW || []);", "ausgeblendeter Reiter fehlt"),
    ("G14 team_modus ersetzt statt zusammengeführt", "board", "const tm = Object.assign({}, alt);\n      if(liste.length) tm.schnell = liste;", "const tm = {};\n      if(liste.length) tm.schnell = liste;", "zusammengeführt (bereicheAus"),
    ("G15 Team-Schnellwege ohne Positivliste", "board", "if(typeof x === \"string\" && ids.indexOf(x) >= 0 && o.indexOf(x) < 0 && o.length < TSW_MAX) o.push(x);", "if(o.length < TSW_MAX) o.push(x);", "Unbekanntes und Doppeltes"),
    ("G10 Größe nicht geprüft", "board", "if(bytes > GWK_BYTES){", "if(false){", "zu groß"),
]
NUR = [n.strip() for n in os.environ.get("NUR", "").split(",") if n.strip()]
schlecht = 0
for name, wo, alt, neu, erwartet in SABOTAGEN:
    if NUR and name.split()[0] not in NUR: continue
    tmp = tempfile.mkdtemp(prefix="gwk-")
    try:
        env = dict(os.environ)
        if wo == "hub":
            shutil.copytree(os.path.join(DIST, "chocolamour"), os.path.join(tmp, "chocolamour"))
            ziel = os.path.join(tmp, "chocolamour", "index.html"); env["HUB_DIST"] = tmp
        else:
            ziel = os.path.join(tmp, "admin.html"); shutil.copy(ADMIN, ziel); env["ADMIN_DATEI"] = ziel
            if os.environ.get("QUELLE_DIST"): env["HUB_DIST"] = DIST
        s = open(ziel, encoding="utf-8").read(); an = s.count(alt)
        if an != 1: print("  Sabotage kam nicht an:", name, an); schlecht += 1; continue
        open(ziel, "w", encoding="utf-8").write(s.replace(alt, neu))
        r = subprocess.run(["node", os.path.join(OBEN, "pruefungen", "pruef-gestalter.js")], cwd=OBEN, env=env, capture_output=True, text=True, timeout=1500)
        rot = [z for z in r.stdout.splitlines() if z.strip().startswith("ROT")]
        gezielt = [z for z in rot if erwartet in z]
        abbruch = not rot and r.returncode != 0
        gut = r.returncode != 0 and gezielt
        if not gut: schlecht += 1
        print(("ABBRUCH " if abbruch else "ROT  " if gut else "GRÜN ") + name + f" · {len(rot)} rot, gezielt {len(gezielt)}")
        if abbruch: print("       ", (r.stderr or r.stdout)[-300:])
        for z in gezielt[:1]: print("       " + z.strip()[:170])
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
print("\n" + ("Jeder Gegenbeweis gezielt rot." if not schlecht else f"{schlecht} NICHT gezielt rot."))
sys.exit(1 if schlecht else 0)
