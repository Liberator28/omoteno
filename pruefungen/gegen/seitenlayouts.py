#!/usr/bin/env python3
"""Gegenbeweise: Layouts je Seite (17.11.; CLAUDE.md §8.1g, §8.1k) — je eine Schicht auf einer KOPIE von dist/ zurückgestellt,
pruef-seitenlayouts.js muss an der genannten Probe rot werden.

    HUB_BASIS=<alter dist> NODE_PATH=$(npm root -g) python3 pruefungen/gegen/seitenlayouts.py
    QUELLE_DIST=<eingefrorene Kopie von dist/> liest die Kopie statt dist/; NUR=S1,S3 fährt nur die genannten.
"""
import os, shutil, subprocess, sys, tempfile
OBEN = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
SABOTAGEN = [
    ("S1 Positivliste weg", 'if(typeof v === "string" && SEITEN_LAYOUTS[k].indexOf(v) > 0) o[k] = v;', 'if(typeof v === "string") o[k] = v;', "nur bekannte Seiten"),
    ("S2 Attribut bleibt stehen", 'else delete document.body.dataset.seitenlayout;', 'else {}', "Attribut folgt der Seite"),
    ("S3 Regel haus-links fehlt", 'body[data-seitenlayout="haus-links"] .hp-logo{left:auto;inset-inline-start:18px;transform:translateY(50%)}', '', "links · 390 px: das Layout wirkt"),
    ("S4 Kacheln ohne minmax", 'body[data-seitenlayout="service-kacheln"] .rufreihe{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}', 'body[data-seitenlayout="service-kacheln"] .rufreihe{display:grid;grid-template-columns:repeat(2,190px)}', "kein Überlauf"),
    ("S5 Fingerabdruck ohne Seiten", ', schnellWahl(), seitenSauber(HUBSTIL && HUBSTIL.seiten)]', ', schnellWahl()]', "Live-Weg auf"),
]
NUR = [n.strip() for n in os.environ.get("NUR", "").split(",") if n.strip()]
schlecht = 0
for name, alt, neu, erwartet in SABOTAGEN:
    if NUR and name.split()[0] not in NUR: continue
    tmp = tempfile.mkdtemp(prefix="sl-")
    try:
        an = 0
        for h in ["chocolamour", "blend", "nordstern", "minhkeey", "piugusto"]:
            shutil.copytree(os.path.join(os.environ.get("QUELLE_DIST") or os.path.join(OBEN, "dist"), h), os.path.join(tmp, h))
            p = os.path.join(tmp, h, "index.html"); s = open(p, encoding="utf-8").read(); an += s.count(alt)
            open(p, "w", encoding="utf-8").write(s.replace(alt, neu))
        if an != 5: print("  Sabotage kam nicht an:", name, an); schlecht += 1; continue
        r = subprocess.run(["node", os.path.join(OBEN, "pruefungen", "pruef-seitenlayouts.js")], cwd=OBEN, env=dict(os.environ, HUB_DIST=tmp), capture_output=True, text=True, timeout=1200)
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
