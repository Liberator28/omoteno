/* ═════════════════════════════════════════════════════════════════════
   PRÜFUNG · Saal neu (Wunsch 10.11.): Draufsicht zum Einrichten, 3D zum
   Bedienen, Küche als eigener Raum, Türen/Eingang, Wände/Trenner

     NODE_PATH=$(npm root -g) node pruefungen/pruef-saal-plan.js
     (Gegenbeweise: ADMIN_DATEI=<Kopie von admin.html>)

   Anlass (Bildschirmfoto): Die Küche (4 × 3 m) stand mitten im Haupt-Raum.
   „Die Küche sollte auch außerhalb der Räume platziert werden können als
   eigener Raum … so einfach und individuell bedienbar wie möglich.“

   Gemessen wird am GEMALTEN Bild (§8.1e) mit einer EIGENEN Umkehr der
   Projektion je Ansicht (zweite Quelle, nicht saalWelt()):
     Draufsicht: Meter = (Bildpunkt − Verschiebung) / Zoom / SAAL_U
     3D:         die isometrische Umkehr wie in pruef-saal-raeume.js

   1 · ANSICHT. Bedienen = 3D, Einrichten = Draufsicht (Boden achsparallel,
       Seitenverhältnis = b/t), der Knopf schaltet um und zurück, schreibt
       nichts; Raster 1 m, Tisch bei seinem Anteil.
   2 · KÜCHENRAUM. Anlegen außerhalb jedes Gastraums, ziehen im 0,5-m-Raster,
       Größe 2–30 m, Name bereinigt, ↻ tauscht b/t, höchstens eine Küche,
       Block → Raum behält die Größe, im 3D-Bild mit Namen; Wege-Linie vom
       Pass (an der Tür) zu einem Tisch in einem ANDEREN Raum.
   3 · TÜREN. Anlegen, an die nächste Wand ziehen (geklemmt, 10 cm),
       Breite 0,6–4 m bis zum Wandende, Art umschalten, Draufsicht Lücke +
       Schwung, 3D Schwelle, Eingang mit Wort, höchstens vier.
   4 · WÄNDE. Anlegen, verschieben, Länge (im Raum), quer stellen, 3D 1,1 m.
   5 · BEDIENUNG. Tippen wählt UND öffnet den Reiter; Pfeiltasten; Finger.
   6 · NUTZLAST. Genau die Schlüssel; ohne Neues keine neuen Schlüssel;
       alte Funktion → Satz; Neuladen zeigt den Stand (§8.1m).
   7 · LADEN kaputter Werte; MASSE 360/1280 px hell und dunkel.
   ═════════════════════════════════════════════════════════════════════ */
const { chromium } = require("playwright");
const path = require("path");
const ADMIN = "file://" + (process.env.ADMIN_DATEI ? path.resolve(process.env.ADMIN_DATEI) : path.join(__dirname, "..", "seiten", "admin.html"));

let fehler = 0, n = 0;
const pruef = (g, t, z) => { n++; console.log((g ? "  ok   " : "  FEHL ") + t + (z !== undefined && z !== "" ? "  → " + z : "")); if(!g) fehler++; };
const nah = (a, b, tol) => Math.abs(a - b) <= tol;

async function neu(br, breite, hoehe, extra){
  const ctx = await br.newContext({ viewport: { width: breite, height: hoehe }, colorScheme: "dark", ...(extra || {}) });
  const p = await ctx.newPage();
  const pf = [];
  p.on("pageerror", e => pf.push(String(e).slice(0, 160)));
  await p.route("**/*", r => r.request().url().startsWith("file://") ? r.continue() : r.abort());
  await p.addInitScript(() => { Element.prototype.requestFullscreen = () => Promise.resolve(); });
  await p.goto(ADMIN);
  await p.waitForTimeout(700);
  await p.evaluate(() => { document.getElementById("tor").hidden = true; demoStarten(); const sc = document.getElementById("scharf"); if(sc) sc.hidden = true; tafelZeigen("reservierungen"); });
  await p.waitForTimeout(400);
  await p.evaluate(() => {
    /* EIGENE Umkehr der Projektion je Ansicht (zweite Quelle) */
    window.__welt = (cx, cy, z) => {
      const r = document.getElementById("spBuehne").getBoundingClientRect(), c = SAAL.kamera;
      const px = (cx - r.left - c.tx) / c.k, py = (cy - r.top - c.ty) / c.k;
      if(SAAL.ansicht === "plan") return { x: px / SAAL_U, y: py / SAAL_U };
      const a = px / (SAAL_C * SAAL_U), b = (py + z * SAAL_U) / (0.5 * SAAL_U);
      return { x: (a + b) / 2, y: (b - a) / 2 };
    };
    window.__bild = (x, y) => { const r = document.getElementById("spBuehne").getBoundingClientRect(), c = SAAL.kamera;
      return { x: r.left + c.tx + x * SAAL_U * c.k, y: r.top + c.ty + y * SAAL_U * c.k }; };
    window.__ecken = (el, z) => {
      const svg = document.getElementById("spSvg"), m = el.getScreenCTM();
      return [...el.points].map(pt => { const q = svg.createSVGPoint(); q.x = pt.x; q.y = pt.y; const w = q.matrixTransform(m); return window.__welt(w.x, w.y, z); });
    };
    window.__schirm = el => { const svg = document.getElementById("spSvg"), m = el.getScreenCTM();
      return [...el.points].map(pt => { const q = svg.createSVGPoint(); q.x = pt.x; q.y = pt.y; const w = q.matrixTransform(m); return { x: w.x, y: w.y }; }); };
    window.__rpc = []; window.__antwort = { data: { ok: true }, error: null };
  });
  return { ctx, p, pf };
}
const stelleDb = p => p.evaluate(() => {
  demo = false; betriebId = "b-1";
  db = { rpc: (fn, a) => { window.__rpc.push({ fn, a: JSON.parse(JSON.stringify(a)) }); return Promise.resolve(window.__antwort); },
         from: () => { const o = { update: () => o, eq: () => o, select: () => Promise.resolve({ data: [{ id: "x" }], error: null }) }; return o; } };
});
/* Ziehen mit der Maus von Weltpunkt a nach b (Draufsicht), in Schritten. */
async function ziehe(p, von, nach, schritte){
  await p.mouse.move(von.x, von.y); await p.mouse.down();
  const k = schritte || 12;
  for(let i = 1; i <= k; i++){ await p.mouse.move(von.x + (nach.x - von.x) * i / k, von.y + (nach.y - von.y) * i / k); await p.waitForTimeout(8); }
  await p.mouse.up(); await p.waitForTimeout(60);
}
const mitte = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); if(!e) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, sel);
/* Griff-Punkt: die sichtbare Scheibe des Griffs (am Stiel neben der Ecke) */
const griff = (p, art) => mitte(p, '#spSvg [data-sp-griff="' + art + '"] .sp-griff-punkt');
const konfig = p => p.evaluate(() => JSON.parse(JSON.stringify(SAAL.konfigEntwurf || SAAL.konfig)));

