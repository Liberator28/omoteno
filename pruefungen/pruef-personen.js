#!/usr/bin/env node
/* ═══════════════════════════════════════════════════════════════════
   pruef-personen.js · „Zu wievielt sind Sie?“ (Pop-Art-Kästen, 21.12.)
   Echter Weg im erzeugten Hub: Korb → Auswahl-Leiste → Kästen → Auswahl
   → Bestellen; gelesen wird die Nutzlast an bestellung_personen_setzen.
   Dazu: Bilder zeigen wirklich n Personen, Überspringen, Neuladen, Lieferung
   fragt nicht, 360 px, jede Sprache ohne Überlauf.
   Grenze: gestellter Server (die Funktion prüft pruef-lieferwagen-lokal.sh).
   ═══════════════════════════════════════════════════════════════════ */
const path = require("path"), { chromium } = require("playwright");
const SLUG = process.argv[2] || "chocolamour", DATEI = process.env.HUB_DATEI || path.join(__dirname, "..", "dist", SLUG, "index.html");
let f = 0, n = 0; const pruef = (g, t, z) => { n++; if(!g) f++; console.log((g ? "  ok   " : "  FEHL ") + t + (z === undefined ? "" : "  → " + JSON.stringify(z).slice(0, 200))); };
(async () => {
  const br = await chromium.launch();
  const auf = async (breite, frage) => {
    const c = await br.newContext({ viewport: { width: breite, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }), p = await c.newPage(), rpc = [], pf = [];
    p.on("pageerror", e => pf.push(String(e)));
    await p.route("**/*", r => { const u = r.request().url(); if(u.startsWith("file://")) return r.continue();
      const m = /rpc\/(\w+)/.exec(u); if(m) rpc.push([m[1], JSON.parse(r.request().postData() || "{}")]);
      if(m && m[1] === "bestellung_aufgeben") return r.fulfill({ json: "aaaaaaaa-0000-4000-8000-000000000001" });
      if(m) return r.fulfill({ json: m[1] === "bestellung_personen_setzen" ? { ok: true } : [] });
      if(/rest\/v1\/betriebe/.test(u)) return r.fulfill({ json: [{ id: "bbbbbbbb-0000-4000-8000-000000000001", slug: SLUG, name: "Probe", hub_texte: {} }] });
      return /rest\/v1/.test(u) ? r.fulfill({ json: [] }) : r.abort(); });
    /* Uhr fest: Dienstag 18:30, das Haus hat offen (§8.1j) */
    await p.addInitScript(() => { const D = Date, v = new D(2026, 11, 22, 18, 30).getTime() - D.now(); window.Date = class extends D{ constructor(...a){ a.length ? super(...a) : super(D.now() + v); } static now(){ return D.now() + v; } }; sessionStorage.setItem("omoteno-willkommen", "1"); });
    await p.goto("file://" + DATEI + "?t=7" + (frage || "")); await p.waitForTimeout(900);
    await p.evaluate(() => { document.querySelectorAll(".willkommen,.ladeschirm").forEach(e => e.remove()); document.documentElement.className = document.documentElement.className.replace(/\bwk\S*/g, "");
      const g = alleKarten()[0][1][0].eintraege[0]; merk[g.n] = { n: g.n, p: g.p, b: g.b || "", m: 2 }; merkSpeichern(); balkenAktualisieren(); });
    await p.waitForTimeout(500);
    return { c, p, rpc, pf };
  };
  { const { c, p, rpc, pf } = await auf(390);
    pruef(await p.evaluate(() => personenMoeglich() && merkAnzahl() === 2 && personenZahl === null), "Voraussetzung: am Tisch, Korb gefüllt, noch nicht gefragt");
    await p.evaluate(() => document.getElementById("auswahlbalken").click()); await p.waitForTimeout(700);
    pruef(await p.evaluate(() => location.hash) === "#/personen", "Auswahl-Leiste führt zuerst zu den Kästen");
    const k = await p.evaluate(() => [...document.querySelectorAll(".pz-kasten")].map(e => { const r = e.getBoundingClientRect(); return { n: +e.dataset.pz, leute: e.querySelectorAll("svg > g").length, h: Math.round(r.height), aus: e.scrollWidth - e.clientWidth }; }));
    pruef(k.length === 8 && k.every(x => x.leute === x.n), "acht Kästen, jeder zeigt genau so viele Personen", k.map(x => x.leute));
    pruef(k.every(x => x.h >= 100 && x.aus <= 0) && await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "große Tapflächen, kein Überlauf");
    if(process.env.FOTO) await p.screenshot({ path: process.env.FOTO });
    await p.tap('[data-pz="4"]'); await p.waitForTimeout(600);
    pruef(await p.evaluate(() => location.hash === "#/auswahl" && /4/.test(document.querySelector(".pz-zeile span").textContent)), "Tipp auf 4 → Auswahl mit der Zahl");
    if(process.env.FOTO) await p.screenshot({ path: process.env.FOTO.replace(".png", "2.png"), fullPage: true });
    const knopf = p.locator('[data-aktion="bestellen"]'); await knopf.scrollIntoViewIfNeeded(); await knopf.click(); await p.waitForTimeout(1500);
    const b = rpc.find(x => x[0] === "bestellung_aufgeben"), z = rpc.filter(x => x[0] === "bestellung_personen_setzen");
    pruef(!!b && z.length === 1 && z[0][1].p_personen === 4 && z[0][1].p_gast_kennung === b[1].p_gast_kennung && !!z[0][1].p_gast_kennung, "die Zahl geht mit der Quittungsnummer DIESER Bestellung hinaus", z[0] && z[0][1]);
    await p.evaluate(() => { const g = alleKarten()[0][1][0].eintraege[0]; merk[g.n] = { n: g.n, p: g.p, m: 1 }; merkSpeichern(); balkenAktualisieren(); document.getElementById("auswahlbalken").click(); }); await p.waitForTimeout(400);
    pruef(await p.evaluate(() => location.hash) === "#/auswahl", "zweite Bestellung: nicht noch einmal gefragt");
    pruef(!pf.length, "kein Fehler", pf); await c.close(); }
  { const { c, p } = await auf(360); await p.evaluate(() => { location.hash = "#/personen"; }); await p.waitForTimeout(500);
    const spr = await p.evaluate(() => SPRACHEN.map(s => s.code)), schlecht = [];
    for(const s of spr){ await p.evaluate(x => { sprache = x; zeichne(); }, s); const r = await p.evaluate(() => ({ s: sprache, b: document.documentElement.scrollWidth - innerWidth, k: [...document.querySelectorAll(".pz-kasten b,.pz-mehr button,.pz-mehr span")].some(e => e.scrollWidth > e.clientWidth + 1), h: document.querySelector("#inhalt h2").textContent })); if(r.b > 0 || r.k || (s !== "de" && r.h === "Zu wievielt sind Sie?")) schlecht.push(r); }
    pruef(spr.length === 12 && !schlecht.length, "360 px: jede Sprache übersetzt und ohne Überlauf", schlecht);
    await p.evaluate(() => { sprache = "de"; zeichne(); }); await p.tap('[data-pz-schritt="1"]'); await p.tap('[data-pz-schritt="1"]'); await p.tap('[data-pz="mehr"]'); await p.waitForTimeout(400);
    pruef(await p.evaluate(() => personenZahl) === 11, "größere Runde: 9 + 2 = 11");
    /* Kopfloses Chromium verliert unter Last über file:// gelegentlich den ganzen sessionStorage (§8.1r) — eine fremde Marke trennt das vom Hub. */
    await p.evaluate(() => sessionStorage.setItem("probe-marke", "1")); await p.reload(); await p.waitForTimeout(700); if(!await p.evaluate(() => sessionStorage.getItem("probe-marke"))) console.log("  (Hinweis) Umgebung hat die Sitzung verloren — nicht messbar"); else pruef(await p.evaluate(() => personenZahl) === 11, "übersteht ein Neuladen");
    await p.evaluate(() => { location.hash = "#/personen"; }); await p.waitForTimeout(400); await p.evaluate(() => document.querySelector('[data-pz="0"]').click()); await p.waitForTimeout(300);
    pruef(await p.evaluate(() => personenZahl === 0 && !personenFragen()), "„Ohne Angabe weiter“ gilt und fragt nicht wieder"); await c.close(); }
  await br.close(); console.log(f ? "\n" + f + " Fehler" : "\nAlle " + n + " Proben grün."); process.exit(f ? 1 : 0);
})();
