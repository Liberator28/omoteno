/* ═══════════════════════════════════════════════════════════════════
   PRÜFUNG · Geschlossenes Gericht-Blatt hängt nicht aus dem Rand, Navigation „schwebt“ nicht

     node erzeuger/erzeuge-hub.js --alle
     NODE_PATH=/opt/node22/lib/node_modules node pruefungen/pruef-blatt-zu.js

   Vorfall (Bildschirmfoto vom Nutzer, iPhone, 24.10.): „unten am Ende der
   Karte hängt ein Gericht offen mit der Beschreibung fest.“ Gemeint war der
   obere Rand des geschlossenen Detail-Blatts (.warenkarte): Es war nur nach
   unten GESCHOBEN (translate 102 %), nicht unsichtbar. Malt der Browser
   Inhalt unter seine eigene Leiste, sieht man diesen Rand — das Foto und die
   erste Zeile des Gerichts. Die Navigation endete darüber und „schwebte“.

   Nachgestellt wird das, was das Gerät zeigt: Die festen Leisten enden 120 px
   ÜBER dem Schirmrand (bottom:120px), darunter sieht man den Inhalt. Dann
   gemessen, am gemalten Bild:
   1 · Geschlossen ist das Blatt unsichtbar (visibility), offen sichtbar, und
       beim Schließen bleibt es bis zum Ende der Bewegung sichtbar (sonst
       verschwände es mitten im Hinunterfahren).
   2 · Der Streifen unter der Navigation ist in der Farbe der Navigation —
       durchgehend, an jedem Pixel (keine Karte, kein Foto, kein Blattrand).
   3 · Reduzierte Bewegung: dieselben Regeln.
   4 · Alle Häuser mit Hauptnavigation (Premium), 360 und 430 px.
   ═══════════════════════════════════════════════════════════════════ */
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const OBEN = path.join(__dirname, "..");
const DIST = process.env.DIST || path.join(OBEN, "dist");
let n = 0, f = 0;
const pruef = (b, t, d) => { n++; if(!b) f++; console.log((b ? "  ok   " : "  FEHL ") + t + (d !== undefined ? "  → " + d : "")); };
const HAEUSER = fs.readdirSync(DIST).filter(d => fs.existsSync(path.join(DIST, d, "index.html")));

