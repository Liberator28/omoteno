#!/usr/bin/env python3
"""PRÜFUNG · Sprache im Admin-Board (W1–W40 aus dokumente/board-formulierungen-vorschlag.md, Go 03.11.)

    python3 pruefungen/pruef-board-sprache.py          (Gegenbeweise: ADMIN_DATEI=<Kopie>)

Zweite Quelle sind die SICHTBAREN Texte des Boards, maschinell herausgezogen wie für den Vorschlag (Beschriftungen,
Knöpfe, Hilfesätze, Platzhalter, Vorlesetexte und Zeichenketten im Skript, die nach Text aussehen) — Kommentare nicht.

  W1  kein „du/dein/dir/dich“ und keine du-Befehlsform; Ausnahme namentlich: „Dein Team“ ist die Überschrift im Konto
      (eine andere Seite), das Board nennt sie in Anführungszeichen, damit man sie dort findet.
  W2  keine Technik vor dem Wirt: kein *.sql, kein „Supabase“, kein *_API_KEY, keine Spaltennamen (hub_…, betrieb_mitglieder)
      — außer hinter „(Code: …)“, dort steht es für Omoteno.
  W3  ein Wort fürs Speichern: kein „Übernehmen“/„Sichern“ als Verweis auf den Speichern-Knopf, jeder Knopf mit id …Sichern
      heißt „Speichern“. „Übernehmen“ bleibt nur an Knöpfen, die in einen Entwurf übernehmen (namentlich).
  W4  „Gästeseite“ statt „Gast-Hub“/„Hub“.   W5  kein „Markenblatt“.   W6  kein „scharf“.
  W7–W40 die Einzelstellen: das alte Wort steht nirgends mehr (Liste ALT_EINZEL), das neue ist da (Liste NEU_EINZEL).
"""
import html, json, os, re, sys

OBEN = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
DATEI = os.environ.get("ADMIN_DATEI") or os.path.join(OBEN, "seiten", "admin.html")
s = open(DATEI, encoding="utf-8").read()

n = f = 0
def pruef(ok, text, detail=""):
    global n, f
    n += 1
    if not ok: f += 1
    print(("  ok   " if ok else "  FEHL ") + text + (("  → " + str(detail)) if detail not in ("", None) else ""))

# ── sichtbare Texte (wie scratchpad/texte.py für den Vorschlag) ─────────────────────────────────────────────
skript = [(m.start(), m.end()) for m in re.finditer(r"<script\b[^>]*>.*?</script>", s, re.S)]
stil = [(m.start(), m.end()) for m in re.finditer(r"<style\b[^>]*>.*?</style>", s, re.S)]
kommentar = [(m.start(), m.end()) for m in re.finditer(r"<!--.*?-->", s, re.S)]
def inn(p, l): return any(a <= p < b for a, b in l)
def zeile(p): return s.count("\n", 0, p) + 1
DE = re.compile(r"[A-Za-zÄÖÜäöüß]{3,}")
texte = []
for m in re.finditer(r">([^<>]+)<", s):
    p = m.start(1)
    if inn(p, skript) or inn(p, stil) or inn(p, kommentar): continue
    t = html.unescape(" ".join(m.group(1).split()))
    if DE.search(t): texte.append((zeile(p), "html", t))
for m in re.finditer(r'\b(placeholder|aria-label|title|data-hilfe)="([^"]+)"', s):
    p = m.start(2)
    if inn(p, skript) or inn(p, kommentar): continue
    t = html.unescape(m.group(2))
    if DE.search(t): texte.append((zeile(p), m.group(1), t))
