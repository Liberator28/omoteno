/* ═══════════════════════════════════════════════════════════════════
   PRÜFUNG · Feste Leisten unten im Hub bei kürzerem Layout-Viewport

     NODE_PATH=$(npm root -g) node pruefungen/pruef-leiste-hub.js

   Vorfall (Bildschirmfoto vom Nutzer, iPhone): Die Hauptnavigation schwebte mitten im Bild, ein geschlossenes Blatt schaute
   darunter heraus. iOS lässt manchmal den Layout-Viewport kürzer als das Sichtbare; „bottom:0“ meint dann die Mitte.
   Nachgestellt wird ein visualViewport, dessen Unterkante 120 px unter dem Layout-Viewport liegt: Hauptnavigation, Auswahl-
   Leiste, Streifen und Blätter müssen um genau 120 px nach unten, sonst bleibt alles stehen (1 px Rundung, Tastatur, Eingabefeld).
   EHRLICHE GRENZE: Der Auslöser auf dem Gerät ist nicht gesehen; geprüft ist die Rechnung und ihre Wirkung auf jede feste Leiste.
   ═══════════════════════════════════════════════════════════════════ */
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const OBEN = path.join(__dirname, "..");
const DIST = process.env.DIST || path.join(OBEN, "dist");
let n = 0, f = 0;
function pruef(b, t, d){ n++; if(!b) f++; console.log((b ? "  ok   " : "  FEHL ") + t + (d !== undefined ? "  → " + d : "")); }
const HAEUSER = fs.readdirSync(DIST).filter(d => fs.existsSync(path.join(DIST, d, "index.html")));

