#!/usr/bin/env python3
"""Gegenbeweise: die Kategorie-Leiste zittert nicht beim Rollen (15.11.; CLAUDE.md §8.1g, §8.1k).

Je eine Ursache auf einer KOPIE von dist/ (Choco und Blend) zurückgestellt; pruef-speisekarte-leiste.js muss an der genannten Probe rot
werden — und pruef-fluessigglas.js für Z2 an seiner Wurzel-Probe.

    NODE_PATH=/opt/node22/lib/node_modules python3 pruefungen/gegen/leiste-zittert.py
"""
import os, shutil, subprocess, sys, tempfile
OBEN = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
SABOTAGEN = [
    ("Z1 Beobachter setzt die Lage auch an derselben Leiste", "if(!l || l === bekannt) return;", "if(!l) return;",
     "pruef-speisekarte-leiste.js", "setzt die Lage derselben Leiste nicht zurück"),
    ("Z2 Licht wieder an <html>", 'document.querySelectorAll(GLAS_LICHT).forEach(e => { if(e.style.getPropertyValue("--glas-x") !== x) e.style.setProperty("--glas-x", x); });',
     'document.documentElement.style.setProperty("--glas-x", x);', "pruef-speisekarte-leiste.js", "nichts an <html> geschrieben"),
    ("Z2 (Glas-Prüfung)", 'document.querySelectorAll(GLAS_LICHT).forEach(e => { if(e.style.getPropertyValue("--glas-x") !== x) e.style.setProperty("--glas-x", x); });',
     'document.documentElement.style.setProperty("--glas-x", x);', "pruef-fluessigglas.js", "nichts an <html> geschrieben"),
    # 16.11.: zweite Meldung — Spiel an der Klebekante, Messen aus dem Speicher, kein Glas auf dem Telefon
    # 18.11.: dritte Meldung — kein Streifen, nichts schaltet an der Kante, das Ziel eines Sprungs hält bis die Seite steht
    ("Z3 Leiste schaltet beim Kleben wieder um", "const klebt = false;", 'const klebt = lr.top <= 70; l.classList.toggle("chips-neben", klebt);',
     "pruef-speisekarte-leiste.js", "ändert sich an Leiste, body"),
    ("Z4 Kategorien werden je Bild vermessen", "if(katMass && katMass.l === l && l.isConnected) return katMass;", "", "pruef-speisekarte-leiste.js", "keine Kategorie vermessen"),
    ("Z5 Streifen hinter der Leiste zurück", "env(safe-area-inset-top)));\n  background:none\n}", "env(safe-area-inset-top)));\n  background:color-mix(in srgb, var(--grund) 80%, transparent)\n}",
     "pruef-speisekarte-leiste.js", "ohne Streifen"),
    ("Z6 Sprungziel nur 900 ms gehalten", "katZielBis = Date.now() + (ruhigeBewegung() ? 0 : 2500);", "katZielBis = Date.now() + (ruhigeBewegung() ? 0 : 900);",
     "pruef-speisekarte-leiste.js", "ganz im Bild der Leiste"),
    ("Z7 kein Nachrollen, wenn die Seite beim Gleiten kürzer wird", "if(Math.abs(gr.nextElementSibling.getBoundingClientRect().top - soll) > 8){", "if(false){",
     "pruef-speisekarte-leiste.js", "die Leiste steht in jedem Bild still"),
    # 21.11.: vierte Meldung (Video vom iPhone, Sägezahn ≈ 4 px) — der Vorfahr .seite hielt die Einfahrt mit „both“ fest
    ("Z8 Einfahrt der Seite wieder mit both", "reinGleiten .2s cubic-bezier(.22,1,.36,1) backwards", "reinGleiten .2s cubic-bezier(.22,1,.36,1) both",
     "pruef-speisekarte-leiste.js", "nach der Einfahrt kein Vorfahr"),
    ("Z9 Leiste wieder selbst verschoben (translateZ)", "env(safe-area-inset-top)));\n  background:none\n}", "env(safe-area-inset-top)));\n  background:none;transform:translateZ(0)\n}",
     "pruef-speisekarte-leiste.js", "klebt selbst verschoben"),
]
schlecht = 0
NUR = [x.strip() for x in os.environ.get("NUR", "").split(",") if x.strip()]   # NUR=Z5,Z8 — nur diese Gegenbeweise
for name, alt, neu, pruefung, erwartet in SABOTAGEN:
    if NUR and name.split()[0] not in NUR: continue
    tmp = tempfile.mkdtemp(prefix="lz-")
    try:
        an = 0
        for h in ["chocolamour", "blend"]:
            shutil.copytree(os.path.join(OBEN, "dist", h), os.path.join(tmp, h))
            p = os.path.join(tmp, h, "index.html"); s = open(p, encoding="utf-8").read(); an += s.count(alt)
            open(p, "w", encoding="utf-8").write(s.replace(alt, neu))
        if an != 2: print("  Sabotage kam nicht an:", name, an); schlecht += 1; continue
        r = subprocess.run(["node", os.path.join(OBEN, "pruefungen", pruefung)], cwd=OBEN, env=dict(os.environ, HUB_DIST=tmp), capture_output=True, text=True, timeout=1800)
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
