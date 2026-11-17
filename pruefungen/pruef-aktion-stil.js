/* ═══════════════════════════════════════════════════════════════════
   PRÜFUNG · Aussehen der Aktion des Tages (hub_stil.aktion, 17.11.)

     node erzeuger/erzeuge-hub.js --alle
     HUB_BASIS=<dist des alten Stands> NODE_PATH=$(npm root -g) node pruefungen/pruef-aktion-stil.js
     (HUB_DIST= / ADMIN_DATEI= / VORLAGE= für Gegenbeweise)

   Anlass (Nutzer 17.11.): Stil-Vorlagen für die Aktion mit Breite, Größe und Platz; Vorlage „Funke“: roter Knopf mit langsamem
   LED-Lauf am Rand, im Blatt das Bild groß mit SALE-Szene, der Preis rot mit schnellerem Randlicht, ab und zu fährt etwas aus dem
   Rand wie elektrisch geladen; dazu drei weitere (Neon, Etikett, Glanz). Entscheidung des Nutzers: „SALE ohne Zahl“ — es bleibt bei
   Variante A (Rechtsbericht R3): nur der Aktionspreis, kein Prozentsatz, kein Streichpreis.
   Ehrliche Grenzen: kopfloses Chromium, Testbilder; ob das Wort „Sale“ schon eine Ermäßigung „bekanntgibt“, ist rechtlich offen.
   ═══════════════════════════════════════════════════════════════════ */
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const { oeffneHub, EIMER, BETRIEB, BILD } = require("./werkzeug/start-hub");
const OBEN = path.resolve(__dirname, "..");
const DIST = process.env.HUB_DIST || path.join(OBEN, "dist");
const BASIS = process.env.HUB_BASIS || "";
const ADMIN = process.env.ADMIN_DATEI || path.join(OBEN, "seiten", "admin.html");
const VORLAGE = process.env.VORLAGE || path.join(OBEN, "vorlagen", "hub.vorlage.html");
const VORSCHAU_BASIS = "https://omoteno.test/h/";
let ok = 0, rot = 0;
const pruef = (b, t, d) => { if(b) ok++; else rot++; console.log((b ? "  ok   " : "  ROT  ") + t + (!b && d !== undefined ? "  → " + JSON.stringify(d).slice(0, 320) : "")); };
const warte = ms => new Promise(r => setTimeout(r, ms));
const VORLAGEN = ["funke", "neon", "etikett", "glanz"];
const MIT_FOTO = "Banane Erdbeere";