(async () => {
  const br = await chromium.launch();
  for(const haus of HAEUSER) for(const breite of [360, 430]) for(const ruhig of [false, true]){
    if(breite === 430 && ruhig) continue;
    const ctx = await br.newContext({ viewport:{ width:breite, height:800 }, reducedMotion: ruhig ? "reduce" : "no-preference", deviceScaleFactor:1 });
    const p = await ctx.newPage(); const fehler = [];
    p.on("pageerror", e => fehler.push(String(e).slice(0, 140)));
    /* Der schwebende Knopf „Anleitung“ (erster Besuch) sitzt über der Navigation und wird von der nachgestellten Verschiebung
       unten nicht mitgenommen — er landete im gemessenen Streifen (2 Fehler bei Choco, Fund 31.10.: Probe, nicht Hub). Er gilt
       hier als ausgeblendet; geprüft wird er in pruef-tour.js. */
    await p.addInitScript(h => { try{ sessionStorage.setItem("omoteno-willkommen", "1"); localStorage.setItem("omoteno-tour-" + h, "1"); }catch(e){} }, haus);
    await p.route("**/*", r => r.request().url().startsWith("file://") ? r.continue() : r.fulfill({ status:200, contentType:"application/json", body:"[]" }));
    await p.goto("file://" + path.join(DIST, haus, "index.html") + "#/speisekarte");
    await p.waitForTimeout(1200);
    const wo = haus + " · " + breite + (ruhig ? " · reduziert" : "");
    const nav = await p.evaluate(() => { const e = document.getElementById("hauptnav"); return !!e && !e.hidden && getComputedStyle(e).position === "fixed" && e.getBoundingClientRect().height > 0; });
    /* Ein Gericht der Karte öffnen und wieder schließen: Das Blatt behält seinen Inhalt (wie auf dem Foto). */
    const name = await p.evaluate(() => { const a = document.querySelector("[data-detail]"); return a ? a.getAttribute("data-detail") : null; });
    pruef(!!name, wo + ": Voraussetzung — die Karte zeigt ein Gericht zum Öffnen", name || "keins");
    if(!name){ await ctx.close(); continue; }
    const vis = () => p.evaluate(() => getComputedStyle(document.querySelector(".warenkarte")).visibility);
    const v0 = await vis();
    await p.evaluate(nm => detailOeffnen(decodeURIComponent(nm)), name).catch(() => p.evaluate(nm => detailOeffnen(nm), name));
    await p.waitForTimeout(ruhig ? 300 : 600);
    const v1 = await vis();
    const hatInhalt = await p.evaluate(() => document.querySelector(".warenkarte").textContent.trim().length);
    await p.evaluate(() => detailSchliessen());
    await p.waitForTimeout(ruhig ? 60 : 90);
    const v2 = await vis();
    await p.waitForTimeout(ruhig ? 400 : 600);
    const v3 = await vis();
    pruef(v0 === "hidden" && v1 === "visible" && hatInhalt > 40 && v2 === "visible" && v3 === "hidden",
      wo + ": Blatt zu = unsichtbar, offen = sichtbar, beim Schließen bis zum Ende sichtbar (Inhalt bleibt stehen)", [v0, v1, v2, v3, hatInhalt + " Zeichen"].join(" / "));

    if(nav){
      /* Das Gerät malt Inhalt UNTER seine Leiste: Alle festen Leisten enden 120 px über dem Schirmrand. */
      await p.addStyleTag({ content:".hauptnav,.warenkarte,.auswahlbalken,.vstreifen,.wsstreifen{bottom:120px !important}" });
      await p.evaluate(() => window.scrollTo(0, 400));
      await p.waitForTimeout(250);
      const info = await p.evaluate(() => { const e = document.getElementById("hauptnav"), r = e.getBoundingClientRect();
        return { unten:Math.round(r.bottom), farbe:getComputedStyle(e).backgroundColor, h:innerHeight }; });
      const buf = await p.screenshot({ clip:{ x:0, y:info.unten + 2, width:breite, height:Math.max(1, info.h - info.unten - 2) } });
      const messung = await p.evaluate(async ([b64, farbe]) => {
        const img = new Image(); img.src = "data:image/png;base64," + b64; await img.decode();
        const c = document.createElement("canvas"); c.width = img.width; c.height = img.height;
        const g = c.getContext("2d"); g.drawImage(img, 0, 0);
        const d = g.getImageData(0, 0, c.width, c.height).data;
        /* Seit dem Flüssigglas (13.11.) ist die Leiste durchscheinend: Chromium meldet „color(srgb 1 1 1 / 0.78)“ (Anteile
           0–1). Gemessen wird gegen ihren Farbton (die Deckkraft hängt an der Seite darunter) — die Schürze trägt ihn deckend. */
        const zahl = farbe.match(/[\d.]+/g).slice(0, 3).map(Number);
        const soll = /^color\(srgb/.test(farbe) ? zahl.map(x => Math.round(x * 255)) : zahl;
        let abweich = 0, groesste = 0;
        for(let i = 0; i < d.length; i += 4){ const m = Math.max(Math.abs(d[i] - soll[0]), Math.abs(d[i + 1] - soll[1]), Math.abs(d[i + 2] - soll[2])); if(m > 3){ abweich++; if(m > groesste) groesste = m; } }
        return { pixel:d.length / 4, abweich, groesste, hoehe:img.height };
      }, [buf.toString("base64"), info.farbe]);
      pruef(info.unten < info.h - 100 && messung.hoehe > 60 && messung.abweich === 0,
        wo + ": der Streifen unter der Navigation ist durchgehend in Navigationsfarbe (kein Blattrand, kein Foto, keine Karte)",
        info.unten + " < " + info.h + ", " + messung.abweich + " von " + messung.pixel + " Pixeln weichen ab (max " + messung.groesste + ")");
    } else {
      pruef(true, wo + ": (kein Premium — keine Hauptnavigation, Streifenprobe entfällt)");
    }
    pruef(!fehler.length, wo + ": kein Seitenfehler", fehler.join(" | "));
    await ctx.close();
  }
  /* 15.11. (iPhone-Foto: „nach der Beschreibung eines Produkts lädt die Seite nochmal komisch, man sieht die Liste nicht mehr ganz“):
     Die Sperre des Bildlaufs bewegte das Dokument — body position:fixed mit top:−y, beim Schließen scrollTo zurück. iOS malte danach
     die Karte neu. Jetzt steht die Seite still: gleiche Lage in jedem Bild, beim Öffnen und beim Schließen, kein scrollTo, und der
     Hintergrund rollt unter der Blende trotzdem nicht. */
  console.log("\n══ Blatt öffnen und schließen bewegt die Seite nicht ══");
  for(const haus of HAEUSER.filter(h => h === "chocolamour" || h === "blend")){
    const ctx = await br.newContext({ viewport:{ width:390, height:844 }, deviceScaleFactor:1, hasTouch:true });
    const p = await ctx.newPage(); const fehler = [];
    p.on("pageerror", e => fehler.push(String(e).slice(0, 140)));
    await p.addInitScript(h => { try{ sessionStorage.setItem("omoteno-willkommen", "1"); localStorage.setItem("omoteno-tour-" + h, "1"); }catch(e){} }, haus);
    await p.route("**/*", r => r.request().url().startsWith("file://") ? r.continue() : r.fulfill({ status:200, contentType:"application/json", body:"[]" }));
    await p.goto("file://" + path.join(DIST, haus, "index.html") + "#/speisekarte");
    await p.waitForTimeout(1200);
    await p.evaluate(() => scrollTo(0, 900)); await p.waitForTimeout(400);
    const vor = await p.evaluate(() => { window.__st = 0; const st0 = window.scrollTo; window.scrollTo = function(){ window.__st++; return st0.apply(this, arguments); };
      const b = [...document.querySelectorAll("#inhalt [data-detail]")].find(x => { const q = x.getBoundingClientRect(); return q.top > 250 && q.bottom < 600; });
      if(!b) return null; b.setAttribute("data-probe", "1"); const g = b.closest(".gericht") || b; g.setAttribute("data-probe-g", "1");
      window.__spur = []; window.__lauf = true;
      /* gemessen am Behälter #inhalt: die angetippte Karte selbst drückt sich ein (scale), das ist keine Lage der Seite */
      const f = () => { const e = document.getElementById("inhalt"); window.__spur.push([scrollY, e ? Math.round(e.getBoundingClientRect().top * 10) / 10 : null]); if(window.__lauf) requestAnimationFrame(f); }; requestAnimationFrame(f);
      return { y: scrollY, top: g.getBoundingClientRect().top }; });
    const wo = haus + " · 390";
    pruef(!!vor && vor.y === 900, wo + ": Voraussetzung — Karte auf 900 px gerollt, ein Gericht im Bild", JSON.stringify(vor));
    if(!vor){ await ctx.close(); continue; }
    await p.click('[data-probe="1"]'); await p.waitForTimeout(700);
    const offen = await p.evaluate(() => ({ y: scrollY, fest: document.body.classList.contains("fest"), pos: getComputedStyle(document.body).position, blatt: getComputedStyle(document.querySelector(".warenkarte")).visibility }));
    /* Der Hintergrund rollt unter der Blende nicht — mit Rad und mit dem Finger. */
    /* Gesten auf der BLENDE über dem Blatt — auf dem Blatt selbst rollt das Blatt (overscroll-behavior), das beweist nichts. */
    const by = await p.evaluate(() => { const t = document.querySelector(".warenkarte").getBoundingClientRect().top; const y = Math.max(6, Math.round(t / 2) - 30);
      const e = document.elementFromPoint(195, y); return { y, t: Math.round(t), blende: !!e && !!e.closest(".blende") }; });
    pruef(by.blende && by.t > 60, haus + " · 390: Voraussetzung — über dem Blatt liegt die Blende", JSON.stringify(by));
    await p.mouse.move(195, by.y); await p.mouse.wheel(0, 400); await p.waitForTimeout(250);
    const c = await ctx.newCDPSession(p);
    await c.send("Input.dispatchTouchEvent", { type:"touchStart", touchPoints:[{ x:195, y:by.y }] });
    for(let i = 1; i <= 5; i++){ await c.send("Input.dispatchTouchEvent", { type:"touchMove", touchPoints:[{ x:195, y:Math.max(2, by.y - i * 8) }] }); await p.waitForTimeout(16); }
    await c.send("Input.dispatchTouchEvent", { type:"touchEnd", touchPoints:[] }); await p.waitForTimeout(300);
    const nachGeste = await p.evaluate(() => ({ y: scrollY, offen: document.body.classList.contains("fest") }));
    if(nachGeste.offen) await p.keyboard.press("Escape");
    await p.waitForTimeout(700);
    const r = await p.evaluate(() => { window.__lauf = false; return { y: scrollY, st: window.__st, spur: window.__spur, fest: document.body.classList.contains("fest") }; });
    const ys = [...new Set(r.spur.map(x => x[0]))], tops = r.spur.map(x => x[1]).filter(x => x !== null);
    pruef(offen.fest && offen.blatt === "visible" && offen.y === 900 && offen.pos !== "fixed", wo + ": offenes Blatt — die Seite bleibt auf ihrer Lage (body nicht festgesetzt)", JSON.stringify(offen));
    pruef(nachGeste.y === 900, wo + ": unter der Blende rollt der Hintergrund nicht (Rad, Finger)", JSON.stringify(nachGeste));
    pruef(!r.fest && r.y === 900 && r.st === 0, wo + ": Schließen — kein Zurückrollen nötig, die Lage ist dieselbe", JSON.stringify({ y: r.y, scrollTo: r.st, fest: r.fest }));
    pruef(ys.length === 1 && tops.length > 20 && Math.max(...tops) - Math.min(...tops) <= .5, wo + ": in jedem Bild (öffnen, offen, schließen) steht die Karte an derselben Stelle",
      "Lagen " + ys.join(",") + " · top " + Math.min(...tops) + "–" + Math.max(...tops) + " · " + tops.length + " Bilder");
    pruef(!fehler.length, wo + ": kein Seitenfehler", fehler.join(" | "));
    await ctx.close();
  }
  await br.close();
  console.log("\n" + (f ? f + " Fehler" : "Alles sauber.") + " (" + n + " Proben)");
  process.exit(f ? 1 : 0);
})();
