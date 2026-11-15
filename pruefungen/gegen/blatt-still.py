#!/usr/bin/env python3
"""Gegenbeweise: das Gericht-Blatt bewegt die Seite nicht (15.11.; CLAUDE.md §8.1g, §8.1k).

Auf KOPIEN von dist/ (Choco und Blend) je eine Schicht zurückgestellt; pruef-blatt-zu.js muss an der genannten Probe rot werden.

    NODE_PATH=/opt/node22/lib/node_modules python3 pruefungen/gegen/blatt-still.py
"""
import os, shutil, subprocess, sys, tempfile
OBEN = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
CSS_NEU = "html:has(body.fest),body.fest{overflow:hidden;overscroll-behavior:none}"
JS_ZU_NEU = "if(Math.abs((window.pageYOffset || document.documentElement.scrollTop || 0) - scrollMerk) > 1) window.scrollTo(0, scrollMerk);"
JS_AUF_NEU = "scrollMerk = window.pageYOffset || document.documentElement.scrollTop || 0;\n  document.body.classList.add(\"fest\");"
SABOTAGEN = [
    ("B1 alte Sperre (body fest, top −y, scrollTo zurück)", [
        (CSS_NEU, "body.fest{position:fixed;left:0;right:0;width:100%;overflow:hidden}"),
        (JS_AUF_NEU, "scrollMerk = window.pageYOffset || document.documentElement.scrollTop || 0;\n  document.body.style.top = (-scrollMerk) + \"px\";\n  document.body.classList.add(\"fest\");"),
        (JS_ZU_NEU, "document.body.style.top = \"\"; window.scrollTo(0, scrollMerk);")], "die Seite bleibt auf ihrer Lage"),
    ("B2 keine Sperre", [(CSS_NEU, "")], "rollt der Hintergrund nicht"),
    ("B3 Schließen rollt immer zurück", [(JS_ZU_NEU, "window.scrollTo(0, scrollMerk);")], "kein Zurückrollen"),
]
schlecht = 0
for name, tausch, erwartet in SABOTAGEN:
    tmp = tempfile.mkdtemp(prefix="bs-")
    try:
        ok = True
        for h in ["chocolamour", "blend"]:
            shutil.copytree(os.path.join(OBEN, "dist", h), os.path.join(tmp, h))
            p = os.path.join(tmp, h, "index.html"); s = open(p, encoding="utf-8").read()
            for alt, neu in tausch:
                if s.count(alt) != 1: ok = False; print("  Sabotage kam nicht an:", h, alt[:50], s.count(alt))
                s = s.replace(alt, neu)
            open(p, "w", encoding="utf-8").write(s)
        if not ok: schlecht += 1; continue
        r = subprocess.run(["node", os.path.join(OBEN, "pruefungen", "pruef-blatt-zu.js")], cwd=OBEN, env=dict(os.environ, DIST=tmp), capture_output=True, text=True, timeout=1500)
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
