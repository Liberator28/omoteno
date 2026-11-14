#!/usr/bin/env python3
"""Gegenbeweise: „Was Personal und Manager sehen“ (14.11.; CLAUDE.md §8.1g, §8.1k).

Je eine Schicht auf einer KOPIE von admin.html zurückgenommen; pruef-bereiche-rollen.js muss an der genannten Probe rot werden.

    NODE_PATH=/opt/node22/lib/node_modules python3 pruefungen/gegen/bereiche-rollen.py
"""
import os, shutil, subprocess, sys, tempfile
OBEN = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
SABOTAGEN = [
    ("R1 Aufruf öffnet auch Ausgeblendetes", "if(aus.indexOf(z) >= 0){ const e = rsbErste(); if(e !== z) return tafelZeigen(e); }", "", "Aufruf eines ausgeblendeten"),
    ("R2 Leiste blendet nichts aus", "b.hidden = aus.indexOf(b.dataset.tafel) >= 0;", "b.hidden = false;", "genau die eigenen"),
    ("R3 Speichern ohne frisches Lesen", "const tm = Object.assign({}, alt);\n      if(neu.personal", "const tm = {};\n      if(neu.personal", "frisch gelesen"),
    ("R4 Verteilen ersetzt team_modus", "const schreib = Object.assign({}, alt || {}, neu);", "const schreib = Object.assign({}, neu);", "bereicheAus bleibt"),
    ("R5 alles ausgeblendet gilt", "r[g] = aus.length >= RSB_TAFELN.length ? [] : aus;", "r[g] = aus;", "alles ausgeblendet"),
    ("R6 letzter Reiter abschaltbar", "if(l.length >= RSB_TAFELN.length){", "if(false){", "letzte sichtbare"),
    ("R7 auch der Besitzer verliert Reiter", ': (ROLLE === "team" || ROLLE === "kueche") ? "personal" : null; }', ': "personal"; }', "Besitzer sieht weiter"),
]
schlecht = 0
for name, alt, neu, erwartet in SABOTAGEN:
    tmp = tempfile.mkdtemp(prefix="rb-")
    try:
        s = open(os.path.join(OBEN, "seiten", "admin.html"), encoding="utf-8").read()
        if s.count(alt) != 1: print("  Sabotage kam nicht an:", name, s.count(alt)); schlecht += 1; continue
        p = os.path.join(tmp, "admin.html"); open(p, "w", encoding="utf-8").write(s.replace(alt, neu))
        for d in ["lib", "emoji", "schriften"]:
            q = os.path.join(OBEN, "seiten", d)
            if os.path.isdir(q): os.symlink(q, os.path.join(tmp, d))
        r = subprocess.run(["node", os.path.join(OBEN, "pruefungen", "pruef-bereiche-rollen.js")], cwd=OBEN, env=dict(os.environ, ADMIN_DATEI=p), capture_output=True, text=True, timeout=900)
        rot = [z for z in (r.stdout + r.stderr).splitlines() if z.strip().startswith("FEHL")]
        gezielt = [z for z in rot if erwartet in z]
        if "FEHL" not in r.stdout and r.returncode != 0: print("  Prüfung brach ab:", (r.stderr or r.stdout)[-300:])
        gut = r.returncode != 0 and gezielt
        if not gut: schlecht += 1
        print(("ROT  " if gut else "GRÜN ") + name + f" · {len(rot)} rot, gezielt {len(gezielt)}")
        for z in gezielt[:1]: print("       " + z.strip()[:170])
    finally: shutil.rmtree(tmp, ignore_errors=True)
print("\n" + ("Jeder Gegenbeweis gezielt rot." if not schlecht else f"{schlecht} NICHT gezielt rot."))
sys.exit(1 if schlecht else 0)
