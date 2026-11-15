/* ═══════════════════════════════════════════════════════════════
   pruef-fluessigglas.js — Teller rollt sichtbar aus dem Bild; schwebende Knöpfe aus Glas, durch das man die Seite sieht (13.11.)

     NODE_PATH=/opt/node22/lib/node_modules node pruefungen/pruef-fluessigglas.js      (braucht dist/)
     Gegenbeweise: HUB_DIST=<Kopie von dist/>

   Anlass (Foto vom Nutzer, Speisekarte im Stil „Teller“): „Die Kugel ist zu schnell weg, sie soll smooth aus dem Bild fliegen.
   Die Glass-Buttons … der Hintergrund soll klar zu sehen sein, verzerrt und verschwommen; Reflexion von Farben, ein Licht, das
   sich leicht bewegt.“ Vorher wurde der Inhalt des Tellers sofort getauscht (der alte verschwand ohne Bewegung), und die
   schwebenden Knöpfe waren zu 78–90 % deckend.

   1 · Teller (Finger über CDP, beide Richtungen): ein Abbild des alten Tellers rollt weiter — es entfernt sich in JEDEM Bild
       weiter, bleibt bis mindestens 80 % des Weges deckend, liegt am Ende ganz außerhalb des Bildes, dreht wie ein Rad
       (Drehung = Weg / Radius), ist danach entfernt; der neue rollt von der anderen Seite herein und steht; nur transform/opacity;
       nie ein waagerechter Seitenüberlauf; die Pfeile liegen über dem Abbild; reduzierte Bewegung: kein Abbild, kein Rollen.
   2 · Glas (Zurück, Kopfleiste, Teller-Pfeile, Anleitung, Auswahl-Leiste, Navigation): Tönung höchstens 80 % deckend,
       Weichzeichner höchstens 10 px, Sättigung ≥ 180 %; der Hintergrund kommt DURCH: eine Fläche hinter dem Glas wird von Rot auf
       Blau gestellt — die Farbe im Glas folgt (am gemalten Bild gemessen); ein Lichtfleck (::before), der nur über opacity atmet;
       das Licht wandert beim Rollen (--glas-x); reduzierte Transparenz: wieder deckend und ohne Weichzeichner.
   Ehrliche Grenze: kopfloses Chromium. Die echte Verzerrung (SVG im backdrop-filter, html.glas-linse) gibt es nur in Chromium mit
   window.chrome — Safari auf iOS kennt sie nicht und zeigt das Glas ohne Verzerrung; die Prüfung misst beide Wege getrennt.
   ═══════════════════════════════════════════════════════════════ */
const { chromium } = require("playwright");
const { oeffneHub } = require("./werkzeug/start-hub.js");
let n = 0, f = 0;
const pruef = (b, t, d) => { n++; if(!b) f++; console.log((b ? "  ok   " : "  FEHL ") + t + (d !== undefined ? "  → " + d : "")); };
const GLAS = [["#zurueck", "Zurück"], [".kopfwahl", "Kopfleiste"], [".tl-pfeil", "Teller-Pfeil"], ["#tourPille", "Anleitung"], ["#auswahlbalken", "Auswahl-Leiste"], ["#hauptnav", "Navigation"]];

/* 15.11. (Foto, Stil „Teller“: „der nächste Text soll langsam erscheinen, smooth, visuell beeindruckend dezent statt plump aufploppen“).
   Gemessen an den laufenden Animationen selbst: der alte Text weicht als Abbild aus, der neue kommt gestaffelt — Name Wort für Wort,
   dann Beschreibung, Preis, Beläge —, nur transform/opacity, endlich; reduziert sofort da. */
