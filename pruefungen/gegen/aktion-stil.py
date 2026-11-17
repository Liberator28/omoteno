#!/usr/bin/env python3
"""Gegenbeweise: Aussehen der Aktion (17.11.; CLAUDE.md §8.1g, §8.1k) — je eine Schicht auf einer KOPIE zurückgestellt
(Hub: dist/<haus>, Board: admin.html), pruef-aktion-stil.js muss an der genannten Probe rot werden.

    NODE_PATH=$(npm root -g) python3 pruefungen/gegen/aktion-stil.py      QUELLE_DIST= / ADMIN_QUELLE= / NUR=A1,B2
"""
import os, shutil, subprocess, sys, tempfile
OBEN = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
ADMIN = os.environ.get("ADMIN_QUELLE") or os.path.join(OBEN, "seiten", "admin.html")
DIST = os.environ.get("QUELLE_DIST") or os.path.join(OBEN, "dist")
HAEUSER = ["chocolamour", "blend", "nordstern", "minhkeey", "piugusto"]
SABOTAGEN = [
    ("A1 Positivliste weg", "hub", 'if(typeof v === "string" && l.indexOf(v) > 0) o[k] = v;', 'if(typeof v === "string") o[k] = v;', "nur bekannte Werte"),
    ("A2 Szene mit altem Preis", "hub", "'<span class=\"ak-preis\">' + hs(t(\"Aktionspreis\")) + '<b>' + preisText(a.preis_neu) + '</b></span>' + funken",
        "'<span class=\"ak-preis\">' + hs(t(\"Aktionspreis\")) + '<b>' + preisText(a.preis_neu) + '</b><s>' + preisText(a.preis_alt) + '</s></span>' + funken", "R3"),
    ("A3 Band ohne Grund", "hub", "background:var(--akb, var(--rot));color:var(--akbt, var(--auf-rot));", "background:transparent;color:var(--akbt, var(--auf-rot));", "jede Schrift"),
    ("A4 Funken dauernd an", "hub", "@keyframes akFunke{0%,84%{opacity:0;", "@keyframes akFunke{0%,84%{opacity:1;", "springen ab und zu"),
    ("A5 Stil nicht in der Signatur", "hub", 'if(sig + "#" + stilSig !== aktionKnopfSig){\n    aktionKnopfSig = sig + "#" + stilSig;', "if(sig !== aktionKnopfSig){\n    aktionKnopfSig = sig;", "ohne Neuladen"),
    ("A6 Ruhe-Regel weg", "hub", ".aktion-knopf[data-ak-v] *,.aktion-knopf[data-ak-v] *::before,.aktion-knopf[data-ak-v] *::after,.aktion-blatt[data-ak-v] *{animation:none !important}", "", "reduzierte Bewegung"),
    ("A7 Pille „Anleitung“ übergangen", "hub", 'if(st && (st.p || st.b === "breit")){', "if(false){", "Anleitung"),
    ("A8 Platz links ohne RTL", "hub", '.aktion-knopf[data-ak-p="links"]{inset-inline-end:auto;inset-inline-start:max(12px, calc((100vw - 540px) / 2 + 12px))}',
        '.aktion-knopf[data-ak-p="links"]{right:auto;left:max(12px, calc((100vw - 540px) / 2 + 12px))}', "390 ar"),
    ("B1 Speichern ersetzt hub_stil", "board", "const a = await hubStilTeilSichern({ aktion: roh || undefined });",
        'const a = await (async () => { const u = await db.from("betriebe").update({ hub_stil: { aktion: roh } }).eq("id", betriebId).select("id"); return { ok: !!(u.data && u.data.length), satz: "" }; })();', "zusammengeführt"),
    ("B2 Vorschau ohne offenes Blatt", "board", "if(offen) setTimeout(() => { const h = hvAlle().aktion; try{ if(h && h.bereit) h.frame.contentWindow.aktionBlattAuf(true); }catch(e){} }, 450);", "", "offenem Blatt"),
]
NUR = [n.strip() for n in os.environ.get("NUR", "").split(",") if n.strip()]
schlecht = 0
for name, wo, alt, neu, erwartet in SABOTAGEN:
    if NUR and name.split()[0] not in NUR: continue
    tmp = tempfile.mkdtemp(prefix="aks-")
    try:
        env = dict(os.environ)
        for h in HAEUSER: shutil.copytree(os.path.join(DIST, h), os.path.join(tmp, h))
        env["HUB_DIST"] = tmp
        if wo == "hub":
            ziele = [os.path.join(tmp, h, "index.html") for h in HAEUSER]
        else:
            z = os.path.join(tmp, "admin.html"); shutil.copy(ADMIN, z); env["ADMIN_DATEI"] = z; ziele = [z]
        an = 0
        for z in ziele:
            s = open(z, encoding="utf-8").read(); an += s.count(alt); open(z, "w", encoding="utf-8").write(s.replace(alt, neu))
        if an != len(ziele): print("  Sabotage kam nicht an:", name, an, "von", len(ziele)); schlecht += 1; continue
        r = subprocess.run(["node", os.path.join(OBEN, "pruefungen", "pruef-aktion-stil.js")], cwd=OBEN, env=env, capture_output=True, text=True, timeout=2400)
        rot = [x for x in r.stdout.splitlines() if x.strip().startswith("ROT")]
        gezielt = [x for x in rot if erwartet in x]
        abbruch = not rot and r.returncode != 0
        gut = r.returncode != 0 and gezielt
        if not gut: schlecht += 1
        print(("ABBRUCH " if abbruch else "ROT  " if gut else "GRÜN ") + name + f" · {len(rot)} rot, gezielt {len(gezielt)}")
        if abbruch: print("       ", (r.stderr or r.stdout)[-300:])
        for x in gezielt[:1]: print("       " + x.strip()[:170])
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
print("\n" + ("Jeder Gegenbeweis gezielt rot." if not schlecht else f"{schlecht} NICHT gezielt rot."))
sys.exit(1 if schlecht else 0)