async function hub(b, opt = {}){
  const h = await oeffneHub(b, Object.assign({ dist: DIST, haus: "chocolamour", breite: 390, hoehe: 844 }, opt,
    { hubstil: opt.stil === undefined ? undefined : { aktion: opt.stil } }));
  await h.p.evaluate(g => { aktionen = [{ id: "p", gericht_name: g, titel: null, preis_alt: 12.9, preis_neu: 8.9, bis: new Date(Date.now() + 7260e3).toISOString() }];
    aktionKnopfAbgleichen(); }, opt.gericht || MIT_FOTO);
  await h.p.waitForTimeout(500);
  return h;
}
const auf = async p => { await p.evaluate(() => document.getElementById("aktionTaste").click()); await p.waitForTimeout(900); };
const LESEN = () => {
  const k = document.getElementById("aktionKnopf"), t = document.getElementById("aktionTaste"), b = document.getElementById("aktionBlatt");
  const r = e => { const q = e.getBoundingClientRect(); return { l: q.left, r: q.right, o: q.top, u: q.bottom, w: q.width, h: q.height }; };
  return { taste: r(t), blatt: r(b), vw: innerWidth, vh: innerHeight, leiste: festeLeistenOben(), ueber: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    an: b.classList.contains("an"), text: b.innerText, ds: Object.assign({}, k.dataset) };
};
/* Farbpaare mit festem Grund (die Vorlagen malen deckende Flächen) — Alpha wird ignoriert, deshalb nur deckende Gründe zählen. */
const KONTRAST = () => {
  const zahl = s => (String(s).match(/[\d.]+/g) || []).map(Number);
  const k = c => { c /= 255; return c <= .03928 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4); };
  const L = p => .2126 * k(p[0]) + .7152 * k(p[1]) + .0722 * k(p[2]);
  const v = (a, b) => { const x = L(a), y = L(b); return +((Math.max(x, y) + .05) / (Math.min(x, y) + .05)).toFixed(2); };
  const grund = el => { for(let e = el; e; e = e.parentElement){ const c = zahl(getComputedStyle(e).backgroundColor); if(c.length === 3 || (c.length === 4 && c[3] >= .99)) return c; } return [255, 255, 255]; };
  const aus = [];
  const paar = (sel, grundVon) => document.querySelectorAll(sel).forEach(el => { if(!el.getClientRects().length) return;
    const g = grundVon ? grundVon(el) : grund(el); aus.push([sel, v(zahl(getComputedStyle(el).color), g)]); });
  paar("#aktionTaste .ak-zeit"); paar("#aktionTaste .ak-kname"); paar("#aktionTaste .ak-zeichen");
  /* Das Wort steht auf dem FOTO — gemessen wird nur gegen eine deckende Fläche des Bandes selbst; ist es durchsichtig, gilt der
     schlechteste Fall eines hellen Fotos (Weiß). Gegen die Bühne dahinter zu messen, hieß: das Foto übersehen (Gegenbeweis A3). */
  paar("#aktionBlatt .ak-band .ak-wort", el => { const c = zahl(getComputedStyle(el.closest(".ak-band")).backgroundColor);
    return c.length === 3 || (c.length === 4 && c[3] >= .99) ? c.slice(0, 3) : [255, 255, 255]; });
  const zacke = document.querySelector("#aktionBlatt .ak-zacke");
  paar("#aktionBlatt .ak-preisfeld .ak-preis b", el => zacke ? zahl(getComputedStyle(zacke).fill) : grund(el));
  paar("#aktionBlatt .ak-unter .ak-titel"); paar("#aktionBlatt .ak-unter .ak-name"); paar("#aktionBlatt .ak-unter .ak-rest");
  return aus;
};

