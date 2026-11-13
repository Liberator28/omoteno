/* ═══════════════════════════════════════════════════════════════════
   PRÜFUNG · Stile der Speisekarte (Liste, Bühne, Raster, Flink) + Filter

     NODE_PATH=$(npm root -g) node pruefungen/pruef-kartenstil.js
     (braucht dist/ — vorher „node erzeuger/erzeuge-hub.js --alle")

   > Anlass (17.10.). Wunsch mit Fotos (Sushi-App, MenuVA, FeastRocket):
   > „Die Gerichte sind im Vordergrund … Ideen von den drei Stilen …
   > man soll wechseln können.“ Den Stil wählt der Betrieb im Board
   > (hub_stil.karte).

   ZWEITE QUELLEN:
     · Zahl der Gerichte: der Stil „liste“ desselben Hauses (der war vor
       dem Umbau die einzige Darstellung) — jeder Stil zeigt genau so
       viele.
     · „liste“ bytegleich: gerichtHTML aus dem Stand VOR dem Umbau
       (git show STAND:vorlagen/hub.vorlage.html) läuft im selben Hub
       gegen dieselben Gerichte (§8.1a: wo der alte Stand richtig war,
       kommt er unverändert heraus).

   1 · Jedes Haus × jeder Stil × 390 hell/dunkel, 360 ganz weiß,
       430 ganz schwarz, 1280: alle Gerichte da, kein Überlauf, jede
       Schrift der Karte ≥ 4,5:1 auf ihrer GEMISCHTEN Fläche.
   2 · Jeder Stil, je Haus: „+“ legt genau dieses Gericht in die Auswahl,
       ein Tipp öffnet das Detailblatt DIESES Gerichts, die Kategorie-
       Leiste folgt dem Rollen, Tapflächen der neuen Knöpfe ≥ 44 px.
   3 · Filter: Vegan zeigt nur Veganes, „ohne …“ nur Gerichte mit
       Angaben und ohne dieses Allergen, Zurücksetzen alles.
   4 · Feste Liste: Unbekanntes und Anführungszeichen → „liste“; der
       Live-Weg (betriebe.hub_stil.karte) zeichnet um.
   5 · Board: Auswahl über den echten Tipp färbt die Vorschau, erst
       „Übernehmen“ schreibt, zusammengeführt (Nachbarn bleiben), nach
       dem Neuöffnen der gespeicherte Stand (§8.1m).
   ═══════════════════════════════════════════════════════════════════ */
const { chromium } = require("playwright");
const { gruppeZu } = require("./werkzeug/zentrale");
const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

const OBEN = path.join(__dirname, "..");
const DIST = path.join(OBEN, "dist");
const ADMIN = path.join(OBEN, "seiten", "admin.html");
const BASIS = "https://omoteno.test/h/";
const STAND = "41fb6c6";   /* letzter Stand vor den Stilen (E5-C) */
const HAEUSER = fs.readdirSync(DIST).filter(d => fs.existsSync(path.join(DIST, d, "index.html")));
/* Zweite Quelle: die Liste im Gerüst selbst — ein neuer Stil (17.10.:
   „teller“) läuft so ohne Zutun mit, statt ungeprüft zu bleiben. */
const STILE = JSON.parse(fs.readFileSync(path.join(OBEN, "vorlagen", "hub.vorlage.html"), "utf8")
  .match(/const KARTENSTILE = (\[[^\]]*\]);/)[1]);

let n = 0, f = 0;
const pruef = (g, t, z) => { n++; if(!g) f++;
  console.log((g ? "  ok   " : "  FEHL ") + t + (z !== undefined ? "  → " + z : "")); };

async function hub(browser, haus, opt){
  opt = opt || {};
  const ctx = await browser.newContext({ viewport:{ width:opt.breite || 390, height:844 } });
  const p = await ctx.newPage();
  const fehler = [];
  p.on("pageerror", e => fehler.push(String(e).slice(0, 160)));
  await p.addInitScript(() => { try{ sessionStorage.setItem("omoteno-willkommen", "1"); }catch(e){} });
  await p.clock.setFixedTime(new Date("2026-10-10T14:00:00"));
  await p.route("**/*", r => {
    const u = r.request().url();
    if(u.startsWith("file://")) return r.continue();
    if(opt.stil !== undefined && /\/rest\/v1\/betriebe\?/.test(u)) return r.fulfill({ status:200, contentType:"application/json",
      body:JSON.stringify([{ id:"b1", bestell_pause:false, hub_texte:{}, hub_stil:{ emoji:true, karte:opt.stil } }]) });
    return r.fulfill({ status:200, contentType:"application/json", body:"[]" });
  });
  await p.goto("file://" + path.join(DIST, haus, "index.html") + "#/speisekarte");
  await p.waitForTimeout(1100);
  return { ctx, p, fehler };
}
const stilSetzen = (p, stil, licht) => p.evaluate(([s, l]) => {
  HUBSTIL = Object.assign({}, HUBSTIL, { karte:s });
  if(l) lichtSetzen(l);
  location.hash = "#/speisekarte"; zeichne(); scrollTo(0, 0);
}, [stil, licht]);