for a, b in skript:
    teil = s[a:b]
    # Kommentare im Skript ausblenden (Block und Zeile), damit ihre Wörter nicht zählen
    leer = re.sub(r"/\*.*?\*/", lambda m: re.sub(r"[^\n]", " ", m.group(0)), teil, flags=re.S)
    leer = re.sub(r"(^|[^:\\\"'`])//[^\n]*", lambda m: m.group(1) + " " * (len(m.group(0)) - len(m.group(1))), leer)
    for m in re.finditer(r'"((?:[^"\\\n]|\\.){4,})"|\'((?:[^\'\\\n]|\\.){4,})\'|`([^`]{4,})`', leer):
        t = m.group(1) or m.group(2) or m.group(3) or ""
        if not re.search(r"[a-zäöüß]{3,} [a-zäöüßA-ZÄÖÜ]", t) and not re.search(r"[äöüßÄÖÜ„“…]", t): continue
        if re.search(r"^[\s.#\[\]:\-\w]*\{|=>|function|\bvar\(|px|rgba|translate|querySelector|\bselect=|^[a-z_]+\.[a-z_]+$", t): continue
        t = re.sub(r"<[^>]+>", " ", t); t = " ".join(t.split())
        if len(t) < 4: continue
        texte.append((zeile(a + m.start()), "js", html.unescape(t)))
pruef(len(texte) > 2500, "Voraussetzung: sichtbare Texte gefunden", len(texte))
# Anlass 03.11.: ein Ersetzungswerkzeug löschte jede Zeile, die mit „<!--“ einen mehrzeiligen Kommentar öffnet — der
# Kommentartext stand danach sichtbar auf der Seite (760 statt 390 px breit). Jeder Kommentar wird auch geschlossen.
ausserhalb = re.sub(r"<script\b[^>]*>.*?</script>", "", s, flags=re.S)
pruef(ausserhalb.count("<!--") == ausserhalb.count("-->") and ausserhalb.count("<!--") > 50,
      "HTML-Kommentare sind vollständig (jedes „<!--“ hat sein „-->“)", f"{ausserhalb.count('<!--')} / {ausserhalb.count('-->')}")

def treffer(muster, ausnahme=None):
    r = re.compile(muster)
    aus = []
    for z, art, t in texte:
        if ausnahme: t = re.sub(ausnahme, " ", t)
        m = r.search(t)
        if m: aus.append(f"{z}: …{t[max(0, m.start() - 30):m.end() + 30]}…")
    return aus

# ── W1 ──────────────────────────────────────────────────────────────────────────────────────────────────────
du = treffer(r"\b(du|Du|dich|dir|Dir|dein|deine|deinen|deinem|deiner|deines|Dein|Deine|Deinen|Deinem|Deiner|Deines)\b|"
             r"\b(stellst|tippst|siehst|kannst|musst|schaltest|hörst|legst|verschiebst|findest|hinzufügst)\b|"
             r"\b(ihr tippt|könnt ihr|habt ihr|seid ihr|müsst ihr|euch|eure|euer)\b|"
             r"\b(Melde dich|melde dich|Versuch es|Vergleiche und|übernimm\b|Wähle |Trag zuerst|Lade jemanden|stell die|stell es|Probier gerne)",
             ausnahme=r"„Dein Team“")
pruef(not du, "W1 — das Board siezt durchgehend (Ausnahme namentlich: „Dein Team“ = Überschrift im Konto)", du[:5])

# ── W2 ──────────────────────────────────────────────────────────────────────────────────────────────────────
CODE = r"\(Code: [^)]*\)|Code: [A-Za-z0-9_.,\- ]+"
tech = treffer(r"\b[\w-]+\.sql\b|\bSupabase\b|\b[A-Z]+_API_KEY\b|\bbetrieb_mitglieder\b|\bhub_(stil|texte|kacheln|bloecke|banner|avatar)\b|Die Spalte |SQL-Editor",
               ausnahme=CODE)
pruef(not tech, "W2 — keine Datei-, Dienst- oder Spaltennamen vor dem Wirt (nur hinter „Code:“)", tech[:5])
pruef(s.count("function nochNichtFrei(") == 1 and len(re.findall(r"nochNichtFrei\(", s)) >= 20,
      "W2 — EINE Stelle für den Satz „noch nicht eingerichtet“, an mindestens 20 Orten benutzt", len(re.findall(r"nochNichtFrei\(", s)))