(async () => {
  const b = await chromium.launch();

  console.log("\n══ 1 · Geteilter Block, Positivliste ══");
  {
    const a = fs.readFileSync(ADMIN, "utf8"), h = fs.readFileSync(VORLAGE, "utf8");
    const blk = s => { const i = s.indexOf("/* ══ AKTIONSSTIL (17.11.)"), j = s.indexOf("/* ══ Ende AKTIONSSTIL ══ */"); return i >= 0 && j > i ? s.slice(i, j) : null; };
    pruef(blk(a) && blk(a) === blk(h), "Block AKTIONSSTIL: Board = Hub Zeichen für Zeichen");
    const x = await hub(b, {});
    const r = await x.p.evaluate(() => ({
      gift: aktionStilSauber({ v: "funke", b: "<b>", g: "riesig", p: "mitte", w: "aktion\"", fremd: 1 }),
      vorgabe: aktionStilSauber({ v: "klassisch", b: "kompakt", g: "normal", p: "rechts", w: "sale" }),
      text: aktionStilSauber("funke"), liste: aktionStilSauber(["funke"]), erbe: aktionStilSauber(Object.create({ v: "neon" })) }));
    pruef(JSON.stringify(r.gift) === '{"v":"funke","p":"mitte"}', "nur bekannte Werte; Auszeichnung, Unbekanntes, Anführungszeichen, fremde Schlüssel fallen weg", r.gift);
    pruef(r.vorgabe === null && r.text === null && r.liste === null && r.erbe === null, "nur Vorgaben, Text, Liste, Geerbtes → keine Wahl", r);
    await x.ctx.close();
  }

  console.log("\n══ 2 · Ohne Wahl wie vorher ══");
  const fang = p => p.evaluate(() => document.getElementById("aktionKnopf").outerHTML + document.getElementById("aktionBlatt").outerHTML);
  for(const haus of ["chocolamour", "blend", "nordstern", "minhkeey", "piugusto"]){
    const n = await hub(b, { haus }); const neu = await fang(n.p); await n.ctx.close();
    for(const [was, stil] of [["Text", "funke"], ["nur Vorgaben", { v: "klassisch", p: "rechts" }], ["Unbekanntes", { v: "<img>", b: 3 }]]){
      const u = await hub(b, { haus, stil }); const s = await fang(u.p); await u.ctx.close();
      pruef(s === neu, haus + ": " + was + " = wie ohne Wahl");
    }
    if(BASIS){ const a = await hub(b, { haus, dist: BASIS }); const alt = await fang(a.p); await a.ctx.close();
      pruef(neu.length > 200 && neu === alt, haus + ": Knopf und Blatt ohne Wahl Zeichen für Zeichen wie der alte Stand"); }
  }
  if(!BASIS) console.log("  (HUB_BASIS fehlt — Vergleich mit dem alten Stand übersprungen)");

  console.log("\n══ 3 · Jede Vorlage: Szene, Preis, Lesbarkeit ══");
  for(const v of VORLAGEN){
    for(const [licht, extra] of [["", {}], ["schwarz", { b: "pille", w: "aktion" }]]){
      const x = await hub(b, { stil: Object.assign({ v }, extra), farbe: licht || undefined });
      await auf(x.p);
      const m = await x.p.evaluate(LESEN);
      const tag = v + (licht ? " dunkel" : "") + (extra.b ? " · " + extra.b : "");
      pruef(m.ds.akV === v && m.an, tag + ": Vorlage gesetzt, Blatt offen", m.ds);
      const sz = await x.p.evaluate(() => { const i = document.querySelector("#aktionBlatt .ak-bild img"), w = document.querySelector("#aktionBlatt .ak-wort");
        const st = [...document.querySelectorAll("#aktionBlatt *")].some(e => /line-through/.test(getComputedStyle(e).textDecorationLine));
        return { foto: !!(i && i.complete && i.naturalWidth > 0), wort: w ? w.innerText.replace(/\s+/g, "") : "", streich: st,
          preis: (document.querySelector("#aktionBlatt .ak-preisfeld b") || {}).textContent }; });
      pruef(sz.foto, tag + ": Voraussetzung — das Foto des Gerichts ist geladen", sz);
      pruef(sz.wort === (extra.w === "aktion" ? "AKTION" : "SALE"), tag + ": das Wort steht in der Szene", sz.wort);
      pruef(!/[%−]/.test(m.text) && !/12,90/.test(m.text) && !sz.streich && sz.preis === "8,90 €", tag + ": R3 — nur der Aktionspreis, kein %, kein −, kein alter Preis, nichts durchgestrichen", [m.text.slice(0, 120), sz]);
      const k = await x.p.evaluate(KONTRAST);
      const schwach = k.filter(([, z]) => z < 4.5);
      pruef(k.length >= 6 && !schwach.length, tag + ": jede Schrift ≥ 4,5:1 auf ihrer Fläche (" + k.length + " Stellen)", schwach);
      pruef(m.blatt.l >= 0 && m.blatt.r <= m.vw && m.blatt.o >= 0 && m.ueber <= 0, tag + ": Blatt ganz im Bild, kein Überlauf", m);
      const schwarz = await x.p.evaluate(() => [...document.querySelectorAll(".ak-sym svg *, .ak-funke svg *, .ak-zeichen svg *, svg.ak-zacke *")].filter(e => e.getClientRects().length &&
        getComputedStyle(e).fill === "rgb(0, 0, 0)").length);
      pruef(!schwarz, tag + ": keine der neuen Zeichnungen füllt schwarz (§8.1e)", schwarz);
      await x.ctx.close();
    }
  }
  {
    const x = await hub(b, { stil: { v: "funke" }, gericht: "Gibt es nicht" });
    await auf(x.p);
    const o = await x.p.evaluate(() => { const bi = document.querySelector("#aktionBlatt .ak-bild"); return { ohne: bi.classList.contains("ak-ohne"), img: !!bi.querySelector("img"),
      grund: getComputedStyle(bi).backgroundColor }; });
    pruef(o.ohne && !o.img && !/rgba\(0, 0, 0, 0\)|transparent/.test(o.grund), "ohne Foto: eine gezeichnete Fläche mit eigener Grundfarbe, kein leeres Bild", o);
    await x.ctx.close();
  }

  {
    const x = await hub(b, { stil: { v: "funke" } });
    await x.p.evaluate(() => { HUBSTIL = Object.assign({}, HUBSTIL, { aktion: { v: "glanz", w: "angebot" } }); aktionKnopfAbgleichen(); });
    await x.p.waitForTimeout(200);
    const r = await x.p.evaluate(() => ({ v: document.getElementById("aktionKnopf").dataset.akV, wort: (document.querySelector("#aktionBlatt .ak-wort") || {}).textContent }));
    pruef(r.v === "glanz" && r.wort === "Angebot", "eine neue Wahl gilt ohne Neuladen (der Stil steht in der Signatur des Abgleichs)", r);
    await x.ctx.close();
  }

  console.log("\n══ 4 · Breite, Größe, Platz ══");
  for(const [breite, sprache] of [[320, ""], [390, ""], [430, ""], [390, "ar"]]){
    for(const v of VORLAGEN){
      for(const st of [{ b: "kompakt" }, { b: "pille", g: "gross", p: "links" }, { b: "breit", g: "klein" }, { p: "mitte" }]){
        const stil = Object.assign({ v }, st); if(stil.b === "kompakt") delete stil.b;
        const x = await hub(b, { stil, breite, sprache: sprache || undefined });
        const m = await x.p.evaluate(LESEN);
        const tag = v + " " + JSON.stringify(st) + " · " + breite + (sprache ? " ar" : "");
        const ok1 = m.taste.l >= 0 && m.taste.r <= m.vw && m.taste.h >= 44 && m.taste.w >= 44 && m.ueber <= 0 && m.taste.u <= m.leiste + 1;
        let lage = true;
        if(st.p === "links") lage = sprache ? m.taste.r > m.vw - 30 : m.taste.l < 30;
        if(st.p === "mitte") lage = Math.abs((m.taste.l + m.taste.r) / 2 - m.vw / 2) < 2;
        if(!st.p && st.b !== "breit") lage = sprache ? m.taste.l < 30 : m.taste.r > m.vw - 30;
        if(st.b === "breit") lage = m.taste.w > m.vw - 60;
        pruef(ok1 && lage, tag + ": im Bild, ≥ 44 px, über jeder Leiste, am gewählten Platz", m.taste);
        await x.ctx.close();
      }
    }
  }
  {
    const x = await hub(b, { stil: { v: "etikett", p: "links" } });
    await x.p.evaluate(() => { const t = document.getElementById("tourPille"); if(t){ t.hidden = false; } aktionKnopfSig = ""; aktionKnopfAbgleichen(); });
    await x.p.waitForTimeout(300);
    const r = await x.p.evaluate(() => { const t = document.getElementById("tourPille").getBoundingClientRect(), k = document.getElementById("aktionTaste").getBoundingClientRect();
      return { tp: t.height > 0, ueber: k.bottom <= t.top + 1 }; });
    pruef(r.tp && r.ueber, "links: mit der Pille „Anleitung“ steht die Aktion darüber, nicht darauf", r);
    await x.ctx.close();
  }

  console.log("\n══ 5 · Bewegung ══");
  for(const v of VORLAGEN){
    const x = await hub(b, { stil: { v } });
    await auf(x.p);
    const a = await x.p.evaluate(() => {
      const els = [...document.querySelectorAll("#aktionKnopf, #aktionKnopf *, #aktionBlatt, #aktionBlatt *")];
      const anim = els.flatMap(e => e.getAnimations({ subtree: false }));
      const props = new Set(); anim.forEach(an => { try{ (an.effect.getKeyframes() || []).forEach(k => Object.keys(k).forEach(p => { if(!["offset", "easing", "composite", "computedOffset"].includes(p)) props.add(p); })); }catch(e){} });
      return { n: anim.length, props: [...props], licht: anim.some(an => an.animationName === "akLauf" && an.playState === "running") };
    });
    pruef(a.n > 0 && a.props.every(p => p === "transform" || p === "opacity"), v + ": nur transform/opacity", a.props);
    pruef(a.licht, v === "etikett" ? v + ": Randlicht am Knopf läuft" : v + ": Randlicht läuft", a);
    await x.ctx.close();
  }
  {
    const x = await hub(b, { stil: { v: "funke" } });
    await auf(x.p);
    const proben = [];
    for(let i = 0; i < 40; i++){ proben.push(await x.p.evaluate(() => Math.max(...[...document.querySelectorAll("#aktionBlatt .ak-funke")].map(e => +getComputedStyle(e).opacity)))); await warte(200); }
    const hell = proben.filter(o => o > .5).length, dunkel = proben.filter(o => o < .05).length;
    pruef(hell >= 1 && dunkel >= proben.length * .5, "Funke: die Blitze springen ab und zu aus dem Rand — meist unsichtbar, manchmal da (" + hell + " von 40)", proben.map(o => o.toFixed(1)).join(" "));
    const tf = await x.p.evaluate(() => getComputedStyle(document.querySelector(".aktion-knopf .ak-licht")).animationDuration + " / " +
      getComputedStyle(document.querySelector("#aktionBlatt .ak-preisfeld .ak-licht")).animationDuration);
    const [kn, pr] = tf.split(" / ").map(parseFloat);
    pruef(kn > pr * 1.8, "Funke: Randlicht am Preis läuft schneller als am Knopf", tf);
    const uhr = await x.p.evaluate(async () => { const e = document.querySelector('#aktionBlatt [data-akt-bis]'), t0 = e.textContent; await new Promise(r => setTimeout(r, 1300));
      return { gleich: e === document.querySelector('#aktionBlatt [data-akt-bis]'), t0, t1: e.textContent }; });
    pruef(uhr.gleich, "die Zeit läuft am selben Element (kein Neuaufbau, §4.2)", uhr);
    await x.p.evaluate(() => document.querySelector("#aktionBlatt .sofort").click()); await x.p.waitForTimeout(200);
    const m = await x.p.evaluate(n => merk[n] && merk[n].p, MIT_FOTO);
    pruef(m === "8,90 €", "„+“ in der Szene legt das Gericht zum Aktionspreis in die Auswahl", m);
    await x.ctx.close();
  }
  for(const v of VORLAGEN){
    const x = await hub(b, { stil: { v }, reduziert: true });
    await auf(x.p);
    const r = await x.p.evaluate(() => ({ lauf: [...document.querySelectorAll("#aktionKnopf *, #aktionBlatt *")].flatMap(e => e.getAnimations({ subtree: false })).filter(a => a.playState === "running").length,
      funken: [...document.querySelectorAll(".ak-funke, .ak-konf")].every(e => +getComputedStyle(e).opacity === 0),
      neon: [...document.querySelectorAll("#aktionBlatt .ak-wort > span")].every(e => +getComputedStyle(e).opacity === 1) }));
    pruef(r.lauf === 0 && r.funken && r.neon, v + ": reduzierte Bewegung — alles steht, Funken/Konfetti aus, Schrift ganz da", r);
    await x.ctx.close();
  }

  console.log("\n══ 6 · Board: Formular „Aktion starten“ und Gestalter ══");
  const brett = async (breite, opt = {}) => {
    const ctx = await b.newContext({ viewport: { width: breite, height: 900 } });
    const p = await ctx.newPage(); const fehler = [];
    p.on("pageerror", e => fehler.push(String(e).slice(0, 200)));
    await p.addInitScript(x => { window.HUB_VORSCHAU_BASIS = x; Element.prototype.requestFullscreen = function(){ return Promise.resolve(); }; }, VORSCHAU_BASIS);
    await p.route("**/*", r => { const u = r.request().url();
      if(u.startsWith("file://")) return r.continue();
      if(u === VORSCHAU_BASIS + "chocolamour/") return r.fulfill({ status: 200, contentType: "text/html; charset=utf-8", headers: { "Access-Control-Allow-Origin": "*" },
        body: fs.readFileSync(path.join(DIST, "chocolamour", "index.html"), "utf8") });
      if(u.startsWith(EIMER)) return r.fulfill({ status: 200, contentType: "image/jpeg", body: BILD["kopf-hell"] });
      return r.fulfill({ status: 200, contentType: "application/json", headers: { "Access-Control-Allow-Origin": "*" }, body: "[]" }); });
    await p.goto("file://" + ADMIN); await p.waitForTimeout(500);
    await p.evaluate(([rolle, zeilen]) => {
      const bb = { id: "b1", slug: "chocolamour", name: "Choco", rolle, bestell_pause: false, hub_texte: {}, markenblatt: null, hub_stil: { emoji: true, fremd: { a: 1 } } };
      window.__updates = []; window.__stil = JSON.parse(JSON.stringify(bb.hub_stil)); window.__zeilen = zeilen;
      function kette(tab){ const ruf = { schritte: [] };
        const px = new Proxy(function(){}, { get(_, k){
          if(k === "then") return (res, rej) => { const hat = s => ruf.schritte.some(x => x[0] === s); let d = { data: [], error: null };
            if(tab === "betrieb_mitglieder") d = { data: [{ rolle, betriebe: Object.assign({}, bb, { hub_stil: JSON.parse(JSON.stringify(window.__stil)) }) }], error: null };
            else if(tab === "gerichte" && !hat("update")) d = { data: [{ id: "g1", betrieb_id: "b1", name: "Banane Erdbeere", preis: 10.9, kategorie: "Süßes", karte: "speisekarte", verfuegbar: true, reihenfolge: 0 }], error: null };
            else if(tab === "betriebe" && hat("update")){ const u = ruf.schritte.find(x => x[0] === "update")[1][0]; window.__updates.push(JSON.parse(JSON.stringify(u)));
              if(window.__zeilen && u.hub_stil) window.__stil = JSON.parse(JSON.stringify(u.hub_stil)); d = { data: window.__zeilen ? [{ id: "b1" }] : [], error: null }; }
            else if(tab === "betriebe" && hat("maybeSingle")) d = { data: { hub_stil: JSON.parse(JSON.stringify(window.__stil)), team_modus: {} }, error: null };
            else if(hat("maybeSingle") || hat("single")) d = { data: null, error: null };
            return Promise.resolve(d).then(res, rej); };
          return (...a) => { ruf.schritte.push([k, a]); return px; }; } });
        return px; }
      db = { from: kette, rpc: async () => ({ data: null, error: null }), channel: () => kette("kanal"), removeChannel: async () => {},
        storage: { from: () => ({ upload: async () => ({ error: null }), getPublicUrl: x => ({ data: { publicUrl: x } }) }) },
        functions: { invoke: async () => ({ data: null, error: null }) },
        auth: { getSession: async () => ({ data: { session: null } }), getUser: async () => ({ data: { user: { id: "u1" } } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe(){} } } }) } };
      demo = false;
    }, [opt.rolle || "inhaber", opt.zeilen !== false]);
    await p.evaluate(async () => { document.getElementById("tor").hidden = true; await betriebWaehlen(); const s = document.getElementById("scharf"); if(s) s.hidden = true; });
    await p.waitForTimeout(500);
    await p.evaluate(() => document.querySelector('nav[role=tablist] [data-tafel="speisekarte"]').click()); await p.waitForTimeout(300);
    return { ctx, p, fehler };
  };
  const rahmen = (p, wer) => p.evaluate(w => { const h = hvAlle()[w]; try{ const d = h.frame.contentWindow.document, bl = d.getElementById("aktionBlatt");
    return { v: bl.dataset.akV || "", an: bl.classList.contains("an"), wort: (d.querySelector("#aktionBlatt .ak-wort") || {}).innerText || "" }; }catch(e){ return null; } }, wer);
  {
    const { ctx, p, fehler } = await brett(1280);
    await p.click("#runnerAuf"); await p.waitForTimeout(2500);
    const k = await p.evaluate(() => [...document.querySelectorAll("#akAussehen button")].filter(x => x.getClientRects().length).map(x => Math.round(x.getBoundingClientRect().height)));
    pruef(k.length >= 17 && k.every(h => h >= 44), "Formular: Vorlagen und Wahlen da, jeder Knopf ≥ 44 px", k);
    pruef(await p.evaluate(() => document.getElementById("akSichern").disabled), "ohne Änderung: Speichern zu");
    await p.click('#akVorlage [data-wahl="funke"]'); await p.waitForTimeout(1600);
    let r = await rahmen(p, "aktion");
    pruef(r && r.v === "funke" && r.an && r.wort === "SALE", "ein Tipp auf „Funke“: die Vorschau zeigt die Szene mit offenem Blatt", r);
    await p.click('#akWort [data-wahl="aktion"]'); await p.waitForTimeout(1400);
    r = await rahmen(p, "aktion");
    pruef(r && r.wort === "AKTION", "Wort „Aktion“ wirkt sofort in der Vorschau", r);
    pruef(await p.evaluate(() => window.__updates.length === 0 && !document.getElementById("akSichern").disabled), "Wählen schreibt nichts, Speichern ist frei");
    await p.evaluate(() => { window.__stil.fremd2 = "anderes Gerät"; });
    await p.click("#akSichern"); await p.waitForTimeout(500);
    const up = await p.evaluate(() => window.__updates);
    pruef(up.length === 1 && JSON.stringify(up[0].hub_stil.aktion) === '{"v":"funke","w":"aktion"}' && up[0].hub_stil.fremd2 === "anderes Gerät" && up[0].hub_stil.emoji === true,
      "Speichern schreibt aktion in hub_stil — frisch gelesen und zusammengeführt", up);
    await p.evaluate(() => { window.__zeilen = false; }); await p.click('#akVorlage [data-wahl="neon"]'); await p.waitForTimeout(300);
    await p.click("#akSichern"); await p.waitForTimeout(400);
    pruef(await p.evaluate(() => /Nur der Besitzer/.test(document.getElementById("akSatz").textContent)), "0 Zeilen: „Nur der Besitzer …“");
    pruef(!fehler.length, "keine Fehler im Board", fehler);
    await ctx.close();
  }
  {
    const { ctx, p } = await brett(1280, { rolle: "team" });
    await p.evaluate(() => document.getElementById("runnerAuf").click()); await p.waitForTimeout(400);
    pruef(await p.evaluate(() => document.getElementById("runnerForm").hidden), "Team: das Formular (und damit das Aussehen) öffnet sich nicht");
    await ctx.close();
  }
  {
    const { ctx, p, fehler } = await brett(1280);
    await p.evaluate(() => document.querySelector('nav[role=tablist] [data-tafel="startseite"]').click()); await p.waitForTimeout(300);
    await p.evaluate(() => gwkAuf()); await p.waitForTimeout(2500);
    await p.click('[data-gwk-seite="aktion"]'); await p.waitForTimeout(1200);
    await p.click('[data-gwk-akv="glanz"]'); await p.waitForTimeout(1600);
    const r = await rahmen(p, "gestalter");
    pruef(r && r.v === "glanz" && r.an, "Gestalter, Seite „Aktion“: Glanz wirkt sofort im Rahmen, mit Probe-Aktion und offenem Blatt", r);
    pruef(await p.evaluate(() => document.activeElement && document.activeElement.dataset.gwkAkv === "glanz"), "der Fokus bleibt auf der Wahl");
    await p.click("#gwkSichern"); await p.waitForTimeout(500);
    const up = await p.evaluate(() => window.__updates);
    pruef(up.length === 1 && JSON.stringify(up[0].hub_stil.aktion) === '{"v":"glanz"}' && !("schnell" in up[0].hub_stil), "Speichern im Gestalter schreibt die Aktion mit (und nichts Ungeändertes)", up);
    pruef(!fehler.length, "keine Fehler", fehler);
    await ctx.close();
  }

  await b.close();
  console.log("\n" + ok + " ok, " + rot + " rot");
  process.exit(rot ? 1 : 0);
})();