/* Schrift gegen ihre wirklich gemalte Fläche: Hintergründe vom Wurzel-
   element abwärts übereinandergelegt (Glas, color-mix, Alpha). */
const LESBAR = () => {
  const farbe = s => {
    if(!s) return null;
    let m = s.match(/^rgba?\(([^)]+)\)/);
    if(m){ const v = m[1].split(/[\s,\/]+/).filter(Boolean).map(Number); return [v[0], v[1], v[2], v[3] == null ? 1 : v[3]]; }
    m = s.match(/^color\(srgb\s+([^)]+)\)/);
    if(m){ const [a, b] = m[1].split("/"); const v = a.trim().split(/\s+/).map(Number);
      return [v[0] * 255, v[1] * 255, v[2] * 255, b ? Number(b) : 1]; }
    return null;
  };
  const grund = el => {
    const kette = []; for(let e = el; e; e = e.parentElement) kette.unshift(e);
    let c = [255, 255, 255];
    for(const x of kette){ const b = farbe(getComputedStyle(x).backgroundColor);
      if(b && b[3] > 0) c = [0, 1, 2].map(i => b[i] * b[3] + c[i] * (1 - b[3])); }
    return c;
  };
  const L = c => { const k = c.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); });
    return .2126 * k[0] + .7152 * k[1] + .0722 * k[2]; };
  const kontrast = el => {
    const g = grund(el), s = farbe(getComputedStyle(el).color);
    const t = [0, 1, 2].map(i => s[i] * s[3] + g[i] * (1 - s[3]));
    const a = L(t), b = L(g); return (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
  };
  const sel = ["#inhalt .gericht .n", "#inhalt .gericht .b", "#inhalt .gericht .p", "#inhalt .gericht .tag", "#inhalt .gruppe",
               "#inhalt .chip", "#inhalt .ks-gruss", "#inhalt .ks-titel", "#inhalt .ks-tname", "#inhalt .ks-tpreis .p", "#inhalt .sf-chip"];
  const schlecht = [];
  let gezaehlt = 0;
  sel.forEach(s => [...document.querySelectorAll(s)].slice(0, 10).forEach(el => {
    const r = el.getBoundingClientRect();
    if(!r.width || !r.height || getComputedStyle(el).visibility === "hidden") return;
    gezaehlt++;
    const k = kontrast(el);
    if(k < 4.5) schlecht.push(s.replace("#inhalt ", "") + " „" + el.textContent.trim().slice(0, 18) + "“ " + k.toFixed(2));
  }));
  return { gezaehlt, schlecht };
};