async function textProbe(br, reduziert){
  const tag = "Text beim Tellerwechsel" + (reduziert ? " · reduziert" : "");
  const h = await oeffneHub(br, { haus: "chocolamour", hubstil: { karte: "teller" }, reduziert,
    zeilen: z => z.map((x, i) => Object.assign({}, x, { kategorie: "Mini-Pancakes", name: ["Bueno Mini Pancakes", "Lotus Mini Pancakes", "Nutella Mini Pancakes"][i % 3],
      beschreibung: "Knusprige kleine Pfannkuchen mit Haselnüssen." })) }), p = h.p;
  await p.evaluate(() => { location.hash = "#/speisekarte"; }); await p.waitForTimeout(900);
  await p.evaluate(() => document.querySelector(".tl").scrollIntoView({ block: "center" })); await p.waitForTimeout(300);
  const r = await p.evaluate(() => {
    const sek = document.querySelector(".tl"), alt = sek.querySelector(".tl-n").textContent.trim();
    sek.querySelector(".tl-vor").click();
    const sch = sek.querySelector(".tl-schatten");
    const anim = el => el ? el.getAnimations().map(a => { const tm = a.effect.getComputedTiming(); return { verz: tm.delay, dauer: tm.duration,
      eig: [...new Set((a.effect.getKeyframes() || []).flatMap(k => Object.keys(k).filter(x => !["offset", "easing", "composite", "computedOffset"].includes(x))))] }; }) : [];
    const woerter = [...sek.querySelectorAll(".tl-n .tl-wort")];
    return { alt, neu: sek.querySelector(".tl-n").textContent.trim(),
      schatten: sch ? { text: (sch.querySelector(".tl-n") || {}).textContent, inert: sch.inert, ziele: sch.querySelectorAll("[data-detail],[data-merk]").length, anim: anim(sch) } : null,
      woerter: woerter.map(w => ({ w: w.textContent, a: anim(w) })), b: anim(sek.querySelector(".tl-b")), zeile: anim(sek.querySelector(".tl-zeile")) };
  });
  if(reduziert){
    pruef(!r.schatten && r.woerter.every(w => !w.a.length) && !r.b.length && !r.zeile.length && r.neu !== r.alt, tag + ": kein Abbild, keine Bewegung, der neue Text steht sofort", JSON.stringify({ s: !!r.schatten, neu: r.neu }));
    await h.ctx.close(); return;
  }
  pruef(r.neu !== r.alt && r.neu === "Lotus Mini Pancakes", tag + ": Voraussetzung — der Name wechselt", r.alt + " → " + r.neu);
  pruef(!!r.schatten && r.schatten.text === r.alt && r.schatten.inert && r.schatten.ziele === 0, tag + ": der alte Text bleibt als Abbild (nicht antippbar, ohne Ziele)", JSON.stringify(r.schatten && { text: r.schatten.text, inert: r.schatten.inert, ziele: r.schatten.ziele }));
  const sa = r.schatten ? r.schatten.anim[0] : null;
  pruef(!!sa && sa.dauer <= 300 && sa.verz === 0, tag + ": das Abbild weicht sofort und kurz aus (≤ 300 ms)", JSON.stringify(sa));
  const wv = r.woerter.map(w => w.a[0] ? w.a[0].verz : null);
  pruef(r.woerter.length === 3 && wv.every((v, i) => v !== null && (i === 0 || v > wv[i - 1])), tag + ": der Name kommt Wort für Wort (wachsende Verzögerung)", JSON.stringify(r.woerter.map(w => w.w + "@" + (w.a[0] ? w.a[0].verz : "–"))));
  const bv = r.b[0] ? r.b[0].verz : -1, zv = r.zeile[0] ? r.zeile[0].verz : -1;
  pruef(bv > wv[0] && zv > bv, tag + ": danach Beschreibung, dann Preis", "Name " + wv[0] + " · Beschreibung " + bv + " · Preis " + zv + " ms");
  const alle = [sa, ...r.woerter.map(w => w.a[0]), r.b[0], r.zeile[0]].filter(Boolean);
  pruef(alle.every(a => a.eig.every(x => ["transform", "opacity"].includes(x))), tag + ": nur transform und opacity", [...new Set(alle.flatMap(a => a.eig))].join(","));
  pruef(alle.every(a => a.dauer >= 200 && a.dauer <= 700) && Math.max(...alle.map(a => a.verz + a.dauer)) <= 1300, tag + ": weich, aber endlich (jede ≤ 700 ms, alles nach ≤ 1,3 s fertig)", Math.max(...alle.map(a => a.verz + a.dauer)) + " ms");
  await p.waitForTimeout(1400);
  const ende = await p.evaluate(() => { const i = document.querySelector(".tl-info");
    return { laeuft: i.getAnimations({ subtree: true }).length, schatten: !!i.querySelector(".tl-schatten"),
      sicht: [...i.querySelectorAll(".tl-wort,.tl-b,.tl-zeile")].every(e => +getComputedStyle(e).opacity === 1 && getComputedStyle(e).transform === "none") }; });
  pruef(!ende.laeuft && !ende.schatten && ende.sicht, tag + ": danach steht alles ruhig, ganz sichtbar, das Abbild ist weg", JSON.stringify(ende));
  /* zwei schnelle Wechsel: höchstens EIN Abbild, am Ende der richtige Text */
  const zwei = await p.evaluate(async () => { const sek = document.querySelector(".tl"); sek.querySelector(".tl-vor").click(); await new Promise(r => setTimeout(r, 60));
    sek.querySelector(".tl-vor").click(); const n = sek.querySelectorAll(".tl-schatten").length; await new Promise(r => setTimeout(r, 1400));
    return { n, name: sek.querySelector(".tl-n").textContent.trim(), rest: sek.querySelectorAll(".tl-schatten").length }; });
  pruef(zwei.n === 1 && zwei.rest === 0 && zwei.name === "Bueno Mini Pancakes", tag + ": zwei schnelle Wechsel — ein Abbild, am Ende der richtige Name", JSON.stringify(zwei));
  pruef(h.fehler.length === 0, tag + ": keine Skriptfehler", h.fehler.join(" | "));
  await h.ctx.close();
}

