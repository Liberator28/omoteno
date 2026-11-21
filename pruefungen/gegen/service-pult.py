#!/usr/bin/env python3
"""Gegenbeweise: Bedienpult „Service rufen“ (18.11.; CLAUDE.md §8.1g, §8.1k) — je eine Schicht auf einer KOPIE von
dist/chocolamour und dist/blend zurückgestellt, pruef-service-pult.js muss an der genannten Probe rot werden.

    NODE_PATH=$(npm root -g) python3 pruefungen/gegen/service-pult.py          NUR=P1,P3 fährt nur die genannten.
"""
import os, shutil, subprocess, sys, tempfile
OBEN = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
DIST = os.environ.get("QUELLE_DIST") or os.path.join(OBEN, "dist")
HAEUSER = ["chocolamour", "blend"]
# (Name, [(alt, neu), …], erwartete Probe)
SABOTAGEN = [
    ("P1 Taste bleibt nach dem Ruf frei", [
        ('if(z === "ok" || z === "angenommen") return;', ''),
        ('    (zu ? " disabled" : "") + \'>\' +', '    \'>\' +'),
        ('k.disabled = z === "sendet" || z === "ok" || z === "angenommen";', 'k.disabled = z === "sendet";')],
     "zweiter Tipp auf dieselbe Taste"),
    ("P2 Doppeltipp schickt zweimal", [
        ('if(SVC_SENDET[id]) return;', ''),
        ('k.disabled = z === "sendet" || z === "ok" || z === "angenommen";', 'k.disabled = z === "ok" || z === "angenommen";')],
     "Doppeltipp: genau ein Ruf"),
    ("P3 Erfolg trotz 500", [('    if(erg && erg.ok){\n      rufMerken();', '    if(erg){\n      rufMerken();')], "500: kein"),
    ("P4 alter Vorgang nicht über den Text", [('const r = v && SERVICE.rufe.find(x => x.text === v.ruftext);', 'const r = null;')], "über den Text zugeordnet"),
    # Zwei Gürtel (§8.1l): die Regel „nur Service“ UND die Wahl des geführten Vorgangs auf der Serviceseite — einzeln entfernt bleibt
    # die Probe grün (gemessen), erst beide zusammen zeigen den Streifen doppelt.
    ("P5 Streifen doppelt auf der Serviceseite", [('if(seiteJetzt === "service" && nurService){ el.hidden = true; return; }', ''),
        (': (seiteJetzt === "service") ? liste.find(x => x.art !== "service")\n', '')], "kein Streifen"),
    ("P6 erfundener Stand im Streifen", [('arbeit: { text: "Vom Team angenommen",    klasse: "arbeit" },', 'arbeit: { text: "Wir sind unterwegs",    klasse: "arbeit" },')], "ehrlichen Sätze"),
    ("P7 Tasten werden neu gebaut", [('  svcTastenNachziehen();\n  const liste = serviceOffen();',
        '  { const rr = document.querySelector("#inhalt .rufreihe"); if(rr) rr.innerHTML = rufeSichtbar().map(svcTasteHTML).join(""); }\n  const liste = serviceOffen();')], "dieselbe"),
    ("P8 nie wieder rufen", [('return Date.now() - (offen.v.zeit || 0) < SVC_ERNEUT ? "ok" : "erneut";', 'return "ok";')], "Nochmal rufen"),
    ("P9 ohne Tischnummer gesendet", [('  if(!nr){\n    melden(t("Bitte tragen Sie noch Ihre Tischnummer ein."), true);', '  if(false){\n    melden(t("Bitte tragen Sie noch Ihre Tischnummer ein."), true);')], "ohne Tischnummer"),
    ("P10 Zusage des Teams verschluckt", [('(m && m > 0) ?', 'false ?')], "ca. 5 Min"),
    # zweite Runde (18.11.)
    ("P11 keine Zündung beim Tipp", [('  svcEinmal(knopf || document.querySelector', '  0 && svcEinmal(knopf || document.querySelector')], "Zündung"),
    ("P12 keine Energie beim Ankommen", [('svcEinmal(k, "svc-energie", 950);', '')], "einmal Energie"),
    ("P13 Erledigtes mitten unter Offenem", [("const offen = liste.filter(x => x.v.status !== \"fertig\"), fertig = liste.filter(x => x.v.status === \"fertig\");",
        "const offen = liste, fertig = [];")], "Erledigtes darunter"),
    ("P14 Erfolgssatz doppelt", [("      rufMerken();\n      if(erg.zeile && erg.zeile.id){", "      rufMerken(); melden(t(\"Ihr Ruf ist angekommen\"));\n      if(erg.zeile && erg.zeile.id){")], "keine Dopplung"),
    ("P15 Übermittelt und angenommen sehen gleich aus", [('.rufknopf[data-zustand="angenommen"] .svc-voll{background:var(--pistazie);opacity:1}', '.rufknopf[data-zustand="angenommen"] .svc-voll{opacity:.9}'),
        ('.rufknopf[data-zustand="angenommen"] .svc-linie{background:var(--pistazie);opacity:1;animation:none}', '.rufknopf[data-zustand="angenommen"] .svc-linie{opacity:.85;animation:none}')], "nicht zu verwechseln"),
    ("P16 Kappe ohne Anschlag (geht nicht hinab)", [('{translate:0 4px;transition:translate .07s ease-out}', '{translate:none;transition:translate .07s ease-out}')], "4 px hinab"),
    # Feinschliff (21.11.)
    ("P17 sehr kurzer Tipp bleibt unsichtbar", [('const SVC_DRUCK_MIN = 130;', 'const SVC_DRUCK_MIN = 0;')], "sehr kurzer Tipp"),
    ("P18 Hof der LED unter dem Finger nur angehalten", [('opacity:.55;transform:scale(1.15);animation:none}', 'opacity:.55;transform:scale(1.15);animation-play-state:paused}')], "größer und heller"),
    ("P19 LEDs atmen im Gleichtakt", [('.rufknopf:nth-child(%d) .svc-led::after{animation-delay:' % i, '.rufknopf:nth-child(9%d) .svc-led::after{animation-delay:' % i) for i in range(2, 7)], "versetzt"),
    ("P20 Übermittelt pulsiert wieder endlos", [('opacity:.22;animation:none}', 'opacity:.22;animation:svcPuls 1.6s ease-in-out infinite}')], "stehen nach der Aktivierung still"),
    ("P21 Fehler blinkt endlos", [('animation:svcWarnen .42s ease-in-out 3}', 'animation:svcWarnen .42s ease-in-out infinite}')], "warnt ein paar Mal"),
    ("P22 Schmuckpunkte zurück", [("'<div class=\"rufreihe\" role=\"group\"", "'<div class=\"svc-kkopf\"><span class=\"svc-kled\"></span></div><div class=\"rufreihe\" role=\"group\"")], "Schmuckpunkte"),
    ("P23 Service Center ohne Schirm", [("'<div class=\"svc-zschirm\"><p class=\"svc-leer\">'", "'<div><p class=\"svc-leer\">'"),
        ("return kopf + '<div class=\"svc-zschirm\">'", "return kopf + '<div>'")], "hellem Schirm"),
]
NUR = [n.strip() for n in os.environ.get("NUR", "").split(",") if n.strip()]
schlecht = 0
for name, paare, erwartet in SABOTAGEN:
    if NUR and name.split()[0] not in NUR: continue
    tmp = tempfile.mkdtemp(prefix="svc-")
    try:
        angekommen = True
        for h in HAEUSER:
            shutil.copytree(os.path.join(DIST, h), os.path.join(tmp, h))
            ziel = os.path.join(tmp, h, "index.html")
            s = open(ziel, encoding="utf-8").read()
            for alt, neu in paare:
                if s.count(alt) != 1: print("  Sabotage kam nicht an:", name, h, s.count(alt), alt[:60]); angekommen = False; break
                s = s.replace(alt, neu)
            open(ziel, "w", encoding="utf-8").write(s)
        if not angekommen: schlecht += 1; continue
        env = dict(os.environ); env["HUB_DIST"] = tmp
        r = subprocess.run(["node", os.path.join(OBEN, "pruefungen", "pruef-service-pult.js")], cwd=OBEN, env=env, capture_output=True, text=True, timeout=1500)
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