(async () => {
  const br = await chromium.launch();

  console.log("\n══ 1 · Ansicht: Bedienen in 3D, Einrichten von oben ══");
  {
    const { ctx, p, pf } = await neu(br, 1280, 860);
    await stelleDb(p);
    const vorher = await p.evaluate(() => ({ a: SAAL.ansicht, gedrueckt: document.querySelector('[data-sp-wz="ansicht"]').getAttribute("aria-pressed") }));
    pruef(vorher.a === "3d" && vorher.gedrueckt === "false", "Bedienen beginnt im 3D-Bild, der Knopf „Draufsicht“ steht nicht gedrückt", JSON.stringify(vorher));
    const iso = await p.evaluate(() => window.__schirm(document.querySelector('#spSvg .sp-raum[data-sp-raum="Haupt-Raum"] .sp-boden')));
    pruef(new Set(iso.map(q => Math.round(q.x))).size === 4, "im 3D-Bild ist der Boden schräg (vier verschiedene x der Ecken)");
    await p.click('[data-sp-wz="einrichten"]'); await p.waitForTimeout(200);
    const plan = await p.evaluate(() => {
      const e = window.__schirm(document.querySelector('#spSvg .sp-raum[data-sp-raum="Haupt-Raum"] .sp-boden'));
      const xs = [...new Set(e.map(q => Math.round(q.x)))], ys = [...new Set(e.map(q => Math.round(q.y)))];
      return { a: SAAL.ansicht, gedrueckt: document.querySelector('[data-sp-wz="ansicht"]').getAttribute("aria-pressed"), xs, ys,
        verh: (Math.max(...e.map(q => q.x)) - Math.min(...e.map(q => q.x))) / (Math.max(...e.map(q => q.y)) - Math.min(...e.map(q => q.y))) };
    });
    pruef(plan.a === "plan" && plan.gedrueckt === "true", "Einrichten öffnet die Draufsicht, der Knopf steht gedrückt", JSON.stringify({ a: plan.a, g: plan.gedrueckt }));
    pruef(plan.xs.length === 2 && plan.ys.length === 2, "von oben ist der Boden ein achsparalleles Rechteck", JSON.stringify(plan.xs) + " " + JSON.stringify(plan.ys));
    pruef(nah(plan.verh, 12 / 9, 0.01), "Seitenverhältnis des gemalten Bodens = 12 : 9 m", plan.verh.toFixed(3));
    const ecken = await p.evaluate(() => window.__ecken(document.querySelector('#spSvg .sp-raum[data-sp-raum="Haupt-Raum"] .sp-boden'), 0));
    pruef(nah(ecken[0].x, 0, 0.05) && nah(ecken[0].y, 0, 0.05) && nah(ecken[2].x, 12, 0.05) && nah(ecken[2].y, 9, 0.05), "eigene Umkehr: Boden von (0|0) bis (12|9) m", JSON.stringify(ecken.map(q => [q.x.toFixed(2), q.y.toFixed(2)])));
    const gitter = await p.evaluate(() => {
      const d = document.querySelector('#spSvg .sp-raum[data-sp-raum="Haupt-Raum"] .sp-gitter').getAttribute("d"), m = [...d.matchAll(/M([\d.-]+) ([\d.-]+)L([\d.-]+) ([\d.-]+)/g)].map(x => x.slice(1).map(Number));
      const senk = m.filter(x => Math.abs(x[0] - x[2]) < 0.01).map(x => x[0]).sort((a, b) => a - b);
      return { n: senk.length, abst: senk.slice(1).map((x, i) => (x - senk[i]) / SAAL_U) };
    });
    pruef(gitter.n >= 9 && gitter.abst.every(a => nah(a, 1, 0.001) || nah(a, 2, 0.001)), "Raster in der Draufsicht: senkrechte Linien je 1 m (jede fünfte im zweiten Pfad)", gitter.n + " Linien");
    const tisch = await p.evaluate(() => { const e = window.__ecken(document.querySelector('#spSvg [data-sp-tisch="demo-t5"] .sp-oben'), 0); return { x: e.reduce((a, q) => a + q.x, 0) / e.length, y: e.reduce((a, q) => a + q.y, 0) / e.length }; });
    pruef(nah(tisch.x, 2.4, 0.15) && nah(tisch.y, 4.5, 0.15), "Tisch 5 (20 % / 50 %) steht von oben bei 2,4 / 4,5 m", tisch.x.toFixed(2) + " / " + tisch.y.toFixed(2));
    await p.click('[data-sp-wz="ansicht"]'); await p.waitForTimeout(150);
    const zurueck = await p.evaluate(() => ({ a: SAAL.ansicht, edit: SAAL.edit, xs: new Set(window.__schirm(document.querySelector('#spSvg .sp-raum[data-sp-raum="Haupt-Raum"] .sp-boden')).map(q => Math.round(q.x))).size }));
    pruef(zurueck.a === "3d" && zurueck.edit && zurueck.xs === 4, "der Knopf schaltet im Einrichten auf 3D (Einrichten bleibt offen)", JSON.stringify(zurueck));
    await p.click('[data-sp-wz="ansicht"]'); await p.waitForTimeout(150);
    pruef(await p.evaluate(() => SAAL.ansicht === "plan"), "… und wieder zurück in die Draufsicht");
    await p.click("[data-sp-abbrechen]"); await p.waitForTimeout(150);
    pruef(await p.evaluate(() => SAAL.ansicht === "3d" && !SAAL.edit), "Abbrechen: zurück zum Bedienen im 3D-Bild");
    pruef(await p.evaluate(() => window.__rpc.length === 0), "Umschalten schreibt nichts");
    const wz = await p.evaluate(() => { const r = document.querySelector('[data-sp-wz="ansicht"]').getBoundingClientRect(); return [r.width, r.height]; });
    pruef(wz[0] >= 44 && wz[1] >= 44, "Knopf „Draufsicht“ ≥ 44 px", wz.join("×"));
    pruef(pf.length === 0, "keine Seitenfehler", pf.join(" | "));
    await ctx.close();
  }

  console.log("\n══ 2 · Küche als eigener Raum ══");
  {
    const { ctx, p, pf } = await neu(br, 1280, 860);
    await stelleDb(p);
    await p.click('[data-sp-wz="einrichten"]'); await p.click('[data-sp-tab="bereiche"]');
    pruef(await p.evaluate(() => !!SAAL.konfigEntwurf.kuechenraum && !!document.querySelector('#spSvg [data-sp-ding="kraum"]')), "Voraussetzung: das Vorführhaus hat eine Küche als eigenen Raum, sie ist im Einrichten ziehbar");
    await p.click("[data-sp-kraum-weg]"); await p.waitForTimeout(80);
    pruef(await p.evaluate(() => !SAAL.konfigEntwurf.kuechenraum && !document.querySelector('#spSvg [data-sp-ding="kraum"]')), "„Küche entfernen“ nimmt den Raum weg");
    pruef(await p.evaluate(() => !!document.querySelector("#spEdit [data-sp-kraum-neu]")), "danach steht „＋ Küche als eigener Raum“ da");
    await p.click("#spEdit [data-sp-kraum-neu]"); await p.waitForTimeout(120);
    await p.evaluate(() => saalGebaeudeZeigen(false)); await p.waitForTimeout(60);
    const kr = await p.evaluate(() => {
      const kl = saalKraumLay(), e = window.__ecken(document.querySelector('#spSvg [data-sp-ding="kraum"] .sp-kraumboden'), 0);
      const x0 = Math.min(...e.map(q => q.x)), x1 = Math.max(...e.map(q => q.x)), y0 = Math.min(...e.map(q => q.y)), y1 = Math.max(...e.map(q => q.y));
      const raeume = saalLay().map(r => [r.ox, r.oy, r.ox + r.b, r.oy + r.t]);
      return { kl, gemalt: [x0, y0, x1, y1], ueber: raeume.filter(r => x0 < r[2] - 0.01 && x1 > r[0] + 0.01 && y0 < r[3] - 0.01 && y1 > r[1] + 0.01).length, tueren: kl.tueren.length, ding: SAAL.ding };
    });
    pruef(kr.kl && nah(kr.gemalt[2] - kr.gemalt[0], 4, 0.05) && nah(kr.gemalt[3] - kr.gemalt[1], 3, 0.05), "neue Küche: 4 × 3 m am gemalten Boden", JSON.stringify(kr.gemalt.map(v => v.toFixed(2))));
    pruef(kr.ueber === 0, "sie liegt außerhalb jedes Gastraums (keine Überschneidung)", kr.ueber);
    pruef(kr.tueren === 1 && kr.ding === "kraum", "sie bekommt gleich eine Tür und ist gewählt", JSON.stringify({ t: kr.tueren, d: kr.ding }));
    /* Ziehen am Körper: 3 m nach unten → 0,5-m-Raster */
    const k0 = await p.evaluate(() => { const kl = saalKraumLay(); return { ox: kl.ox, oy: kl.oy }; });
    const a = await p.evaluate(k => window.__bild(k.ox + 1, k.oy + 1.5), k0), b = await p.evaluate(k => window.__bild(k.ox + 1.3, k.oy + 1.5 + 3.2), k0);
    await ziehe(p, a, b);
    const k1 = await konfig(p);
    pruef(k1.kuechenraum.y === Math.round((k0.oy + 3.2) * 2) / 2 && k1.kuechenraum.x === Math.round((k0.ox + 0.3) * 2) / 2, "Ziehen am Körper verschiebt und rastet im 0,5-m-Raster", JSON.stringify({ x: k1.kuechenraum.x, y: k1.kuechenraum.y }));
    /* Größe am Punkt */
    const g = await griff(p, "kraum");
    await ziehe(p, g, { x: g.x + 2 * 24 * (await p.evaluate(() => SAAL.kamera.k)), y: g.y });
    const k2 = await konfig(p);
    pruef(k2.kuechenraum.b === 6 && k2.kuechenraum.t === 3, "der runde Punkt macht die Küche breiter (2 m → 6 × 3 m)", k2.kuechenraum.b + " × " + k2.kuechenraum.t);
    const g2 = await griff(p, "kraum");
    await ziehe(p, g2, { x: g2.x - 400, y: g2.y - 400 });
    const k3 = await konfig(p);
    pruef(k3.kuechenraum.b === 2 && k3.kuechenraum.t === 2, "nicht kleiner als 2 × 2 m", k3.kuechenraum.b + " × " + k3.kuechenraum.t);
    await p.evaluate(() => { SAAL.konfigEntwurf.kuechenraum = saalKuechenraum({ ...SAAL.konfigEntwurf.kuechenraum, b: 5, t: 3 }); saalNeuBauen(); });
    /* Drehen */
    await p.click('#spEdit [data-sp-drehen-knopf="kraum"]'); await p.waitForTimeout(60);
    const k4 = await konfig(p);
    pruef(k4.kuechenraum.b === 3 && k4.kuechenraum.t === 5, "↻ Drehen tauscht Breite und Tiefe (5 × 3 → 3 × 5)", k4.kuechenraum.b + " × " + k4.kuechenraum.t);
    pruef(await p.evaluate(() => document.activeElement && document.activeElement.dataset.spDrehenKnopf === "kraum"), "der Fokus bleibt auf „↻ Drehen“");
    /* Name */
    await p.fill("#spEdit [data-sp-kname]", '<img src=x onerror="window.__x=1">Koch"stube'); await p.dispatchEvent("#spEdit [data-sp-kname]", "change"); await p.waitForTimeout(60);
    const nm = await p.evaluate(() => ({ name: SAAL.konfigEntwurf.kuechenraum.name, img: !!document.querySelector("#spSvg img, #spSvg [onerror]"), x: window.__x, label: [...document.querySelectorAll("#spSvg .sp-kraumschild .sp-raumname")].map(t => t.textContent) }));
    pruef(!/[<>"]/.test(nm.name) && nm.name.length <= 24 && !nm.img && nm.x === undefined, "Name ohne < > \" und höchstens 24 Zeichen, nichts wird ausgeführt", JSON.stringify(nm));
    pruef(nm.label.length === 1 && nm.label[0] === nm.name, "das Schild unter der Küche zeigt den Namen als Text", JSON.stringify(nm.label));
    /* Höchstens eine Küche */
    await p.click('[data-sp-tab="masse"]');
    pruef(await p.evaluate(() => !document.querySelector("#spEdit [data-sp-kueche-neu]") && /eigener Raum/.test(document.getElementById("spEdit").textContent)), "mit Küchenraum gibt es keinen Knopf für eine zweite (offene) Küche");
    await p.click('[data-sp-tab="bereiche"]');
    pruef(await p.evaluate(() => !document.querySelector("#spEdit [data-sp-kraum-neu]")), "… und keinen zweiten „＋ Küche als eigener Raum“");
    /* Block → Raum */
    await p.evaluate(() => { SAAL.konfigEntwurf.kuechenraum = null; SAAL.konfigEntwurf.raeume[0] = saalRaum({ ...SAAL.konfigEntwurf.raeume[0], kueche: { x: 1, y: 1, b: 3.5, t: 2.5 } }); SAAL.editTab = "masse"; saalNeuBauen(); });
    pruef(await p.evaluate(() => !!document.querySelector("#spEdit [data-sp-kraum-umwandeln]") && !document.querySelector("#spEdit [data-sp-kueche-neu]")), "mit offener Küche im Raum: „In eigenen Raum umwandeln“, kein zweiter Block");
    await p.click("#spEdit [data-sp-kraum-umwandeln]"); await p.waitForTimeout(80);
    const um = await konfig(p);
    pruef(um.kuechenraum && um.kuechenraum.b === 3.5 && um.kuechenraum.t === 2.5 && um.raeume.every(r => !r.kueche), "Umwandeln: eigener Raum mit derselben Größe (3,5 × 2,5 m), der Block ist weg", JSON.stringify(um.kuechenraum));
    pruef(await p.evaluate(() => SAAL.editTab === "bereiche"), "… und der Reiter „Räume“ zeigt sie");
    await p.click("[data-sp-abbrechen]");
    /* 3D mit Namen und Wege-Linie zu einem Tisch in einem ANDEREN Raum */
    await p.evaluate(() => {
      const vor = m => new Date(Date.now() - m * 60000).toISOString();
      bestellungen.length = 0;
      bestellungen.push({ id: "w1", quelle: "tisch", status: "arbeit", tisch: "10", zeitpunkt: vor(15), kueche_fertig_um: vor(1), positionen: [{ name: "D", menge: 1, preis: 5 }], summe: 5 });
      bekannt.clear(); bestellungen.forEach(b => bekannt.add(b.id)); SAAL.sig = ""; zeichneAlles();
    });
    await p.waitForTimeout(200);
    const weg = await p.evaluate(() => {
      const el = document.querySelector("#spSvg .sp-weg-kraum"); if(!el) return null;
      const svg = document.getElementById("spSvg"), m = el.getScreenCTM();
      const pk = [...el.getAttribute("d").matchAll(/[ML]([\d.-]+) ([\d.-]+)/g)].map(x => { const q = svg.createSVGPoint(); q.x = +x[1]; q.y = +x[2]; const w = q.matrixTransform(m); return window.__welt(w.x, w.y, SAAL_BODEN + 0.03); });
      const kl = saalKraumLay(); return { pk, kl: { ox: kl.ox, oy: kl.oy }, name: [...document.querySelectorAll("#spSvg .sp-kraumschild .sp-raumname")].map(t => t.textContent) };
    });
    pruef(weg && weg.name[0] === "Küche", "im 3D-Bild steht die Küche als Raum mit ihrem Namen", weg && weg.name.join());
    pruef(weg && weg.pk.length === 2 && nah(weg.pk[0].x, 13.5, 0.1) && nah(weg.pk[0].y, 7.5, 0.1), "die Linie beginnt am Pass 0,5 m vor der Küchentür (13,5 / 7,5 m)", weg && JSON.stringify(weg.pk.map(q => [q.x.toFixed(2), q.y.toFixed(2)])));
    pruef(weg && nah(weg.pk[1].x, 18.8, 0.15) && nah(weg.pk[1].y, 3, 0.15), "… und endet an Tisch 10 auf der TERRASSE (18,8 / 3,0 m) — die Küche bedient alle Räume", weg && JSON.stringify(weg.pk[1]));
    await p.evaluate(() => { bestellungen[0].gebracht_um = new Date().toISOString(); bestellungen[0].status = "fertig"; SAAL.sig = ""; zeichneAlles(); });
    await p.waitForTimeout(150);
    pruef(await p.evaluate(() => !document.querySelector("#spSvg .sp-weg-kraum")), "nach „Gebracht“ keine Linie mehr");
    pruef(pf.length === 0, "keine Seitenfehler", pf.join(" | "));
    await ctx.close();
  }

  console.log("\n══ 3 · Türen und Eingang ══");
  {
    const { ctx, p, pf } = await neu(br, 1280, 860);
    await stelleDb(p);
    await p.click('[data-sp-wz="einrichten"]'); await p.click('[data-sp-tab="masse"]');
    const vorher = (await konfig(p)).raeume[0].tueren.length;
    await p.click('#spEdit [data-sp-tuer-neu="raum"]'); await p.waitForTimeout(80);
    let k = await konfig(p), t = k.raeume[0].tueren[vorher];
    pruef(k.raeume[0].tueren.length === vorher + 1 && t.wand === "v" && t.art === "tuer", "„＋ Tür“ legt eine Tür vorn an (es gibt schon einen Eingang → Art Tür)", JSON.stringify(t));
    pruef(await p.evaluate(n => SAAL.ding === "tuer:" + n, vorher), "die neue Tür ist gewählt");
    /* an die linke Wand ziehen */
    const art = "tuer:" + vorher;
    const von = await mitte(p, '#spSvg [data-sp-ding="' + art + '"] .sp-tuerflaeche'), nach = await p.evaluate(() => window.__bild(0.15, 3.03));
    await ziehe(p, von, nach, 16);
    k = await konfig(p); t = k.raeume[0].tueren[vorher];
    pruef(t.wand === "l" && nah(t.pos, 3.03 - t.b / 2, 0.06) && Math.abs(t.pos * 10 - Math.round(t.pos * 10)) < 1e-6, "an die linke Wand gezogen: sie rastet dort ein, Lage im 10-cm-Raster", JSON.stringify(t));
    /* bis über das Wandende ziehen → geklemmt */
    const v2 = await mitte(p, '#spSvg [data-sp-ding="' + art + '"] .sp-tuerflaeche'), n2 = await p.evaluate(() => window.__bild(0.05, 9.6));
    await ziehe(p, v2, n2);
    k = await konfig(p); t = k.raeume[0].tueren[vorher];
    pruef(t.wand === "l" && nah(t.pos + t.b, 9, 0.001), "über das Wandende gezogen: die Tür endet genau an der Ecke (geklemmt)", JSON.stringify(t));
    /* über die Ecke → andere Wand */
    const v3 = await mitte(p, '#spSvg [data-sp-ding="' + art + '"] .sp-tuerflaeche'), n3 = await p.evaluate(() => window.__bild(3, 0.1));
    await ziehe(p, v3, n3);
    k = await konfig(p); t = k.raeume[0].tueren[vorher];
    pruef(t.wand === "h", "zur Rückwand gezogen: sie wechselt die Wand", JSON.stringify(t));
    /* Breite am Punkt, begrenzt */
    const g = await griff(p, art), kk = await p.evaluate(() => SAAL.kamera.k);
    await ziehe(p, g, { x: g.x + 1.04 * 24 * kk, y: g.y });
    const b1 = (await konfig(p)).raeume[0].tueren[vorher].b;
    pruef(nah(b1, t.b + 1, 0.11), "der runde Punkt macht die Tür breiter (+1 m)", t.b + " → " + b1);
    const g2 = await griff(p, art);
    await ziehe(p, g2, { x: g2.x + 300, y: g2.y });
    pruef((await konfig(p)).raeume[0].tueren[vorher].b === 4, "nicht breiter als 4 m");
    const g3 = await griff(p, art);
    await ziehe(p, g3, { x: g3.x - 400, y: g3.y });
    pruef((await konfig(p)).raeume[0].tueren[vorher].b === 0.6, "nicht schmaler als 0,6 m");
    /* Art umschalten */
    const einV = await p.evaluate(() => document.querySelectorAll("#spSvg .sp-eingangtext").length);
    await p.click('#spEdit [data-sp-tuer-art="tuer:' + vorher + ':eingang"]'); await p.waitForTimeout(60);
    k = await konfig(p);
    pruef(k.raeume[0].tueren[vorher].art === "eingang" && await p.evaluate(() => document.querySelectorAll("#spSvg .sp-eingangtext").length) === einV + 1, "Art „Eingang“: das Wort „Eingang“ steht an der Tür");
    /* Draufsicht: Lücke + Schwung */
    const sym = await p.evaluate(n => {
      const g = document.querySelector('#spSvg [data-sp-ding="tuer:' + n + '"]'), d = document.querySelector('#spSvg .sp-raum[data-sp-raum="Haupt-Raum"] .sp-grundriss').getAttribute("d");
      const td = SAAL.konfigEntwurf.raeume[0].tueren[n], segs = [...d.matchAll(/M([\d.-]+) ([\d.-]+)L([\d.-]+) ([\d.-]+)/g)].map(x => x.slice(1).map(v => +v / SAAL_U));
      /* Rückwand (y = 0): deckt ein Wandstück den Bereich der Tür? */
      const deckt = segs.filter(s => Math.abs(s[1]) < 0.01 && Math.abs(s[3]) < 0.01).some(s => Math.min(s[0], s[2]) < td.pos + td.b - 0.02 && Math.max(s[0], s[2]) > td.pos + 0.02);
      return { bogen: g.querySelectorAll(".sp-tuerbogen").length, blatt: g.querySelectorAll(".sp-tuerblatt").length, deckt };
    }, vorher);
    pruef(sym.bogen >= 1 && sym.blatt >= 1, "Draufsicht: Türblatt und Schwung", JSON.stringify(sym));
    pruef(!sym.deckt, "Draufsicht: in der Wandlinie ist an der Tür eine Lücke");
    await p.click('[data-sp-wz="ansicht"]'); await p.waitForTimeout(100);
    const d3 = await p.evaluate(n => { const g = document.querySelector('#spSvg [data-sp-ding="tuer:' + n + '"]'); return { bogen: g.querySelectorAll(".sp-tuerbogen").length, schwelle: g.querySelectorAll(".sp-k-schwelle polygon").length }; }, vorher);
    pruef(d3.bogen === 0 && d3.schwelle === 3, "3D: keine Grundriss-Zeichen, die Tür ist eine Schwelle (Quader)", JSON.stringify(d3));
    await p.click('[data-sp-wz="ansicht"]'); await p.waitForTimeout(80);
    /* höchstens vier */
    for(let i = 0; i < 6; i++){ const b = await p.$('#spEdit [data-sp-tuer-neu="raum"]'); if(b){ await b.click(); await p.waitForTimeout(40); } }
    pruef((await konfig(p)).raeume[0].tueren.length === 4 && !(await p.$('#spEdit [data-sp-tuer-neu="raum"]')), "höchstens vier Türen je Raum — danach kein Knopf mehr", (await konfig(p)).raeume[0].tueren.length);
    await p.click('#spEdit [data-sp-tuer-weg="tuer:3"]'); await p.waitForTimeout(40);
    pruef((await konfig(p)).raeume[0].tueren.length === 3, "„Entfernen“ nimmt genau eine Tür weg");
    /* ↻ an der Tür: nächste Wand */
    const w0 = (await konfig(p)).raeume[0].tueren[0].wand;
    await p.click('#spEdit [data-sp-drehen-knopf="tuer:0"]'); await p.waitForTimeout(40);
    const w1 = (await konfig(p)).raeume[0].tueren[0].wand;
    pruef(({ h: "r", r: "v", v: "l", l: "h" })[w0] === w1, "↻ setzt die Tür an die nächste Wand im Uhrzeigersinn", w0 + " → " + w1);
    pruef(pf.length === 0, "keine Seitenfehler", pf.join(" | "));
    await ctx.close();
  }

  console.log("\n══ 4 · Wände und Trenner ══");
  {
    const { ctx, p, pf } = await neu(br, 1280, 860);
    await stelleDb(p);
    await p.click('[data-sp-wz="einrichten"]'); await p.click('[data-sp-tab="masse"]');
    const vorher = (await konfig(p)).raeume[0].waende.length;
    await p.click("#spEdit [data-sp-wand-neu]"); await p.waitForTimeout(60);
    let w = (await konfig(p)).raeume[0].waende[vorher];
    pruef(w && w.a === "x" && w.l === 3, "„＋ Wand“ legt eine 3-m-Wand quer durch die Raummitte", JSON.stringify(w));
    const art = "wand:" + vorher, von = await mitte(p, '#spSvg [data-sp-ding="' + art + '"] .sp-tuerflaeche');
    const kk = await p.evaluate(() => SAAL.kamera.k);
    await ziehe(p, von, { x: von.x + 1.04 * 24 * kk, y: von.y - 2.03 * 24 * kk });
    const w2 = (await konfig(p)).raeume[0].waende[vorher];
    pruef(nah(w2.x - w.x, 1, 0.001) && nah(w2.y - w.y, -2, 0.001), "Ziehen verschiebt im 10-cm-Raster (+1 m / −2 m)", JSON.stringify(w2));
    const g = await griff(p, art);
    await ziehe(p, g, { x: g.x + 600, y: g.y });
    const w3 = (await konfig(p)).raeume[0].waende[vorher];
    pruef(nah(w3.x + w3.l, 12, 0.001) && w3.x === w2.x, "der Punkt am Ende verlängert bis an die Wand, nicht darüber; der Anfang bleibt", JSON.stringify(w3));
    await p.click('#spEdit [data-sp-drehen-knopf="' + art + '"]'); await p.waitForTimeout(40);
    const w4 = (await konfig(p)).raeume[0].waende[vorher];
    pruef(w4.a === "y" && w4.y + w4.l <= 9 + 1e-9, "↻ Quer stellen: senkrecht, und sie bleibt im Raum (gekürzt)", JSON.stringify(w4));
    for(let i = 0; i < 6; i++){ const b = await p.$("#spEdit [data-sp-wand-neu]"); if(b){ await b.click(); await p.waitForTimeout(30); } }
    pruef((await konfig(p)).raeume[0].waende.length === 4 && !(await p.$("#spEdit [data-sp-wand-neu]")), "höchstens vier Wände je Raum");
    await p.click('[data-sp-wz="ansicht"]'); await p.waitForTimeout(100);
    const hoehe = await p.evaluate(n => {
      /* senkrechte Kante der Seitenfläche: Punkt 4 (unten) unter Punkt 1 (oben) */
      const g = document.querySelector('#spSvg [data-sp-ding="wand:' + n + '"] .sp-k-trenner .l'); const e = window.__schirm(g);
      return (e[3].y - e[0].y) / SAAL.kamera.k / SAAL_U;
    }, vorher);
    pruef(nah(hoehe, 1.1, 0.02), "3D: die Wand ist 1,1 m hoch (verdeckt keine Tische)", hoehe.toFixed(3));
    pruef(pf.length === 0, "keine Seitenfehler", pf.join(" | "));
    await ctx.close();
  }

  console.log("\n══ 5 · Bedienung: Tippen öffnet den Reiter, Tastatur, Finger ══");
  {
    const { ctx, p, pf } = await neu(br, 1280, 860);
    await stelleDb(p);
    await p.click('[data-sp-wz="einrichten"]');
    pruef(await p.evaluate(() => SAAL.editTab === "tische"), "Voraussetzung: Reiter „Tische“ offen");
    pruef(await p.evaluate(() => document.querySelectorAll('#spSvg [data-sp-griff^="tuer:"], #spSvg [data-sp-griff^="wand:"], #spSvg [data-sp-griff^="kraumtuer:"]').length === 0), "ohne Auswahl keine Griffe an Türen und Wänden (an Ecken drängten sich sonst die Punkte)");
    const tuer = await mitte(p, '#spSvg [data-sp-ding="tuer:0"] .sp-tuerflaeche');
    await p.mouse.click(tuer.x, tuer.y); await p.waitForTimeout(80);
    pruef(await p.evaluate(() => SAAL.editTab === "masse" && SAAL.ding === "tuer:0" && !!document.querySelector("#spEdit .sp-dingzeile.an")), "Tipp auf eine Tür: gewählt, Reiter „Einbauten“ offen, ihre Zeile hervorgehoben");
    pruef(await p.evaluate(() => [...document.querySelectorAll('#spSvg [data-sp-griff^="tuer:"], #spSvg [data-sp-griff^="wand:"], #spSvg [data-sp-griff^="drehen:tuer:"]')].map(g => g.dataset.spGriff).sort().join()) === "drehen:tuer:0,tuer:0", "… und genau ihre Griffe erscheinen (Breite, ↻)");
    await p.evaluate(() => saalGebaeudeZeigen(false)); await p.waitForTimeout(60);
    const kr = await p.evaluate(() => { const kl = saalKraumLay(); return window.__bild(kl.ox + kl.b - 0.5, kl.oy + kl.t - 0.3); });
    await p.mouse.click(kr.x, kr.y); await p.waitForTimeout(80);
    pruef(await p.evaluate(() => SAAL.editTab === "bereiche" && SAAL.ding === "kraum"), "Tipp auf die Küche: Reiter „Räume“");
    const ti = await mitte(p, '#spSvg [data-sp-tisch="demo-t6"] .sp-oben');
    await p.mouse.click(ti.x, ti.y); await p.waitForTimeout(80);
    pruef(await p.evaluate(() => SAAL.editTab === "tische" && SAAL.gewaehlt === "demo-t6"), "Tipp auf einen Tisch: Reiter „Tische“");
    /* Tastatur */
    await p.focus('#spSvg [data-sp-ding="tuer:0"]');
    const p0 = (await konfig(p)).raeume[0].tueren[0].pos;
    await p.keyboard.press("ArrowLeft"); await p.waitForTimeout(40);
    const k1 = await konfig(p);
    pruef(nah(k1.raeume[0].tueren[0].pos, p0 - 0.1, 0.001), "Pfeiltaste: die Tür geht 10 cm die Wand entlang", p0 + " → " + k1.raeume[0].tueren[0].pos);
    pruef(await p.evaluate(() => document.activeElement && document.activeElement.dataset.spDing === "tuer:0"), "der Fokus bleibt auf der Tür");
    await p.keyboard.press("r"); await p.waitForTimeout(40);
    pruef((await konfig(p)).raeume[0].tueren[0].wand === "l", "„R“ setzt sie an die nächste Wand (vorn → links)", (await konfig(p)).raeume[0].tueren[0].wand);
    pruef(pf.length === 0, "keine Seitenfehler", pf.join(" | "));
    await ctx.close();
  }
  {
    /* Finger (CDP) am Telefon */
    const { ctx, p, pf } = await neu(br, 390, 844, { hasTouch: true, isMobile: true });
    await stelleDb(p);
    await p.click('[data-sp-wz="einrichten"]');
    await p.evaluate(() => { const b = document.getElementById("spBuehne"); b.scrollIntoView({ block: "start", behavior: "instant" }); });
    await p.evaluate(() => { SAAL.zone = "Haupt-Raum"; saalAlles(false); });
    const cdp = await ctx.newCDPSession(p);
    const finger = async (a, b) => {
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: a.x, y: a.y }] });
      for(let i = 1; i <= 14; i++){ await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: a.x + (b.x - a.x) * i / 14, y: a.y + (b.y - a.y) * i / 14 }] }); await p.waitForTimeout(12); }
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await p.waitForTimeout(80);
    };
    const imBild = q => q && q.x > 0 && q.y > 0 && q.x < 390 && q.y < 844;
    const wv = await mitte(p, '#spSvg [data-sp-ding="wand:0"] .sp-tuerflaeche'), k = await p.evaluate(() => SAAL.kamera.k);
    pruef(imBild(wv), "Voraussetzung: die Wand liegt im Bild", JSON.stringify(wv));
    const w0 = (await konfig(p)).raeume[0].waende[0];
    await finger(wv, { x: wv.x + 2.02 * 24 * k, y: wv.y });
    const w1 = (await konfig(p)).raeume[0].waende[0];
    pruef(nah(w1.x - w0.x, 2, 0.001), "Finger: die Wand folgt 2 m nach rechts", w0.x + " → " + w1.x);
    const tv = await mitte(p, '#spSvg [data-sp-ding="tuer:0"] .sp-tuerflaeche');
    pruef(imBild(tv), "Voraussetzung: der Eingang liegt im Bild", JSON.stringify(tv));
    const t0 = (await konfig(p)).raeume[0].tueren[0];
    await finger(tv, { x: tv.x - 3.03 * 24 * k, y: tv.y });
    const t1 = (await konfig(p)).raeume[0].tueren[0];
    pruef(t1.wand === "v" && nah(t0.pos - t1.pos, 3, 0.15), "Finger: der Eingang gleitet 3 m an der Vorderwand entlang", t0.pos + " → " + t1.pos);
    await p.evaluate(() => saalGebaeudeZeigen(false)); await p.waitForTimeout(80);
    const kv = await p.evaluate(() => { const kl = saalKraumLay(); return { b: window.__bild(kl.ox + kl.b * 0.6, kl.oy + kl.t * 0.6), y: kl.oy }; }), k2 = await p.evaluate(() => SAAL.kamera.k);
    await finger(kv.b, { x: kv.b.x, y: kv.b.y - 3.1 * 24 * k2 });
    const kr = await konfig(p);
    pruef(nah(kr.kuechenraum.y, kv.y - 3.1, 0.26) && Number.isInteger(kr.kuechenraum.y * 2), "Finger: die Küche folgt gut 3 m nach oben und rastet im 0,5-m-Raster", kv.y + " → " + kr.kuechenraum.y);
    pruef(await p.evaluate(() => window.scrollY) >= 0 && pf.length === 0, "keine Seitenfehler", pf.join(" | "));
    await ctx.close();
  }

  console.log("\n══ 6 · Nutzlast, alte Funktion, Neuladen ══");
  {
    const { ctx, p, pf } = await neu(br, 1280, 860);
    await stelleDb(p);
    await p.click('[data-sp-wz="einrichten"]'); await p.click('[data-sp-tab="bereiche"]');
    await p.fill("#spEdit [data-sp-kname]", "Küche Süd"); await p.dispatchEvent("#spEdit [data-sp-kname]", "change"); await p.waitForTimeout(60);
    await p.click("[data-sp-speichern]"); await p.waitForTimeout(150);
    const a = await p.evaluate(() => window.__rpc[0]);
    const d = a && a.a.p_daten;
    pruef(d && Object.keys(d).sort().join() === "kuechenraum,raeume,stufen,zonen", "Nutzlast: zonen, stufen, raeume, kuechenraum", d && Object.keys(d).join());
    pruef(d && Object.keys(d.kuechenraum).sort().join() === "b,name,t,tueren,x,y", "Küchenraum mit genau x, y, b, t, name, tueren", d && JSON.stringify(d.kuechenraum));
    pruef(d && Object.keys(d.raeume[0]).sort().join() === "b,t,theken,tueren,waende,x,y", "Haupt-Raum mit tueren und waende — und ohne Küchenblock", d && Object.keys(d.raeume[0]).join());
    pruef(d && Object.keys(d.raeume[1]).sort().join() === "b,t,theken,tueren,x,y", "Terrasse: Türen ja, KEINE leere Liste „waende“", d && Object.keys(d.raeume[1]).join());
    pruef(d && Object.keys(d.raeume[0].tueren[0]).sort().join() === "art,b,pos,wand" && Object.keys(d.raeume[0].waende[0]).sort().join() === "a,l,x,y", "Tür mit genau wand, pos, b, art; Wand mit genau x, y, l, a");
    /* Neuladen (§8.1m) */
    const nl = await p.evaluate(async daten => {
      db = { from: tab => tab === "saal_einstellungen"
        ? { select: () => { const o = { eq: () => o, maybeSingle: () => Promise.resolve({ data: { daten }, error: null }) }; return o; } }
        : { select: () => { const o = { eq: () => o, order: () => o, then: f => f({ data: [{ id: "t-1", nummer: "1", aktiv: true, x: 50, y: 50, form: "rund", plaetze: 4, zone: "Haupt-Raum" }], error: null }) }; return o; } } };
      await saalLaden("b-1");
      return { k: SAAL.konfig.kuechenraum, t: SAAL.konfig.raeume[0].tueren.length, w: SAAL.konfig.raeume[0].waende.length, gemalt: document.querySelectorAll("#spSvg .sp-tuer").length, kraum: !!document.querySelector("#spSvg .sp-kraum") };
    }, d);
    pruef(nl.k && nl.k.name === d.kuechenraum.name && nl.t === d.raeume[0].tueren.length && nl.w === d.raeume[0].waende.length && nl.kraum && nl.gemalt === 4, "nach dem Neuladen stehen Küchenraum, Türen und Wände wieder da (gemalt)", JSON.stringify(nl));
    pruef(pf.length === 0, "keine Seitenfehler", pf.join(" | "));
    await ctx.close();
  }
  {
    /* Ohne Neues: keine neuen Schlüssel; alte Funktion → Satz */
    const { ctx, p } = await neu(br, 1280, 860);
    await p.evaluate(async () => {
      window.__rpc = []; demo = false; betriebId = "b-1";
      const daten = { zonen: ["Haupt-Raum"], raeume: [{ b: 12, t: 8, x: null, y: null, theken: [] }] };
      db = { from: tab => tab === "saal_einstellungen"
        ? { select: () => { const o = { eq: () => o, maybeSingle: () => Promise.resolve({ data: { daten }, error: null }) }; return o; } }
        : { select: () => { const o = { eq: () => o, order: () => o, then: f => f({ data: [{ id: "t-1", nummer: "1", aktiv: true, x: 50, y: 50, form: "rund", plaetze: 4, zone: "Haupt-Raum" }], error: null }) }; return o; } } };
      await saalLaden("b-1");
      db.rpc = (fn, a) => { window.__rpc.push({ fn, a: JSON.parse(JSON.stringify(a)) }); return Promise.resolve(window.__antwort); };
    });
    await p.click('[data-sp-wz="einrichten"]'); await p.click('[data-sp-tab="bereiche"]');
    await p.click("#spEdit [data-sp-genau] > summary");
    await p.fill('#spEdit [data-sp-rm="b"]', "13"); await p.waitForTimeout(60);
    await p.evaluate(() => { window.__antwort = { data: { ok: true }, error: null }; });
    await p.click("[data-sp-speichern]"); await p.waitForTimeout(150);
    const a = await p.evaluate(() => window.__rpc[0] && window.__rpc[0].a.p_daten);
    pruef(a && !("kuechenraum" in a) && Object.keys(a.raeume[0]).sort().join() === "b,t,theken,x,y", "ohne Küchenraum, Türen, Wände: genau die alten Schlüssel (der alte Weg bleibt gangbar)", a && JSON.stringify(a));
    await p.click('[data-sp-wz="einrichten"]'); await p.click('[data-sp-tab="bereiche"]');
    await p.click("#spEdit [data-sp-kraum-neu]");
    await p.evaluate(() => { window.__antwort = { data: { ok: false, grund: "form" }, error: null }; });
    await p.click("[data-sp-speichern]"); await p.waitForTimeout(150);
    const satz = await p.evaluate(() => ({ t: document.getElementById("spEditMeldung").textContent, edit: SAAL.edit }));
    pruef(/migration-saal-raeume\.sql/.test(satz.t) && satz.edit, "die alte Funktion lehnt ab → Satz mit dem Namen der Migration, das Einrichten bleibt offen", satz.t);
    await ctx.close();
  }

  console.log("\n══ 7 · Kaputte Werte beim Laden ══");
  {
    const { ctx, p } = await neu(br, 1280, 860);
    const k = await p.evaluate(() => {
      const t = (w, pos, b, art) => ({ wand: w, pos, b, art });
      return saalKonfig({ zonen: ["A"], raeume: [{ b: 10, t: 8, kueche: { x: 1, y: 1, b: 2, t: 2 },
        tueren: [t("x", 1, 1, "tuer"), t("l", 7.5, 1, "tuer"), t("v", 1, 9, "eingang"), t("h", 1, 1, "fenster"), t("r", 1, 1, "tuer"), t("h", 3, 1, "tuer"), "kaputt"],
        waende: [{ x: 1, y: 1, l: 3, a: "z" }, { x: 9, y: 1, l: 5, a: "x" }, { x: 1, y: 7, l: 5, a: "y" }, null] }],
        kuechenraum: { b: 40, t: 1, name: '<img src=x onerror=1>K"üche', tueren: [t("l", 0, 1, "tuer"), t("r", 0, 1, "tuer"), t("h", 0, 1, "tuer")] } });
    });
    const r = k.raeume[0];
    pruef(r.tueren.length === 4 && !r.tueren.some(x => !["h", "v", "l", "r"].includes(x.wand)), "unbekannte Wand und Unsinn fallen weg, höchstens vier Türen", JSON.stringify(r.tueren));
    pruef(r.tueren.find(x => x.wand === "l").pos === 7, "Tür über das Wandende (links 8 m) wird an die Ecke geklemmt (7 + 1 = 8)", JSON.stringify(r.tueren.find(x => x.wand === "l")));
    pruef(r.tueren.find(x => x.wand === "v").b === 4, "zu breite Tür auf 4 m begrenzt");
    pruef(r.tueren.find(x => x.wand === "h").art === "tuer", "unbekannte Art → Tür");
    pruef(r.waende.length === 2 && r.waende.every(w => w.a === "x" || w.a === "y"), "schräge Wand (Achse z) und Unsinn fallen weg", JSON.stringify(r.waende));
    pruef(r.waende[0].x + r.waende[0].l <= 10 && r.waende[1].y + r.waende[1].l <= 8, "Wände bleiben im Raum (geklemmt)", JSON.stringify(r.waende));
    pruef(r.kueche === null && k.kuechenraum && k.kuechenraum.b === 30 && k.kuechenraum.t === 2, "Küchenraum UND Block: der Raum gewinnt, der Block fällt weg; Größe 2–30 m", JSON.stringify({ blk: r.kueche, kr: [k.kuechenraum.b, k.kuechenraum.t] }));
    pruef(!/[<>"]/.test(k.kuechenraum.name) && k.kuechenraum.tueren.length === 2, "Name ohne < > \", höchstens zwei Türen am Küchenraum", JSON.stringify(k.kuechenraum));
    await ctx.close();
  }

  console.log("\n══ 8 · Maße: 360/1280 px, hell und dunkel ══");
  for(const [breite, hoch] of [[360, 780], [1280, 860]]){
    for(const hell of [false, true]){
      const { ctx, p, pf } = await neu(br, breite, hoch);
      if(hell) await p.evaluate(() => { document.body.classList.add("hell"); SAAL.sig = ""; saalZeichnen(); });
      await p.click('[data-sp-wz="einrichten"]');
      for(const tab of ["bereiche", "masse"]){
        await p.click('[data-sp-tab="' + tab + '"]'); await p.waitForTimeout(60);
        const m = await p.evaluate(() => {
          const lum = c => { const srgb = /^color\(srgb/.test(c); const v = c.replace(/^color\(srgb/, "").match(/[\d.]+/g).slice(0, 3).map(Number).map(x => srgb ? x : x / 255).map(x => x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4)); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
          const grund = el => { for(let e = el; e; e = e.parentElement){ const c = getComputedStyle(e).backgroundColor; if(c && !/rgba\(0, 0, 0, 0\)|transparent/.test(c) && !/, 0\)$/.test(c) && !/\/ 0\)$/.test(c)) return c; } return "rgb(0,0,0)"; };
          const kon = el => { const a = lum(getComputedStyle(el).color), b = lum(grund(el)); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); };
          const knoepfe = [...document.querySelectorAll("#spEdit button")].filter(b => b.offsetParent).map(b => b.getBoundingClientRect()).filter(r => r.width > 0);
          const texte = [...document.querySelectorAll("#spEdit .sp-dingzeile > span, #spEdit .sp-regel")].filter(e => e.offsetParent);
          const felder = [...document.querySelectorAll("#spEdit input.sp-text")].filter(e => e.offsetParent).map(i => parseFloat(getComputedStyle(i).fontSize));
          return { klein: knoepfe.filter(r => r.height < 44 || r.width < 44).length, n: knoepfe.length, kon: Math.min(...texte.map(kon)), nt: texte.length, felder: Math.min(16, ...felder), ueber: document.documentElement.scrollWidth - document.documentElement.clientWidth };
        });
        const name = breite + " px " + (hell ? "hell" : "dunkel") + " · " + tab;
        pruef(m.n > 3 && m.klein === 0, name + ": jeder Knopf ≥ 44 × 44 px", m.klein + " von " + m.n);
        pruef(m.nt > 0 && m.kon >= 4.5, name + ": Schrift der Zeilen ≥ 4,5:1", m.kon.toFixed(2));
        pruef(m.felder >= 16 && m.ueber <= 0, name + ": Felder 16 px, kein Überlauf", JSON.stringify({ f: m.felder, u: m.ueber }));
      }
      const halo = await p.evaluate(() => {
        const e = document.querySelector("#spSvg .sp-eingangtext"); if(!e) return null;
        const lum = c => { const srgb = /^color\(srgb/.test(c); const v = c.replace(/^color\(srgb/, "").match(/[\d.]+/g).slice(0, 3).map(Number).map(x => srgb ? x : x / 255).map(x => x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4)); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
        const cs = getComputedStyle(e), a = lum(cs.fill), b = lum(cs.stroke); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      });
      pruef(halo != null && halo >= 4.5, breite + " px " + (hell ? "hell" : "dunkel") + ": „Eingang“ hebt sich von seinem Hof ab ≥ 4,5:1", halo && halo.toFixed(2));
      pruef(pf.length === 0, "keine Seitenfehler", pf.join(" | "));
      await ctx.close();
    }
  }
  {
    const { ctx, p } = await neu(br, 1280, 860, { reducedMotion: "reduce" });
    await p.click('[data-sp-wz="einrichten"]');
    pruef(await p.evaluate(() => [...document.querySelectorAll("#spSvg .sp-tuer, #spSvg .sp-trenner, #spSvg [data-sp-ding=kraum]")].every(e => e.getAnimations({ subtree: true }).length === 0)), "reduzierte Bewegung: Türen, Wände, Küche bewegen sich nicht");
    await ctx.close();
  }

  await br.close();
  console.log("\n" + (fehler ? fehler + " von " + n + " Proben ROT." : "Alle " + n + " Proben grün."));
  process.exit(fehler ? 1 : 0);
})();
