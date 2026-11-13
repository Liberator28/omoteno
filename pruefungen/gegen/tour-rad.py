#!/usr/bin/env python3
"""Gegenbeweise für die Anleitung mit Wörter-Rad und den Speisekarten-Stil „rad“ (13.11.; CLAUDE.md §8.1b, §8.1g, §8.1k).

Jede Sabotage nimmt EINE Korrektur zurück — in einem `git worktree` auf dem committeten Stand (eigenes dist/), nie im
Arbeitsordner. Gelaufen wird die Prüfung AUS dem Worktree (sie findet ihre Dateien neben sich), nur der Teil, den die Sabotage
trifft; verlangt wird, dass GENAU die erwartete Meldung rot wird. Vorher wird gezählt, dass die Sabotage angekommen ist.

    NODE_PATH=/opt/node22/lib/node_modules python3 pruefungen/gegen/tour-rad.py
"""
import os, shutil, subprocess, sys, tempfile

OBEN = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
H, A = "vorlagen/hub.vorlage.html", "seiten/admin.html"

# (Name, [(Datei, alt, neu, Anzahl)], Prüfung, Umgebung, erwartetes Stück der roten Meldung)
SABOTAGEN = [
    ("T1 Licht wieder 22 px breit", [(H, "const RAND = 6;", "const RAND = 22;", 1), (A, "const RAND = 6;", "const RAND = 22;", 1)],
     "pruef-tour.js", {"TEIL": "block,schritt", "HAEUSER": "chocolamour"}, "das Licht sitzt eng"),
    ("T2 Schnellzugriff wieder als ganzer Behälter", [(H, """{ ziel:['.schnellzeile a[href="' + kartenHash + '"]', ...zu(karte)], demo:"tippen", titel:"Direkt zur Karte\"""",
                                                        """{ ziel:[".schnellzeile"], demo:"tippen", titel:"Direkt zur Karte\"""", 1)],
     "pruef-tour.js", {"TEIL": "schritt", "HAEUSER": "chocolamour"}, "namentlich vorgesehene Gruppe [Start / Direkt zur Karte]"),
    ("T3 Karte durchsichtig", [(H, "background:var(--tour-karte,#fff);color:var(--tour-schrift,#111)", "background:transparent;color:var(--tour-schrift,#111)", 1)],
     "pruef-tour.js", {"TEIL": "farbe", "HAEUSER": "chocolamour"}, "die Karte ist undurchsichtig"),
    ("T4 ein Wisch geht zwei Schritte", [(H, "if(Math.abs(dy) >= 48 && Math.abs(dx) <= 70 && dt < 900) schritt(dy < 0 ? 1 : -1);",
                                          "if(Math.abs(dy) >= 48 && Math.abs(dx) <= 70 && dt < 900){ schritt(dy < 0 ? 1 : -1); schritt(dy < 0 ? 1 : -1); }", 1)],
     "pruef-tour.js", {"TEIL": "bedien"}, "Wischen nach oben (Maus, im Raum)"),
    ("T5 WORTRAD im Board anders", [(A, "const ZEILE = 36;", "const ZEILE = 34;", 1)],
     "pruef-tour.js", {"TEIL": "block"}, "WORTRAD: die beiden Kopien"),
    ("T6 Rad ohne „Alle“", [(H, "if(rad) KS_RAD[id] = gruppen.slice();", "if(rad) KS_RAD[id] = gruppen.slice(1);", 1)],
     "pruef-kartenstil.js", {}, "die Wörter sind „Alle“"),
    ("T7 Rad rollt die Seite mit", [(H, '".wortrad{position:relative;height:102px;overflow:hidden;touch-action:none;',
                                      '".wortrad{position:relative;height:102px;overflow:hidden;touch-action:auto;', 1)],
     "pruef-kartenstil.js", {}, "rollt die Seite nicht"),
    ("T8 Board: ganze Liste der Tische als Ziel", [(A, '{ ziel:["#spListe .sp-tz", "#spListeBlock"]', '{ ziel:["#spListeBlock"]', 1)],
     "pruef-tour-board.js", {"TEIL": "schritt"}, "[Tische / Am Tisch · jetzt]"),
    # Tragend ist die Bedingung: ohne kopfFrei rückt der Saalplan bei 1280 px unter die Reiterleiste. Die Begrenzung des Weges (d)
    # allein trägt heute nichts mehr — seit das Ziel nur so weit rückt, wie die Karte braucht (§8.1g E, erster Lauf grün).
    ("T9 hochrücken ohne Blick auf die Kopfleisten", [(A, "innerHeight - r.height - 2 * RAND - 10 - kopfFrei(r) >= noetig", "innerHeight - r.height - 2 * RAND - 10 >= noetig", 1)],
     "pruef-tour-board.js", {"TEIL": "schritt"}, "kein fremdes Bedienelement im Licht [Tische / Der Saalplan]"),
]


def main():
    rot = 0
    nur = [x for x in os.environ.get("NUR", "").split(",") if x]
    for name, aenderungen, pruefung, umg, erwartet in SABOTAGEN:
        if nur and name.split(" ")[0] not in nur:
            continue
        tmp = tempfile.mkdtemp(prefix="tourrad-gegen-")
        wt = os.path.join(tmp, "wt")
        try:
            subprocess.run(["git", "worktree", "add", "--detach", wt, "HEAD"], cwd=OBEN, check=True, capture_output=True)
            ok = True
            for datei, alt, neu, anzahl in aenderungen:
                ziel = os.path.join(wt, datei)
                s = open(ziel, encoding="utf-8").read()
                if s.count(alt) != anzahl:
                    print("  FEHL " + name + ": Sabotage kam nicht an (" + datei + ": " + str(s.count(alt)) + " Treffer)"); ok = False; break
                open(ziel, "w", encoding="utf-8").write(s.replace(alt, neu))
            if not ok:
                rot += 1; continue
            subprocess.run(["node", "erzeuger/erzeuge-hub.js", "--alle"], cwd=wt, check=True, capture_output=True)
            env = dict(os.environ, **umg)
            env.setdefault("NODE_PATH", "/opt/node22/lib/node_modules")
            for k in ("HUB_DIST", "VORLAGE", "ADMIN_DATEI"):
                env.pop(k, None)
            r = subprocess.run(["node", os.path.join(wt, "pruefungen", pruefung)], cwd=wt, env=env, capture_output=True, text=True, timeout=3600)
            aus = r.stdout + r.stderr
            treffer = [z for z in aus.splitlines() if z.startswith("  FEHL") and erwartet in z]
            if r.returncode != 0 and treffer:
                print("  ok   " + name + " → rot: " + treffer[0].strip()[:170])
            else:
                rot += 1
                print("  FEHL " + name + " → blieb grün oder rot an anderer Stelle (Ausgang " + str(r.returncode) + ")")
                print("\n".join(z for z in aus.splitlines() if z.startswith("  FEHL"))[:800])
        finally:
            subprocess.run(["git", "worktree", "remove", "--force", wt], cwd=OBEN, capture_output=True)
            shutil.rmtree(tmp, ignore_errors=True)
    print("\n" + ("✗ " + str(rot) + " Gegenbeweise ohne Wirkung" if rot else "✓ jeder Gegenbeweis gezielt rot"))
    sys.exit(1 if rot else 0)


if __name__ == "__main__":
    main()
