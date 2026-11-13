#!/usr/bin/env python3
"""Gegenbeweise für pruefungen/pruef-knoepfe.js (CLAUDE.md §8.1b, §8.1g, §8.1k).

Jede Sabotage nimmt EINE Korrektur vom 13.11. auf einer Kopie zurück — nie im Arbeitsordner: Seiten werden in ein
Wegwerf-Verzeichnis kopiert, für die Vorlage entsteht ein `git worktree` auf dem committeten Stand, der seinen eigenen
dist/ erzeugt. Danach läuft nur der Teil der Prüfung, den die Sabotage trifft, und es wird verlangt, dass GENAU die
erwartete Meldung rot wird (nicht irgendeine). Vorher wird gezählt, dass die Sabotage angekommen ist.

    NODE_PATH=/opt/node22/lib/node_modules python3 pruefungen/gegen/knoepfe.py
"""
import os, re, shutil, subprocess, sys, tempfile

OBEN = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
PRUEF = os.path.join(OBEN, "pruefungen", "pruef-knoepfe.js")

# (Name, Datei relativ zur Wurzel, alt, neu, Teil, erwartetes Stück der roten Meldung)
SABOTAGEN = [
    ("G1 Rechtslink ohne Rückmeldung (Hub)", "vorlagen/hub.vorlage.html",
     ":where(.rechtlink,.tour-pille-los,.tour-pille-weg,.suche .sf-knopf,.rchip,.stepper button,.rueck-knopf,.pp button,.hn-tab):active{",
     ":where(.tour-pille-los,.tour-pille-weg,.suche .sf-knopf,.rchip,.stepper button,.rueck-knopf,.pp button,.hn-tab):active{",
     "hub", "jeder Knopf zeigt beim Drücken etwas"),
    ("G2 kein touchstart-Horcher (Hub)", "vorlagen/hub.vorlage.html",
     'document.addEventListener("touchstart", function(){}, { passive:true });', "",
     "hub", "touchstart-Horcher"),
    ("G3 Chip ohne 44-px-Fläche (Hub)", "vorlagen/hub.vorlage.html",
     '.chip::after{content:"";position:absolute;left:0;right:0;top:50%;height:max(100%,44px);translate:0 -50%;border-radius:inherit}', "",
     "hub", "Tippfläche"),
    ("G4 leerer Anruf-Knopf zurück (Hub, Blend ohne Telefon)", "vorlagen/hub.vorlage.html",
     "(BETRIEB.telefon ? '<p class=\"unter\">'", "(true ? '<p class=\"unter\">'",
     "hub", "Tippfläche"),
    ("G5 Auswahl-Leiste reduziert ohne Tönung (Hub)", "vorlagen/hub.vorlage.html",
     "  .auswahlbalken.an:active{opacity:.78 !important}", "",
     "ruhig", "jeder Knopf zeigt beim Drücken etwas"),
    ("G6 Board-Chips ohne Rückmeldung", "seiten/admin.html",
     "  .kted-neu,.kted-knopf,.kr-neu,.tmknopf,[data-kr-ansicht],[data-sp-wz],.aw-mini button,\n  .wo-beispiele button,.kbplan-neu,.kbfarbe,.kbpfeil,.kbwahl button,.afb-griff,.kbbildreihe button):active{scale:.95;",
     "  .kted-neu,.kted-knopf,.kr-neu,.tmknopf,[data-kr-ansicht],[data-sp-wz],.aw-mini button,\n  .wo-beispiele button,.kbplan-neu,.kbfarbe,.kbpfeil,.kbwahl button,.afb-griff,.kbbildreihe button,.gibtsnicht):active{opacity:1;",
     "board", "jeder Knopf zeigt beim Drücken etwas"),
    ("G7 Symbolwahl wieder 40 px (Board)", "seiten/admin.html",
     ".kbwahl button{\n  width:44px;height:44px;", ".kbwahl button{\n  width:40px;height:40px;",
     "board", "Tippfläche"),
    ("G8 Küche: transition all zurück", "seiten/kueche.html",
     "transition:background .16s ease,border-color .16s ease,color .16s ease,scale .18s cubic-bezier(.16,1,.3,1);", "transition:all .16s;",
     "kueche", "nur transform/opacity/Farbe"),
    ("G9 „Zeig’s mir“ wieder verzögert (Landingpage)", "seiten/omoteno-web.html",
     ".fn-dia.fn-an > .fn-zeig{transition-delay:0s}\n/* Fitts", "/* Fitts",
     "seiten", "keine Verzögerung"),
    ("G10 Master: 280 ms bis gedrückt", "seiten/master.html",
     "button:active{transition-duration:.09s}", "",
     "seiten", "Hineindrücken"),
]


