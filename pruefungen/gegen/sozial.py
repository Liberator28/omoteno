#!/usr/bin/env python3
"""Gegenbeweise: Social-Kanäle (14.11.; CLAUDE.md §8.1g, §8.1k).

Je eine Schicht zurückgenommen — Hub auf einer KOPIE von dist/, Board auf einer KOPIE von admin.html; verlangt wird,
dass pruef-sozial.js an der genannten Probe rot wird (nicht nur irgendwo).

    NODE_PATH=/opt/node22/lib/node_modules python3 pruefungen/gegen/sozial.py
"""
import os, shutil, subprocess, sys, tempfile
OBEN = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
HUB = [
    ("H1 Hub nimmt den gespeicherten Wert ungeprüft", "const s = sozialSauber(HUBSTIL && HUBSTIL.sozial);", "const s = (HUBSTIL && HUBSTIL.sozial) || {};", "gespeicherte Adresse"),
    ("H2 Fläche wird nicht abgedunkelt", "for(let i = 0; i < 20 && 1.05 / (lum(c) + .05) < 4.6; i++) c = c.map(v => v * .94);", "", "Schrift ≥ 4,5:1"),
    ("H3 neuer Tab ohne noopener", 'target="_blank" rel="noopener noreferrer" style="--s-grund:', 'target="_blank" style="--s-grund:', "noopener"),
]
BOARD = [
    ("B1 Board nimmt jeden Wirt", 'if(!p.wirte.some(w => wirt === w || wirt.endsWith("." + w))) return null;', "", "fremder Link"),
    ("B2 leere Liste bleibt als Schlüssel stehen", "{ sozial: Object.keys(e.werte).length ? e.werte : undefined }", "{ sozial: e.werte }", "alles leer"),
    ("B3 ungelesen gilt als leer", "SZ = bb ? szAus(bb) : (demo ? {} : null);", "SZ = bb ? szAus(bb) : {};", "ungelesen"),
]
schlecht = 0
def lauf(env, erwartet, name):
    global schlecht
    r = subprocess.run(["node", os.path.join(OBEN, "pruefungen", "pruef-sozial.js")], cwd=OBEN, env=dict(os.environ, **env), capture_output=True, text=True, timeout=1500)
    rot = [z for z in (r.stdout + r.stderr).splitlines() if z.strip().startswith("FEHL")]
    gezielt = [z for z in rot if erwartet in z]
    gut = r.returncode != 0 and gezielt
    if not gut: schlecht += 1
    print(("ROT  " if gut else "GRÜN ") + name + f" · {len(rot)} rot, gezielt {len(gezielt)}")
    for z in gezielt[:2]: print("       " + z.strip()[:170])
for name, alt, neu, erwartet in HUB:
    tmp = tempfile.mkdtemp(prefix="sz-")
    try:
        ziel = os.path.join(tmp, "dist"); shutil.copytree(os.path.join(OBEN, "dist"), ziel)
        an = 0
        for h in os.listdir(ziel):
            p = os.path.join(ziel, h, "index.html")
            if not os.path.exists(p): continue
            s = open(p, encoding="utf-8").read(); an += s.count(alt)
            open(p, "w", encoding="utf-8").write(s.replace(alt, neu))
        if an < 5: print("  Sabotage kam nicht an:", name, an); schlecht += 1; continue
        lauf({"HUB_DIST": ziel}, erwartet, name)
    finally: shutil.rmtree(tmp, ignore_errors=True)
for name, alt, neu, erwartet in BOARD:
    tmp = tempfile.mkdtemp(prefix="sz-")
    try:
        p = os.path.join(tmp, "admin.html"); s = open(os.path.join(OBEN, "seiten", "admin.html"), encoding="utf-8").read()
        if s.count(alt) != 1: print("  Sabotage kam nicht an:", name, s.count(alt)); schlecht += 1; continue
        open(p, "w", encoding="utf-8").write(s.replace(alt, neu))
        for d in ["lib", "emoji", "schriften"]:
            q = os.path.join(OBEN, "seiten", d)
            if os.path.isdir(q): os.symlink(q, os.path.join(tmp, d))
        lauf({"ADMIN_DATEI": p}, erwartet, name)
    finally: shutil.rmtree(tmp, ignore_errors=True)
print("\n" + ("Jeder Gegenbeweis gezielt rot." if not schlecht else f"{schlecht} NICHT gezielt rot."))
sys.exit(1 if schlecht else 0)