async function tellerProbe(br, richtung, reduziert){
  const h = await oeffneHub(br, { haus: "chocolamour", hubstil: { karte: "teller" }, reduziert }), p = h.p;
  const c = await h.ctx.newCDPSession(p);
  await p.evaluate(() => { location.hash = "#/speisekarte"; }); await p.waitForTimeout(900);
  const r = await p.evaluate(() => { const t = document.querySelector(".tl-teller"); t.scrollIntoView({ block: "center" }); const b = t.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, w: b.width }; });
  await p.waitForTimeout(300);
  const tag = (richtung > 0 ? "nach links (nächstes)" : "nach rechts (voriges)") + (reduziert ? " · reduziert" : "");
  /* Messung je Bild über requestAnimationFrame, in der Seite selbst */
  await p.evaluate(() => { window.__spur = []; window.__eig = new Set(); window.__ueber = 0;
    const lauf = () => { const g = document.querySelector(".tl-geist"), t = document.querySelector(".tl-teller:not(.tl-geist)");
      const m = e => { if(!e) return null; const cs = getComputedStyle(e), x = new DOMMatrix(cs.transform); return { tx: x.m41, rot: Math.atan2(x.m12, x.m11) * 57.2958, o: +cs.opacity, l: e.getBoundingClientRect().left, r: e.getBoundingClientRect().right }; };
      document.getAnimations().forEach(a => { const z = a.effect && a.effect.target; if(z && z.closest && z.closest(".tl")) (a.effect.getKeyframes() || []).forEach(k => Object.keys(k).forEach(x => { if(!["offset", "easing", "composite", "computedOffset"].includes(x)) __eig.add(x); })); });
      if(document.documentElement.scrollWidth > innerWidth) __ueber++;
      __spur.push({ t: performance.now(), g: m(g), n: m(t), pfeilOben: (() => { const pf = document.querySelector(".tl-pfeil"); if(!pf || !g) return true; const b = pf.getBoundingClientRect(); const o = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return !!o && !!o.closest(".tl-pfeil"); })() });
      if(__spur.length < 90) requestAnimationFrame(lauf); };
    requestAnimationFrame(lauf); });
  await c.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: r.x, y: r.y }] });
  for(let k = 1; k <= 8; k++){ await c.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: r.x - richtung * k * 14, y: r.y }] }); await p.waitForTimeout(16); }
  await c.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await p.waitForTimeout(1600);
  const s = await p.evaluate(() => ({ spur: __spur, eig: [...__eig], ueber: __ueber, geistDa: !!document.querySelector(".tl-geist"), vw: innerWidth }));
  const mitGeist = s.spur.filter(x => x.g);
  if(reduziert){
    pruef(mitGeist.length === 0, "Teller " + tag + ": kein Abbild, kein Rollen", mitGeist.length + " Bilder mit Abbild");
    await h.ctx.close(); return;
  }
  pruef(mitGeist.length >= 8, "Teller " + tag + ": Voraussetzung: das Abbild des alten Tellers ist über mehrere Bilder zu sehen", mitGeist.length + " Bilder");
  if(mitGeist.length >= 2){
    const tx = mitGeist.map(x => x.g.tx);
    const weg = tx.slice(1).every((v, i) => richtung > 0 ? v <= tx[i] + .5 : v >= tx[i] - .5);
    pruef(weg, "Teller " + tag + ": das Abbild entfernt sich in jedem Bild weiter (kein Zurückspringen)", tx.map(Math.round).filter((_, i) => i % 6 === 0).join(" → "));
    const ende = tx[tx.length - 1], start = tx[0];
    /* deckend bis 80 % des Weges */
    const spaet = mitGeist.filter(x => Math.abs(x.g.tx - start) < .8 * Math.abs(ende - start));
    pruef(spaet.length > 2 && spaet.every(x => x.g.o > .95), "Teller " + tag + ": bleibt bis 80 % des Weges deckend (verschwindet nicht vorher)", spaet.map(x => x.g.o.toFixed(2)).slice(-3).join(","));
    const letzt = mitGeist[mitGeist.length - 1].g;
    pruef(richtung > 0 ? letzt.r <= 8 || letzt.o < .05 : letzt.l >= s.vw - 8 || letzt.o < .05, "Teller " + tag + ": am Ende außerhalb des Bildes", JSON.stringify({ l: Math.round(letzt.l), r: Math.round(letzt.r), o: letzt.o.toFixed(2) }));
    /* Rollen: Drehung passt zum Weg (Radius = halbe Breite), solange die Drehung unter 170° liegt (atan2 ist eindeutig) */
    const halb = r.w / 2, roll = mitGeist.filter(x => Math.abs(x.g.tx / halb * 57.3) < 170).every(x => Math.abs(x.g.rot - x.g.tx / halb * 57.2958) < 8);
    pruef(roll, "Teller " + tag + ": rollt wie ein Rad (Drehung = Weg / Radius)", mitGeist.slice(0, 4).map(x => Math.round(x.g.tx) + "px/" + Math.round(x.g.rot) + "°").join(" "));
    pruef(mitGeist.every(x => x.pfeilOben), "Teller " + tag + ": die Pfeile liegen über dem Abbild (antippbar)");
  }
  const letzte = s.spur[s.spur.length - 1];
  pruef(!s.geistDa && letzte.n && Math.abs(letzte.n.tx) < 1 && letzte.n.o > .99, "Teller " + tag + ": danach ist das Abbild weg und der neue Teller steht", JSON.stringify(letzte.n));
  /* erst ab dem ersten Bild mit Abbild — davor zieht der Finger den Teller selbst (dessen Versatz ist der Zug, nicht das Hereinrollen) */
  const abGeist = s.spur.findIndex(x => x.g);
  const neuStart = s.spur.slice(Math.max(0, abGeist)).find(x => x.n && x.n.o > .02 && Math.abs(x.n.tx) > 5);
  pruef(!!neuStart && Math.sign(neuStart.n.tx) === Math.sign(richtung), "Teller " + tag + ": der neue rollt von der anderen Seite herein", neuStart ? Math.round(neuStart.n.tx) + " px" : "nicht gesehen");
  pruef(s.eig.length > 0 && s.eig.every(x => ["transform", "opacity"].includes(x)), "Teller " + tag + ": nur transform und opacity", s.eig.join(","));
  pruef(s.ueber === 0, "Teller " + tag + ": nie ein waagerechter Seitenüberlauf", s.ueber + " Bilder");
  pruef(h.fehler.length === 0, "Teller " + tag + ": keine Skriptfehler", h.fehler.join(" | "));
  await h.ctx.close();
}

