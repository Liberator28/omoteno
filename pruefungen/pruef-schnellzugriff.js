/* ═══════════════════════════════════════════════════════════════════
   PRÜFUNG · Frei belegter Schnellzugriff (hub_stil.schnell, 17.11.)

     node erzeuger/erzeuge-hub.js --alle
     HUB_BASIS=<dist des alten Stands> NODE_PATH=$(npm root -g) node pruefungen/pruef-schnellzugriff.js

   Anlass (Nutzer 17.11.): „Die einzelnen Blöcke der Schnellauswahl sollen individuell anpassbar sein und verschoben werden …
   die Seiten sollen frei zugeordnet werden wie ein Link.“ Der Hub liest dafür hub_stil.schnell (geteilter Block SCHNELL).
   Geprüft am gemalten Bild: ohne Wahl und mit Unbrauchbarem Zeichen für Zeichen wie vorher (zweite Quelle: der alte Stand,
   HUB_BASIS); Positivliste; jedes Ziel per echtem Tipp auf seiner Route; nicht verfügbare Ziele fehlen (kein toter Weg,
   §7); Layout, Stil, Kunst, Effekt; Kontrast am schlechtesten Bildpunkt; keine Schwarzfläche; nur transform/opacity; Maße bei
   320–430 px, RTL, reduzierte Bewegung; klassisches Haus; Live-Weg (eine neue Wahl zeichnet ohne Neuladen).
   Ehrliche Grenzen: kopfloses Chromium, kein iPhone; „schön“ ist ein Urteil — gemessen sind Ziel, Maß, Lesbarkeit, Ruhe.
   ═══════════════════════════════════════════════════════════════════ */
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path");
const { oeffneHub } = require("./werkzeug/start-hub.js");
const { schlechtester } = require("./werkzeug/messen.js");

const OBEN = path.resolve(__dirname, "..");
const DIST = process.env.HUB_DIST || path.join(OBEN, "dist");
const BASIS = process.env.HUB_BASIS || "";
let ok = 0, rot = 0;
const pruef = (b, t, d) => { if(b) ok++; else rot++; console.log((b ? "  ok   " : "  ROT  ") + t + (!b && d !== undefined ? "  → " + JSON.stringify(d).slice(0, 260) : "")); };
const SG = { botschaft: ["Ihr Besuch.", "Alles da."], karte: {} };
const auf = (b, o) => oeffneHub(b, Object.assign({ dist: DIST, stil: "premium", breite: 390, hoehe: 900, kopf: "dunkel", startgrafik: SG }, o));
const VOLL = { l: "raster", w: [ { z: "speisekarte" }, { z: "auswahl" }, { z: "entdecken" }, { z: "tischruf" },
  { z: "reservierung" }, { z: "wlan" }, { z: "bewertung" }, { z: "kontakt" } ] };
const zeile = p => p.evaluate(() => { const z = document.querySelector(".schnellzeile"); return z ? z.outerHTML : ""; });
const wege = p => p.evaluate(() => [...document.querySelectorAll(".schnellzeile a.sz")].map(a => ({ i: a.dataset.szI, href: a.getAttribute("href"),
  text: (a.querySelector(".sz-text") || {}).textContent, breit: a.classList.contains("sz-breit"), w: a.getBoundingClientRect().width,
  h: a.getBoundingClientRect().height, x: a.getBoundingClientRect().x })));
const ruhe = p => p.evaluate(() => { const t = document.getElementById("tourPille"); if(t) t.remove(); });

/* Schlechtester Bildpunkt mit der ECHTEN Schriftfarbe: die Zeile trägt color-mix(… 80%, transparent) — als color(srgb r g b / a)
   gelesen und über jedem Bildpunkt gemischt (werkzeug/messen.js liest nur rgb()/rgba() und hätte Schwarz angenommen: 1,26:1 als Messfehler). */
