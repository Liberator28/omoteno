#!/usr/bin/env python3
"""Gegenbeweise: frei belegter Schnellzugriff (17.11.; CLAUDE.md §8.1g, §8.1k) — je eine Schicht auf einer KOPIE von dist/ zurückgestellt,
pruef-schnellzugriff.js muss an der genannten Probe rot werden. HUB_BASIS (dist des alten Stands) wird durchgereicht.

    HUB_BASIS=<alter dist> NODE_PATH=/opt/node22/lib/node_modules python3 pruefungen/gegen/schnellzugriff.py
    QUELLE_DIST=<eingefrorene Kopie von dist/> liest die Kopie statt dist/ (damit ein neues Erzeugen den Lauf nicht mischt).
    NUR=Q6,Q7 fährt nur die genannten Sabotagen.
"""
import os, shutil, subprocess, sys, tempfile
OBEN = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
SABOTAGEN = [
    ("Q1 Kunst ohne Positivliste", 'if(typeof e.k === "string" && SCHNELL_KUNST.indexOf(e.k) > 0) o.k = e.k;', 'if(typeof e.k === "string") o.k = e.k;', "unbekannte Kunst/Stil/Effekt"),
    ("Q2 Texte ungefiltert", 'function schnellText(v, max){\n  return typeof v === "string" ? v.replace(/[<>"`]/g, "")', 'function schnellText(v, max){\n  return typeof v === "string" ? v.replace(/[]/g, "")', "Texte ohne"),
    ("Q3 ein Weg genügt (kein Rückfall, §7)", "if(wege.length < SCHNELL_MIN) return null;", "if(!wege.length) return null;", "bleibt nur ein Weg"),
    ("Q4 Reihen gehen nicht auf", "if(schmal.length % 2) schmal[schmal.length - 1].breit = true;", "", "Reihen gehen auf"),
    ("Q5 Effekt ruhig wirkt nicht", ".sz-e-ruhig .sgq-dreh,", ".sz-x-ruhig .sgq-dreh,", "ruhig: keine Dauer-Animation"),
    ("Q6 Zeichnung reicht unter den Titel", ".schnellzeile[data-sz-frei] .sz-p:not(.sz-breit) .sz-kunst.sgq-art{width:32%;bottom:-4px}", "", "Schrift ≥ 4,5:1"),
    ("Q7 Live-Weg kennt die Wahl nicht", "sozialSauber(HUBSTIL && HUBSTIL.sozial), schnellWahl()]", "sozialSauber(HUBSTIL && HUBSTIL.sozial)]", "Live-Weg"),
    ("Q8 Vorgabe nicht mehr bytegleich", 'const zusatz = w => !frei || w.knopf ? "" :', 'const zusatz = w => w.knopf ? "" :', "Zeichen für Zeichen"),
]
schlecht = 0
NUR = [n.strip() for n in os.environ.get("NUR", "").split(",") if n.strip()]
for name, alt, neu, erwartet in SABOTAGEN:
    if NUR and name.split()[0] not in NUR: continue
    tmp = tempfile.mkdtemp(prefix="sz-")
    try:
        an = 0
        for h in ["chocolamour", "blend", "nordstern", "minhkeey", "piugusto"]:
            shutil.copytree(os.path.join(os.environ.get("QUELLE_DIST") or os.path.join(OBEN, "dist"), h), os.path.join(tmp, h))
            p = os.path.join(tmp, h, "index.html"); s = open(p, encoding="utf-8").read(); an += s.count(alt)
            open(p, "w", encoding="utf-8").write(s.replace(alt, neu))
        if an != 5: print("  Sabotage kam nicht an:", name, an); schlecht += 1; continue
        r = subprocess.run(["node", os.path.join(OBEN, "pruefungen", "pruef-schnellzugriff.js")], cwd=OBEN, env=dict(os.environ, HUB_DIST=tmp), capture_output=True, text=True, timeout=900)
        rot = [z for z in r.stdout.splitlines() if z.strip().startswith("ROT")]
        gezielt = [z for z in rot if erwartet in z]
        if not rot and r.returncode != 0: print("  Prüfung brach ab:", (r.stderr or r.stdout)[-300:])
        gut = r.returncode != 0 and gezielt
        if not gut: schlecht += 1
        print(("ROT  " if gut else "GRÜN ") + name if rot or r.returncode == 0 else "ABBRUCH " + name + f" · {len(rot)} rot, gezielt {len(gezielt)}")
        for z in gezielt[:1]: print("       " + z.strip()[:170])
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
print("\n" + ("Jeder Gegenbeweis gezielt rot." if not schlecht else f"{schlecht} NICHT gezielt rot."))
sys.exit(1 if schlecht else 0)