(async () => {
  if(!HAEUSER.length){ console.error("Kein erzeugter Hub. Erst: node erzeuger/erzeuge-hub.js --alle"); process.exit(1); }
  let alt = null;
  try{
    const quelle = execSync("git show " + STAND + ":vorlagen/hub.vorlage.html", { cwd:OBEN, maxBuffer:64 * 1024 * 1024 }).toString();
    const a = quelle.indexOf("function gerichtHTML(g){");
    alt = quelle.slice(a, quelle.indexOf("\n}\n", a) + 2).replace("function gerichtHTML(g){", "function gerichtHTMLalt(g){");
  }catch(e){}
  pruef(!!alt && /gmitbild/.test(alt), "zweite Quelle: gerichtHTML aus dem Stand " + STAND + " gelesen", alt ? alt.length + " Zeichen" : "fehlt");
  const browser = await chromium.launch();

  console.log("══ 1 · Jedes Haus × jeder Stil: vollständig, kein Überlauf, lesbar ══");
  const LICHT = [[390, "hell"], [390, "dunkel"], [360, "weiss"], [430, "schwarz"], [1280, "hell"]];
  for(const haus of HAEUSER){
    for(const [breite, licht] of LICHT){
      const { ctx, p, fehler } = await hub(browser, haus, { breite });
      let soll = null;
      for(const stil of STILE){
        await stilSetzen(p, stil, licht);
        await p.waitForTimeout(stil === "liste" ? 1300 : 350);
        const m = await p.evaluate(LESBAR);
        const z = await p.evaluate(() => ({ n: document.querySelectorAll("#inhalt .gericht").length,
          stil: document.body.dataset.kartenrad === "1" ? "rad" : document.body.dataset.kartenstil, ueber: document.documentElement.scrollWidth - innerWidth }));
        if(stil === "liste") soll = z.n;
        pruef(z.stil === stil && z.n === soll && z.n > 0 && z.ueber <= 0 && m.gezaehlt > 10 && !m.schlecht.length,
          haus + " · " + stil + " · " + breite + " px " + licht + ": " + z.n + " Gerichte, kein Überlauf, Schrift ≥ 4,5:1",
          m.schlecht.length ? m.schlecht.slice(0, 4).join(" | ") : JSON.stringify(Object.assign(z, { gemessen:m.gezaehlt })));
      }
      if(fehler.length) pruef(false, haus + " " + licht + ": keine Seitenfehler", fehler.join(" | "));
      await ctx.close();
    }
  }

  console.log("══ 2 · Bedienen in jedem Stil ══");
  for(const haus of HAEUSER){
    const { ctx, p, fehler } = await hub(browser, haus);
    if(alt){
      const gleich = await p.evaluate(code => {
        (0, eval)(code);
        /* Ein Haus mit Schalter „premium“ (Choco) hat andere Produktkarten; der Vergleich mit dem Stand VORHER gilt für
           die klassische Karte und soll dort bewacht bleiben. Die Premium-Karten misst pruef-speisekarte-premium.js. */
        if(MARKENBLATT.startstil === "premium"){ MARKENBLATT.startstil = "klassisch"; startstilSetzen(); }
        HUBSTIL = Object.assign({}, HUBSTIL, { karte:"liste" });
        const namen = [...new Set([...document.querySelectorAll("#inhalt .ginfo[data-detail]")].map(b => decodeURIComponent(b.dataset.detail)))];
        let anders = 0, n = 0;
        namen.forEach(nm => { const g = findeGericht(nm); if(!g) return; n++;
          /* 10.11.: einzige gewollte Abweichung ist der Schlüssel für die Live-Angleichung (data-live) — sonst Zeichen für Zeichen. */
          if(gerichtHTMLalt(g) !== gerichtHTML(g, "Probe", "speisekarte").replace(/ data-live="g:[^"]*"/, "")) anders++; });
        return { n, anders };
      }, alt);
      pruef(gleich.n > 5 && gleich.anders === 0, haus + ": „liste“ bytegleich zum Stand vorher", JSON.stringify(gleich));
    }
    for(const stil of STILE){
      await stilSetzen(p, stil, "hell");
      await p.waitForTimeout(400);
      /* „+“ legt genau dieses Gericht hinein */
      const plus = await p.evaluate(() => { merk = {}; const b = [...document.querySelectorAll("#inhalt .gericht .gplus[data-merk]")][1];
        b.scrollIntoView({ block:"center" }); return decodeURIComponent(b.dataset.merk); });
      await p.waitForTimeout(150);
      await p.click('#inhalt .gericht .gplus[data-merk="' + encodeURIComponent(plus) + '"]');
      await p.waitForTimeout(300);
      const imKorb = await p.evaluate(() => Object.keys(merk));
      pruef(imKorb.length === 1 && imKorb[0] === plus, haus + " · " + stil + ": „+“ legt genau „" + plus + "“ in die Auswahl", imKorb.join(","));
      /* Tipp aufs Gericht öffnet DIESES Gericht */
      const name = await p.evaluate(() => { const b = [...document.querySelectorAll("#inhalt .gericht .ginfo")][3];
        b.scrollIntoView({ block:"center" }); return decodeURIComponent(b.dataset.detail); });
      await p.waitForTimeout(150);
      await p.click('#inhalt .gericht .ginfo[data-detail="' + encodeURIComponent(name) + '"]');
      await p.waitForTimeout(500);
      const blatt = await p.evaluate(() => { const w = document.getElementById("warenkarte");
        return { offen: !!w && w.getBoundingClientRect().height > 100 && !w.hidden, titel: (document.getElementById("wname") || {}).textContent || "" }; });
      pruef(blatt.offen && blatt.titel.indexOf(await p.evaluate(nm => t(nm), name)) === 0, haus + " · " + stil + ": Tipp öffnet das Blatt von „" + name + "“", JSON.stringify(blatt));
      await p.evaluate(() => { if(typeof detailSchliessen === "function") detailSchliessen(); });
      await p.waitForTimeout(400);
      /* Mitlaufen: von Hand zur dritten Gruppe gerollt */
      /* Die dritte Gruppe, sonst die zweite — eine kurze Karte (Nordstern:
         8 Gerichte) lässt die dritte gar nicht bis unter die Leiste rollen. */
      const gr = await p.evaluate(() => {
        const l = document.querySelector("#inhalt .chips");
        const ziel = g => scrollY + g.nextElementSibling.getBoundingClientRect().top - g.offsetHeight - l.offsetHeight + 4;
        const max = document.documentElement.scrollHeight - innerHeight;
        const g = [...document.querySelectorAll("#inhalt .gruppe[data-gruppe]")].slice(1, 3).filter(x => ziel(x) <= max).pop();
        if(!g) return null;
        scrollTo(0, ziel(g));
        return g.dataset.gruppe; });
      await p.waitForTimeout(500);
      if(gr && stil !== "rad"){   /* „rad“ hat keine Chips — sein Rad prüft Abschnitt 2b */
        const an = await p.evaluate(() => { const c = document.querySelector("#inhalt .chips .chip.an"); return c ? c.dataset.g : null; });
        pruef(an === gr, haus + " · " + stil + ": die Leiste folgt dem Rollen bis „" + gr + "“", an);
      }
      /* Neue Knöpfe ≥ 44 px */
      const tap = await p.evaluate(() => { const k = [...document.querySelectorAll("#inhalt .sf-knopf, #inhalt .ks-tipp")];
        return k.map(e => { const r = e.getBoundingClientRect(); return Math.round(Math.min(r.width, r.height)); }); });
      pruef(tap.length && tap.every(x => x >= 44), haus + " · " + stil + ": Filterknopf und Bahnkarten ≥ 44 px", tap.join(","));
    }
    if(fehler.length) pruef(false, haus + ": keine Seitenfehler", fehler.join(" | "));
    await ctx.close();
  }

  console.log("══ 2b · Stil „rad“: das Kategorien-Rad ══");
  for(const haus of HAEUSER){
    for(const [breite, licht] of [[390, "hell"], [360, "schwarz"], [1280, "dunkel"]]){
      const { ctx, p, fehler } = await hub(browser, haus, { breite });
      const cdp = await ctx.newCDPSession(p);
      await stilSetzen(p, "rad", licht); await p.waitForTimeout(500);
      const tag = haus + " · rad · " + breite + " px " + licht;
      const a = await p.evaluate(() => { const r = document.querySelector("#inhalt .ks-rad .wortrad, #inhalt .ks-rad.wortrad");
        return { da: !!r, woerter: r ? [...r.querySelectorAll(".wr-wort")].map(w => w.textContent) : [], chips: document.querySelectorAll("#inhalt .chip[data-g]").length,
          soll: ["Alle"].concat(SPEISEKARTE.some(x => x.eintraege.some(e => e.top)) ? ["Beliebt"] : []).concat(SPEISEKARTE.map(x => x.gruppe)).map(g => t(g)),
          n: document.querySelectorAll("#inhalt .gericht").length, h: r ? r.getBoundingClientRect().height : 0, filter: filter.speisekarte }; });
      pruef(a.da && a.chips === 0, tag + ": statt der Chips steht das Rad", JSON.stringify({ da: a.da, chips: a.chips }));
      pruef(JSON.stringify(a.woerter) === JSON.stringify(a.soll) && a.woerter[0] === a.soll[0], tag + ": die Wörter sind „Alle“ und die Kategorien der Karte (zweite Quelle: SPEISEKARTE)", a.woerter.join(" · "));
      pruef(a.filter === "Alle" && a.h >= 88, tag + ": zu Beginn „Alle“, das Rad ist hoch genug für drei Wörter", a.filter + " / " + Math.round(a.h));
      /* Lesbar: das gewählte Wort auf der Fläche des Rads, voll deckend, nicht abgeschnitten */
      const k = await p.evaluate(() => { const w = document.querySelector('#inhalt .ks-rad [aria-selected="true"]'), rad = w.closest(".ks-rad");
        const cs = getComputedStyle(w); return { f: cs.color, g: getComputedStyle(rad).backgroundColor, o: +cs.opacity, ab: w.scrollWidth > w.clientWidth + 1 }; });
      const farbe = x => { let m = /rgba?\(([\d.]+)[, ]+([\d.]+)[, ]+([\d.]+)(?:[, /]+([\d.]+))?/.exec(x); if(m) return [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : +m[4]];
        m = /color\(srgb ([\d.e-]+) ([\d.e-]+) ([\d.e-]+)(?: \/ ([\d.]+))?/.exec(x); return m ? [m[1] * 255, m[2] * 255, m[3] * 255, m[4] === undefined ? 1 : +m[4]] : null; };
      const lum = c => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]); };
      const fa = farbe(k.f), ga = farbe(k.g);
      const kr = fa && ga ? (Math.max(lum(fa), lum(ga)) + .05) / (Math.min(lum(fa), lum(ga)) + .05) : 0;
      pruef(ga && ga[3] === 1 && k.o === 1 && kr >= 4.5 && !k.ab, tag + ": das gewählte Wort ≥ 4,5:1 auf fester Fläche, nicht abgeschnitten", kr.toFixed(2) + " · Grund " + k.g + " · Deckkraft " + k.o);
      /* Finger: nach oben wischen → nächste Kategorie, darunter NUR sie */
      const r = await p.evaluate(() => { const b = document.querySelector("#inhalt .ks-rad").getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; });
      const yVor = await p.evaluate(() => scrollY);
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: r.x, y: r.y + 18 }] });
      for(let i = 1; i <= 6; i++) await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: r.x, y: r.y + 18 - i * 6 }] });
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await p.waitForTimeout(500);
      const b = await p.evaluate(() => ({ f: filter.speisekarte, gr: [...new Set([...document.querySelectorAll("#inhalt .gruppe[data-gruppe]")].map(g => g.dataset.gruppe))],
        n: document.querySelectorAll("#inhalt .gericht").length, gleich: !!document.querySelector("#inhalt .ks-rad .wr-wort"), y: scrollY,
        soll: (() => { const g = filter.speisekarte; if(g === "Beliebt") return SPEISEKARTE.reduce((s, x) => s + x.eintraege.filter(e => e.top).length, 0);
          const x = SPEISEKARTE.find(x => x.gruppe === g); return x ? x.eintraege.length : -1; })() }));
      const zweites = await p.evaluate(() => { const g = ["Alle"].concat(SPEISEKARTE.some(x => x.eintraege.some(e => e.top)) ? ["Beliebt"] : []).concat(SPEISEKARTE.map(x => x.gruppe)); return g[1]; });
      pruef(b.f === zweites && b.gleich, tag + ": nach oben wischen wählt genau das nächste Wort, das Rad bleibt stehen", b.f + " / " + zweites);
      pruef(b.f !== "Alle" && b.n === b.soll && b.n > 0 && (b.n < a.n || a.soll.length === 2), tag + ": darunter stehen genau die Gerichte dieser Kategorie", b.n + " / " + b.soll + " (von " + a.n + ")");
      pruef(b.y === yVor, tag + ": der Fingerzug auf dem Rad rollt die Seite nicht", yVor + " → " + b.y);
      /* „+“ in der gewählten Kategorie legt genau dieses Gericht hinein */
      const plus = await p.evaluate(() => { merk = {}; const g = document.querySelector("#inhalt .gericht .gplus[data-merk]"); return g ? decodeURIComponent(g.dataset.merk) : null; });
      await p.click('#inhalt .gericht .gplus[data-merk="' + encodeURIComponent(plus) + '"]'); await p.waitForTimeout(300);
      const imKorb = await p.evaluate(() => Object.keys(merk));
      pruef(imKorb.length === 1 && imKorb[0] === plus, tag + ": „+“ legt genau „" + plus + "“ in die Auswahl", imKorb.join(","));
      /* Pfeiltaste hoch und Tipp: zurück zu „Alle“ zeigt wieder alles */
      await p.focus("#inhalt .ks-rad"); await p.keyboard.press("ArrowUp"); await p.waitForTimeout(400);
      const c = await p.evaluate(() => ({ f: filter.speisekarte, n: document.querySelectorAll("#inhalt .gericht").length }));
      pruef(c.f === "Alle" && c.n === a.n, tag + ": Pfeil hoch → wieder „Alle“, alle Gerichte da (nichts verschwindet ohne Weg zurück, §7)", JSON.stringify(c));
      /* Gerollt: das Rad klebt oben und bleibt antippbar */
      /* Der Streifen „Top-Runner“ (#aktionsruf) legt sich beim Start einer Aktion 6 s über den oberen Rand und geht von selbst —
         er deckt die Chip-Leiste genauso; hier zählt das Rad, nicht dieser Augenblick. */
      await p.evaluate(() => { const a = document.getElementById("aktionsruf"); if(a){ a.classList.remove("an"); a.hidden = true; } scrollTo(0, 900); }); await p.waitForTimeout(400);
      const kl = await p.evaluate(() => { const r = document.querySelector("#inhalt .ks-rad").getBoundingClientRect(); const o = document.elementFromPoint(r.left + r.width / 2, r.top + 20);
        return { t: r.top, b: r.bottom, vh: innerHeight, oben: !!o && !!o.closest(".ks-rad"), y: scrollY }; });
      pruef(kl.y > 200 && kl.t >= -1 && kl.b < kl.vh / 2 && kl.oben, tag + ": gerollt klebt das Rad oben und liegt obenauf", JSON.stringify(kl));
      pruef(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), tag + ": kein Seitenüberlauf");
      if(fehler.length) pruef(false, tag + ": keine Seitenfehler", fehler.join(" | "));
      await ctx.close();
    }
  }
  {
    const { ctx, p } = await hub(browser, HAEUSER[0]);
    for(const w of ["Rad", "rad ", "RAD"]){
      const r = await p.evaluate(w => { HUBSTIL = { karte:w }; zeichne(); location.hash = "#/speisekarte"; return new Promise(ok => setTimeout(() => ok({ rad: document.body.dataset.kartenrad || "", stil: document.body.dataset.kartenstil, chips: document.querySelectorAll("#inhalt .chip[data-g]").length }), 300)); }, w);
      pruef(r.rad === "" && r.stil === "liste" && r.chips > 0, "unbekannter Wert " + JSON.stringify(w) + " → liste mit Chips, kein Rad", JSON.stringify(r));
    }
    await ctx.close();
  }

  console.log("══ 3 · Filter ══");
  for(const haus of HAEUSER){
    const { ctx, p } = await hub(browser, haus);
    await stilSetzen(p, "buehne", "hell");
    await p.waitForTimeout(300);
    const vorher = await p.evaluate(() => document.querySelectorAll("#inhalt .gericht").length);
    await p.click("#inhalt .sf-knopf");
    await p.waitForTimeout(200);
    const offen = await p.evaluate(() => !document.getElementById("sfFeld").hidden && document.querySelector("#inhalt .sf-knopf").getAttribute("aria-expanded"));
    pruef(offen === "true", haus + ": der Filterknopf öffnet das Feld (aria-expanded)");
    await p.click('#inhalt [data-sf="vegan"]');
    await p.waitForTimeout(300);
    const vegan = await p.evaluate(() => { const namen = [...document.querySelectorAll("#inhalt .gericht .ginfo")].map(b => decodeURIComponent(b.dataset.detail));
      return { n: namen.length, nicht: namen.filter(nm => !findeGericht(nm).vegan), leer: !!document.querySelector("#inhalt .leer .sf-weg"),
               zahl: (document.querySelector("#inhalt .sf-zahl") || {}).textContent }; });
    pruef(vegan.nicht.length === 0 && (vegan.n > 0 || vegan.leer) && vegan.zahl === "1", haus + ": Vegan zeigt nur Veganes (" + vegan.n + "), Zahl am Knopf", JSON.stringify(vegan));
    await p.click("#inhalt [data-sf-weg]");
    await p.waitForTimeout(300);
    const zurueck = await p.evaluate(() => document.querySelectorAll("#inhalt .gericht").length);
    pruef(zurueck === vorher, haus + ": Zurücksetzen zeigt wieder alle", zurueck + " / " + vorher);
    const ohneK = await p.evaluate(() => { const b = document.querySelector('#inhalt [data-sf-ohne]'); return b ? b.dataset.sfOhne : null; });
    if(ohneK){
      await p.click('#inhalt [data-sf-ohne="' + ohneK + '"]');
      await p.waitForTimeout(300);
      const ohne = await p.evaluate(k => { const namen = [...document.querySelectorAll("#inhalt .gericht .ginfo")].map(b => decodeURIComponent(b.dataset.detail));
        return { n: namen.length, falsch: namen.filter(nm => { const i = INHALTSSTOFFE[nm]; return !i || !Array.isArray(i.a) || i.a.indexOf(k) >= 0; }) }; }, ohneK);
      pruef(ohne.falsch.length === 0 && ohne.n < vorher, haus + ": „ohne " + ohneK + "“ — nur Gerichte mit Angaben und ohne " + ohneK + " (" + ohne.n + ")", JSON.stringify(ohne.falsch.slice(0, 3)));
      await p.click("#inhalt [data-sf-weg]");
    }else pruef(true, haus + ": keine Allergen-Angaben in dieser Karte — kein „ohne …“-Knopf");
    await ctx.close();
  }

  console.log("══ 4 · Feste Liste und Live-Weg ══");
  {
    const { ctx, p } = await hub(browser, HAEUSER[0]);
    for(const w of ['buehne" onclick="x', "Raster", 7, null, ["raster"]]){
      const r = await p.evaluate(w => { HUBSTIL = { karte:w }; zeichne(); return { stil: document.body.dataset.kartenstil, onclick: !!document.querySelector("[onclick]") }; }, w);
      pruef(r.stil === "liste" && !r.onclick, "unbekannter Wert " + JSON.stringify(w) + " → liste", JSON.stringify(r));
    }
    await ctx.close();
    for(const stil of ["raster", "flink"]){
      const h = await hub(browser, HAEUSER[0], { stil });
      await h.p.waitForTimeout(600);
      const live = await h.p.evaluate(() => ({ stil: document.body.dataset.kartenstil, raster: document.querySelectorAll("#inhalt .ks-raster").length,
        gruss: !!document.querySelector("#inhalt .ks-gruss") }));
      pruef(live.stil === stil && (stil === "raster" ? live.raster > 0 : live.gruss), "Live-Weg betriebe.hub_stil.karte = " + stil + " zeichnet um", JSON.stringify(live));
      await h.ctx.close();
    }
  }

  console.log("══ 5 · Board: Stil der Speisekarte ══");
  {
    const BB = { id:"b-blend", slug:"blend", name:"Blend", rolle:"inhaber", bestell_pause:false, hub_texte:{},
      hub_stil:{ emoji:false, schrift:{ kopf:"fraunces" } }, markenblatt:null };
    const ctx = await browser.newContext({ viewport:{ width:390, height:900 } });
    const p = await ctx.newPage();
    const fehler = [];
    p.on("pageerror", e => fehler.push(String(e).slice(0, 160)));
    await p.addInitScript(b => { window.HUB_VORSCHAU_BASIS = b; Element.prototype.requestFullscreen = function(){ return Promise.resolve(); }; }, BASIS);
    await p.route("**/*", r => {
      const u = r.request().url();
      if(u.startsWith("file://")) return r.continue();
      if(u === BASIS + "blend/") return r.fulfill({ status:200, contentType:"text/html; charset=utf-8",
        headers:{ "Access-Control-Allow-Origin":"*" }, body:fs.readFileSync(path.join(DIST, "blend", "index.html"), "utf8") });
      return r.fulfill({ status:200, contentType:"application/json", headers:{ "Access-Control-Allow-Origin":"*" }, body:"[]" });
    });
    await p.goto("file://" + ADMIN);
    await p.waitForTimeout(600);
    const scharf = await p.$("#scharfJetzt");
    if(scharf && await p.isVisible("#scharf")){ await scharf.click(); await p.waitForTimeout(150); }
    await p.evaluate(bb => {
      window.__schreib = [];
      const antwort = z => {
        if(z.op !== "select"){ window.__schreib.push({ tab:z.tab, op:z.op, daten:JSON.parse(JSON.stringify(z.daten || null)) });
          if(z.tab === "betriebe" && z.op === "update" && z.daten && z.daten.hub_stil) bb.hub_stil = z.daten.hub_stil;
          /* Wie PostgREST: update … select("id") liefert die geschriebenen Zeilen (seit C5a zählt das Board sie, §2.3b). */
          return { data: z.tab === "betriebe" && z.op === "update" && z.mitAuswahl ? [{ id:bb.id }] : null, error:null }; }
        if(z.tab === "betrieb_mitglieder") return { data:[{ rolle:bb.rolle, betriebe:Object.assign({}, bb) }], error:null };
        /* Frisches Lesen vor dem Schreiben (hubStilTeilSichern): der gespeicherte Stand dieses Betriebs. */
        if(z.tab === "betriebe" && z.einzeln) return { data:{ hub_stil: JSON.parse(JSON.stringify(bb.hub_stil || {})) }, error:null };
        return { data: z.einzeln ? null : [], error:null };
      };
      const kette = tab => { const z = { tab, op:"select", daten:null, einzeln:false };
        const p = new Proxy(function(){}, { get(_, k){ if(k === "then") return res => res(antwort(z));
          return (...a) => { if(["update", "insert", "upsert", "delete"].includes(k)){ z.op = k; z.daten = a[0]; }
            if(k === "select" && z.op !== "select") z.mitAuswahl = true;
            if(k === "maybeSingle" || k === "single") z.einzeln = true; return p; }; }, apply(){ return p; } }); return p; };
      db = { from:kette, rpc:() => kette("rpc"), channel:() => kette("kanal"), removeChannel:async () => {},
        storage:{ from:() => kette("speicher") }, functions:{ invoke:async () => ({ data:null, error:null }) },
        auth:{ getSession:async () => ({ data:{ session:null } }), getUser:async () => ({ data:{ user:{ id:"u1", email:"probe@example.org" } } }),
               onAuthStateChange:() => ({ data:{ subscription:{ unsubscribe(){} } } }) } };
      demo = false; window.__bb = bb;
    }, BB);
    const oeffnen = async () => { await p.evaluate(async id => { document.getElementById("tor").hidden = true;
      try{ localStorage.setItem(merkSchluessel(), id); }catch(e){} await betriebWaehlen(); }, BB.id);
      await p.waitForTimeout(300); await p.evaluate(() => document.querySelector('[data-tafel="startseite"]').click()); await gruppeZu(p, "#ksGruppe"); };
    await oeffnen();
    for(let i = 0; i < 50; i++){ if(await p.evaluate(() => { const h = hvAlle().gestalten; return !!(h && h.bereit); })) break; await p.waitForTimeout(150); }
    await p.waitForTimeout(500);
    let st = await p.evaluate(() => ({ an: [...document.querySelectorAll("#ksGruppe .ks-wahl")].filter(b => b.getAttribute("aria-checked") === "true").map(b => b.dataset.ks),
      zu: document.getElementById("ksSichern").disabled, inhaber: document.getElementById("ksGruppe").hasAttribute("data-nur-inhaber"),
      hoehe: Math.min(...[...document.querySelectorAll("#ksGruppe .ks-wahl")].map(b => b.getBoundingClientRect().height)),
      wahlen: [...document.querySelectorAll("#ksGruppe .ks-wahl")].map(b => b.dataset.ks) }));
    const hubStile = await p.evaluate(() => hvAlle().gestalten.frame.contentWindow.eval("KARTENSTILE"));
    pruef(JSON.stringify(st.wahlen) === JSON.stringify(hubStile), "die Wahlen im Board = KARTENSTILE im Hub (zweite Quelle)", st.wahlen.join(","));
    pruef(st.an.join() === "liste" && st.zu && st.inhaber && st.hoehe >= 44, "ohne gespeicherten Stil: Liste gewählt, Übernehmen zu, Besitzer-Gruppe, ≥ 44 px", JSON.stringify(st));
    await p.$eval('#ksGruppe [data-ks="buehne"]', b => b.scrollIntoView({ block:"center" }));
    await p.click('#ksGruppe [data-ks="buehne"]');
    await p.waitForTimeout(900);
    const rahmen = await p.evaluate(() => { const w = hvAlle().gestalten.frame.contentWindow;
      return { stil: w.document.body.dataset.kartenstil, hash: w.location.hash, karten: w.document.querySelectorAll("#inhalt .gericht").length }; });
    pruef(rahmen.stil === "buehne" && /speisekarte/.test(rahmen.hash) && rahmen.karten > 0, "Tipp auf „Bühne“: die Vorschau zeigt die Speisekarte als Bühne", JSON.stringify(rahmen));
    pruef(!(await p.evaluate(() => __schreib.length)), "ohne „Übernehmen“ wird nichts geschrieben");
    await p.$eval("#ksSichern", b => b.scrollIntoView({ block:"center" }));
    await p.click("#ksSichern");
    await p.waitForTimeout(400);
    const w = await p.evaluate(() => __schreib.filter(x => x.tab === "betriebe" && x.op === "update").pop());
    pruef(w && w.daten.hub_stil.karte === "buehne" && w.daten.hub_stil.emoji === false && w.daten.hub_stil.schrift && w.daten.hub_stil.schrift.kopf === "fraunces",
      "Übernehmen schreibt karte und lässt die Nachbarn stehen", JSON.stringify(w && w.daten));
    await oeffnen();
    st = await p.evaluate(() => ({ an: [...document.querySelectorAll("#ksGruppe .ks-wahl")].filter(b => b.getAttribute("aria-checked") === "true").map(b => b.dataset.ks),
      zu: document.getElementById("ksSichern").disabled }));
    pruef(st.an.join() === "buehne" && st.zu, "nach dem Neuöffnen: der gespeicherte Stil, Übernehmen wieder zu", JSON.stringify(st));
    pruef(!fehler.length, "keine Seitenfehler im Board", fehler.join(" | "));
    await ctx.close();
  }

  await browser.close();
  console.log("\n" + (f ? f + " FEHLER" : "Alles grün.") + " (" + n + " Proben)");
  process.exit(f ? 1 : 0);
})();
