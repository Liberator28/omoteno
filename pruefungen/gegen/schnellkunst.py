#!/usr/bin/env python3
"""Gegenbeweise: Schnellzugriff-Kunst (16.11.; CLAUDE.md §8.1g, §8.1k) — je eine Schicht auf einer KOPIE von dist/ zurückgestellt,
Abschnitt „3b · Schnellzugriff-Kunst“ von pruef-startgrafik.js muss an der genannten Probe rot werden.

    NODE_PATH=/opt/node22/lib/node_modules python3 pruefungen/gegen/schnellkunst.py
"""
import os, shutil, subprocess, sys, tempfile
OBEN = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
SABOTAGEN = [
    ("S1 feste Akzentfarbe statt Haus", ".sgq-fa{fill:var(--sgq-akzent)}", ".sgq-fa{fill:#c8202e}", "Farben folgen dem Haus"),
    ("S2 Einflug bei jedem Zeichnen", 'if(e.animationName === "sgqEin") sgqEingeflogen = true;', "if(false) sgqEingeflogen = true;", "Einflug nur beim ersten Zeichnen"),
    ("S3 Breite im Keyframe", "@keyframes sgqPuls{0%,100%{transform:scale(1)}50%{transform:scale(1.05)}}", "@keyframes sgqPuls{0%,100%{transform:scale(1);width:100%}50%{transform:scale(1.05);width:90%}}", "jede bewegt NUR transform/opacity"),
    ("S4 Schild-Schrift zurück", '<g class="sgq-wippe">', '<text x="80" y="100" fill="#fff">Wir helfen gerne!</text><g class="sgq-wippe">', "keine Schrift in den Zeichnungen"),
    ("S5 feste Farbe im Zeichnungstext", '<stop offset="0" style="stop-color:var(--sgq-h1)"/>', '<stop offset="0" stop-color="#ff86a8"/>', "keine feste Farbe im Zeichnungstext"),
    ("S6 Kunst übergroß, liegt unter dem Titel", ".sz-k-box,.sz-k-glocke,.sz-k-teller,.sz-k-herz{width:38%", ".sz-k-box,.sz-k-glocke,.sz-k-teller,.sz-k-herz{width:92%", "höchstens zu einem Zehntel unter dem Titel"),
    ("S7 Lichtstreifen hektisch (0,7 s)", "sgqGlanz 7s ease-in-out infinite", "sgqGlanz .7s ease-in-out infinite", "jede Dauer ≥ 3 s"),
    ("S8 reduzierte Bewegung ignoriert", ".sgq-dreh,.sgq-glanz,.sgq-wippe,.sgq-welle,.sgq-dampf,.sgq-puls,.sgq-ein{animation:none}", ".sgq-x{animation:none}", "reduzierte Bewegung: nichts läuft"),
]
schlecht = 0
for name, alt, neu, erwartet in SABOTAGEN:
    tmp = tempfile.mkdtemp(prefix="sk-")
    try:
        an = 0
        for h in ["chocolamour", "blend"]:
            shutil.copytree(os.path.join(OBEN, "dist", h), os.path.join(tmp, h))
            p = os.path.join(tmp, h, "index.html"); s = open(p, encoding="utf-8").read(); an += s.count(alt)
            open(p, "w", encoding="utf-8").write(s.replace(alt, neu))
        if an != 2: print("  Sabotage kam nicht an:", name, an); schlecht += 1; continue
        r = subprocess.run(["node", os.path.join(OBEN, "pruefungen", "pruef-startgrafik.js")], cwd=OBEN, env=dict(os.environ, HUB_DIST=tmp), capture_output=True, text=True, timeout=900)
        rot = [z for z in r.stdout.splitlines() if z.strip().startswith("ROT")]
        gezielt = [z for z in rot if erwartet in z]
        if not rot and r.returncode != 0: print("  Prüfung brach ab:", (r.stderr or r.stdout)[-300:])
        gut = r.returncode != 0 and gezielt
        if not gut: schlecht += 1
        print(("ROT  " if gut else "GRÜN ") + name + f" · {len(rot)} rot, gezielt {len(gezielt)}")
        for z in gezielt[:1]: print("       " + z.strip()[:170])
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
print("\n" + ("Jeder Gegenbeweis gezielt rot." if not schlecht else f"{schlecht} NICHT gezielt rot."))
sys.exit(1 if schlecht else 0)
