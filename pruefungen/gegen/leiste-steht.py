#!/usr/bin/env python3
"""Gegenbeweise: die Kategorien-Leiste bleibt beim Hinzufügen stehen (14.11.; CLAUDE.md §8.1g, §8.1k).

Drei Schichten, jede einzeln zurückgenommen auf einer KOPIE von dist/ (Choco und Blend); verlangt wird, dass die Probe
„Die Leiste bleibt beim Hinzufügen stehen“ in pruef-speisekarte-leiste.js gezielt rot wird.

    NODE_PATH=/opt/node22/lib/node_modules python3 pruefungen/gegen/leiste-steht.py
"""
import os, shutil, subprocess, sys, tempfile
OBEN = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
# L2 seit 15.11. zwei Gürtel: Die Sperre des Blatts bewegt die Seite nicht mehr (pruef-blatt-zu, gegen/blatt-still.py),
# also sieht katSpion auch ohne die Ausnahme „fest“ dieselbe Kategorie. Belegt wird es, indem BEIDE zurückgehen (§8.1l G).
SPERRE_NEU = "html:has(body.fest),body.fest{overflow:hidden;overscroll-behavior:none}"
SPERRE_AUF = "scrollMerk = window.pageYOffset || document.documentElement.scrollTop || 0;\n  document.body.classList.add(\"fest\");"
SABOTAGEN = [
    ("L1 katSpion rollt bei jedem Rollen der Seite (keine Prüfung auf Wechsel)", [("  if(stand === katLetzte) return;\n", "")], "8 px Rollen in derselben Kategorie"),
    ("L2 katSpion misst auch bei offenem Gericht-Blatt UND die alte Sperre verschiebt die Seite", [
        ('  if(document.body.classList.contains("fest")) return;\n', ""),
        (SPERRE_NEU, "body.fest{position:fixed;left:0;right:0;width:100%;overflow:hidden}"),
        (SPERRE_AUF, "scrollMerk = window.pageYOffset || document.documentElement.scrollTop || 0;\n  document.body.style.top = (-scrollMerk) + \"px\";\n  document.body.classList.add(\"fest\");")], "Blatt „Zur Auswahl“"),
    ("L3 neu gezeichnete Leiste beginnt wieder vorn", [("if(x > 0 && Math.abs(l.scrollLeft - x) > 1) l.scrollLeft = x;", "")], "Neuzeichnen der Seite"),
]
schlecht = 0
for name, tausch, erwartet in SABOTAGEN:
    tmp = tempfile.mkdtemp(prefix="ls-")
    try:
        ok_an = True
        for h in ["chocolamour", "blend"]:
            shutil.copytree(os.path.join(OBEN, "dist", h), os.path.join(tmp, h))
            p = os.path.join(tmp, h, "index.html"); s = open(p, encoding="utf-8").read()
            for alt, neu in tausch:
                if s.count(alt) != 1: ok_an = False; print("  Sabotage kam nicht an:", h, alt[:50], s.count(alt))
                s = s.replace(alt, neu)
            open(p, "w", encoding="utf-8").write(s)
        if not ok_an: schlecht += 1; continue
        r = subprocess.run(["node", os.path.join(OBEN, "pruefungen", "pruef-speisekarte-leiste.js")], cwd=OBEN, env=dict(os.environ, HUB_DIST=tmp), capture_output=True, text=True, timeout=1500)
        rot = [z for z in r.stdout.splitlines() if z.strip().startswith("FEHL")]
        gezielt = [z for z in rot if erwartet in z and "still" in z]
        if not rot and r.returncode != 0: print("  Prüfung brach ab:", (r.stderr or r.stdout)[-300:])
        gut = r.returncode != 0 and gezielt
        if not gut: schlecht += 1
        print(("ROT  " if gut else "GRÜN ") + name + f" · {len(rot)} rot, gezielt {len(gezielt)}")
        for z in gezielt[:2]: print("       " + z.strip()[:160])
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
print("\n" + ("Jeder Gegenbeweis gezielt rot." if not schlecht else f"{schlecht} NICHT gezielt rot."))
sys.exit(1 if schlecht else 0)
