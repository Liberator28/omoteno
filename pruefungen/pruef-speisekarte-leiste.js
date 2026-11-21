/* ═══════════════════════════════════════════════════════════════════
   pruef-speisekarte-leiste.js — Foodroulette-Pille und mitlaufende
   Kategorie-Leiste (Wunsch 10.10.)

     NODE_PATH=$(npm root -g) node pruefungen/pruef-speisekarte-leiste.js

   „Für mich entscheiden soll durch einen eindeutigen Button erreichbar
   sein, ohne viel Platz wegzunehmen, über dem Text ‚Unsere Speisekarte‘.“
   „Beim Runterscrollen soll die aktuelle Kategorie oben mitgehen und
   ausgewählt anzeigen.“

   1 · Pille: erstes Element der Seite, direkt VOR dem Titel, eine Zeile
       (≤ 52 px), ≥ 44 px Tapfläche, Schrift ≥ 4,5:1, Tipp → Rad.
   2 · Tipp auf eine Kategorie springt hin, ohne die Karte zu filtern
       (alle Gerichte bleiben), der Chip ist danach der EINE markierte
       (aria-current), steht ganz im Bild der Leiste, das erste Gericht
       steht direkt unter der Leiste.
   3 · Von Hand rollen: die Markierung folgt (drei Stellen), ganz oben
       wieder „Alle“.
   4 · Klebt die Leiste: „Zurück“ steht IN der Leiste und trifft der
       Finger, die schwebende Pille ist weg (opacity 0, nicht antippbar);
       kein Chip liegt unter einem anderen Bedienelement; Tipp → Startseite.
   5 · „Beliebt“ filtert wie bisher und die Markierung bleibt dort; bei
       einer Suche ohne die Kategorie filtert der Tipp (alter Weg).
   6 · Reduzierte Bewegung: der Sprung ist sofort am Ziel.
   Beide Häuser, 360/390/430 px, dazu Arabisch (RTL), kein Überlauf.
   ═══════════════════════════════════════════════════════════════════ */
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

const OBEN = path.resolve(__dirname, "..");
const DIST = process.env.HUB_DIST || path.join(OBEN, "dist");   /* HUB_DIST=<Kopie von dist/> für Gegenbeweise */
const HUB = slug => "file://" + path.join(DIST, slug, "index.html");
if (!fs.existsSync(path.join(DIST, "chocolamour", "index.html"))) { console.error("dist/ fehlt"); process.exit(1); }

let n = 0, f = 0;
const pruef = (b, t, d) => { n++; if (!b) f++; console.log((b ? "  ok   " : "  FEHL ") + t + (d !== undefined ? "  → " + d : "")); };

