#!/usr/bin/env node
/* ═══════════════════════════════════════════════════════════════════
   pruef-saal-bilder.js · Saalplan mit gerechneten Bildern, Gäste am Tisch,
   Wagen mit Aufgaben, Sperre, Nachrichtenvorlagen (21.12.)
   Läuft über einen kleinen Server auf oeffentlich/ (vorher bauen.js) — über
   file:// lädt der Plan keine Bilder, das ist der Rückfall und wird mitgeprüft.
   Grenze: Vorführmodus, kopfloses Chromium, kein iPhone.
   ═══════════════════════════════════════════════════════════════════ */
const fs = require("fs"), path = require("path"), http = require("http"), { chromium } = require("playwright");
const WURZEL = path.join(__dirname, "..", "oeffentlich"), FOTO = process.env.FOTO; let f = 0, n = 0, ohne = false;
const pruef = (g, t, z) => { n++; if(!g) f++; console.log((g ? "  ok   " : "  FEHL ") + t + (z === undefined ? "" : "  → " + JSON.stringify(z).slice(0, 260))); };
const srv = http.createServer((q, a) => { const d = path.join(WURZEL, decodeURIComponent(q.url.split("?")[0])); if((ohne && /\/saal\//.test(q.url)) || !d.startsWith(WURZEL) || !fs.existsSync(d) || fs.statSync(d).isDirectory()){ a.statusCode = 404; return a.end(); }
  a.setHeader("content-type", { ".html": "text/html", ".webp": "image/webp", ".js": "text/javascript", ".css": "text/css" }[path.extname(d)] || "application/octet-stream"); fs.createReadStream(d).pipe(a); }).listen(0);
(async () => {
  const br = await chromium.launch();
  const auf = async (w, h) => { const c = await br.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 }), p = await c.newPage(), pf = []; p.on("pageerror", e => pf.push(String(e))); p.on("dialog", d => d.accept());
    await p.addInitScript(() => { Element.prototype.requestFullscreen = () => Promise.resolve(); }); await p.goto("http://127.0.0.1:" + srv.address().port + "/admin.html"); await p.waitForTimeout(700);
    await p.evaluate(() => { document.getElementById("tor").hidden = true; demoStarten(); const s = document.getElementById("scharf"); if(s) s.hidden = true; tafelZeigen("reservierungen"); }); await p.waitForTimeout(ohne ? 900 : 2200); return { c, p, pf }; };
  { const { c, p, pf } = await auf(1280, 900);
    pruef(await p.evaluate(() => SAAL_BILD.an && document.getElementById("spBuehne").classList.contains("bilder")), "Voraussetzung: die Bilder sind geladen");
    pruef(await p.evaluate(() => [...document.querySelectorAll("#spSvg image")].every(e => { const m = /saal\/([\w-]+)\.webp/.exec(e.getAttribute("href")); return m && (m[1].startsWith("b-") || SAAL_BILD.m[m[1]]); })), "jedes Bild im Plan steht im Verzeichnis der Maße");
    pruef(Object.keys(await p.evaluate(() => SAAL_BILD.m)).every(k => fs.existsSync(path.join(WURZEL, "saal", k + ".webp"))), "jede Bilddatei wird ausgeliefert");
    /* Gäste: so viele besetzte Stühle, wie der Tisch meldet; die Nummern s1..s3 sind besetzt, s0 leer */
    const g = await p.evaluate(() => SAAL.tische.filter(t => t.x != null).map(t => { const l = [...document.querySelectorAll('[data-sp-tisch="' + t.id + '"] .sp-bild')].map(e => e.getAttribute("href")); return { nr: t.nummer, soll: saalGaesteZahl(t), sitzt: l.filter(h => /\/s[123]-/.test(h)).length, stuehle: l.filter(h => /\/s\d-/.test(h)).length, pl: t.plaetze }; }));
    pruef(g.some(x => x.soll > 0) && g.every(x => x.sitzt === Math.min(x.soll, x.pl) && x.stuehle === x.pl), "am Tisch sitzen genau so viele, wie er meldet", g.map(x => x.nr + ":" + x.sitzt + "/" + x.stuehle));
    /* Bild und Tapfläche liegen übereinander: Mitte der Platte im Bild = Mitte der alten Zeichnung */
    const lage = await p.evaluate(() => { const q = document.querySelector('[data-sp-tisch="demo-t2"]'), a = q.querySelector(".sp-oben").getBoundingClientRect(), b = [...q.querySelectorAll(".sp-bild")].find(e => /eckig/.test(e.getAttribute("href"))).getBoundingClientRect(); return { oben: +(b.top - a.top).toFixed(1), links: +(b.left - a.left).toFixed(1), px: +(a.width / 40).toFixed(1) }; });
    pruef(Math.abs(lage.oben) <= lage.px * 3 && lage.links <= lage.px && lage.links >= -lage.px * 5   /* links ragt der weiche Schatten über die Platte */, "Bild und Tapfläche decken sich", lage);
    /* Angabe des Gastes */
    const vg = await p.evaluate(() => { const t = SAAL.tische.find(x => x.nummer === "8"); SAAL.beleg.delete("8"); bestellungen.push({ id: "pz1", betrieb_id: betriebId, quelle: "tisch", tisch: "8", status: "neu", personen: 3, zeitpunkt: new Date().toISOString(), positionen: [], summe: 1 }); saalZeichnen(); const a = saalBelegung(t); const l = document.querySelectorAll('[data-sp-tisch="' + t.id + '"] .sp-bild[href*="/s1-"],[data-sp-tisch="' + t.id + '"] .sp-bild[href*="/s2-"],[data-sp-tisch="' + t.id + '"] .sp-bild[href*="/s3-"]').length;
      SAAL.beleg.set("8", { personen: 2, stand: "da", seit: new Date().toISOString(), geaendert_um: new Date().toISOString() }); const b = saalBelegung(t).personen; SAAL.beleg.delete("8"); return { gast: a.personen, vom: a.vomGast, sitzt: l, service: b }; });
    pruef(vg.gast === 3 && vg.vom && vg.sitzt === 3 && vg.service === 2, "Angabe des Gastes setzt drei Leute; trägt der Service zwei ein, gilt der Service", vg);
    if(FOTO) await (await p.$("#spBuehne")).screenshot({ path: FOTO });
    /* Wagen */
    await p.evaluate(() => { ["Mia Kern", "Ali Can", "Eva Lux"].forEach((nm, i) => bestellungen.push({ id: "l" + i, betrieb_id: betriebId, quelle: "lieferung", status: "arbeit", tagesnummer: 40 + i, gast_name: nm, summe: 20 + i, positionen: [], zeitpunkt: new Date().toISOString(), liefer_adresse: { strasse: "Weg " + i, plz: "35274", ort: "Kirchhain" } })); saalZeichnen(); saalGebaeudeZeigen(false); });
    pruef(await p.evaluate(() => document.querySelectorAll("#spSvg .sp-auto").length) === 2, "zwei Wagen auf der Straße");
    await p.click('[data-sp-wz="auto"]'); await p.waitForTimeout(300);
    const n0 = await p.evaluate(() => document.querySelectorAll("#spWagen [data-sp-wg-ziel]").length); await p.selectOption('[data-sp-wg-ziel="l0"]', "demo-w1"); await p.selectOption('[data-sp-wg-ziel="l1"]', "demo-w1"); await p.waitForTimeout(200);
    pruef(n0 >= 3 && await p.evaluate(() => saalWagenLast("demo-w1").length === 2 && /2/.test(document.querySelector('[data-sp-auto="demo-w1"] .sp-autozahl').textContent)), "zwei Lieferungen an Wagen 1, sein Schild zählt sie");
    if(FOTO) await p.screenshot({ path: FOTO.replace(".png", "-wagen.png"), fullPage: false });
    await p.click('[data-sp-wg-stand="l0"]'); await p.waitForTimeout(150); pruef(/unterwegs/.test(await p.evaluate(() => document.querySelector('[data-sp-auto="demo-w1"] .sp-autozahl').textContent)), "„Losfahren“ → unterwegs");
    await p.click('[data-sp-wg-stand="l0"]'); await p.waitForTimeout(400); pruef(await p.evaluate(() => bestellungen.find(b => b.id === "l0").status) === "fertig", "„Geliefert“ schließt die Bestellung ab");
    await p.click('[data-sp-wg="neu"]'); await p.fill("#spWgName", "<Turbo>"); await p.click('[data-sp-wg="sichern"]'); pruef(await p.evaluate(() => SAAL.wagen.length) === 2, "Sonderzeichen im Namen abgewiesen");
    await p.fill("#spWgName", "Wagen 3"); await p.click('[data-sp-wg-farbe="#C6402F"]'); await p.click('[data-sp-wg="sichern"]'); await p.waitForTimeout(500);
    pruef(await p.evaluate(() => SAAL.wagen.length === 3 && SAAL.wagen[2].name === "Wagen 3" && SAAL.wagen[2].farbe === "#C6402F" && document.querySelectorAll("#spSvg .sp-auto").length === 3), "dritter Wagen mit Name und Farbe steht da");
    const ue = await p.evaluate(() => { const k = [...document.querySelectorAll("#spSvg .sp-auto")].map(a => [...a.querySelectorAll(".sp-bild")].map(e => e.getBoundingClientRect())[0]); let m = 0; k.forEach((a, i) => k.slice(i + 1).forEach(b => { m = Math.max(m, Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)) / (a.width * a.height)); })); return +m.toFixed(2); }); pruef(ue < 0.4, "die Wagen stehen nebeneinander, nicht ineinander", ue);
    if(FOTO) await (await p.$("#spBuehne")).screenshot({ path: FOTO.replace(".png", "-3.png") });
    /* Sperre */
    await p.evaluate(() => { saalAbwaehlen(); }); await p.click('[data-sp-wz="einrichten"]'); await p.waitForTimeout(300); await p.click("[data-sp-sperre]"); await p.waitForTimeout(150);
    pruef(await p.evaluate(() => SAAL.gesperrt && document.querySelector("[data-sp-sperre]").getAttribute("aria-checked") === "true"), "Plan sperren"); await p.click("[data-sp-speichern]"); await p.waitForTimeout(300);
    await p.evaluate(() => { window.confirm = () => false; }); await p.click('[data-sp-wz="einrichten"]'); pruef(!await p.evaluate(() => SAAL.edit), "gesperrt: der Stift öffnet nichts, wenn man nicht freigibt");
    await p.evaluate(() => { window.confirm = () => true; }); await p.click('[data-sp-wz="einrichten"]'); pruef(await p.evaluate(() => SAAL.edit && SAAL.gesperrt), "freigegeben: Einrichten offen, die Sperre bleibt gesetzt"); await p.evaluate(() => saalEinrichten(false));
    pruef(!pf.length, "kein Fehler", pf); await c.close(); }
  { const { c, p } = await auf(390, 844);
    /* Vorlagen, je Situation */
    const v = await p.evaluate(() => { tafelZeigen("bestellungen"); const aus = {}; [["a", { quelle: "tisch", status: "neu" }], ["b", { quelle: "tisch", status: "arbeit", wartezeit_min: 25, gast_name: "Kim" }], ["c", { quelle: "lieferung", status: "arbeit" }], ["d", { quelle: "service", status: "neu" }], ["e", { quelle: "lieferung", abholung: true, status: "arbeit" }]].forEach(([id, w]) => { bestellungen.push({ id, betrieb_id: betriebId, tisch: "1", positionen: [], summe: 1, zeitpunkt: new Date().toISOString(), ...w }); nzOeffnen("bestellung", id); const vorher = document.getElementById("nzVor").hidden; nzAnSetzen("gast"); const l = [...document.querySelectorAll("[data-nz-vor]")]; aus[id] = { vorher, n: l.length, sit: nzSituation(), roh: l.some(x => /[{}]/.test(x.textContent)), lang: Math.max(...l.map(x => x.textContent.length)), t: l.map(x => x.textContent) }; }); return aus; });
    pruef(Object.values(v).every(x => x.vorher && x.n >= 5 && !x.roh && x.lang <= 500) && v.a.sit === "neu" && v.b.sit === "arbeit" && v.c.sit === "lieferung" && v.d.sit === "ruf" && v.e.sit === "abholung", "je Situation mindestens fünf Nachrichten, nur wenn sie an den Gast geht", Object.values(v).map(x => x.sit + ":" + x.n));
    pruef(v.b.t.some(t => /25 Minuten/.test(t)) && v.b.t.some(t => /Kim/.test(t)), "Wartezeit und Name sind eingesetzt");
    await p.evaluate(() => { nzOeffnen("bestellung", "b"); nzAnSetzen("gast"); }); await p.click("[data-nz-vor]"); await p.waitForTimeout(100); await p.fill("#nzText", (await p.inputValue("#nzText")) + " Bis gleich!"); if(FOTO) await p.screenshot({ path: FOTO.replace(".png", "-nz.png") });
    await p.click("#nzWeiter"); await p.waitForTimeout(200); pruef(/Bis gleich!$/.test(await p.textContent("#nzVorschau")) && !(await p.evaluate(() => notizen.find(x => x.bestellung_id === "b").gesendet_am)), "antippen, ändern, Vorschau — gesendet wird erst nach der Bestätigung");
    await p.evaluate(() => { document.getElementById("nzBlatt").hidden = true; tafelZeigen("reservierungen"); }); await p.waitForTimeout(500); pruef(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "390 px ohne Überlauf"); if(FOTO) await (await p.$("#spBuehne")).screenshot({ path: FOTO.replace(".png", "-tel.png") }); await c.close(); }
  ohne = true; { const { c, p, pf } = await auf(1280, 900); pruef(await p.evaluate(() => !SAAL_BILD.an && !document.querySelector("#spSvg image") && getComputedStyle(document.querySelector("#spSvg .sp-koerper")).opacity === "1") && !pf.length, "fehlen die Bilder, steht die einfache Zeichnung wie früher"); await c.close(); }
  await br.close(); srv.close(); console.log(f ? "\n" + f + " Fehler" : "\nAlle " + n + " Proben grün."); process.exit(f ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