(async () => {
  const br = await chromium.launch();
  for(const haus of HAEUSER){
    const ctx = await br.newContext({ viewport:{ width:390, height:844 } });
    const p = await ctx.newPage();
    const fehler = [];
    p.on("pageerror", e => fehler.push(String(e).slice(0, 140)));
    await p.addInitScript(() => { try{ sessionStorage.setItem("omoteno-willkommen", "1"); }catch(e){} });
    await p.route("**/*", r => r.request().url().startsWith("file://") ? r.continue() : r.fulfill({ status:200, contentType:"application/json", body:"[]" }));
    await p.goto("file://" + path.join(DIST, haus, "index.html") + "#/speisekarte");
    await p.waitForTimeout(1200);
    /* Die festen Dinge, die es in diesem Haus gerade gibt, sichtbar machen: Blatt (geschlossen geparkt), Leisten, Navigation. */
    const gesetzt = await p.evaluate(() => {
      const aus = {};
      const nav = document.getElementById("hauptnav");
      aus.nav = !!nav && !nav.hidden && getComputedStyle(nav).position === "fixed";
      aus.blatt = !!document.querySelector(".warenkarte");
      return aus;
    });
    const stand = () => p.evaluate(() => {
      const unten = s => { const e = document.querySelector(s); if(!e) return null; const cs = getComputedStyle(e); if(cs.position !== "fixed") return null;
        const r0 = e.getBoundingClientRect(); if(!r0.width && !r0.height) return null; const b = r0.bottom; const t = new DOMMatrix(cs.transform).m42; return Math.round(b - (s === ".warenkarte" ? t : 0)); };
      return { vh: document.documentElement.clientHeight, versatz: document.documentElement.style.getPropertyValue("--vv-versatz"),
        nav: unten("#hauptnav"), blatt: unten(".warenkarte"), balken: unten(".auswahlbalken"), strv: unten(".vstreifen"), strw: unten(".wsstreifen") };
    });
    /* Die Proben unten messen den RUHEZUSTAND (die Rechnung, wenn nichts mehr rollt): Ruhe wird ausdrücklich hergestellt
       (leisteBewegtUm weit zurück) — ein fokussiertes Testfeld rollt die Seite und läge sonst in der Ruhezeit. Was WÄHREND des
       Rollens geschieht, prüft der eigene Abschnitt „Rollen“ mit echten Rollereignissen. */
    const setze = (h, extra) => p.evaluate(([dy, fokus]) => {
      leisteBewegtUm = -1e9;
      Object.defineProperty(window, "visualViewport", { configurable:true, value:{ offsetTop:0, height:document.documentElement.clientHeight + dy, addEventListener(){} } });
      if(fokus){ const i = document.createElement("input"); document.body.appendChild(i); i.focus(); }
      return leisteAnkern();
    }, [h, !!extra]);

    console.log("\n══ " + haus + " ══");
    pruef(gesetzt.blatt, "Voraussetzung: das Blatt (.warenkarte) gibt es", JSON.stringify(gesetzt));
    /* Wunsch 31.10.: die braunen Wellen („Lamellen“) über der Navigation sind weg — am gemalten Stil gemessen, nicht am Quelltext. */
    if(gesetzt.nav){
      /* Die Wellen hingen an data-startgrafik="an" — ohne das Merkmal wäre die Probe blind (§8.1g). */
      const welle = await p.evaluate(() => { const alt = document.body.dataset.startgrafik; document.body.dataset.startgrafik = "an";
        const cs = getComputedStyle(document.getElementById("hauptnav"), "::before");
        const r = { inhalt: cs.content, bild: cs.backgroundImage, oben: cs.top, wdh: cs.backgroundRepeat, sg: document.body.dataset.startgrafik };
        if(alt === undefined) delete document.body.dataset.startgrafik; else document.body.dataset.startgrafik = alt; return r; });
      /* Seit dem Flüssigglas (13.11.) trägt ::before das Glaslicht INNERHALB der Leiste (pruef-fluessigglas). Die Wellen
         erkennt man an dem, was sie waren: ein Streifen ÜBER der Leiste (top −13 px), waagerecht wiederholt. */
      const wellen = welle.inhalt !== "none" && welle.bild !== "none" && (parseFloat(welle.oben) < 0 || /repeat-x|repeat no-repeat/.test(welle.wdh));
      pruef(!wellen, "keine Wellen über der Navigation", JSON.stringify({ oben: welle.oben, wdh: welle.wdh }));
    }
    const ruhe = await stand();
    await setze(120);
    await p.waitForTimeout(100);
    const kurz = await stand();
    const festeNachher = ["nav", "blatt", "balken", "strv", "strw"].filter(k => ruhe[k] !== null);
    pruef(festeNachher.length >= 1 && festeNachher.every(k => kurz[k] === ruhe[k] + 120), "jede feste Leiste/jedes Blatt rückt um genau 120 px nach unten", JSON.stringify({ ruhe, kurz }));
    pruef(kurz.versatz === "120px", "die Variable steht auf 120px", kurz.versatz);
    await setze(1);
    const rauschen = await stand();
    pruef(["nav", "blatt", "balken", "strv", "strw"].every(k => rauschen[k] === ruhe[k]), "1 px (Rundung) bewegt nichts", JSON.stringify(rauschen));
    /* Foto vom 25.10. (Board, iPhone): die Leiste saß UNTER dem sichtbaren Rand, abgeschnitten. Die Rechnung kannte nur „Leiste zu hoch“.
       Jetzt gilt die Richtung auch andersherum — ohne Tastatur (Eingabefeld) und ohne Zoom rückt alles genau um den Abstand NACH OBEN. */
    await setze(-47);
    const abgeschnitten = await stand();
    pruef(festeNachher.every(k => abgeschnitten[k] === ruhe[k] - 47) && abgeschnitten.versatz === "-47px", "Leiste unter dem sichtbaren Rand (47 px): alles rückt um genau 47 px nach OBEN", JSON.stringify({ ruhe, abgeschnitten }));
    await setze(-300);
    const kuerzer = await stand();
    /* Meldung 31.10. (Foto 1, iPhone): 300 px kürzer ist die TASTATUR — auch wenn der Fokus schon auf keinem Textfeld mehr liegt
       oder sie noch einfährt. Bis dahin verlangte diese Probe, dass die Leiste um die Tastaturhöhe nach oben fährt: die Prüfung
       schrieb den Fehler als Soll fest. */
    pruef(festeNachher.every(k => kuerzer[k] === ruhe[k]) && kuerzer.versatz === "0px", "Sichtbares 300 px kürzer (Tastatur), ohne Eingabefeld: nichts fährt nach oben", JSON.stringify(kuerzer));
    /* Meldung 31.10. (Foto 2): iOS 26 lässt nach dem Schließen der Tastatur visualViewport.offsetTop > 0 stehen. Ohne Zoom ist das
       ein Fehlwert (sichtbarer = Layout-Bereich) — die Leiste darf deshalb NICHT unter den Rand rücken. */
    await p.evaluate(() => { Object.defineProperty(window, "visualViewport", { configurable:true, value:{ offsetTop:58, scale:1, height:document.documentElement.clientHeight, addEventListener(){} } }); leisteAnkern(); });
    const ios26 = await stand();
    pruef(festeNachher.every(k => ios26[k] === ruhe[k]) && ios26.versatz === "0px", "iOS 26: offsetTop 58 ohne Zoom bei gleicher Höhe → nichts rückt unter den Rand", JSON.stringify(ios26));
    /* Foto 31.10. (Hub von Choco): iOS hält den Layout-Bereich nach der Tastatur ~372 px zu kurz, und innerHeight UND visualViewport
       melden dieselbe kurze Höhe — die Sonde (bottom:0) liegt dann bei 472. Nachgestellt: Höhe vorher normal gemessen (gemerkt), dann
       innerHeight/vv 472 und die Sonde bei 472. Erwartet: Anstoß (scrollBy) und die Leisten rücken genau 372 px nach unten. */
    const haengt = await p.evaluate(async () => {
      const vh = document.documentElement.clientHeight;
      Object.defineProperty(window, "visualViewport", { configurable:true, value:{ offsetTop:0, scale:1, height:vh, addEventListener(){} } });
      leisteAnkern();                                     /* volle Höhe wird gemerkt */
      const kurz = vh - 372, rollt = [];
      const dH = Object.getOwnPropertyDescriptor(window, "innerHeight"), dW = Object.getOwnPropertyDescriptor(window, "innerWidth");
      const echtScroll = window.scrollBy; window.scrollBy = (x, y) => { rollt.push(y); };
      Object.defineProperty(window, "innerHeight", { configurable:true, get: () => kurz });
      Object.defineProperty(window, "visualViewport", { configurable:true, value:{ offsetTop:0, scale:1, height:kurz, addEventListener(){} } });
      const sonde = document.getElementById("vvSonde"), echtRect = sonde.getBoundingClientRect.bind(sonde);
      sonde.getBoundingClientRect = () => ({ top:kurz, bottom:kurz, left:0, right:1, width:1, height:0 });
      const v = leisteAnkern();
      /* Gegenfall 1: ein Textfeld im Fokus (die Tastatur ist wirklich offen) → nichts */
      const i = document.createElement("input"); document.body.appendChild(i); i.focus();
      const mitFeld = leisteAnkern(); i.remove();
      /* Gegenfall 2: Gerät gedreht (quer, niedriger) → kein „hängt“, die Höhe quer wird neu gemerkt */
      Object.defineProperty(window, "innerWidth", { configurable:true, get: () => 844 });
      const quer = leisteAnkern();
      Object.defineProperty(window, "innerHeight", dH); Object.defineProperty(window, "innerWidth", dW); window.scrollBy = echtScroll; sonde.getBoundingClientRect = echtRect;
      return { v, rollt: rollt.length, mitFeld, quer, var: document.documentElement.style.getPropertyValue("--vv-versatz") };
    });
    pruef(haengt.v === 372 && haengt.rollt >= 1, "iOS hängt (Höhe 372 px zu kurz, kein Feld): erst Anstoß, dann rücken die Leisten genau 372 px nach unten", JSON.stringify(haengt));
    pruef(haengt.mitFeld === 0, "Gegenfall: Textfeld im Fokus (Tastatur offen) → kein Versatz", String(haengt.mitFeld));
    pruef(haengt.quer === 0, "Gegenfall: Gerät quer gedreht → kein falsches „hängt“", String(haengt.quer));
    await p.evaluate(() => { Object.defineProperty(window, "visualViewport", { configurable:true, value:{ offsetTop:0, scale:1, height:document.documentElement.clientHeight, addEventListener(){} } }); leisteAnkern(); });
    await p.evaluate(() => { Object.defineProperty(window, "visualViewport", { configurable:true, value:{ offsetTop:0, scale:2, height:document.documentElement.clientHeight - 300, addEventListener(){} } }); leisteAnkern(); });
    const gezoomt = await stand();
    pruef(festeNachher.every(k => gezoomt[k] === ruhe[k]), "gezoomt (scale 2): nichts bewegt sich", JSON.stringify(gezoomt));
    await setze(120);
    await p.evaluate(() => { leisteBewegtUm = -1e9; Object.defineProperty(window, "visualViewport", { configurable:true, value:{ offsetTop:-60, scale:1, height:document.documentElement.clientHeight + 300, addEventListener(){} } }); leisteAnkern(); });
    const gummi = await stand();
    pruef(gummi.versatz === "120px", "Gummiband oben (offsetTop −60): der letzte Stand bleibt, nichts zuckt", gummi.versatz);
    await setze(0);
    const mitFeld = await setze(120, true);
    pruef(mitFeld === 0, "mit fokussiertem Eingabefeld wird nicht verschoben", String(mitFeld));
    /* Rollen (Meldung 01.11.: „der Auswahl-Balken hängt nicht unten fest, er verschiebt sich mit der Seite“). Nachgestellt, was
       Safari beim Rollen tut: visualViewport meldet die eingefahrene Adressleiste sofort (+70 px in Schritten), der Layout-Bereich
       zieht erst nach. Echte Rollereignisse (scrollBy) — die Leiste darf in dieser Zeit nicht wandern. Danach Ruhe: Ein Abstand, der
       BLEIBT (der Fall „schwebt mitten im Bild“), wird weiterhin ausgeglichen. */
    await setze(0);
    await p.evaluate(() => { const v = new EventTarget(); v.offsetTop = 0; v.scale = 1; v.height = document.documentElement.clientHeight;
      Object.defineProperty(window, "visualViewport", { configurable:true, value:v }); window.__vv = v; document.activeElement && document.activeElement.blur && document.activeElement.blur(); window.scrollTo(0, 0); });
    await p.waitForTimeout(400);
    const balkenLage = () => p.evaluate(() => { const e = document.getElementById("auswahlbalken") || document.querySelector(".auswahlbalken"); return Math.round(e.getBoundingClientRect().bottom); });
    const lage0 = await balkenLage(), spur = [];
    for(let i = 1; i <= 10; i++){
      /* scrollBy UND resize: Safari schickt beim Ein-/Ausfahren auch resize — resize rechnet sofort, die Ruhe-Sperre muss halten. */
      await p.evaluate(i => { window.__vv.height = document.documentElement.clientHeight + Math.min(70, i * 12); scrollBy(0, 30); dispatchEvent(new Event("resize")); }, i);
      await p.waitForTimeout(40);
      spur.push((await balkenLage()) - lage0);
    }
    const nochVersatz = await p.evaluate(() => document.documentElement.style.getPropertyValue("--vv-versatz"));
    pruef(spur.every(d => d === 0) && nochVersatz === "0px", "Rollen mit einfahrender Adressleiste: die Auswahl-Leiste wandert NICHT mit", spur.join(" ") + " · " + nochVersatz);
    await p.waitForTimeout(700);
    const nachRuhe = await p.evaluate(() => document.documentElement.style.getPropertyValue("--vv-versatz"));
    pruef(nachRuhe === "70px", "danach in Ruhe: ein Abstand, der bleibt, wird ausgeglichen (der Fall „schwebt“)", nachRuhe);
    await p.evaluate(() => { window.__vv.height = document.documentElement.clientHeight; dispatchEvent(new Event("resize")); });
    await p.waitForTimeout(700);
    pruef(await p.evaluate(() => document.documentElement.style.getPropertyValue("--vv-versatz")) === "0px", "Layout zieht nach (Unterkanten gleich): zurück auf 0");
    pruef(fehler.length === 0, "keine Skriptfehler", fehler.join(" | "));
    await ctx.close();
  }
  await br.close();
  console.log("\n" + (f ? f + " von " + n + " Proben FEHLGESCHLAGEN" : "Alle " + n + " Proben bestanden."));
  process.exit(f ? 1 : 0);
})();