/* Farbe im Glas, über einer Fläche hinter dem Glas gemessen (Mitte der unteren Hälfte, außerhalb von Schrift möglichst) */
async function glasFarbe(p, sel, farbe){
  /* Die Fläche steht DIREKT vor dem Glas im Baum und auf derselben Stufe — sonst läge sie unter einem deckenden Nachbarn (Kopf,
     Inhalt) und das Glas sähe den Nachbarn, nicht sie (erster Lauf: Zurück und Kopfleiste „rot = blau“, ein Fehler der Probe). */
  await p.evaluate(([sel, farbe]) => { const e = document.querySelector(sel), b = e.getBoundingClientRect();
    let d = document.getElementById("__hinter"); if(!d){ d = document.createElement("div"); d.id = "__hinter"; }
    e.parentNode.insertBefore(d, e);
    const z = getComputedStyle(e).zIndex;
    d.style.cssText = "position:fixed;margin:0;left:" + (b.left - 30) + "px;top:" + (b.top - 30) + "px;width:" + (b.width + 60) + "px;height:" + (b.height + 60) + "px;background:" + farbe + ";z-index:" + (z === "auto" ? "auto" : z) + ";pointer-events:none";
    /* ein Vorfahr mit transform macht „fixed“ relativ zu ihm — nachrücken, bis die Fläche dort liegt, wo das Glas ist */
    const c = d.getBoundingClientRect(); d.style.left = (parseFloat(d.style.left) + (b.left - 30 - c.left)) + "px"; d.style.top = (parseFloat(d.style.top) + (b.top - 30 - c.top)) + "px"; }, [sel, farbe]);
  await p.waitForTimeout(120);
  const b = await p.evaluate(sel => { const r = document.querySelector(sel).getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; }, sel);
  /* ein Streifen am unteren Rand innen (8 px hoch, mittlere 40 % der Breite), dort steht selten Schrift */
  const clip = { x: Math.round(b.x + b.w * .3), y: Math.round(b.y + b.h - 10), width: Math.max(4, Math.round(b.w * .4)), height: 6 };
  const buf = await p.screenshot({ clip });
  return p.evaluate(async b64 => { const i = new Image(); i.src = "data:image/png;base64," + b64; await i.decode(); const c = document.createElement("canvas"); c.width = i.width; c.height = i.height;
    const x = c.getContext("2d"); x.drawImage(i, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data; let r = 0, g = 0, bl = 0, k = 0;
    for(let j = 0; j < d.length; j += 4){ r += d[j]; g += d[j + 1]; bl += d[j + 2]; k++; } return [r / k, g / k, bl / k]; }, buf.toString("base64"));
}

async function glasProbe(br, transparenz){
  const reduz = transparenz === "reduce";
  console.log("\n══ Glas" + (reduz ? " · reduzierte Transparenz" : "") + " ══");
  const h = await oeffneHub(br, { haus: "chocolamour", hubstil: { karte: "teller" }, korb: ["Banane Erdbeere"] }), p = h.p;
  if(reduz) await h.ctx.newCDPSession(p).then(c => c.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-transparency", value: "reduce" }] }));
  await p.evaluate(() => { location.hash = "#/speisekarte"; }); await p.waitForTimeout(1000);
  await p.evaluate(() => { const t = document.querySelector(".tl-teller"); t.scrollIntoView({ block: "center" }); }); await p.waitForTimeout(500);
  for(const [sel, name] of GLAS){
    const m = await p.evaluate(sel => { const e = document.querySelector(sel); if(!e) return null; const r = e.getBoundingClientRect(), cs = getComputedStyle(e);
      if(!(r.width > 0 && r.height > 0) || cs.display === "none" || cs.visibility === "hidden") return null;
      const bf = cs.backdropFilter || cs.webkitBackdropFilter || "none";
      const al = (() => { const m = /\/\s*([\d.]+)\)$/.exec(cs.backgroundColor) || /rgba\([^,]+,[^,]+,[^,]+,\s*([\d.]+)\)/.exec(cs.backgroundColor); return m ? +m[1] : 1; })();
      const vor = getComputedStyle(e, "::before"), an = document.getAnimations().filter(a => a.effect && a.effect.target === e && a.effect.pseudoElement === "::before");
      return { bf, al, blur: +(/blur\(([\d.]+)px\)/.exec(bf) || [0, 0])[1], sat: +(/saturate\(([\d.]+)\)/.exec(bf) || [0, 0])[1], licht: vor.content !== "none" && vor.backgroundImage !== "none",
        eig: [...new Set(an.flatMap(a => a.effect.getKeyframes().flatMap(k => Object.keys(k)).filter(x => !["offset", "easing", "composite", "computedOffset"].includes(x))))] }; }, sel);
    if(!m){ pruef(false, name + ": Voraussetzung: steht sichtbar auf der Seite", sel); continue; }
    if(reduz){ pruef(m.al > .99 && m.bf === "none", name + ": reduzierte Transparenz → deckend, ohne Weichzeichner", m.al + " · " + m.bf); continue; }
    pruef(m.al <= .8 && m.al >= .45, name + ": getönt, aber durchsichtig (45–80 % deckend)", m.al.toFixed(2));
    pruef(m.blur > 0 && m.blur <= 10 && m.sat >= 1.8, name + ": Weichzeichner ≤ 10 px, Sättigung ≥ 180 % (Farben der Seite bluten ins Glas)", m.bf);
    pruef(m.licht && m.eig.length > 0 && m.eig.every(x => x === "opacity"), name + ": Lichtfleck (::before), atmet nur über opacity", JSON.stringify(m.eig));
    const rot = await glasFarbe(p, sel, "rgb(220,30,30)"), blau = await glasFarbe(p, sel, "rgb(30,60,220)");
    const d = Math.abs(rot[0] - blau[0]) + Math.abs(rot[2] - blau[2]);
    pruef(d > 40 && rot[0] > blau[0] && blau[2] > rot[2], name + ": der Hintergrund kommt durch (Rot → Blau dahinter färbt das Glas mit)", "rot " + rot.map(Math.round) + " / blau " + blau.map(Math.round));
    await p.evaluate(() => { const d = document.getElementById("__hinter"); if(d) d.remove(); });
  }
  if(!reduz){
    /* Das Licht steht am Glas-Element, nie an <html> (15.11.: eine Variable an der Wurzel erbt in jedes Element und kostete beim
       Rollen ein Vielfaches an Stilberechnung — die Kategorie-Leiste „zitterte“). */
    const x0 = await p.evaluate(s => getComputedStyle(document.querySelector(s)).getPropertyValue("--glas-x").trim(), "header .kopfwahl");
    await p.evaluate(() => { window.__wurzel = 0; new MutationObserver(m => window.__wurzel += m.length).observe(document.documentElement, { attributes:true, attributeFilter:["style"] }); });
    await p.evaluate(() => scrollBy(0, 300)); await p.waitForTimeout(300);
    const x1 = await p.evaluate(s => getComputedStyle(document.querySelector(s)).getPropertyValue("--glas-x").trim(), "header .kopfwahl");
    pruef(!!x0 && !!x1 && x0 !== x1, "das Licht wandert beim Rollen (--glas-x am Glas)", x0 + " → " + x1);
    const wurzel = await p.evaluate(() => ({ n: window.__wurzel, x: document.documentElement.style.getPropertyValue("--glas-x") }));
    pruef(wurzel.n === 0 && !wurzel.x, "beim Rollen wird nichts an <html> geschrieben (kein --glas-x an der Wurzel)", JSON.stringify(wurzel));
    const linse = await p.evaluate(() => document.documentElement.classList.contains("glas-linse"));
    pruef(!linse, "ohne window.chrome (wie Safari) keine Verzerrung angefordert — die Angabe bliebe dort sonst leer", String(linse));
  }
  pruef(h.fehler.length === 0, "keine Skriptfehler", h.fehler.join(" | "));
  await h.ctx.close();
  if(!reduz){
    const h2 = await oeffneHub(br, { haus: "chocolamour", hubstil: { karte: "teller" }, initSkript: "window.chrome = {};" }), q = h2.p;
    await q.evaluate(() => { location.hash = "#/speisekarte"; }); await q.waitForTimeout(900);
    const m = await q.evaluate(() => ({ linse: document.documentElement.classList.contains("glas-linse"), filter: !!document.getElementById("glasLinse"),
      bf: getComputedStyle(document.getElementById("zurueck")).backdropFilter }));
    pruef(m.linse && m.filter && /url\(/.test(m.bf) && /blur/.test(m.bf), "Chromium: echte Brechung (SVG-Filter im backdrop-filter) zusätzlich zum Weichzeichner", m.bf);
    pruef(h2.fehler.length === 0, "Chromium: keine Skriptfehler", h2.fehler.join(" | "));
    await h2.ctx.close();
  }
}

/* 3 · Kleines Glas in der Auswahl (Wunsch „Auch diese Buttons“): Mengenwahl, Pro-Person-Knöpfe, „Als Text teilen“. Je Haus und
   Licht: Weichzeichner und Durchsicht, Lichtfleck, der mit --glas-x wandert (gelesen am ::before), Schrift ≥ 4,5:1 auf dem Glas
   über ihrer Karte (der schlechtere Fall aus Glas über Karte und Glas über Schwarz/Weiß, falls die Karte selbst durchscheint),
   Tippfläche ≥ 44 px; reduzierte Transparenz: deckend. */
async function kleinesGlas(br){
  console.log("\n══ Kleines Glas in der Auswahl ══");
  for(const haus of ["chocolamour", "blend"]) for(const licht of ["hell", "dunkel"]) for(const transp of ["no-preference", "reduce"]){
    const h = await oeffneHub(br, { haus, korb: ["Banane Erdbeere"] }), p = h.p, tag = haus + " · " + licht + (transp === "reduce" ? " · reduzierte Transparenz" : "");
    if(transp === "reduce") await h.ctx.newCDPSession(p).then(c => c.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-transparency", value: "reduce" }] }));
    await p.evaluate(l => { if(typeof lichtSetzen === "function") lichtSetzen(l); location.hash = "#/auswahl"; }, licht); await p.waitForTimeout(1300);
    const m = await p.evaluate(() => {
      const farbe = s => { let m = /rgba?\(([\d.]+)[, ]+([\d.]+)[, ]+([\d.]+)(?:[, /]+([\d.]+))?/.exec(s); if(m) return [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : +m[4]];
        m = /color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)(?: \/ ([\d.]+))?/.exec(s); return m ? [m[1] * 255, m[2] * 255, m[3] * 255, m[4] === undefined ? 1 : +m[4]] : null; };
      const grundVon = e => { for(let x = e.parentElement; x; x = x.parentElement){ const f = farbe(getComputedStyle(x).backgroundColor); if(f && f[3] > .99) return f; } return [255, 255, 255, 1]; };
      return [[".merkzeile .stepper", ".merkzeile .stepper .mz"], [".pp button", ".pp button"], [".aw-werkzeug .knopf.zweit", ".aw-werkzeug .knopf.zweit"]].map(([sel, schrift]) => {
        const e = document.querySelector(sel); if(!e) return { sel, fehlt: true };
        const cs = getComputedStyle(e), bf = cs.backdropFilter || cs.webkitBackdropFilter || "none", r = e.getBoundingClientRect();
        const knoepfe = sel === ".merkzeile .stepper" ? [...e.querySelectorAll("button")] : [e];
        const mindest = Math.min(...knoepfe.map(k => { const b = k.getBoundingClientRect(); return Math.min(b.width, b.height); }));
        return { sel, bf, grund: farbe(cs.backgroundColor), schrift: farbe(getComputedStyle(document.querySelector(schrift)).color), karte: grundVon(e),
          licht: getComputedStyle(e, "::before").backgroundImage, mindest, sicht: r.width > 0 && r.height > 0 };
      }); });
    const lum = c => { const k = c.slice(0, 3).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * k[0] + .7152 * k[1] + .0722 * k[2]; };
    const kon = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
    for(const e of m){
      if(e.fehlt || !e.sicht){ pruef(false, tag + " · " + e.sel + ": Voraussetzung: steht sichtbar in der Auswahl"); continue; }
      const a = e.grund ? e.grund[3] : 1, ueber = e.grund ? e.grund.slice(0, 3).map((v, i) => v * a + e.karte[i] * (1 - a)) : e.karte;
      const k = e.schrift ? kon(e.schrift, ueber) : 0;
      pruef(k >= 4.5, tag + " · " + e.sel + ": Schrift ≥ 4,5:1 auf dem Glas über der Karte", k.toFixed(2) + ":1");
      pruef(e.mindest >= 44, tag + " · " + e.sel + ": Tippfläche ≥ 44 px", Math.round(e.mindest) + " px");
      if(transp === "reduce"){ pruef(a > .99 && e.bf === "none", tag + " · " + e.sel + ": deckend, ohne Weichzeichner", a + " · " + e.bf); continue; }
      pruef(/blur\(/.test(e.bf) && a < .8, tag + " · " + e.sel + ": Glas (Weichzeichner, durchscheinend)", a.toFixed(2) + " · " + e.bf);
      pruef(/radial-gradient/.test(e.licht), tag + " · " + e.sel + ": Lichtfleck (::before)", e.licht.slice(0, 40));
    }
    if(transp !== "reduce"){
      const l0 = await p.evaluate(() => getComputedStyle(document.querySelector(".merkzeile .stepper"), "::before").backgroundImage);
      await p.evaluate(() => scrollBy(0, 200)); await p.waitForTimeout(300);
      const l1 = await p.evaluate(() => getComputedStyle(document.querySelector(".merkzeile .stepper"), "::before").backgroundImage);
      pruef(l0 !== l1, tag + ": das Licht auf der Mengenwahl wandert beim Rollen");
    }
    pruef(h.fehler.length === 0, tag + ": keine Skriptfehler", h.fehler.join(" | "));
    await h.ctx.close();
  }
}

(async () => {
  const br = await chromium.launch();
  console.log("\n══ Teller rollt aus dem Bild ══");
  await tellerProbe(br, 1, false);
  await tellerProbe(br, -1, false);
  await tellerProbe(br, 1, true);
  await textProbe(br, false);
  await textProbe(br, true);
  await glasProbe(br, "no-preference");
  await glasProbe(br, "reduce");
  await kleinesGlas(br);
  await br.close();
  console.log("\n" + (f ? f + " von " + n + " Proben FEHLGESCHLAGEN" : "Alle " + n + " Proben bestanden."));
  process.exit(f ? 1 : 0);
})();