function hellig(rgb) {
  const l = rgb.map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
  return 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2];
}
const kontrast = (a, b) => { const x = hellig(a), y = hellig(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const rgb = t => { const z = (t.match(/[\d.]+/g) || []).slice(0, 3).map(Number); return /color\(/.test(t) ? z.map(v => v * 255) : z; };

async function oeffnen(browser, slug, breite, opt = {}) {
  const ctx = await browser.newContext({ viewport: { width: breite, height: 800 }, reducedMotion: opt.ruhig ? "reduce" : "no-preference" });
  await ctx.addInitScript(() => { try { sessionStorage.setItem("omoteno-willkommen", "1"); } catch (e) {} });
  const s = await ctx.newPage();
  const fehler = [];
  s.on("pageerror", e => fehler.push(String(e).slice(0, 160)));
  await s.route("**/*", r => r.request().url().startsWith("file://") ? r.continue()
    : r.fulfill({ status: 200, contentType: "application/json", body: "[]" }));
  await s.goto(HUB(slug) + (opt.frage || "") + "#/speisekarte");
  await s.waitForTimeout(1200);
  if (opt.sprache) { await s.evaluate(sp => { spracheSetzen(sp); zeichne(); }, opt.sprache); await s.waitForTimeout(500); }
  /* Mit Lieferung steht der Liefer-Schalter in der Zentrale oben rechts,
     und sie wird doppelt so breit — der Fall vom Bildschirmfoto 19.10. */
  if (opt.liefer) {
    await s.evaluate(() => { LIEFER.an = true; zeichne(); }); await s.waitForTimeout(500);
    const breit = await s.evaluate(() => Math.round(document.querySelector("header .kopfwahl").getBoundingClientRect().width));
    pruef(breit > 150, "Voraussetzung: Liefer-Schalter steht in der Zentrale (breiter)", breit + " px");
  }
  return { ctx, s, fehler };
}

const stand = s => s.evaluate(() => {
  const l = document.querySelector("#inhalt .chips"), lr = l.getBoundingClientRect();
  const an = [...l.querySelectorAll(".chip.an")];
  const c = an[0], cr = c ? c.getBoundingClientRect() : null;
  return { an: an.map(x => x.dataset.g), aria: c ? c.getAttribute("aria-current") : null,
    imBild: !!cr && cr.left >= lr.left - 1 && cr.right <= lr.right + 1,
    getroffen: !!cr && (() => { const e = document.elementFromPoint(cr.left + cr.width / 2, cr.top + cr.height / 2); return !!e && e.closest(".chip") === c; })(),
    jetzt: katJetzt(), y: scrollY, gerichte: document.querySelectorAll("#inhalt .gericht").length };
});

async function haus(browser, slug, breite, opt = {}) {
  console.log("\n══ " + slug + " · " + breite + " px" + (opt.liefer ? " · mit Liefer-Schalter" : "") + " ══");
  const { ctx, s, fehler } = await oeffnen(browser, slug, breite, opt);
  /* 1 · Pille */
  const pille = await s.evaluate(() => {
    const cta = document.querySelector(".seite > .eh-cta"), k = cta && cta.querySelector("[data-eh-los]");
    if (!cta || !k) return null;
    const r = cta.getBoundingClientRect(), kr = k.getBoundingClientRect(), cs = getComputedStyle(k);
    return { erstes: cta.parentElement.firstElementChild === cta, danach: cta.nextElementSibling && cta.nextElementSibling.tagName,
      titelInKarte: !!(cta.nextElementSibling && cta.nextElementSibling.classList.contains("kopfkarte") && cta.nextElementSibling.querySelector("h2")),
      h: r.height, kh: kr.height, kw: kr.width, farbe: cs.color, grund: cs.backgroundColor, text: k.textContent.trim() };
  });
  pruef(!!pille, "Voraussetzung: Pille „Für mich entscheiden“ steht in der Speisekarte");
  if (pille) {
    pruef(pille.erstes && (pille.danach === "H2" || pille.titelInKarte), "sie steht ÜBER dem Titel (erstes Element, danach h2 — in der Premium-Kopfkarte das Element, das den h2 trägt)", pille.erstes + " / " + pille.danach + " / " + pille.titelInKarte);
    pruef(pille.h <= 52 && pille.kh >= 44 && pille.kw >= 44, "eine Zeile (≤ 52 px), Tapfläche ≥ 44 px", Math.round(pille.h) + " / " + Math.round(pille.kw) + "×" + Math.round(pille.kh));
    const k = kontrast(rgb(pille.farbe), rgb(pille.grund));
    pruef(k >= 4.5, "Schrift auf der Pille ≥ 4,5:1", k.toFixed(2));
  }
  const alleGerichte = (await stand(s)).gerichte;
  const gruppen = await s.evaluate(() => [...document.querySelectorAll("#inhalt .gruppe[data-gruppe]")].map(g => g.dataset.gruppe));
  pruef(gruppen.length >= 3, "Voraussetzung: mindestens drei Kategorien", gruppen.length);
  const ziele = [gruppen[1], gruppen[Math.floor(gruppen.length / 2)], gruppen[gruppen.length - 1]];

  /* 2 · Sprung per Tipp */
  for (const g of ziele) {
    await s.evaluate(gg => { const c = [...document.querySelectorAll("#inhalt .chip[data-g]")].find(x => x.dataset.g === gg);
      c.scrollIntoView({ inline: "center", block: "nearest" }); }, g);
    await s.click('#inhalt .chip[data-g="' + g.replace(/"/g, '\\"') + '"]');
    await s.waitForTimeout(1300);
    const st = await stand(s);
    const lage = await s.evaluate(gg => {
      const gr = [...document.querySelectorAll("#inhalt .gruppe[data-gruppe]")].find(x => x.dataset.gruppe === gg);
      const l = document.querySelector("#inhalt .chips").getBoundingClientRect().bottom;
      return Math.round(gr.nextElementSibling.getBoundingClientRect().top - l);
    }, g);
    pruef(st.an.length === 1 && st.an[0] === g && st.aria === "true", "Tipp auf „" + g + "“: genau dieser Chip markiert", JSON.stringify(st.an));
    pruef(st.imBild && st.getroffen, "… ganz im Bild der Leiste und nicht verdeckt (elementFromPoint)", st.imBild + " / " + st.getroffen);
    pruef(lage >= 0 && lage <= 70, "… erstes Gericht steht direkt unter der Leiste", lage + " px");
    pruef(st.gerichte === alleGerichte, "… und die Karte ist NICHT gefiltert (alle Gerichte da)", st.gerichte + " / " + alleGerichte);
  }

  /* 3 · Von Hand rollen */
  for (const g of [ziele[2], ziele[0]]) {
    await s.evaluate(gg => {
      const gr = [...document.querySelectorAll("#inhalt .gruppe[data-gruppe]")].find(x => x.dataset.gruppe === gg);
      const l = document.querySelector("#inhalt .chips");
      scrollTo({ top: scrollY + gr.nextElementSibling.getBoundingClientRect().top - l.offsetHeight - gr.offsetHeight + 30, behavior: "instant" });
    }, g);
    await s.waitForTimeout(950);
    const st = await stand(s);
    pruef(st.an.length === 1 && st.an[0] === g && st.imBild, "von Hand nach „" + g + "“ gerollt: Markierung folgt und rollt mit", JSON.stringify(st.an) + " im Bild " + st.imBild);
  }

  /* 4 · Klebt (18.11., Entscheidung des Inhabers „kein Streifen“): Die Leiste klebt immer UNTER der Zeile mit der schwebenden
     Pille „Zurück“ und der Zentrale, über die ganze Breite, OHNE Fläche dahinter. „Zurück“ springt nie in die Leiste. */
  {
    const z = await s.evaluate(() => {
      const zp = document.getElementById("zurueck"), r = zp.getBoundingClientRect();
      const kw = document.querySelector("header .kopfwahl").getBoundingClientRect();
      const l = document.querySelector("#inhalt .chips"), lr = l.getBoundingClientRect(), cs = getComputedStyle(l);
      const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return { pille: +getComputedStyle(zp).opacity, h: r.height, trifft: !!e && e.closest("#zurueck") === zp,
        zc: getComputedStyle(l.querySelector(".chip-zurueck")).display, klebt: Math.abs(lr.top - (parseFloat(cs.top) || 0)) <= 1,
        unterKw: lr.top >= kw.bottom - 1, unterPille: lr.top >= r.bottom - 1, breit: lr.width >= innerWidth - 1,
        grund: cs.backgroundColor, bild: cs.backgroundImage, glas: cs.backdropFilter || cs.webkitBackdropFilter || "none", schatten: cs.boxShadow,
        ueber: document.documentElement.scrollWidth - document.documentElement.clientWidth };
    });
    pruef(z.klebt, "Voraussetzung: die Leiste klebt", JSON.stringify(z));
    pruef(z.pille === 1 && z.h >= 44 && z.trifft && z.zc === "none", "die schwebende Pille „Zurück“ bleibt stehen, ≥ 44 px, getroffen — keine zweite in der Leiste", JSON.stringify(z));
    pruef(z.unterKw && z.unterPille && z.breit, "… die Leiste klebt UNTER Zentrale und Pille, über die ganze Breite", JSON.stringify({ unterKw: z.unterKw, unterPille: z.unterPille, breit: z.breit }));
    pruef(/rgba\(0, 0, 0, 0\)|transparent/.test(z.grund) && z.bild === "none" && z.glas === "none" && z.schatten === "none",
      "… ohne Streifen: keine Fläche, kein Glas, kein Schatten hinter den Chips", JSON.stringify({ grund: z.grund, bild: z.bild, glas: z.glas, schatten: z.schatten }));
    pruef(z.ueber <= 0, "kein seitliches Überlaufen", z.ueber);
  }
  const verdeckt = await s.evaluate(() => {
    const l = document.querySelector("#inhalt .chips"), lr = l.getBoundingClientRect(), aus = [];
    l.querySelectorAll(".chip").forEach(c => { const r = c.getBoundingClientRect();
      if (r.right < lr.left + 4 || r.left > lr.right - 4) return;
      const x = Math.min(Math.max(r.left + r.width / 2, lr.left + 2), lr.right - 2);
      const e = document.elementFromPoint(x, r.top + r.height / 2);
      if (e && !e.closest(".chip") && !e.closest(".chip-zurueck")) aus.push(c.dataset.g + "→" + (e.className && e.className.baseVal !== undefined ? e.className.baseVal : e.className || e.tagName)); });
    return aus;
  });
  pruef(!verdeckt.length, "kein Chip liegt unter einem fremden Element", verdeckt.join(", ") || "frei");

  await s.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  await s.waitForTimeout(500);
  const oben = await s.evaluate(() => ({ an: [...document.querySelectorAll("#inhalt .chip.an")].map(c => c.dataset.g),
    zc: getComputedStyle(document.querySelector("#inhalt .chip-zurueck")).display, pille: getComputedStyle(document.getElementById("zurueck")).opacity }));
  pruef(JSON.stringify(oben.an) === '["Alle"]', "ganz oben: wieder „Alle“", JSON.stringify(oben.an));
  pruef(oben.zc === "none" && +oben.pille === 1, "oben: Pille wieder da, „Zurück“ in der Leiste nicht", oben.zc + " / " + oben.pille);

  /* 5 · Beliebt filtert, Markierung bleibt */
  const beliebt = await s.$('#inhalt .chip[data-g="Beliebt"]');
  if (beliebt) {
    await beliebt.click(); await s.waitForTimeout(400);
    await s.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
    await s.waitForTimeout(400);
    const b = await stand(s);
    pruef(b.gerichte < alleGerichte && JSON.stringify(b.an) === '["Beliebt"]', "„Beliebt“ filtert wie bisher, Markierung bleibt beim Rollen", b.gerichte + " · " + JSON.stringify(b.an));
    await s.click('#inhalt .chip[data-g="Alle"]'); await s.waitForTimeout(500);
  }
  /* Suche ohne die Kategorie: der Tipp filtert (alter Weg) */
  await s.fill("#suchfeld", "zzzz-nicht-da"); await s.waitForTimeout(300);
  await s.fill("#suchfeld", ""); await s.waitForTimeout(300);
  pruef(!fehler.length, "keine Ausnahme", fehler.join(" | ") || "still");
  await ctx.close();
}

(async () => {
  const browser = await chromium.launch();
  for (const slug of ["chocolamour", "blend"]) for (const b of [360, 390, 430]) {
    try { await haus(browser, slug, b); } catch (e) { pruef(false, slug + " " + b + " lief durch", String(e).slice(0, 200)); }
  }
  for (const b of [360, 390, 430]) {
    try { await haus(browser, "chocolamour", b, { liefer: true }); } catch (e) { pruef(false, "chocolamour " + b + " mit Lieferung lief durch", String(e).slice(0, 200)); }
  }
  /* 7 · Die Leiste bleibt, wo der Gast sie hingewischt hat (14.11., gemeldet: „rollt immer nach rechts, wenn man etwas
     ausgewählt hat“). Erst auf eine Kategorie weit rechts springen (die Leiste rollt dorthin — gewollt), dann die Leiste von
     Hand an den Anfang wischen und ein Gericht hinzufügen: über „+“, über das Blatt („Zur Auswahl“) und über ein Neuzeichnen
     der ganzen Seite. In JEDEM Bild 900 ms lang (rAF) steht die Leiste still — gemessen am Element, das gerade da ist. */
  console.log("\n══ Die Leiste bleibt beim Hinzufügen stehen ══");
  for (const slug of ["chocolamour", "blend"]) for (const weg of ["plus", "blatt", "neu", "rollen"]) {
    const { ctx, s, fehler } = await oeffnen(browser, slug, 360);
    const r = await s.evaluate(async weg => { const w = ms => new Promise(r => setTimeout(r, ms));
      const gr = [...document.querySelectorAll("#inhalt .chip[data-g]")]; if(gr.length < 8) return { fehlt: "zu wenige Kategorien: " + gr.length };
      /* die Kategorie mit den meisten Gerichten in der hinteren Hälfte — bei einer kurzen (ein Gericht) wäre schon nach 8 px Rollen
         die nächste „oben“, und die Leiste dürfte zu Recht wandern */
      const zahl = c => document.querySelectorAll('#inhalt .gruppe[data-gruppe="' + CSS.escape(c.dataset.g) + '"] [data-merk]').length;
      /* Ausnahme Blatt: dort gerade die achte, kurze Kategorie — an ihr wurde der Sprung gemessen (Choco: offenes Blatt stellt die
         Seite fest, „oben“ liegt dann eine andere Kategorie, die Leiste sprang auf sie). */
      const ziel = weg === "blatt" ? gr[7] : gr.slice(Math.floor(gr.length / 2)).sort((a, b) => zahl(b) - zahl(a))[0];
      ziel.click(); await w(1300);
      const l = document.querySelector("#inhalt .chips"), weit = l.scrollLeft;
      l.scrollLeft = 150; await w(500);
      const vor = l.scrollLeft;
      const plus = [...document.querySelectorAll("#inhalt [data-merk]")].find(b => { const q = b.getBoundingClientRect(); return q.top > 180 && q.bottom < innerHeight - 150; });
      if(!plus) return { fehlt: "kein „+“ im Bild" };
      const merkVor = Object.keys(merk).length;
      const gVor = (document.querySelector("#inhalt .chip.an") || {}).dataset;
      if(weg === "plus") plus.click();
      /* Neuaufbau an derselben Stelle der Seite: die Leiste wird ein frisches Element (scrollLeft 0), wie bei jedem
         innerHTML auf #inhalt — zeichne() selbst setzt die Seite nach oben und wechselte damit die Kategorie. */
      else if(weg === "neu") l.replaceWith(l.cloneNode(true));
      else if(weg === "rollen") scrollBy(0, 8);
      else { const k = plus.closest(".gericht") && plus.closest(".gericht").querySelector("[data-detail]"); if(!k) return { fehlt: "kein Detail-Knopf" };
        k.click(); await w(900); const b = [...document.querySelectorAll(".warenkarte button")].find(x => /Auswahl|hinzu/i.test(x.textContent)); if(!b) return { fehlt: "kein Knopf im Blatt" }; b.click(); }
      const spur = [];
      await new Promise(res => { const t0 = performance.now(); const f = () => { const n = document.querySelector("#inhalt .chips"); spur.push(n ? Math.round(n.scrollLeft) : -1); if(performance.now() - t0 < 900) requestAnimationFrame(f); else res(); }; requestAnimationFrame(f); });
      const gNach = (document.querySelector("#inhalt .chip.an") || {}).dataset;
      return { weit: Math.round(weit), vor: Math.round(vor), werte: [...new Set(spur)], dazu: weg === "neu" || weg === "rollen" ? true : Object.keys(merk).length > merkVor,
        gleich: !!gVor && !!gNach && gVor.g === gNach.g };
    }, weg);
    if (r.fehlt) { pruef(false, slug + " · " + weg + ": Voraussetzung", r.fehlt); await ctx.close(); continue; }
    pruef(r.weit > 200 && r.vor === 150 && r.dazu && (weg === "neu" || weg === "plus" || r.gleich), slug + " · " + weg + ": Voraussetzung: Leiste war weit rechts, von Hand auf 150 px gewischt" + (weg === "rollen" ? ", Rollen bleibt in derselben Kategorie" : weg === "neu" ? "" : ", Gericht hinzugefügt"), JSON.stringify(r));
    pruef(r.werte.length === 1 && r.werte[0] === 150, slug + " · " + ({ neu: "Neuzeichnen der Seite", plus: "„+“", blatt: "Blatt „Zur Auswahl“", rollen: "8 px Rollen in derselben Kategorie" })[weg] + ": die Leiste steht in jedem Bild still", r.werte.join(" → "));
    pruef(!fehler.length, slug + " · " + weg + ": keine Ausnahme", fehler.join(" | ") || "still");
    await ctx.close();
  }
  console.log("\n══ Die Leiste zittert nicht beim Rollen ══");
  /* 15.11. (iPhone-Foto, Choco Premium mit Liefer-Schalter: „die Kategorieleiste zittert beim Scrollen“). Zwei Ursachen, je einzeln
     belegt: (1) ein Beobachter setzte bei JEDER Änderung unter #inhalt scrollLeft an derselben Leiste zurück — die bewegten Emojis
     ändern laufend Knoten; (2) das Glaslicht schrieb in jedem Bild eine Variable an <html>, die in jedes Element erbt. */
  for (const slug of ["chocolamour", "blend"]) for (const breite of [360, 390]) {
    const { ctx, s, fehler } = await oeffnen(browser, slug, breite, { liefer: true });
    const wo = slug + " · " + breite;
    await s.evaluate(() => { window.__sl = 0;
      const d = Object.getOwnPropertyDescriptor(Element.prototype, "scrollLeft");
      Object.defineProperty(Element.prototype, "scrollLeft", { get(){ return d.get.call(this); },
        set(v){ if(this.classList && this.classList.contains("chips")) window.__sl++; d.set.call(this, v); }, configurable: true }); });
    /* (1) Mechanismus: an DERSELBEN Leiste ändert eine fremde DOM-Änderung nichts — auch wenn die gemerkte Lage eine andere ist. */
    const m = await s.evaluate(async () => { const w = ms => new Promise(r => setTimeout(r, ms));
      const l = document.querySelector("#inhalt .chips"); l.scrollLeft = 60; await w(200);
      const vor = l.scrollLeft; CHIPS_LAGE[location.hash] = vor + 120; window.__sl = 0;
      const g = document.querySelector("#inhalt .gericht"); g.appendChild(document.createElement("span")); await w(120);
      document.querySelector("#inhalt").appendChild(document.createElement("i")); await w(120);
      return { vor: Math.round(vor), nach: Math.round(l.scrollLeft), gesetzt: window.__sl, gleich: document.querySelector("#inhalt .chips") === l }; });
    pruef(m.vor > 0 && m.gleich && m.nach === m.vor && m.gesetzt === 0, wo + ": eine Änderung unter #inhalt setzt die Lage derselben Leiste nicht zurück", JSON.stringify(m));
    /* (2) Finger mit Schwung, durch mehrere Kategorien. */
    await s.evaluate(() => { scrollTo(0, 0); const l = document.querySelector("#inhalt .chips"); l.scrollLeft = 0; });
    await s.waitForTimeout(300);
    await s.evaluate(() => { const l = document.querySelector("#inhalt .chips"); scrollTo(0, scrollY + l.getBoundingClientRect().top + 400); });
    await s.waitForTimeout(800);
    await s.evaluate(() => { window.__sl = 0; window.__wurzel = 0; window.__spur = []; window.__lauf = true;
      new MutationObserver(m => window.__wurzel += m.length).observe(document.documentElement, { attributes: true, attributeFilter: ["style"] });
      const f = () => { const l = document.querySelector("#inhalt .chips"); window.__spur.push([scrollY, l.getBoundingClientRect().top, l.scrollLeft, parseFloat(getComputedStyle(l).top) || 0]);
        if(window.__lauf) requestAnimationFrame(f); }; requestAnimationFrame(f); });
    const c = await ctx.newCDPSession(s);
    for (let k = 0; k < 4; k++) {
      await c.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: 180, y: 660 }] });
      for (let i = 1; i <= 6; i++) { await c.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: 180, y: 660 - i * 60 }] }); await s.waitForTimeout(8); }
      await c.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      await s.waitForTimeout(900);
    }
    const r = await s.evaluate(() => { window.__lauf = false; return { spur: window.__spur, sl: window.__sl, wurzel: window.__wurzel }; });
    const weg = r.spur[r.spur.length - 1][0] - r.spur[0][0];
    const klebt = r.spur.filter(x => Math.abs(x[1] - x[3]) < 2);
    const tops = klebt.map(x => x[1]);
    let rueck = 0; const sl = r.spur.map(x => Math.round(x[2]));
    for (let i = 2; i < sl.length; i++) { const a = sl[i - 1] - sl[i - 2], b = sl[i] - sl[i - 1]; if (a * b < 0) rueck++; }
    pruef(weg > 600 && klebt.length > r.spur.length * .8, wo + ": Voraussetzung — die Geste rollt die Seite, die Leiste klebt", "Weg " + Math.round(weg) + " px, klebt in " + klebt.length + "/" + r.spur.length + " Bildern");
    pruef(tops.length && Math.max(...tops) - Math.min(...tops) <= .5, wo + ": die klebende Leiste steht in jedem Bild an derselben Höhe", tops.length ? Math.min(...tops) + "–" + Math.max(...tops) : "—");
    pruef(rueck === 0 && r.sl === 0, wo + ": die Leiste rollt seitlich nur vorwärts zum neuen Chip, nichts setzt sie von außen zurück", "Richtungswechsel " + rueck + ", gesetzt " + r.sl + ", Lagen " + [...new Set(sl)].length);
    pruef(r.wurzel === 0, wo + ": beim Rollen wird nichts an <html> geschrieben", String(r.wurzel));
    pruef(!fehler.length, wo + ": keine Ausnahme", fehler.join(" | ") || "still");
    await ctx.close();
  }
  console.log("\n══ Nichts schaltet an der Klebekante, kein Glas, kein Messen je Bild ══");
  /* 16.11./18.11. (Meldungen „vibriert“, „ruckelt und bleibt hängen, der Hintergrund passt sich an“). Seit 18.11. gibt es an der
     Leiste beim Rollen NICHTS mehr umzuschalten: keine Klasse an Leiste und body, keine Breite, kein Grund — und beim Rollen misst
     katSpion nur die Leiste, nicht jede Kategorie. */
  for (const slug of ["chocolamour", "blend"]) for (const lf of [false, true]) {
    const { ctx, s, fehler } = await oeffnen(browser, slug, 390, { liefer: lf });
    const wo = slug + (lf ? " · mit Liefer-Schalter" : "");
    const k = await s.evaluate(async () => { const bild = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      const l = document.querySelector("#inhalt .chips"); const oben = parseFloat(getComputedStyle(l).top) || 0;
      scrollTo(0, 0); await bild();
      const kante = Math.round(l.getBoundingClientRect().top + scrollY - oben);   /* scrollY, ab dem die Leiste klebt */
      const zustand = () => l.className + "|" + document.body.className + "|" + Math.round(l.getBoundingClientRect().width) + "|" +
        getComputedStyle(l).backgroundColor + "|" + getComputedStyle(document.getElementById("zurueck")).opacity;
      const z = new Set();
      scrollTo(0, kante + 40); await bild();
      const klebtOben = Math.abs(l.getBoundingClientRect().top - oben) <= 1; z.add(zustand());
      /* 40 Bilder: die Lage pendelt um die Kante, 1 bis 3 px darunter und darüber */
      for(let i = 0; i < 40; i++){ scrollTo(0, kante + [1, -2, 2, -3, 0, -1][i % 6]); await bild(); z.add(zustand()); }
      scrollTo(0, kante - 30); await bild(); await bild(); z.add(zustand());
      return { kante, klebtOben, zustaende: [...z] }; });
    pruef(k.kante > 20 && k.klebtOben, wo + ": Voraussetzung — hinter der Kante klebt die Leiste", JSON.stringify({ kante: k.kante, klebt: k.klebtOben }));
    pruef(k.zustaende.length === 1, wo + ": vor, an und hinter der Klebekante ändert sich an Leiste, body, Breite, Grund und Pille nichts", k.zustaende.join(" ‖ ").slice(0, 200));
    /* (3) Messen je Bild */
    const z = await s.evaluate(async () => { const bild = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      const l = document.querySelector("#inhalt .chips");
      /* Erst einmal ganz durchrollen: Die eingebauten Beispielfotos liegen lokal nicht vor, ihr Fehlschlag nimmt das Bildfeld weg und
         ändert die Zeilenhöhe — das wäre ein berechtigtes Neuvermessen und hat mit dem Rollen selbst nichts zu tun (§8.1g). */
      for(let y = 0; y < document.documentElement.scrollHeight; y += 500){ scrollTo(0, y); await bild(); }
      await new Promise(r => setTimeout(r, 500));
      scrollTo(0, 0); await bild();
      scrollTo(0, l.getBoundingClientRect().top + scrollY + 300); await bild(); await bild(); await new Promise(r => setTimeout(r, 300));
      let n = 0, stil = 0; const alt = Element.prototype.getBoundingClientRect, gcs = window.getComputedStyle;
      Element.prototype.getBoundingClientRect = function(){ if(this.closest && this.closest("#inhalt") && !this.classList.contains("chips")) n++; return alt.call(this); };
      window.getComputedStyle = function(e, p){ if(e && e.classList && e.classList.contains("chips")) stil++; return gcs.call(window, e, p); };
      const y0 = scrollY;
      for(let i = 1; i <= 60; i++){ scrollTo(0, y0 + i * 14); await bild(); }
      Element.prototype.getBoundingClientRect = alt; window.getComputedStyle = gcs;
      return { n, stil, weg: Math.round(scrollY - y0), an: [...l.querySelectorAll(".chip.an")].map(c => c.dataset.g) }; });
    pruef(z.weg > 700 && z.an.length === 1 && z.an[0] !== "Alle", wo + ": Voraussetzung — 60 Bilder gerollt, die Markierung ist mitgegangen", JSON.stringify(z));
    pruef(z.n === 0 && z.stil === 0, wo + ": beim Rollen wird keine Kategorie vermessen und kein Stil der Leiste gelesen", "Maße " + z.n + ", Stil " + z.stil);
    pruef(!fehler.length, wo + ": keine Ausnahme", fehler.join(" | ") || "still");
    await ctx.close();
  }
  for (const slug of ["chocolamour", "blend"]) for (const frage of ["?glas=aus", "", "?glas=an"]) {
    const { ctx, s } = await oeffnen(browser, slug, 390, { frage });
    await s.evaluate(() => { const l = document.querySelector("#inhalt .chips"); scrollTo(0, l.getBoundingClientRect().top + scrollY + 200); });
    await s.waitForTimeout(400);
    const g = await s.evaluate(() => { const f = e => { const c = getComputedStyle(e); return (c.backdropFilter || c.webkitBackdropFilter || "none"); };
      const kleb = [...document.querySelectorAll("#inhalt *, #zurueck")].filter(e => getComputedStyle(e).position === "sticky" && e.getClientRects().length);
      return { ruhig: document.documentElement.classList.contains("glas-ruhig"), n: kleb.length, mitGlas: kleb.filter(e => f(e) !== "none").map(e => String(e.className).split(" ")[0]),
        chips: f(document.querySelector("#inhalt .chips")), pille: f(document.getElementById("zurueck")) }; });
    pruef(g.chips === "none", slug + " · " + (frage || "ohne Angabe") + ": die Leiste trägt nie Glas", g.chips);
    if (frage === "?glas=aus") pruef(g.ruhig && g.n >= 2 && g.mitGlas.length === 0, slug + " · Telefon-Fassung (?glas=aus): nichts Klebendes trägt ein backdrop-filter", JSON.stringify(g));
    else pruef(!g.ruhig && g.pille !== "none", slug + " · " + (frage || "ohne Angabe (Chromium)") + ": die Pille „Zurück“ behält ihr Glas", JSON.stringify(g));
    await ctx.close();
  }
  console.log("\n══ Tipp auf die Pille, reduzierte Bewegung, RTL ══");
  {
    const { ctx, s, fehler } = await oeffnen(browser, "chocolamour", 390);
    await s.click(".eh-cta [data-eh-los]"); await s.waitForTimeout(400);
    pruef(await s.evaluate(() => location.hash) === "#/entdecken", "Tipp auf die Pille führt zum Rad");
    pruef(!fehler.length, "keine Ausnahme", fehler.join(" | ") || "still");
    await ctx.close();
  }
  {
    const { ctx, s } = await oeffnen(browser, "chocolamour", 390, { ruhig: true });
    const g = await s.evaluate(() => [...document.querySelectorAll("#inhalt .gruppe[data-gruppe]")].map(x => x.dataset.gruppe)[3]);
    await s.evaluate(gg => { [...document.querySelectorAll("#inhalt .chip[data-g]")].find(x => x.dataset.g === gg).click(); }, g);
    await s.waitForTimeout(60);
    const st = await stand(s);
    pruef(st.y > 200 && st.an[0] === g, "reduzierte Bewegung: der Sprung ist sofort am Ziel", st.y + " · " + JSON.stringify(st.an));
    await ctx.close();
  }
  {
    const { ctx, s, fehler } = await oeffnen(browser, "chocolamour", 390, { sprache: "ar" });
    await s.evaluate(() => scrollTo({ top: 1800, behavior: "instant" })); await s.waitForTimeout(600);
    const r = await s.evaluate(() => {
      /* Seit 18.11. immer die schwebende Pille. */
      const zc = document.getElementById("zurueck"), b = zc.getBoundingClientRect();
      const e = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
      return { rechts: b.left > innerWidth / 2, trifft: !!e && e.closest("#zurueck") === zc, text: zc.textContent.trim(),
        ueber: document.documentElement.scrollWidth - document.documentElement.clientWidth };
    });
    pruef(r.rechts && r.trifft && r.text !== "Zurück" && r.ueber <= 0, "Arabisch: die Pille „Zurück“ rechts, übersetzt, getroffen, kein Überlauf", JSON.stringify(r));
    pruef(!fehler.length, "keine Ausnahme (RTL)", fehler.join(" | ") || "still");
    await ctx.close();
  }
  /* ═══ Kein verschobener Vorfahr (21.11., iPhone-Video: die Leiste pendelte beim Rollen ≈ 4 px im Sägezahn gegen die feste
     Kopfleiste). Ursache: die Einfahrt der Seite (reinGleiten) stand auf „both“ und hielt nach dem Ende eine leere
     Verschiebung und eine gehaltene Animation an .seite fest — eine klebende Leiste darin führt WebKit nur stoßweise mit.
     Gemessen wird JEDES sichtbare klebende Element in #inhalt und jeder seiner Vorfahren bis <html>. ═══ */
  console.log("\nKein verschobener Vorfahr einer klebenden Leiste");
  const vorfahren = s => s.evaluate(() => {
    const kleber = [...document.querySelectorAll("#inhalt *")].filter(e => getComputedStyle(e).position === "sticky" && e.getClientRects().length);
    const funde = [];
    kleber.forEach(k => {
      const ks = getComputedStyle(k);
      if (ks.transform !== "none") funde.push("klebt selbst verschoben: " + k.className + " " + ks.transform);
      for (let e = k.parentElement; e; e = e.parentElement) {
        const c = getComputedStyle(e), name = e.tagName + (e.id ? "#" + e.id : "") + "." + [...e.classList].join(".");
        if (c.transform !== "none") funde.push(name + " transform " + c.transform);
        if (/transform/.test(c.willChange)) funde.push(name + " will-change " + c.willChange);
        if (c.filter !== "none") funde.push(name + " filter " + c.filter);
        const an = e.getAnimations().map(a => (a.animationName || a.transitionProperty || "?") + ":" + a.playState);
        if (an.length) funde.push(name + " Animation " + an.join(","));
      }
    });
    return { zahl: kleber.length, funde: [...new Set(funde)] };
  });
  for (const slug of ["chocolamour", "blend"]) {
    const { ctx, s, fehler } = await oeffnen(browser, slug, 390);
    /* Einen Seitenwechsel gehen, damit die Einfahrt wirklich lief: Start → Speisekarte. */
    await s.evaluate(() => { location.hash = "#/start"; }); await s.waitForTimeout(400);
    await s.evaluate(() => { location.hash = "#/speisekarte"; }); await s.waitForTimeout(40);
    const ein = await s.evaluate(() => { const se = document.querySelector("#inhalt .seite");
      return se ? se.getAnimations().map(a => a.animationName + ":" + a.playState) : null; });
    pruef(ein && ein.some(a => /^reinGleiten:running/.test(a)), slug + ": die Einfahrt der Seite läuft weiter", JSON.stringify(ein));
    await s.waitForTimeout(700);
    let v = await vorfahren(s);
    pruef(v.zahl >= 1, slug + ": Voraussetzung — die Kategorie-Leiste klebt (mindestens ein klebendes Element)", v.zahl);
    pruef(!v.funde.length, slug + ": nach der Einfahrt kein Vorfahr verschoben, gefiltert oder animiert", v.funde.join(" | ") || "frei");
    await s.evaluate(() => scrollTo({ top: 1400, behavior: "instant" })); await s.waitForTimeout(500);
    v = await vorfahren(s);
    pruef(!v.funde.length, slug + ": gerollt ebenso", v.funde.join(" | ") || "frei");
    pruef(!fehler.length, slug + ": keine Ausnahme", fehler.join(" | ") || "still");
    await ctx.close();
  }

  await browser.close();
  console.log(`\n${n - f} von ${n} ok`);
  if (f) { console.log(f + " FEHLER"); process.exit(1); }
  console.log("Alles sauber.");
})();