async function schlechtesterMisch(p, sel){
  const r = await p.evaluate(sel => {
    const el = document.querySelector(sel); if(!el) return null;
    const c = getComputedStyle(el).color; let f;
    const m1 = /^rgba?\(([\d.]+)[, ]+([\d.]+)[, ]+([\d.]+)(?:[, /]+([\d.]+))?/.exec(c), m2 = /^color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)(?: \/ ([\d.]+))?/.exec(c);
    if(m1) f = [+m1[1], +m1[2], +m1[3], m1[4] !== undefined ? +m1[4] : 1];
    else if(m2) f = [m2[1] * 255, m2[2] * 255, m2[3] * 255, m2[4] !== undefined ? +m2[4] : 1];
    else return { fehler: c };
    el.dataset.alt = el.getAttribute("style") || "";
    el.style.setProperty("color", "transparent", "important"); el.style.setProperty("-webkit-text-fill-color", "transparent", "important");
    const b = el.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height, f };
  }, sel);
  if(!r || r.fehler) return null;
  const png = await p.screenshot({ clip: { x: Math.max(0, r.x), y: Math.max(0, r.y), width: Math.max(1, r.w), height: Math.max(1, r.h) } });
  await p.evaluate(sel => { const el = document.querySelector(sel); el.setAttribute("style", el.dataset.alt); delete el.dataset.alt; }, sel);
  return p.evaluate(async ([b64, f]) => {
    const img = new Image(); img.src = "data:image/png;base64," + b64; await img.decode();
    const c = document.createElement("canvas"); c.width = img.width; c.height = img.height; const g = c.getContext("2d"); g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height).data;
    const lin = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); };
    const L = a => .2126 * lin(a[0]) + .7152 * lin(a[1]) + .0722 * lin(a[2]);
    let min = 99;
    for(let i = 0; i < d.length; i += 4){
      const bg = [d[i], d[i + 1], d[i + 2]], t = [0, 1, 2].map(j => f[3] * f[j] + (1 - f[3]) * bg[j]);
      const x = L(t), y = L(bg); min = Math.min(min, (Math.max(x, y) + .05) / (Math.min(x, y) + .05));
    }
    return min;
  }, [png.toString("base64"), r.f]);
}

