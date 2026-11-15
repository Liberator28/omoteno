#!/usr/bin/env python3
"""Gegenbeweise: der Text beim Tellerwechsel erscheint gestaffelt und weich (15.11.; CLAUDE.md §8.1g, §8.1k).

Auf einer KOPIE von dist/chocolamour je eine Schicht zurückgenommen; pruef-fluessigglas.js muss an der genannten Probe rot werden.

    NODE_PATH=/opt/node22/lib/node_modules python3 pruefungen/gegen/teller-text.py
"""
import os, shutil, subprocess, sys, tempfile
OBEN = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
SABOTAGEN = [
    ("T1 Name als Ganzes", "if(woerter.length > 1 && woerter.length <= 12){", "if(false){", "Wort für Wort"),
    ("T2 Abbild antippbar", "schatten.inert = true;", "", "nicht antippbar"),
    ("T3 alle Wörter zugleich", 'ein(sp, t0 + j * 55, ".5em", 640); });', 'ein(sp, t0, ".5em", 640); });', "wachsende Verzögerung"),
    ("T4 Unschärfe im Keyframe", '{ transform:"translateY(" + tief + ")", opacity:0 }', '{ transform:"translateY(" + tief + ")", opacity:0, filter:"blur(4px)" }', "nur transform und opacity"),
]
schlecht = 0
for name, alt, neu, erwartet in SABOTAGEN:
    tmp = tempfile.mkdtemp(prefix="tt-")
    try:
        shutil.copytree(os.path.join(OBEN, "dist", "chocolamour"), os.path.join(tmp, "chocolamour"))
        p = os.path.join(tmp, "chocolamour", "index.html"); s = open(p, encoding="utf-8").read()
        if s.count(alt) != 1: print("  Sabotage kam nicht an:", name, s.count(alt)); schlecht += 1; continue
        open(p, "w", encoding="utf-8").write(s.replace(alt, neu))
        r = subprocess.run(["node", os.path.join(OBEN, "pruefungen", "pruef-fluessigglas.js")], cwd=OBEN, env=dict(os.environ, HUB_DIST=tmp), capture_output=True, text=True, timeout=1500)
        rot = [z for z in r.stdout.splitlines() if z.strip().startswith("FEHL")]
        gezielt = [z for z in rot if erwartet in z and "Tellerwechsel" in z]
        if not rot and r.returncode != 0: print("  Prüfung brach ab:", (r.stderr or r.stdout)[-300:])
        gut = r.returncode != 0 and gezielt
        if not gut: schlecht += 1
        print(("ROT  " if gut else "GRÜN ") + name + f" · {len(rot)} rot, gezielt {len(gezielt)}")
        for z in gezielt[:1]: print("       " + z.strip()[:170])
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
print("\n" + ("Jeder Gegenbeweis gezielt rot." if not schlecht else f"{schlecht} NICHT gezielt rot."))
sys.exit(1 if schlecht else 0)
