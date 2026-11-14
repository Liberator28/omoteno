#!/usr/bin/env python3
"""Gegenbeweise für Flüssigglas, rollenden Teller und kleines Glas in der Auswahl (13./14.11.; CLAUDE.md §8.1b, §8.1g, §8.1k).

Jede Sabotage nimmt EINE Korrektur zurück — auf einer KOPIE von dist/ (Choco und Blend), nie im Arbeitsordner. Gezählt wird
vorher, dass sie angekommen ist; verlangt wird, dass genau die erwartete Meldung von pruef-fluessigglas.js rot wird.

    NODE_PATH=/opt/node22/lib/node_modules python3 pruefungen/gegen/fluessigglas.py
"""
import os, shutil, subprocess, sys, tempfile

OBEN = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
HAEUSER = ["chocolamour", "blend"]

SABOTAGEN = [
    ("F1 Teller ohne Abbild (der alte verschwindet sofort)",
     [("buehne.appendChild(geist);", "geist.remove();")], "Voraussetzung: das Abbild des alten Tellers"),
    ("F2 Navigation wieder deckend",
     [(".hauptnav{--glas-ton:var(--flaeche);--glas-dicht:78%;", ".hauptnav{--glas-ton:var(--flaeche);--glas-dicht:100%;")], "Navigation: getönt, aber durchsichtig"),
    ("F3 Licht atmet nicht (kein bewegtes Licht)",
     [("animation:glasAtem 6.5s ease-in-out infinite alternate", "animation:none")], "Lichtfleck (::before), atmet nur über opacity"),
    ("F4 Mengenwahl ohne Glas",
     [("-webkit-backdrop-filter:blur(6px) saturate(190%) brightness(1.04);\n          backdrop-filter:blur(6px) saturate(190%) brightness(1.04);",
       "-webkit-backdrop-filter:none;\n          backdrop-filter:none;")], ".merkzeile .stepper: Glas (Weichzeichner"),
    ("F5 Mengenwahl ohne Licht",
     [("radial-gradient(60% 150% at var(--glas-x, 30%) -30%, rgba(255,255,255,.34), transparent 64%),\n             radial-gradient(50% 120% at calc(100% - var(--glas-x, 30%)) 130%, color-mix(in srgb, var(--gold) 30%, transparent), transparent 70%)}",
       "none}")], ".merkzeile .stepper: Lichtfleck"),
]

def lauf(dist):
    env = dict(os.environ, HUB_DIST=dist)
    r = subprocess.run(["node", os.path.join(OBEN, "pruefungen", "pruef-fluessigglas.js")], cwd=OBEN, env=env, capture_output=True, text=True, timeout=1200)
    return r.returncode, r.stdout

schlecht = 0
for name, ersetz, erwartet in SABOTAGEN:
    tmp = tempfile.mkdtemp(prefix="fg-")
    try:
        angekommen = True
        for h in HAEUSER:
            os.makedirs(os.path.join(tmp, h))
            for d in os.listdir(os.path.join(OBEN, "dist", h)):
                q = os.path.join(OBEN, "dist", h, d)
                (shutil.copytree if os.path.isdir(q) else shutil.copy)(q, os.path.join(tmp, h, d))
            p = os.path.join(tmp, h, "index.html"); s = open(p, encoding="utf-8").read()
            for alt, neu in ersetz:
                if s.count(alt) != 1: angekommen = False; print("  Sabotage kam nicht an:", h, repr(alt[:60]), s.count(alt))
                s = s.replace(alt, neu)
            open(p, "w", encoding="utf-8").write(s)
        if not angekommen: schlecht += 1; continue
        code, out = lauf(tmp)
        rot = [z for z in out.splitlines() if z.strip().startswith("FEHL")]
        gezielt = [z for z in rot if erwartet in z]
        ok = code != 0 and gezielt
        if not ok: schlecht += 1
        print(("ROT  " if ok else "GRÜN ") + name + f" · {len(rot)} rot, davon gezielt {len(gezielt)}")
        for z in gezielt[:2]: print("       " + z.strip()[:150])
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
print("\n" + ("Jeder Gegenbeweis gezielt rot." if not schlecht else f"{schlecht} Gegenbeweis(e) NICHT gezielt rot."))
sys.exit(1 if schlecht else 0)