(async () => {
  const b = await chromium.launch();

  console.log("\n══ 1 · Geteilter Block, ohne Wahl wie vorher ══");
  {
    const hub = fs.readFileSync(path.join(OBEN, "vorlagen", "hub.vorlage.html"), "utf8");
    const blk = s => { const a = s.indexOf("/* ══ SCHNELL (17.11.)"), e = s.indexOf("/* ══ Ende SCHNELL ══ */"); return a >= 0 && e > a ? s.slice(a, e) : null; };
    pruef(!!blk(hub), "der geteilte Block SCHNELL steht in der Vorlage");
    const admin = fs.readFileSync(process.env.ADMIN_DATEI || path.join(OBEN, "seiten", "admin.html"), "utf8");
    if(blk(admin)) pruef(blk(admin) === blk(hub), "Block SCHNELL: Board = Hub, Zeichen für Zeichen");
    else console.log("  (Board trägt den Block noch nicht — Block C)");
  }
  if(BASIS){
    for(const haus of ["chocolamour", "blend", "nordstern", "minhkeey", "piugusto"]){
      const a = await oeffneHub(b, { dist: DIST, haus }); const s1 = await a.p.evaluate(() => document.getElementById("inhalt").innerHTML); await a.ctx.close();
      const c = await oeffneHub(b, { dist: BASIS, haus }); const s0 = await c.p.evaluate(() => document.getElementById("inhalt").innerHTML); await c.ctx.close();
      pruef(s1.length > 200 && s1 === s0, haus + ": ohne Wahl ist die Startseite Zeichen für Zeichen wie der alte Stand");
    }
    const a = await auf(b, {}); const s1 = await zeile(a.p); await a.ctx.close();
    const c = await auf(b, { dist: BASIS }); const s0 = await zeile(c.p); await c.ctx.close();
    pruef(s1.length > 200 && s1 === s0, "Choco Premium mit Zeichnungen: Schnellzugriff Zeichen für Zeichen wie der alte Stand");
  } else console.log("  (HUB_BASIS fehlt — Vergleich mit dem alten Stand übersprungen)");
  {
    const a = await auf(b, {}); const vorgabe = await zeile(a.p); await a.ctx.close();
    const SCHLECHT = [["Text statt Objekt", "auswahl,speisekarte"], ["w ist Text", { w: "auswahl" }], ["nur ein Weg", { w: [{ z: "auswahl" }] }],
      ["Ziele mit Sonderzeichen", { w: [{ z: "javascript:alert(1)" }, { z: "__proto__" }, { z: "#/auswahl" }] }],
      ["zwei Wege, einer gibt es hier nicht", { w: [{ z: "auswahl" }, { z: "gibtsnicht" }] }],
      ["Liste statt Objekt", [{ z: "auswahl" }, { z: "entdecken" }]], ["leer", {}], ["null", null]];
    for(const [name, wert] of SCHLECHT){
      const h = await auf(b, { hubstil: { schnell: wert } }); const z = await zeile(h.p); const f = h.fehler.slice(); await h.ctx.close();
      pruef(z === vorgabe && !f.length, "Unbrauchbar (" + name + ") → Schnellzugriff wie ohne Wahl (§7)", f);
    }
  }

  console.log("\n══ 2 · Positivliste (schnellSauber) ══");
  {
    const h = await auf(b, {});
    const r = await h.p.evaluate(() => {
      const neun = { w: Array.from({ length: 9 }, () => ({ z: "auswahl" })) };
      const gift = { l: "x\"><img src=x onerror=alert(1)>", w: [
        { z: "auswahl", t: "<img src=x onerror=alert(1)>Hallo", u: "a\"b`c<d>", k: "rad\" onload=\"x", s: "rot", e: "laut", b: "true" },
        { z: "entdecken", k: "auto", s: "auto", e: "lebendig", t: "x".repeat(60), u: "y".repeat(90) },
        { z: "speisekarte", k: "kalender", s: "hell", e: "ruhig", b: true } ] };
      return { neun: schnellSauber(neun).w.length, gift: schnellSauber(gift), vorgabe: schnellSauber({ l: "raster", w: [{ z: "a1" }, { z: "b2", k: "auto" }] }) };
    });
    await h.ctx.close();
    pruef(r.neun === 8, "höchstens acht Wege", r.neun);
    const [g0, g1, g2] = r.gift.w;
    pruef(!("l" in r.gift), "unbekanntes Layout fällt weg", r.gift);
    pruef(!/[<>"`]/.test(g0.t + g0.u) && g0.t.indexOf("img src=x") === 0 && g0.u === "abcd" && !("k" in g0) && !("s" in g0) && !("e" in g0) && !("b" in g0),
      "Texte ohne < > \" `, unbekannte Kunst/Stil/Effekt und „true“ als Text fallen weg", g0);
    pruef(g1.t.length === 24 && g1.u.length === 40 && !("k" in g1) && !("s" in g1) && !("e" in g1), "Grenzen 24/40, Vorgabewerte werden nicht gespeichert", g1);
    pruef(g2.k === "kalender" && g2.s === "hell" && g2.e === "ruhig" && g2.b === true, "gültige Werte bleiben", g2);
    pruef(!("l" in r.vorgabe) && !("k" in r.vorgabe.w[1]), "Layout „raster“ und Kunst „auto“ (Vorgabe) stehen nicht in der Wahl", r.vorgabe);
  }

  console.log("\n══ 3 · Ziele, Reihenfolge, nicht verfügbare fehlen, echte Tipps ══");
  {
    const w = { w: [{ z: "kontakt" }, { z: "gibtsnicht" }, { z: "auswahl", t: "Mein Korb", u: "Was ich mag" }, { z: "entdecken" }, { z: "tischruf" },
      { z: "reservierung" }, { z: "haus" }, { z: "e-link001" }] };
    const kacheln = [{ schluessel: "speisekarte" }, { schluessel: "tischruf" }, { schluessel: "reservierung" }, { schluessel: "kontakt" },
      { schluessel: "e-link001", art: "link", link: "https://example.org/shop", titel: "Unser Shop" }];
    const h = await auf(b, { hubstil: { schnell: w }, hubKacheln: kacheln });
    await ruhe(h.p);
    const g = await wege(h.p);
    pruef(g.map(x => x.i).join(",") === "0,2,3,4,5,6,7", "Reihenfolge = Wahl, das unbekannte Ziel fehlt", g.map(x => x.i));
    pruef(g.map(x => x.href).join(" ") === "#/kontakt #/auswahl #/entdecken #/service #/reservieren #/haus https://example.org/shop",
      "jedes Ziel zeigt auf seine Grundfunktion", g.map(x => x.href));
    pruef(g[1].text === "Mein Korb" && await h.p.evaluate(() => document.querySelector('[data-sz-i="2"] .sz-unter').textContent) === "Mein Korb".replace("Mein Korb", "Was ich mag"),
      "eigener Titel und eigene Zeile stehen da (als Text)");
    const ext = await h.p.evaluate(() => { const a = document.querySelector('[data-sz-i="7"]'); return [a.target, a.rel]; });
    pruef(ext[0] === "_blank" && /noopener/.test(ext[1]), "fremde Adresse öffnet in neuem Tab mit noopener", ext);
    for(const x of g.filter(x => x.href.indexOf("#/") === 0)){
      await h.p.evaluate(() => { location.hash = "#/"; });
      await h.p.waitForTimeout(250);
      await h.p.evaluate(() => { const t = document.getElementById("tourPille"); if(t) t.remove(); });
      await h.p.click('.schnellzeile a[data-sz-i="' + x.i + '"]');
      await h.p.waitForTimeout(250);
      const ziel = await h.p.evaluate(() => location.hash);
      pruef(ziel === x.href, "echter Tipp auf Weg " + x.i + " → " + x.href, ziel);
    }
    pruef(!h.fehler.length, "keine Fehler", h.fehler);
    await h.ctx.close();
    /* Liefermodus: der Serviceruf (nur am Tisch) fehlt; bleiben zwei, steht die freie Reihe, sonst die Vorgabe. */
    const l = await auf(b, { hubstil: { schnell: { w: [{ z: "tischruf" }, { z: "auswahl" }, { z: "kontakt" }] } } });
    const vorTisch = (await wege(l.p)).map(x => x.href);
    await l.p.evaluate(() => { LIEFER.an = true; liefermodus = true; location.hash = "#/"; zeichne(); });
    await l.p.waitForTimeout(300);
    const lg = (await wege(l.p)).map(x => x.href);
    pruef(vorTisch.indexOf("#/service") >= 0, "Voraussetzung: am Tisch steht der Serviceruf in der freien Reihe", vorTisch);
    pruef(lg.join(" ") === "#/auswahl #/kontakt", "Liefermodus: der Serviceruf (nur am Tisch) fällt weg, die übrigen bleiben", lg);
    await l.p.evaluate(() => { HUBSTIL = Object.assign({}, HUBSTIL, { schnell: { w: [{ z: "tischruf" }, { z: "auswahl" }] } }); zeichne(); });
    const nur = (await wege(l.p)).map(x => [x.href, x.i]);
    pruef(nur.length >= 2 && nur.every(x => x[1] === undefined), "bleibt nur ein Weg, gilt die feste Reihe (§7)", nur);
    await l.ctx.close();
  }

  console.log("\n══ 4 · Layouts und Breite ══");
  for(const l of ["raster", "gross", "liste", "kompakt"]){
    const w = { l, w: [{ z: "speisekarte" }, { z: "auswahl" }, { z: "entdecken" }, { z: "tischruf", b: l === "raster" }, { z: "kontakt" }] };
    for(const breite of [320, 390]){
      const h = await auf(b, { hubstil: { schnell: w }, breite });
      const g = await wege(h.p);
      const z = await h.p.evaluate(() => { const z = document.querySelector(".schnellzeile"); return { lay: z.dataset.szLayout || "raster", w: z.getBoundingClientRect().width,
        sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }; });
      pruef(z.lay === l && z.sw <= z.cw, l + " · " + breite + " px: Layout gesetzt, nichts läuft seitlich über", z);
      const schmal = g.filter(x => !x.breit).length;
      pruef(schmal % 2 === 0, l + " · " + breite + " px: Reihen gehen auf (ungerade → letzter breit)", g.map(x => x.breit));
      if(l === "liste") pruef(g.every(x => Math.abs(x.w - z.w) <= 1), "liste: jeder Weg so breit wie die Reihe", g.map(x => x.w));
      if(l === "gross") pruef(g[0].breit && g[0].h > g[1].h + 20, "gross: der erste Weg breit und höher", [g[0].h, g[1].h]);
      if(l === "raster") pruef(g[3].breit, "raster: „breit“ des Betriebs wirkt", g[3]);
      if(l === "kompakt"){ const r = await auf(b, { hubstil: { schnell: Object.assign({}, w, { l: "raster" }) }, breite }); const gr = await wege(r.p); await r.ctx.close();
        pruef(g[1].h < gr[1].h, "kompakt: niedriger als raster", [g[1].h, gr[1].h]); }
      pruef(g.every(x => x.h >= 44 && x.w >= 44), l + " · " + breite + " px: jeder Weg ≥ 44 px", g.map(x => [x.w, x.h]));
      await h.ctx.close();
    }
  }

  console.log("\n══ 5 · Stil, Kunst, Effekt — gemalt ══");
  const KUNST = ["rad", "glocke", "gedeck", "herz", "kalender", "haus", "wlan", "stern", "note", "muenze"];
  for(const [haus, farbe] of [["chocolamour", "dunkel"], ["blend", "dunkel"], ["chocolamour", "hell"]]){
    for(const s of ["band", "akzent", "hell"]){
      const w = { w: KUNST.slice(0, 8).map((k, i) => ({ z: VOLL.w[i].z, k, s })) };
      for(const breite of [360, 430]){
        const h = await auf(b, { haus, farbe, hubstil: { schnell: w }, breite, kachelFoto: false });
        await ruhe(h.p);
        await h.p.evaluate(() => document.querySelector(".schnellzeile").scrollIntoView({ block: "start" }));
        await h.p.waitForTimeout(1300);
        const n = await h.p.evaluate(() => document.querySelectorAll(".schnellzeile a.sz").length);
        const k = {};
        for(let i = 0; i < 8; i++){
          if(!(await h.p.$('.schnellzeile [data-sz-i="' + i + '"]'))) continue;
          await h.p.evaluate(i => document.querySelector('.schnellzeile [data-sz-i="' + i + '"]').scrollIntoView({ block: "center" }), i);
          for(const teil of ["sz-text", "sz-unter"]){
            if(!(await h.p.$('.schnellzeile [data-sz-i="' + i + '"] .' + teil))) continue;
            /* Der Titel am Rechteck der Buchstaben; die Zeile am Feld — sie ist auf zwei Zeilen gekappt, das Rechteck der Buchstaben
               läge dann auf dem weggeschnittenen Rest (unterhalb der Karte). */
            const sel = '.schnellzeile [data-sz-i="' + i + '"] .' + teil;
            k[i + teil.slice(2)] = teil === "sz-text" ? await schlechtester(h.p, sel, true) : await schlechtesterMisch(h.p, sel);
          }
        }
        const tag = haus + " " + farbe + " · Stil " + s + " · " + breite + " px";
        const schwach = Object.entries(k).filter(([, v]) => v === null || v < 4.5);
        pruef(n >= 6 && !schwach.length, tag + ": Schrift ≥ 4,5:1 am schlechtesten Bildpunkt (" + Object.keys(k).length + " Stellen)", schwach);
        const art = await h.p.evaluate(() => ({ schwarz: [...document.querySelectorAll(".schnellzeile .sg *")].filter(e => /^(path|circle|ellipse|rect)$/i.test(e.tagName))
          .filter(e => getComputedStyle(e).fill === "rgb(0, 0, 0)" && e.getAttribute("fill") !== "#000").length,
          svg: [...document.querySelectorAll(".schnellzeile .sz-kunst svg")].map(e => e.getAttribute("class")),
          pe: [...document.querySelectorAll(".schnellzeile .sz-kunst")].every(e => getComputedStyle(e).pointerEvents === "none"),
          sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
        pruef(art.schwarz === 0 && art.pe && art.sw <= art.cw, tag + ": keine Schwarzfläche, Kunst fängt keinen Tipp, kein Überlauf", art);
        if(s === "band" && breite === 360){
          const soll = ["sg-rad", "sg-bell", "sg-gedeck", "sg-herzk", "sg-kalender", "sg-haus", "sg-wlan", "sg-sternk"];
          pruef(soll.every(c => art.svg.some(x => x && x.indexOf(c) >= 0)) || haus !== "chocolamour", tag + ": jede gewählte Zeichnung steht da", art.svg);
        }
        await h.ctx.close();
      }
    }
  }
  {
    const h = await auf(b, { hubstil: { schnell: { w: [{ z: "auswahl", k: "note" }, { z: "entdecken", k: "muenze" }] } } });
    const svg = await h.p.evaluate(() => [...document.querySelectorAll(".schnellzeile .sz-kunst svg")].map(e => e.getAttribute("class")));
    pruef(svg.some(x => /sg-note/.test(x)) && svg.some(x => /sg-muenze/.test(x)), "Note und Münze stehen da", svg);
    await h.ctx.close();
    const f = await auf(b, { hubstil: { schnell: { w: [{ z: "speisekarte", k: "foto" }, { z: "kontakt", k: "zeichen" }, { z: "auswahl", k: "foto" }] } }, kachelFoto: false });
    const fz = await f.p.evaluate(() => ({ foto: !!document.querySelector('[data-sz-i="0"] .sz-k-karte img'), zeichen: !!document.querySelector('[data-sz-i="1"] .sz-k-sonst'),
      leer: !!document.querySelector('[data-sz-i="2"] .sz-k-sonst') }));
    pruef(fz.foto && fz.zeichen && fz.leer, "Kunst „Foto“ zeigt das Foto der Karte, „Zeichen“ das Zeichen, Foto ohne Foto fällt auf das Zeichen", fz);
    await f.ctx.close();
  }
  {
    const lauf = async (e, red) => {
      const h = await auf(b, { hubstil: { schnell: { w: [{ z: "entdecken", k: "rad", e }, { z: "tischruf", k: "glocke", e }] } }, reduziert: red });
      await h.p.waitForTimeout(1300);
      const r = await h.p.evaluate(() => ({ an: [...document.querySelectorAll(".schnellzeile *")].flatMap(x => x.getAnimations().map(a => ({ n: a.animationName,
        p: (a.effect.getKeyframes() || []).flatMap(k => Object.keys(k)).filter(k => !["offset", "easing", "composite", "computedOffset"].includes(k)) }))),
        ein: document.querySelectorAll(".schnellzeile .sgq-ein").length,
        hof: [...document.querySelectorAll(".schnellzeile .sgq-art")].map(x => getComputedStyle(x, "::before").display) }));
      await h.ctx.close(); return r;
    };
    const leb = await lauf(undefined, false), ruh = await lauf("ruhig", false), aus = await lauf("aus", false), red = await lauf(undefined, true);
    pruef(leb.an.filter(a => /^sgq/.test(a.n)).length >= 3 && leb.an.every(a => a.p.every(k => k === "transform" || k === "opacity")), "lebendig: es läuft, nur transform/opacity", leb.an);
    pruef(ruh.an.filter(a => /^sgq(Dreh|Glanz|Wippe|Welle|Dampf|Puls|Licht)$/.test(a.n)).length === 0, "ruhig: keine Dauer-Animation", ruh.an);
    pruef(aus.an.length === 0 && aus.ein === 0 && aus.hof.every(d => d === "none"), "aus: nichts läuft, kein Einflug, kein Lichthof", aus);
    pruef(red.an.length === 0, "reduzierte Bewegung: nichts läuft", red.an);
  }

  console.log("\n══ 6 · RTL, klassisches Haus, Live-Weg ══");
  {
    const h = await auf(b, { hubstil: { schnell: VOLL }, sprache: "ar", breite: 360 });
    const r = await h.p.evaluate(() => ({ dir: document.documentElement.dir, sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth,
      t: (document.querySelector('[data-sz-i="1"] .sz-text') || {}).textContent }));
    pruef(r.dir === "rtl" && r.sw <= r.cw && r.t && r.t !== "Ihre Auswahl", "Arabisch: gespiegelt, übersetzt, kein Überlauf", r);
    await h.ctx.close();
    const k = await oeffneHub(b, { dist: DIST, haus: "blend", stil: "klassisch", hubstil: { schnell: { l: "liste", w: [{ z: "kontakt" }, { z: "auswahl" }, { z: "speisekarte" }] } } });
    const kg = await wege(k.p);
    pruef(kg.length === 3 && kg[0].href === "#/kontakt" && !(await k.p.$(".schnellzeile .sz-kunst")), "klassisches Haus: Reihe und Ziele aus der Wahl, ohne Kunst", kg);
    await k.ctx.close();
    const v = await auf(b, {});
    const vorher = await v.p.evaluate(() => document.querySelectorAll(".schnellzeile [data-sz-i]").length);
    /* Der echte Live-Weg: die Datenbank antwortet beim nächsten Abruf mit einer Wahl, karteAuffrischen() holt sie. */
    /* Nur die Wahl ändert sich — alles andere wie beim Laden (sonst zeichnet schon das Kopfbild neu und die Probe wäre blind, §8.1g F). */
    const kopfJetzt = await v.p.evaluate(() => HUBSTIL.kopf);
    await v.p.route("**/rest/v1/betriebe?**", r => r.fulfill({ status: 200, contentType: "application/json",
      body: JSON.stringify([{ id: "b1", bestell_pause: false, hub_texte: {}, hub_stil: { kopf: kopfJetzt, schnell: { w: [{ z: "kontakt" }, { z: "auswahl" }] } }, hub_kacheln: null,
        hub_bloecke: null, optionen: null, hub_banner: null, hub_avatar: null, karten: null, liefer: null }]) }));
    await v.p.evaluate(() => karteAuffrischen());
    await v.p.waitForTimeout(1200);
    const nach = await v.p.evaluate(() => [...document.querySelectorAll(".schnellzeile a.sz")].map(a => a.getAttribute("href")));
    pruef(vorher === 0 && nach.join(" ") === "#/kontakt #/auswahl", "Live-Weg: eine neue Wahl zeichnet ohne Neuladen", [vorher, nach]);
    await v.ctx.close();
  }

  await b.close();
  console.log("\n" + ok + " ok, " + rot + " rot");
  process.exit(rot ? 1 : 0);
})();