def lauf(teil, env_zusatz):
    env = dict(os.environ, KNOPF_TEIL=teil, **env_zusatz)
    env.setdefault("NODE_PATH", "/opt/node22/lib/node_modules")
    r = subprocess.run(["node", PRUEF], cwd=OBEN, env=env, capture_output=True, text=True, timeout=2400)
    return r.returncode, r.stdout + r.stderr


def main():
    rot = 0
    for name, datei, alt, neu, teil, erwartet in SABOTAGEN:
        tmp = tempfile.mkdtemp(prefix="knopf-gegen-")
        try:
            env = {}
            if datei.startswith("vorlagen/"):
                wt = os.path.join(tmp, "wt")
                subprocess.run(["git", "worktree", "add", "--detach", wt, "HEAD"], cwd=OBEN, check=True, capture_output=True)
                ziel = os.path.join(wt, datei)
                s = open(ziel, encoding="utf-8").read()
                n = s.count(alt)
                if n != 1:
                    print("  FEHL " + name + ": Sabotage kam nicht an (" + str(n) + " Treffer)"); rot += 1; continue
                open(ziel, "w", encoding="utf-8").write(s.replace(alt, neu))
                subprocess.run(["node", "erzeuger/erzeuge-hub.js", "--alle"], cwd=wt, check=True, capture_output=True)
                env["HUB_DIST"] = os.path.join(wt, "dist")
            else:
                kopie = os.path.join(tmp, "seiten")
                shutil.copytree(os.path.join(OBEN, "seiten"), kopie)
                ziel = os.path.join(kopie, os.path.basename(datei))
                s = open(ziel, encoding="utf-8").read()
                n = s.count(alt)
                if n != 1:
                    print("  FEHL " + name + ": Sabotage kam nicht an (" + str(n) + " Treffer)"); rot += 1; continue
                open(ziel, "w", encoding="utf-8").write(s.replace(alt, neu))
                env["SEITEN_DIR"] = kopie
                env["ADMIN_DATEI"] = os.path.join(kopie, "admin.html")
                env["KUECHE_DATEI"] = os.path.join(kopie, "kueche.html")
            code, aus = lauf(teil, env)
            treffer = [z for z in aus.splitlines() if z.startswith("  FEHL") and erwartet in z]
            if code != 0 and treffer:
                print("  ok   " + name + " → rot: " + treffer[0].strip()[:160])
            else:
                rot += 1
                print("  FEHL " + name + " → blieb grün oder rot an anderer Stelle (Ausgang " + str(code) + ")")
                print("\n".join(z for z in aus.splitlines() if z.startswith("  FEHL"))[:600])
        finally:
            if datei.startswith("vorlagen/"):
                subprocess.run(["git", "worktree", "remove", "--force", os.path.join(tmp, "wt")], cwd=OBEN, capture_output=True)
            shutil.rmtree(tmp, ignore_errors=True)
    print("\n" + ("✗ " + str(rot) + " Gegenbeweise ohne Wirkung" if rot else "✓ jeder Gegenbeweis gezielt rot"))
    sys.exit(1 if rot else 0)


if __name__ == "__main__":
    main()