satz = re.search(r'function nochNichtFrei\(code, was\)\{.*?return (.*?);\n\}', s, re.S)
pruef(bool(satz) and "Bitte geben Sie Omoteno kurz Bescheid" in satz.group(1) and "(Code: " in satz.group(1),
      "W2 — der Satz sagt, was zu tun ist, und trägt den Code für Omoteno", satz and satz.group(1)[:120])

# ── W3 ──────────────────────────────────────────────────────────────────────────────────────────────────────
alt_speichern = treffer(r"„(Übernehmen|Sichern)“|„Übernehmen\\?\"")
pruef(not alt_speichern, "W3 — kein Verweis mehr auf „Übernehmen“/„Sichern“ als Speichern-Knopf", alt_speichern[:5])
knoepfe = re.findall(r'<button[^>]*\bid="([A-Za-z]*(?:Sichern|Uebernehmen))"[^>]*>([^<]*)</button>', s)
ANDERS = {"impUebernehmen"}   # „Gerichte anlegen“: legt an, speichert keinen Stand
falsch = [f"{i}={t}" for i, t in knoepfe if i not in ANDERS and not re.match(r"(Speichern|.* speichern)$", t.strip())]
pruef(len(knoepfe) >= 15 and not falsch, "W3 — jeder Speichern-Knopf sagt „Speichern“ bzw. „… speichern“ (" + str(len(knoepfe)) + " Knöpfe, „Gerichte anlegen“ namentlich)", falsch)
ENTWURF = {"kbBlattOk", "bnBlattOk", "kfBlattOk", "ebBlattOk", "uebBlattOk", "bkProfiNehmen", "bkFreiNehmen"}
uebrig = [i for i in re.findall(r'<button[^>]*\bid="([^"]+)"[^>]*>Übernehmen</button>', s) if i not in ENTWURF]
pruef(not uebrig, "W3 — „Übernehmen“ nur noch an Knöpfen, die in einen Entwurf übernehmen (namentlich)", uebrig)

# ── W4–W6 ───────────────────────────────────────────────────────────────────────────────────────────────────
hub = treffer(r"Gast-Hub|(?<![\w-])Hubs?\b(?!-)")
pruef(not hub, "W4 — „Gästeseite“ statt „Gast-Hub“/„Hub“", hub[:5])
pruef(">Gästeseite</button>" in s and "Gästeseite gestalten" in s, "W4 — Voraussetzung: Reiter „Gästeseite“ und „Gästeseite gestalten“ sind da")
mb = treffer(r"Markenblatt")
pruef(not mb, "W5 — kein „Markenblatt“ vor dem Wirt", mb[:5])
sch = treffer(r"\b[Ss]charf\b")
pruef(not sch, "W6 — kein „scharf schalten“ mehr", sch[:5])
pruef('id="scharfJetzt">Ton &amp; Hinweise einschalten</button>' in s, "W6 — der Knopf heißt „Ton & Hinweise einschalten“")

# ── W7–W40 ──────────────────────────────────────────────────────────────────────────────────────────────────
try:
    from importlib import util
    spec = util.spec_from_file_location("einzel", os.path.join(os.path.dirname(os.path.abspath(__file__)), "werkzeug", "board-sprache-einzel.py"))
    einzel = util.module_from_spec(spec); spec.loader.exec_module(einzel)
    ALT_EINZEL, NEU_EINZEL = einzel.ALT_EINZEL, einzel.NEU_EINZEL
except FileNotFoundError:
    ALT_EINZEL, NEU_EINZEL = [], []
for nr, muster in ALT_EINZEL:
    t = treffer(muster)
    pruef(not t, nr + " — das alte Wort steht nicht mehr da (" + muster + ")", t[:3])
alles = " ".join(t for _, _, t in texte)
for nr, wort in NEU_EINZEL:
    pruef(wort in alles, nr + " — neu: „" + wort + "“")

print("\n" + (f"{f} von {n} Proben FEHLGESCHLAGEN." if f else f"Alle {n} Proben bestanden."))
sys.exit(1 if f else 0)
