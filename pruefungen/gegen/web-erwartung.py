#!/usr/bin/env python3
"""Gegenbeweise für „Fünf Erwartungen“ auf der Landingpage (14.11.; CLAUDE.md §8.1g, §8.1k).
Jede Sabotage auf einer KOPIE von seiten/omoteno-web.html (WEB_DATEI=), gezählt angekommen, gezielt rot verlangt.

    NODE_PATH=/opt/node22/lib/node_modules python3 pruefungen/gegen/web-erwartung.py
"""
import os, subprocess, sys, tempfile, shutil
OBEN = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
QUELLE = os.path.join(OBEN, "seiten", "omoteno-web.html")
SAB = [
  ("E1 Markierung folgt dem Rollen nicht", '  addEventListener("scroll", function(){ if(!warte){ warte = true; requestAnimationFrame(messen); } }, { passive:true });\n  addEventListener("resize"', '  addEventListener("resize"', "beim Rollen folgt die Markierung"),
  ("E2 ein Kapitel ohne Knopf", '<button class="ew-zeig" type="button" data-ew-zeig="rad">', '<button class="ew-zeig" type="button" hidden>', "jedes Kapitel mit Zeichnung"),
  ("E3 fremde Zahl ohne Beleg", '<span class="ew-wert">11</span>', '<span class="ew-wert">73 %</span>', "jede Zahl hat ihren Beleg"),
  ("E4 Einheit zu blass", ".ew-einheit{font-size:15px;color:var(--tinte-leise)}", ".ew-einheit{font-size:15px;color:#bdb6a3}", "jede Schrift ≥ 4,5:1"),
  ("E5 Messlinie zurück auf 40 %", "var linie = Math.max(120, innerHeight * .25), best = 0;", "var linie = innerHeight * .4, best = 0;", "rollt zum Kapitel und markiert es"),
]
schlecht = 0
for name, alt, neu, erwartet in SAB:
    s = open(QUELLE, encoding="utf-8").read()
    if s.count(alt) != 1: print("Sabotage kam nicht an:", name, s.count(alt)); schlecht += 1; continue
    d = tempfile.mkdtemp(prefix="we-"); kopie = os.path.join(d, "omoteno-web.html")
    open(kopie, "w", encoding="utf-8").write(s.replace(alt, neu))
    try:
        r = subprocess.run(["node", os.path.join(OBEN, "pruefungen", "pruef-web.js")], cwd=OBEN, env=dict(os.environ, WEB_DATEI=kopie), capture_output=True, text=True, timeout=1200)
        rot = [z for z in r.stdout.splitlines() if "FEHL" in z or "✗" in z]
        gezielt = [z for z in rot if erwartet in z]
        gut = r.returncode != 0 and gezielt
        if not gut: schlecht += 1
        print(("ROT  " if gut else "GRÜN ") + name + f" · {len(rot)} rot, gezielt {len(gezielt)}")
        for z in gezielt[:1]: print("       " + z.strip()[:150])
    finally:
        shutil.rmtree(d, ignore_errors=True)
print("\n" + ("Jeder Gegenbeweis gezielt rot." if not schlecht else f"{schlecht} NICHT gezielt rot."))
sys.exit(1 if schlecht else 0)
