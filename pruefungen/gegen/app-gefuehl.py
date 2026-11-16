#!/usr/bin/env python3
"""Gegenbeweise: der Ladeschirm ist die Brücke (16.11.; CLAUDE.md §8.1g, §8.1k) — je eine Schicht auf einer KOPIE von dist/ zurückgestellt,
pruef-app-gefuehl.js (und für A4 der Aktions-Pfad) muss an der genannten Probe rot werden.

    NODE_PATH=/opt/node22/lib/node_modules python3 pruefungen/gegen/app-gefuehl.py
"""
import os, shutil, subprocess, sys, tempfile
OBEN = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
SABOTAGEN = [
    ("A1 Neuladen im Besuch lädt nichts vor", "    if(LADE.schleier){\n      const b = vorladen(bilderStufe1(), 8);", "    if(LADE.schleier) return;\n    if(false){\n      const b = vorladen(bilderStufe1(), 8);", "nach dem Schirm holt keine Seite mehr ein Bild"),
    ("A2 Stufe 1 nur Start und Karten", 'STUFE1_FOLGE.forEach(id => { if(typeof SEITEN[id] === "function") try{ html.push(SEITEN[id]()); }catch(e){} });', "", "kein bewegtes Zeichen und kein Abspieler wird nachgeholt"),
    ("A3 kein Film-Lager", "  if(!cp || !film) return false;\n  try{ a.pause(); }catch(e){ return false; }", "  return false;\n  try{ a.pause(); }catch(e){ return false; }", "trägt jedes sichtbare Zeichen seinen Film"),
    ("A4 Film wartet wieder auf Leerlauf", "const bzLeerlauf = f => setTimeout(f, 10);", "const bzLeerlauf = f => window.requestIdleCallback ? requestIdleCallback(f, { timeout:500 }) : setTimeout(f, 50);", "trägt jedes sichtbare Zeichen seinen Film"),
    # A5 „Schriften nicht abgewartet“ blieb GRÜN (16.11.): die gestellten Schriften sind beim Schließen schon da — die Probe „keine Schrift nach dem Schirm“ trennt
    # die beiden Fassungen nicht. Das Abwarten der Hausschriften ist belegt als „nichts kommt nach“, aber NICHT einzeln als tragend (§8.1g).
]
schlecht = 0
for name, alt, neu, erwartet in SABOTAGEN:
    tmp = tempfile.mkdtemp(prefix="ag-")
    try:
        an = 0
        for h in ["chocolamour", "blend"]:
            shutil.copytree(os.path.join(OBEN, "dist", h), os.path.join(tmp, h))
            p = os.path.join(tmp, h, "index.html"); s = open(p, encoding="utf-8").read(); an += s.count(alt)
            open(p, "w", encoding="utf-8").write(s.replace(alt, neu))
        if an != 2: print("  Sabotage kam nicht an:", name, an); schlecht += 1; continue
        r = subprocess.run(["node", os.path.join(OBEN, "pruefungen", "pruef-app-gefuehl.js")], cwd=OBEN, env=dict(os.environ, HUB_DIST=tmp), capture_output=True, text=True, timeout=1800)
        rot = [z for z in r.stdout.splitlines() if z.strip().startswith("FEHL")]
        gezielt = [z for z in rot if erwartet in z]
        if not rot and r.returncode != 0: print("  Prüfung brach ab:", (r.stderr or r.stdout)[-300:])
        gut = r.returncode != 0 and gezielt
        if not gut: schlecht += 1
        print(("ROT  " if gut else "GRÜN ") + name + f" · {len(rot)} rot, gezielt {len(gezielt)}")
        for z in gezielt[:2]: print("       " + z.strip()[:170])
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
print("\n" + ("Jeder Gegenbeweis gezielt rot." if not schlecht else f"{schlecht} NICHT gezielt rot."))
sys.exit(1 if schlecht else 0)
