/* ═══════════════════════════════════════════════════════════════════
   PRÜFUNG · Startgrafiken (Entwurf 24.10.): Maskottchen, Wunderbox, Teller, Sticker, Botschaft, Schweben der Auswahl,
   Glas-Knopfzeile, Speisekarte mit Kopfkarte / Highlights / Pillen (Markenblatt `startgrafik`, Board hub_texte.karte_*)

     node erzeuger/erzeuge-hub.js --alle
     NODE_PATH=$(npm root -g) node pruefungen/pruef-startgrafik.js

   Gemessen am gemalten Bild (§8.1e: ein Schirm ist keine Messung — zwei Breiten, hell und dunkel), jede Voraussetzung selbst
   geprüft (§8.1g). Zweite Quellen: die Texte der Kopfkarte kommen aus dem Markenblatt UND dem Board (hub_texte.karte_*) und
   werden gegeneinander gehalten; Allergen-Klartext je Kürzel aus ALLERGEN_NAMEN (§6.3). Der Erzeuger läuft in einem
   Wegwerf-Verzeichnis.
   Ehrliche Grenzen: kopfloses Chromium, neutrale Testbilder, kein Gerät; die Grafiken sind Nachzeichnungen des Entwurfs, nicht
   dessen Originale; die Live-Zeilen kennen „beliebt“ erst nach migration-karte-kopf.sql.
   ═══════════════════════════════════════════════════════════════════ */
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), os = require("os");
const { spawnSync } = require("child_process");
const { oeffneHub } = require("./werkzeug/start-hub.js");
const { schlechtester, rect } = require("./werkzeug/messen.js");
const { gruppeZu } = require("./werkzeug/zentrale.js");
const ADMIN = "file://" + path.join(__dirname, "..", "seiten", "admin.html");

let ok = 0, bad = 0;
const pruef = (name, bed, info) => { if(bed){ ok++; console.log("  ok   " + name); } else { bad++; console.log("  ROT  " + name + (info !== undefined ? "  → " + JSON.stringify(info) : "")); } };
const KORB = ["Banane Erdbeere", "Waffel Classic"];
/* Eine Karte mit Beliebt-Gericht, Merkmal und Allergenen — alles aus den Zeilen (nichts steht in der Prüfung als „erwartet“,
   was nicht aus denselben Zeilen kommt). */
const ZEILEN = rows => rows.map(r => {
  if(r.name === "Waffel Classic") return Object.assign({}, r, { allergene: "A,G,H", preis: 9.2, veg: true, beliebt: true });
  if(r.name === "Banane Erdbeere") return Object.assign({}, r, { allergene: "G", preis: 11.4, veg: true });
  return r;
});

(async () => {
  const b = await chromium.launch();

  /* ── 1 · Erzeuger: prüft laut, schreibt genau das Angegebene ── */
  console.log("\n══ 1 · Erzeuger ══");
  {
    const wurzel = fs.mkdtempSync(path.join(os.tmpdir(), "sg-"));
    for(const d of ["erzeuger", "vorlagen", "markenblaetter"]) fs.mkdirSync(path.join(wurzel, d));
    for(const f of ["erzeuge-hub.js", "kompakt.js"]) fs.copyFileSync(path.join(__dirname, "..", "erzeuger", f), path.join(wurzel, "erzeuger", f));
    fs.copyFileSync(path.join(__dirname, "..", "vorlagen", "hub.vorlage.html"), path.join(wurzel, "vorlagen", "hub.vorlage.html"));
    const basis = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "markenblaetter", "chocolamour.json"), "utf8"));
    const erzeuge = (inhalt, nurPruefen, ohne) => {
      const mb = Object.assign({}, basis, { betrieb: Object.assign({}, basis.betrieb, { slug: "probe" }) }, inhalt);
      (ohne || []).forEach(k => { delete mb[k]; });
      fs.writeFileSync(path.join(wurzel, "markenblaetter", "probe.json"), JSON.stringify(mb));
      const r = spawnSync("node", [path.join(wurzel, "erzeuger", "erzeuge-hub.js"), "probe"].concat(nurPruefen ? ["--pruefen-nur"] : []), { encoding: "utf8" });
      return { code: r.status, text: r.stdout + r.stderr, hub: fs.existsSync(path.join(wurzel, "dist", "probe", "index.html")) ? fs.readFileSync(path.join(wurzel, "dist", "probe", "index.html"), "utf8") : "" };
    };
    /* Maskottchen und Aufkleber sind Zugaben (Wunsch 25.10.: bei Choco raus); Chocos Blatt trägt nur Botschaft und Kopfkarte. Die volle Form
       (alle vier Teile) probt die Prüfung selbst — sonst bliebe die Zeichnung im Erzeuger ungeprüft. */
    const sg0 = Object.assign({ figur: "erdbeere", sticker: "Süßes macht glücklich!" }, basis.startgrafik);
    pruef("Voraussetzung: Chocos Markenblatt trägt Botschaft und Kopfkarte, aber KEIN Maskottchen und keinen Aufkleber", !!basis.startgrafik && basis.startgrafik.figur === undefined && basis.startgrafik.sticker === undefined && basis.startgrafik.botschaft.length === 2 && Object.keys(basis.startgrafik.karte).length === 4, basis.startgrafik);
    pruef("Basis (Choco) geht durch — Voraussetzung der Gegenfälle", erzeuge({}, true).code === 0, erzeuge({}, true).text.slice(-120));
    const F = (g, teil, name) => { const r = erzeuge({ startgrafik: g }, true); pruef("Erzeuger lehnt ab (" + name + ")", r.code !== 0 && r.text.indexOf(teil) >= 0, r.text.split("\n").filter(x => /FEHLER/.test(x)).join(" | ").slice(0, 160)); };
    F(Object.assign({}, sg0, { figur: "pizza" }), "startgrafik.figur unbekannt", "unbekannte Figur");
    F(Object.assign({}, sg0, { figur: "__proto__" }), "startgrafik.figur unbekannt", "Figur __proto__");
    F(Object.assign({}, sg0, { farbe: "rot" }), "startgrafik.farbe gibt es nicht", "fremder Schlüssel");
    F(Object.assign({}, sg0, { sticker: "Zu lang, das passt nicht mehr auf den Aufkleber hier" }), "startgrafik.sticker", "Sticker über 26 Zeichen");
    F(Object.assign({}, sg0, { sticker: 'x"onload="y' }), "startgrafik.sticker", "Sticker mit Anführungszeichen");
    F(Object.assign({}, sg0, { botschaft: ["nur eine Zeile"] }), "startgrafik.botschaft", "Botschaft mit einer Zeile");
    F(Object.assign({}, sg0, { botschaft: ["a", "<b>b</b>"] }), "startgrafik.botschaft", "Botschaft mit Tag");
    F(Object.assign({}, sg0, { karte: { eyebrow: "Ok", farbe: "x" } }), "startgrafik.karte.farbe gibt es nicht", "fremder Schlüssel in karte");
    F(Object.assign({}, sg0, { karte: { titel: "x".repeat(61) } }), "startgrafik.karte.titel", "Titel über 60 Zeichen");
    F(Object.assign({}, sg0, { karte: { text: "<img src=x onerror=1>" } }), "startgrafik.karte.text", "Text mit Tag");
    F(Object.assign({}, sg0, { karte: "Hallo" }), "startgrafik.karte muss ein Objekt sein", "karte als Zeichenkette");
    F("erdbeere", "muss ein Objekt sein", "Zeichenkette statt Objekt");
    let r = erzeuge({ startstil: "klassisch" }, true);
    pruef("Erzeuger lehnt startgrafik ohne Premium ab (sonst wirkungslos und still)", r.code !== 0 && /wirkt nur mit startstil/.test(r.text));
    r = erzeuge({ startgrafik: sg0 }, false);
    const block = (r.hub.match(/startgrafik: \{([\s\S]*?)\n  \},/) || ["", ""])[1];
    pruef("Erzeuger schreibt alle vier Teile ins Markenblatt des Hubs (figur, sticker, botschaft, karte)", r.code === 0 && /figur:/.test(block) && /sticker:/.test(block) && /botschaft:/.test(block) && /karte:/.test(block), block.slice(0, 200));
    const rc = erzeuge({}, false);
    pruef("Chocos Blatt ohne figur/sticker geht durch und schreibt beide NICHT in den Hub", rc.code === 0 && !/\n    figur:/.test((rc.hub.match(/startgrafik: \{([\s\S]*?)\n  \},/) || ["", ""])[1]) && /botschaft:/.test(rc.hub), rc.text.slice(-120));
    pruef("… und die Texte der Kopfkarte stehen wörtlich darin (Rundlauf Markenblatt → Hub)", Object.values(sg0.karte).every(v => block.indexOf(JSON.stringify(v).slice(1, -1)) >= 0 || block.indexOf(v) >= 0));
    r = erzeuge({}, false, ["startgrafik"]);
    pruef("ohne startgrafik steht nichts davon im erzeugten Hub (Markenblatt-Zeile)", r.code === 0 && r.hub.length > 1000 && !/\n  startgrafik:/.test(r.hub));
    fs.rmSync(wurzel, { recursive: true, force: true });
  }

  /* ── 2 · Startseite: Grafiken, Botschaft, Teller ── */
  console.log("\n══ 2a · Chocos Kopf ohne Maskottchen und ohne Aufkleber ══");
  for(const breite of [360, 430]){
    const h = await oeffneHub(b, { kopf: "dunkel", kachelFoto: false, korb: KORB, stil: "premium", breite, hoehe: 900, zeilen: ZEILEN });
    const k = await h.p.evaluate(() => ({ m: document.querySelectorAll("header .sg-m, header .sg-s").length, an: document.body.dataset.startgrafik, bot: !!document.querySelector(".botschaft .bo-text"), sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth,
      text: document.body.innerText.indexOf("Süßes macht glücklich") }));
    pruef(breite + " px: kein Maskottchen, kein Aufkleber, der Text „Süßes macht glücklich“ steht nirgends — die Startgrafik (Botschaft) bleibt", k.m === 0 && k.an === "an" && k.bot && k.text < 0 && k.sw <= k.cw, k);
    const lg = await rect(h.p, "#logo");
    pruef(breite + " px: das Siegel steht mittig (±2 px)", Math.abs(lg.x + lg.w / 2 - breite / 2) <= 2, lg);
    await h.ctx.close();
  }

  console.log("\n══ 2 · Startseite mit Startgrafik (Maskottchen und Aufkleber als Option des Erzeugers) ══");
  for(const breite of [360, 430]){
    const h = await oeffneHub(b, { kopf: "dunkel", kachelFoto: false, korb: KORB, stil: "premium", breite, hoehe: 900, zeilen: ZEILEN,
      startgrafik: { figur: "erdbeere", sticker: "Süßes macht glücklich!", botschaft: ["Ihr Besuch, Ihre Entscheidung.", "Alles da. Nur entscheiden müssen Sie selbst."], karte: {} } });
    const p = h.p;
    const s = await p.evaluate(() => ({ an: document.body.dataset.startgrafik, m: !!document.querySelector("header .sg-m svg"), st: !!document.querySelector("header .sg-s svg"),
      bot: !!document.querySelector(".botschaft .bo-text"), teller: !!document.querySelector('[data-sz="karte"] .sz-k-teller svg'), box: !!document.querySelector('[data-sz="roulette"] .sz-k-box svg'),
      sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
    pruef(breite + " px: Maskottchen, Sticker, Botschaft, Wunderbox da (Voraussetzung)", s.an === "an" && s.m && s.st && s.bot && s.box, s);
    pruef(breite + " px: kein horizontales Scrollen", s.sw <= s.cw, s);
    /* keine Grafik malt Schwarz (SVG füllt ohne Regel mit Schwarz — §8.1e) */
    const schwarz = await p.evaluate(() => [...document.querySelectorAll(".sg *")].filter(e => /^(path|circle|ellipse|rect|polygon|polyline)$/i.test(e.tagName)).filter(e => { const cs = getComputedStyle(e); return cs.fill === "rgb(0, 0, 0)" && e.getAttribute("fill") !== "#000"; }).length);
    pruef(breite + " px: keine gezeichnete Fläche füllt unbeabsichtigt mit Schwarz", schwarz === 0, schwarz);
    /* Maskottchen und Sticker überdecken weder Siegel noch Öffnungs-Pille */
    /* Maß ist das GEMALTE Bild (Vereinigung der Kinder), nicht der Rahmen des SVG — der hat durchsichtigen Rand. */
    const gemalt = sel => p.evaluate(s => { const kids = [...document.querySelectorAll(s + " > *")].map(e => e.getBoundingClientRect()).filter(b => b.width > 0 && b.height > 0); if(!kids.length) return null;
      const x = Math.min(...kids.map(b => b.x)), y = Math.min(...kids.map(b => b.y)), r = Math.max(...kids.map(b => b.right)), bo = Math.max(...kids.map(b => b.bottom)); return { x, y, w: r - x, h: bo - y, r, b: bo }; }, sel);
    const R = {}; for(const [k, sel] of [["logo", "#logo"], ["pille", ".st-link"]]) R[k] = await rect(p, sel);
    R.m = await gemalt("header .sg-m svg"); R.st = await gemalt("header .sg-s svg");
    /* Das Siegel ist ein Kreis: Fläche der Zeichnung INNERHALB des Kreises (die Ecken des Quadrats sind leer). */
    const kreisSchnitt = (a, lg) => { let n = 0; const cx = lg.x + lg.w / 2, cy = lg.y + lg.h / 2, rr = lg.w / 2; for(let x = a.x; x < a.r; x += 2) for(let y = a.y; y < a.b; y += 2) if((x - cx) ** 2 + (y - cy) ** 2 < rr * rr) n += 4; return n; };
    const schnitt = (a, c) => Math.max(0, Math.min(a.r, c.r) - Math.max(a.x, c.x)) * Math.max(0, Math.min(a.b, c.b) - Math.max(a.y, c.y));
    pruef(breite + " px: das Maskottchen liegt neben dem Siegel, nicht darüber (Fläche der Zeichnung im Kreis des Siegels < 4 px²)", kreisSchnitt(R.m, R.logo) < 4, [kreisSchnitt(R.m, R.logo), R]);
    pruef(breite + " px: der Sticker deckt den Text der Öffnungs-Pille nicht", schnitt(R.st, await rect(p, ".st-link .st-text")) < 1, R.st);
    /* Pfade bleiben im Bild */
    pruef(breite + " px: Maskottchen und Sticker ragen nicht über den Bildrand", R.m.r <= breite + 1 && R.st.r <= breite + 1 && R.m.x >= -1 && R.st.x >= -1, R);
    /* Der Teller trägt Tipp-Flächen nicht: Kunst fängt keinen Tipp */
    const pe = await p.evaluate(() => [...document.querySelectorAll(".sz-kunst")].map(e => getComputedStyle(e).pointerEvents));
    pruef(breite + " px: die Kunst in den Kacheln fängt keinen Tipp (pointer-events: none)", pe.length >= 2 && pe.every(x => x === "none"), pe);
    /* Schrift der Kacheln liegt auf der Fläche, nicht auf der Kunst: Titel ≥ 4,5:1 am gemalten Bild */
    /* Der schwebende Knopf „Anleitung“ (erster Besuch) liegt absichtlich ÜBER dem Inhalt und ist wegtippbar — er deckte bei 360/430 × 900
       den Titel „Foodroulette“ (1,00:1, auch auf dem alten Stand, Fund 01.11.). Gemessen wird hier die Kachelschrift auf ihrer Fläche. */
    await p.evaluate(() => { const t = document.getElementById("tourPille"); if(t) t.hidden = true; });
    const tt = {}; for(const [k, sel] of [["Auswahl", '[data-sz="auswahl"] .sz-text'], ["Karte", '[data-sz="karte"] .sz-text'], ["Foodroulette", '[data-sz="roulette"] .sz-text']]) tt[k] = await schlechtester(p, sel, true);
    pruef(breite + " px: Kachelschrift ≥ 4,5:1 am schlechtesten Bildpunkt (auch über Kunst)", Object.values(tt).every(v => v !== null && v >= 4.5), tt);
    /* Kein Wort bricht mitten im Wort um („Foodroulett/e“, 360 px): ohne Umbruchzwang passt jedes Wort in die Zeile. */
    const wort = await p.evaluate(() => [...document.querySelectorAll(".sz-p .sz-text")].map(e => { e.style.overflowWrap = "normal"; const o = e.scrollWidth <= e.clientWidth + 1; e.style.overflowWrap = ""; return [e.textContent, o]; }));
    pruef(breite + " px: kein Titel der Kacheln bricht mitten im Wort", wort.length >= 3 && wort.every(x => x[1]), wort);
    await h.ctx.close();
  }

  /* ── 3 · Schweben der Auswahl (nur transform/opacity, Einflug nur bei neuem Stand, reduziert still) ── */
  console.log("\n══ 3 · Schweben der Auswahl ══");
  {
    const h = await oeffneHub(b, { kopf: "dunkel", korb: KORB, stil: "premium", breite: 390, hoehe: 900, zeilen: ZEILEN });
    const p = h.p;
    const laeuft = () => p.evaluate(() => [...document.querySelectorAll(".sz-k-auswahl, .sz-k-auswahl *")].flatMap(e => e.getAnimations().map(a => ({ n: a.animationName, props: (a.effect.getKeyframes() || []).flatMap(k => Object.keys(k)).filter(k => !["offset", "easing", "composite", "computedOffset"].includes(k)) }))));
    const a1 = await laeuft();
    pruef("Voraussetzung: gewählte Gerichte tragen ein Foto in der Kachel (Fotos aus dem Korb)", await p.evaluate(() => document.querySelectorAll(".sz-k-auswahl img.sz-f").length) >= 1);
    pruef("die Fotos schweben (eine laufende Animation je Foto, ≥ 1)", a1.some(x => x.n === "szSchweb"), a1);
    pruef("… und es bewegt sich NUR transform/opacity", a1.every(x => x.props.every(k => k === "transform" || k === "opacity")), a1);
    /* §4.1: Einflug nur, wenn sich die Wahl geändert hat. Erstes Zeichnen: Klasse da; Neuzeichnen ohne Änderung: Klasse weg. */
    const erst = await p.evaluate(() => document.querySelector(".sz-k-auswahl").classList.contains("sz-hoch"));
    await p.evaluate(() => zeichne()); await p.waitForTimeout(200);
    const nochmal = await p.evaluate(() => document.querySelector(".sz-k-auswahl").classList.contains("sz-hoch"));
    pruef("Einflug nur bei neuem Stand: nach dem ersten Zeichnen ja, nach Neuzeichnen ohne Änderung nein (§4.1)", erst === true && nochmal === false, { erst, nochmal });
    await p.evaluate(() => { const g = findeGericht("Cola"); merk["Cola"] = { n: g.n, p: g.p, b: "", m: 1 }; merkSpeichern(); zeichne(); });
    await p.waitForTimeout(200);
    pruef("neues Gericht gewählt → der Einflug spielt wieder (neuer Stand)", await p.evaluate(() => document.querySelector(".sz-k-auswahl").classList.contains("sz-hoch")));
    await h.ctx.close();
    const r = await oeffneHub(b, { kopf: "dunkel", korb: KORB, stil: "premium", breite: 390, hoehe: 900, zeilen: ZEILEN, reduziert: true });
    const ar = await r.p.evaluate(() => [...document.querySelectorAll(".sz-k-auswahl, .sz-k-auswahl *")].flatMap(e => e.getAnimations()).length);
    pruef("reduzierte Bewegung: nichts schwebt", ar === 0, ar);
    await r.ctx.close();
  }

  /* ── 3b · Schnellzugriff-Kunst (16.11.): Rad, Tischglocke, Gedeck, Herz in EINER Sprache ──
     Anlass (Nutzer): „wirken eher wie die Zeichnung von einem kleinen Kind“ — Gesichter, Hände, Schild, Sterne, feste Braun-/Pinktöne.
     Soll: keine Schrift/Figuren im Bild, keine festen Farben (Metall und Akzent kommen aus dem Haus), die Kunst liegt nicht unter
     der Kachelschrift, nur transform/opacity, Einflug nur beim ersten Zeichnen (§4.1), reduzierte Bewegung still. */
  console.log("\n══ 3b · Schnellzugriff-Kunst ══");
  {
    const OHNE_FOTO = rows => rows.map(r => Object.assign({}, r, { bild: "" }));
    const lesen = async (haus, breite, extra) => {
      const h = await oeffneHub(b, Object.assign({ haus, kopf: "dunkel", stil: "premium", breite, hoehe: 900, startgrafik: { botschaft: ["Ihr Besuch.", "Alles da."], karte: {} } }, extra || {}));
      await h.p.evaluate(() => { const t = document.getElementById("tourPille"); if(t) t.hidden = true; });
      /* Die Karte-Kachel zeigt das Gedeck nur, wenn es im ganzen Haus kein Foto gibt (die eingebaute Gerüst-Karte trägt Beispielfotos). */
      await h.p.evaluate(() => { karteFoto = () => ""; zeichne(); });
      await h.p.waitForTimeout(1200);   /* der Einflug (0,7 s + Staffel) ist zu Ende, bevor gemessen wird */
      return h;
    };
    const FAMILIE = [["herz", ".sz-k-herz svg.sg-herzk"], ["rad", ".sz-k-box svg.sg-rad"], ["glocke", ".sz-k-glocke svg.sg-bell"], ["gedeck", ".sz-k-teller svg.sg-gedeck"]];
    const farben = {};
    for(const [haus, breite] of [["chocolamour", 360], ["chocolamour", 430], ["blend", 390]]){
      const h = await lesen(haus, breite, { zeilen: OHNE_FOTO });
      const p = h.p, tag = haus + " " + breite + " px: ";
      const da = await p.evaluate(F => F.map(([n, sel]) => [n, !!document.querySelector(sel)]), FAMILIE);
      pruef(tag + "Voraussetzung: alle vier Zeichnungen stehen da (Herz bei leerer Auswahl, Gedeck ohne Foto)", da.every(x => x[1]), da);
      /* keine Schrift, keine Figuren: kein <text>, kein Satz „Wir helfen gerne“ */
      const schrift = await p.evaluate(F => ({ text: F.reduce((n, [, sel]) => n + (document.querySelector(sel) ? document.querySelector(sel).querySelectorAll("text,tspan").length : 0), 0), satz: document.body.innerText.indexOf("Wir helfen gerne") }), FAMILIE);
      pruef(tag + "keine Schrift in den Zeichnungen und kein Schild-Satz", schrift.text === 0 && schrift.satz < 0, schrift);
      /* keine festen Farben: außer Weiß/Schwarz (Glanz, Schatten) steht keine Hex-Farbe im Auszeichnungstext */
      const fest = await p.evaluate(F => F.flatMap(([n, sel]) => { const e = document.querySelector(sel); return e ? (e.outerHTML.match(/#[0-9a-fA-F]{3,8}\b(?![^"]*\))/g) || []).filter(c => !/^#(fff|000)$/i.test(c)).map(c => n + ":" + c) : []; }), FAMILIE);
      pruef(tag + "keine feste Farbe im Zeichnungstext (Metall und Akzent kommen aus dem Haus)", fest.length === 0, fest);
      farben[haus + breite] = await p.evaluate(() => getComputedStyle(document.querySelector(".sgq-fa")).fill);
      /* Schlechtester Bildpunkt der Kachelschrift (die Kunst darf nicht darunter liegen) und Überschneidung der Zeichnung mit dem Text */
      await p.evaluate(() => { document.querySelector(".schnellzeile").scrollIntoView({ block: "center" }); });
      const tt = {}; for(const [k, sel] of [["Auswahl", '[data-sz="auswahl"] .sz-text'], ["Karte", '[data-sz="karte"] .sz-text'], ["Foodroulette", '[data-sz="roulette"] .sz-text'], ["Ruf", '[data-sz="ruf"] .sz-text']]) tt[k] = await schlechtester(p, sel, true);
      pruef(tag + "Kachelschrift ≥ 4,5:1 am schlechtesten Bildpunkt, auch über der neuen Kunst", Object.values(tt).every(v => v !== null && v >= 4.5), tt);
      const ueber = await p.evaluate(() => [...document.querySelectorAll(".sz-p")].map(a => {
        const kids = [...a.querySelectorAll(".sz-kunst svg > *")].map(e => e.getBoundingClientRect()).filter(r => r.width > 0 && r.height > 0 && !/ellipse/.test(""));
        const rg = document.createRange(); rg.selectNodeContents(a.querySelector(".sz-text")); const t = rg.getBoundingClientRect();
        let n = 0; for(const r of kids) n = Math.max(n, Math.max(0, Math.min(r.right, t.right) - Math.max(r.left, t.left)) * Math.max(0, Math.min(r.bottom, t.bottom) - Math.max(r.top, t.top)));
        return { id: a.dataset.sz, anteil: kids.length ? Math.round(n / Math.max(1, t.width * t.height) * 100) / 100 : 0 };
      }));
      pruef(tag + "die Zeichnung liegt höchstens zu einem Zehntel unter dem Titel (Fläche eines Teils ÷ Fläche des Titels)", ueber.every(x => x.anteil <= .1), ueber);
      await h.ctx.close();
    }
    pruef("Farben folgen dem Haus: der Akzent der Zeichnungen ist bei Choco und Blend verschieden, bei zwei Breiten desselben Hauses gleich", farben.chocolamour360 === farben.chocolamour430 && farben.chocolamour360 !== farben.blend390, farben);

    /* Bewegung: nur transform/opacity, bekannte Namen, höchstens sechs laufende Animationen, mehrere laufen wirklich */
    {
      const h = await lesen("chocolamour", 390, { zeilen: OHNE_FOTO });
      const p = h.p;
      await p.waitForTimeout(1300);
      const an = await p.evaluate(() => [...document.querySelectorAll(".sz-kunst, .sz-kunst *")].flatMap(e => e.getAnimations().map(a => ({ n: a.animationName, props: (a.effect.getKeyframes() || []).flatMap(k => Object.keys(k)).filter(k => !["offset", "easing", "composite", "computedOffset"].includes(k)), dauer: a.effect.getTiming().duration }))));
      const namen = [...new Set(an.map(x => x.n))];
      pruef("Bewegung: es laufen mindestens vier verschiedene Animationen (Rad, Lichtstreifen, Glocke, Schallbögen/Dampf/Herz)", namen.filter(n => /^sgq/.test(n)).length >= 4, namen);
      pruef("… höchstens sechs auf der Seite (ruhige Seite, §4.2)", an.filter(x => /^sgq(Dreh|Glanz|Wippe|Welle|Dampf|Puls)$/.test(x.n)).length <= 6, an.map(x => x.n));
      pruef("… und jede bewegt NUR transform/opacity", an.every(x => x.props.every(k => k === "transform" || k === "opacity")), an);
      pruef("… jede Dauer ≥ 3 s (nichts hektisch)", an.filter(x => /^sgq(Dreh|Glanz|Wippe|Welle|Dampf|Puls)$/.test(x.n)).every(x => x.dauer >= 3000), an.map(x => [x.n, x.dauer]));
      /* §4.1: Einflug nur beim ersten Zeichnen */
      const e1 = await p.evaluate(() => { sgqEingeflogen = false; zeichne(); return document.querySelectorAll(".sgq-ein").length; });
      await p.waitForTimeout(1300);
      const flag = await p.evaluate(() => sgqEingeflogen);
      const e2 = await p.evaluate(() => { zeichne(); return document.querySelectorAll(".sgq-ein").length; });
      pruef("Einflug nur beim ersten Zeichnen (§4.1): erstes Zeichnen trägt ihn an allen vier Zeichnungen, nach seinem Ende keiner mehr", e1 >= 4 && flag === true && e2 === 0, { e1, flag, e2 });
      /* Drücken: der Knopf der Glocke sinkt, das Rad dreht ein Stück */
      const ziel = await p.evaluate(() => { const r = document.querySelector('[data-sz="ruf"]').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
      await p.mouse.move(ziel.x, ziel.y); await p.mouse.down(); await p.waitForTimeout(300);
      const druck = await p.evaluate(() => new DOMMatrix(getComputedStyle(document.querySelector(".sgq-knopf")).transform).m42);
      await p.mouse.move(2, 2); await p.mouse.up();
      pruef("Drücken: der Knopf der Glocke sinkt um 3 px", Math.abs(druck - 3) < .6, druck);
      await h.ctx.close();
      const r = await lesen("chocolamour", 390, { zeilen: OHNE_FOTO, reduziert: true });
      const ar = await r.p.evaluate(() => ({ lauf: [...document.querySelectorAll(".sz-kunst, .sz-kunst *")].flatMap(e => e.getAnimations()).length, ein: document.querySelectorAll(".sgq-ein").length, welle: +getComputedStyle(document.querySelector(".sgq-welle")).opacity }));
      pruef("reduzierte Bewegung: nichts läuft, kein Einflug, die Schallbögen stehen ruhig sichtbar", ar.lauf === 0 && ar.ein === 0 && ar.welle > .3, ar);
      await r.ctx.close();
    }
  }

  /* ── 4 · Glas-Knopfzeile ── */
  console.log("\n══ 4 · Glas-Knopfzeile ══");
  for(const bild of ["hell", "dunkel"]){
    const h = await oeffneHub(b, { kopf: bild, korb: KORB, stil: "premium", breite: 390, hoehe: 900, reduziert: true });
    const p = h.p;
    const g = await p.evaluate(() => { const cs = getComputedStyle(document.querySelector(".kopfwahl")); const m = /\/\s*([\d.]+)\s*\)|rgba\([^)]*,\s*([\d.]+)\)/.exec(cs.backgroundColor) || []; return { bf: cs.backdropFilter || cs.webkitBackdropFilter, bg: cs.backgroundColor, a: m[1] !== undefined ? +m[1] : m[2] !== undefined ? +m[2] : 1, kw: document.body.dataset.kw || "", kopf: document.body.dataset.kopfbild };
    });
    pruef("Bild " + bild + ": Voraussetzung — Kopfbild an, Kopf im Bild (nicht fest)", g.kopf === "an" && g.kw === "", g);
    pruef("Bild " + bild + ": die Leiste ist Glas (Weichzeichner ≥ 16 px, Fläche höchstens 45 % deckend)", /blur\((\d+)px\)/.test(g.bf) && +/blur\((\d+)px\)/.exec(g.bf)[1] >= 16 && g.a <= .45, g);
    const kz = {};
    for(const [k, sel] of [["Licht", ".kopfwahl button:nth-of-type(1) svg"], ["Sprache", ".kopfwahl button:last-of-type svg"]]) kz[k] = await schlechtester(p, sel);
    pruef("Bild " + bild + ": Zeichen auf dem Glas ≥ 3:1 am schlechtesten Bildpunkt (Bedienzeichen, WCAG 1.4.11)", Object.values(kz).every(v => v !== null && v >= 3), kz);
    await p.evaluate(() => window.scrollTo(0, 700)); await p.waitForTimeout(500);
    const f = await p.evaluate(() => { const cs = getComputedStyle(document.querySelector(".kopfwahl")); const m = /\/\s*([\d.]+)\s*\)|rgba\([^)]*,\s*([\d.]+)\)/.exec(cs.backgroundColor) || []; return { kw: document.body.dataset.kw || "", bg: cs.backgroundColor, a: m[1] !== undefined ? +m[1] : m[2] !== undefined ? +m[2] : 1 }; });
    /* 16.11.: Die Probe verlangte noch 85 % aus der Zeit vor dem Flüssigglas (13.11., pruef-fluessigglas: Glas 45–80 % deckend, Weichzeichner,
       Licht). Seitdem malt die feste Leiste 62 % — gewollt; seit dem 13.11. stand die Probe rot und wurde als „vorbestehend“ weitergereicht
       (§8.2). Verlangt wird, was die Absicht war: DECKENDER als im Bild (≤ 45 %) und mindestens so deckend wie das Glas der Auswahl (≥ 60 %). */
    pruef("Bild " + bild + ": ist der Kopf aus dem Bild, wird die Leiste deckender (≥ 60 %, im Bild höchstens 45 %)", f.kw === "fest" && f.a >= .6 && f.a > g.a + .15, f);
    await h.ctx.close();
  }

  /* ── 5 · Speisekarte: Kopfkarte, Highlights, Pillen, Texte aus Markenblatt UND Board ── */
  console.log("\n══ 5 · Speisekarte ══");
  for(const breite of [360, 430]){
    const h = await oeffneHub(b, { kopf: "dunkel", kachelFoto: true, stil: "premium", breite, hoehe: 1000, zeilen: ZEILEN, hash: "#/speisekarte" });
    const p = h.p;
    const sgMb = await p.evaluate(() => JSON.parse(JSON.stringify(MARKENBLATT.startgrafik)));
    const k = await p.evaluate(() => ({ eyebrow: (document.querySelector(".kk-eyebrow") || {}).textContent, titel: (document.querySelector(".kopfkarte h2") || {}).textContent, text: (document.querySelector(".kopfkarte .unter") || {}).textContent,
      schwung: !!document.querySelector(".kk-schwung svg"), herz: !!document.querySelector(".kk-herz2 svg"), zeile: (document.getElementById("titel") || {}).dataset.unterzeile }));
    pruef(breite + " px: Kopfkarte zeigt die Texte des Markenblatts (zweite Quelle: Markenblatt-Objekt)", k.eyebrow === sgMb.karte.eyebrow && k.titel === sgMb.karte.titel && k.text === sgMb.karte.text, [k, sgMb.karte]);
    pruef(breite + " px: Herz und Schwung gezeichnet, Zeile unter dem Namen = Kopfzeile", k.schwung && k.herz && k.zeile === sgMb.karte.kopfzeile, k);
    /* Highlights: jedes Gericht genau EINMAL in der Liste, das beliebte vorn */
    const hl = await p.evaluate(() => ({ kopf: (document.querySelector(".sg-highlights h3") || {}).textContent, namen: [...document.querySelectorAll(".gericht .n")].map(e => e.textContent.trim()), badge: [...document.querySelectorAll(".gbadge")].length }));
    const zeilen = ZEILEN([{ name: "Banane Erdbeere" }, { name: "Waffel Classic" }, { name: "Cola" }]);
    pruef(breite + " px: „Unsere Highlights“ vor der Liste, jedes Gericht genau einmal (Waffel Classic steht nicht doppelt)", !!hl.kopf && hl.namen.filter(n => n === "Waffel Classic").length === 1 && hl.namen[0] === "Waffel Classic" && new Set(hl.namen).size === hl.namen.length, hl);
    pruef(breite + " px: Abzeichen „Beliebt“ nur am beliebten Gericht (eines, aus beliebt:true)", hl.badge === 1, hl.badge);
    /* Pillen: Klartext je Allergen aus ALLERGEN_NAMEN (zweite Quelle), Zeichen davor, höchstens zwei Pillen + „+n“ */
    const pil = await p.evaluate(() => [...document.querySelectorAll(".gericht")].map(g => ({ n: g.querySelector(".n").textContent.trim(), pillen: [...g.querySelectorAll(".gmerk .tag.gp")].map(t => ({ text: t.textContent.trim(), svg: !!t.querySelector("svg"), titel: t.title || "" })) })));
    const alle = await p.evaluate(() => ({ A: ALLERGEN_NAMEN.A, G: ALLERGEN_NAMEN.G, H: ALLERGEN_NAMEN.H }));
    const waffel = pil.find(x => x.n === "Waffel Classic"), banane = pil.find(x => x.n === "Banane Erdbeere"), cola = pil.find(x => x.n === "Cola");
    pruef(breite + " px: Waffel (Vegetarisch + A,G,H): höchstens zwei Pillen plus „+n“, jede mit Zeichen, Allergen-Klartext enthält den Stoffnamen der Tabelle", waffel && waffel.pillen.length === 3 && waffel.pillen.filter(x => !/^\+/.test(x.text)).every(x => x.svg) && /\+2/.test(waffel.pillen[2].text) && waffel.pillen[1].text.toLowerCase().indexOf(alle.G.toLowerCase().split(/[ ,(]/)[0]) >= 0, [waffel, alle]);
    pruef(breite + " px: alle Namen stehen im title (auch die nicht sichtbaren)", waffel && waffel.pillen[1].titel.split(", ").length === 3, waffel && waffel.pillen[1].titel);
    pruef(breite + " px: Banane (veg, G): Vegetarisch + Milch, keine „+n“", banane && banane.pillen.length === 2 && !/^\+/.test(banane.pillen[1].text), banane);
    pruef(breite + " px: Cola (ohne Angabe): KEINE Allergen-Pille — unbekannt ist nicht frei (§0)", cola && cola.pillen.length === 0, cola);
    /* Kategorie-Chips mit Zeichen, Chevron, Preis/Plus in der Karte, kein Überlauf, ≥ 44 px */
    /* Seit 09.11.: bei bewegten Emojis trägt jeder Chip sein Emoji (.bz), das Strich-Symbol nur bei „Emojis aus“
       (Foto vom Nutzer: „nicht mehr animiert, lässt sich nach der Umstellung nicht ändern“). Beide Fälle: pruef-gast-luft.js. */
    const m = await p.evaluate(() => ({ film: bewegteZeichenAn(), bz: document.querySelectorAll(".chips .chip:not(.chip-zurueck) .bz").length, ico: [...document.querySelectorAll(".chip.mitico .chip-ico svg")].length, chips: document.querySelectorAll(".chips .chip:not(.chip-zurueck)").length, pfeil: document.querySelectorAll(".gpfeil svg").length, gerichte: document.querySelectorAll(".gericht").length,
      sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth,
      karten: [...document.querySelectorAll(".gericht")].map(g => { const a = g.getBoundingClientRect(), pz = g.querySelector(".gpz").getBoundingClientRect(), pl = (g.querySelector(".gplus, .gmenge") || g).getBoundingClientRect(), tx = g.querySelector(".gtext").getBoundingClientRect(); return { inPz: pz.left >= a.left - 1 && pz.right <= a.right + 1, plus: pl.height, ueberPlus: pz.bottom <= pl.top + 2, textRechts: tx.right <= pz.left + 2 || tx.right <= a.right }; }) }));
    pruef(breite + " px: jeder Chip trägt ein Zeichen (Emoji bei bewegten Emojis, sonst Strich-Symbol), jede Karte einen Pfeil",
      (m.film ? m.bz === m.chips && m.ico === 0 : m.ico === m.chips) && m.chips >= 3 && m.pfeil === m.gerichte, m);
    pruef(breite + " px: Preis in der Karte, über dem Plus, Plus ≥ 44 px", m.karten.every(x => x.inPz && x.ueberPlus && x.plus >= 44), m.karten);
    pruef(breite + " px: kein horizontales Scrollen", m.sw <= m.cw, m);
    /* Kopfkarte: Schrift liegt auf der Bandfarbe — am gemalten Bild, Foto hell und dunkel nicht gemessen (Karte trägt Schleier) */
    const kt = {}; for(const [k2, sel] of [["Eyebrow", ".kk-eyebrow"], ["Titel", ".kopfkarte h2"], ["Text", ".kopfkarte .unter"]]) kt[k2] = await schlechtester(p, sel);
    pruef(breite + " px: Kopfkarte — Kennzeile, Titel, Text ≥ 4,5:1 am schlechtesten Bildpunkt", Object.values(kt).every(v => v !== null && v >= 4.5), kt);
    await h.ctx.close();
  }
  {
    /* Board-Weg: hub_texte.karte_* schlägt das Markenblatt; zu lange Werte werden gekürzt wie die Schranke der Datenbank; Markup bleibt Text */
    const texte = { karte_eyebrow: "Heute frisch", karte_titel: "Waffeln, Crêpes & mehr", karte_text: "Alles <b>selbst</b> gebacken.", karte_kopfzeile: "Seit 2019 für euch" };
    const h = await oeffneHub(b, { kopf: "dunkel", kachelFoto: true, stil: "premium", breite: 390, hoehe: 900, zeilen: ZEILEN, hash: "#/speisekarte", texte });
    const k = await h.p.evaluate(() => ({ eyebrow: document.querySelector(".kk-eyebrow").textContent, titel: document.querySelector(".kopfkarte h2").textContent, text: document.querySelector(".kopfkarte .unter").textContent, b: !!document.querySelector(".kopfkarte .unter b"), zeile: document.getElementById("titel").dataset.unterzeile }));
    pruef("Board-Text schlägt das Markenblatt (Kennzeile, Titel, Text, Kopfzeile)", k.eyebrow === texte.karte_eyebrow && k.titel === texte.karte_titel && k.text === texte.karte_text && k.zeile === texte.karte_kopfzeile, k);
    pruef("ein Tag im Text bleibt Text (kein <b> im Bild)", k.b === false, k);
    await h.ctx.close();
    const l = await oeffneHub(b, { kopf: "dunkel", kachelFoto: true, stil: "premium", breite: 390, hoehe: 900, zeilen: ZEILEN, hash: "#/speisekarte", texte: { karte_titel: "T".repeat(90), karte_eyebrow: "E".repeat(70) } });
    const kl = await l.p.evaluate(() => ({ t: document.querySelector(".kopfkarte h2").textContent.length, e: document.querySelector(".kk-eyebrow").textContent.length }));
    pruef("zu lange Werte werden auf die Grenzen der Datenbank gekürzt (Titel 60, Kennzeile 40)", kl.t === 60 && kl.e === 40, kl);
    await l.ctx.close();
    /* Ohne Startgrafik (Haus ohne Angabe oder Schalter weg): die Speisekarte bleibt, wie sie war */
    const o = await oeffneHub(b, { kopf: "dunkel", kachelFoto: true, stil: "premium", breite: 390, hoehe: 900, zeilen: ZEILEN, hash: "#/speisekarte", startgrafik: null });
    const ko = await o.p.evaluate(() => ({ sg: document.body.dataset.sg || "", eyebrow: !!document.querySelector(".kk-eyebrow"), hl: !!document.querySelector(".sg-highlights"), gp: document.querySelectorAll(".tag.gp").length, badge: document.querySelectorAll(".gbadge").length, pfeil: document.querySelectorAll(".gpfeil").length, ico: document.querySelectorAll(".chip-ico").length, zeile: (document.getElementById("titel").dataset.unterzeile || "") }));
    pruef("ohne startgrafik: keine Kennzeile, keine Highlights, keine Pillen/Badge/Pfeil/Chip-Zeichen (Karte wie vorher)", ko.sg === "" && !ko.eyebrow && !ko.hl && ko.gp === 0 && ko.badge === 0 && ko.pfeil === 0 && ko.ico === 0 && ko.zeile === "", ko);
    await o.ctx.close();
  }

  /* ── 6a · Sprachen: Sticker, Botschaft und Kopfkarte kommen aus dem Wörterbuch (zweite Quelle: TEXTE), nicht aus dem Markenblatt ── */
  console.log("\n══ 6a · Sprachen ══");
  for(const sprache of ["en", "ar"]){
    const h = await oeffneHub(b, { kopf: "dunkel", kachelFoto: true, stil: "premium", breite: 390, hoehe: 900, zeilen: ZEILEN, sprache,
      startgrafik: { figur: "erdbeere", sticker: "Süßes macht glücklich!", botschaft: ["Ihr Besuch, Ihre Entscheidung.", "Alles da. Nur entscheiden müssen Sie selbst."],
        karte: { eyebrow: "Unsere Speisekarte", titel: "Süße Momente für jeden Geschmack", text: "Von cremigen Waffeln bis zu fruchtigen Desserts – entdecke unsere liebevoll zubereiteten Spezialitäten.", kopfzeile: "Schokolade. Liebe. Genuss." } } });
    const p = h.p;
    const q = await p.evaluate(sp => { const sg = MARKENBLATT.startgrafik, w = k => (TEXTE[k] || {})[sp] || "";
      return { sg, soll: { bot0: w(sg.botschaft[0]), bot1: w(sg.botschaft[1]), sticker: w(sg.sticker), titel: w(sg.karte.titel), text: w(sg.karte.text), zeile: w(sg.karte.kopfzeile) },
        ist: { bot0: (document.querySelector(".bo-text strong") || {}).textContent, bot1: (document.querySelector(".bo-text span") || {}).textContent,
               sticker: [...document.querySelectorAll(".sg-s tspan, .sg-s text")].map(e => e.textContent).join(" ").replace(/\s+/g, " ").trim(), dir: document.documentElement.dir } }; }, sprache);
    pruef(sprache + ": Voraussetzung — das Wörterbuch kennt alle Texte des Markenblatts in dieser Sprache", Object.values(q.soll).every(x => x && x.length > 2), q.soll);
    pruef(sprache + ": Botschaft der Startseite übersetzt (= Wörterbuch)", q.ist.bot0 === q.soll.bot0 && q.ist.bot1 === q.soll.bot1, [q.ist, q.soll]);
    pruef(sprache + ": Sticker übersetzt (alle Wörter des Wörterbuchtexts stehen im Aufkleber)", q.soll.sticker.split(/\s+/).every(w => q.ist.sticker.indexOf(w) >= 0), [q.ist.sticker, q.soll.sticker]);
    await p.evaluate(() => { location.hash = "#/speisekarte"; }); await p.waitForTimeout(500);
    const k = await p.evaluate(() => ({ titel: document.querySelector(".kopfkarte h2").textContent, text: document.querySelector(".kopfkarte .unter").textContent, zeile: document.getElementById("titel").dataset.unterzeile, eyebrow: document.querySelector(".kk-eyebrow").textContent }));
    pruef(sprache + ": Kopfkarte der Speisekarte übersetzt (Titel, Text, Kopfzeile = Wörterbuch)", k.titel === q.soll.titel && k.text === q.soll.text && k.zeile === q.soll.zeile && k.eyebrow !== "Unsere Speisekarte", [k, q.soll]);
    if(sprache === "ar") pruef("ar: Seite läuft von rechts nach links, Herz oben LINKS und Kopfkarte-Text rechtsbündig", await p.evaluate(() => { const hr = document.querySelector(".kk-herz2").getBoundingClientRect(), kk = document.querySelector(".kopfkarte").getBoundingClientRect(), t = document.querySelector(".kk-text").getBoundingClientRect(); return document.documentElement.dir === "rtl" && hr.left - kk.left < kk.right - hr.right && t.right > kk.left + kk.width * .5; }));
    pruef(sprache + ": keine Seitenfehler", h.fehler.length === 0 && h.konsole.length === 0, [h.fehler, h.konsole]);
    await h.ctx.close();
  }

  /* ── 6b · Board: Felder „Kopf der Speisekarte“ in „Ihre Worte“ ── */
  console.log("\n══ 6b · Board ══");
  {
    /* Zweite Quelle für die Grenzen: der CHECK im Vorschlag der Migration (40 / 60 / 160 / 60). */
    const mig = fs.readFileSync(path.join(__dirname, "..", "datenbank", "migration-karte-kopf.sql"), "utf8");
    const G = Object.fromEntries([...mig.matchAll(/'(karte_[a-z]+)'\), 0\)\s*<=\s*(\d+)/g)].map(m => [m[1], +m[2]]));
    pruef("Voraussetzung: die Migration nennt vier Grenzen (eyebrow, titel, text, kopfzeile)", Object.keys(G).length === 4 && G.karte_titel === 60, G);
    const ctx = await b.newContext({ viewport: { width: 900, height: 900 } });
    const p = await ctx.newPage(); const fehler = [];
    p.on("pageerror", e => fehler.push(String(e).slice(0, 200)));
    await p.route("**/*", r => r.request().url().startsWith("file://") ? r.continue() : r.abort());
    await p.goto(ADMIN); await p.waitForTimeout(700);
    await p.evaluate(() => { document.getElementById("tor").hidden = true; if(typeof demoStarten === "function"){ demoStarten(); zeichneAlles(); } });
    await p.waitForTimeout(400);
    await p.evaluate(() => { HUBTEXTE = { claim: "Alt-Slogan", wlan_netz: "Gast-Alt", wlan_passwort: "alt123", karte_titel: "Alter Titel", eigen: { "Hallo": { de: "Servus" } } };
      const r = document.querySelector('[data-tafel="startseite"]'); if(r) r.click(); });
    await p.waitForTimeout(400);
    await gruppeZu(p, "#gh-worte");
    const ids = { karte_eyebrow: "hubKarteEyebrow", karte_titel: "hubKarteTitel", karte_text: "hubKarteText", karte_kopfzeile: "hubKarteKopfzeile" };
    const felder = await p.evaluate(ids => Object.fromEntries(Object.entries(ids).map(([k, id]) => { const el = document.getElementById(id);
      return [k, el ? { max: +el.getAttribute("maxlength"), wert: el.value, gruppe: (el.closest(".egruppe").querySelector(".etitel") || {}).textContent, groesse: parseFloat(getComputedStyle(el).fontSize), nachbar: parseFloat(getComputedStyle(document.getElementById("hubGruss")).fontSize) } : null]; })), ids);
    pruef("Board: vier Felder da, jedes nimmt genau so viel wie die Datenbank (maxlength = CHECK der Migration)", Object.keys(ids).every(k => felder[k] && felder[k].max === G[k]), felder);
    pruef("… in „Ihre Worte auf der Gästeseite“, Schrift wie das Nachbarfeld", Object.keys(ids).every(k => felder[k] && felder[k].gruppe === "Ihre Worte auf der Gästeseite" && felder[k].groesse === felder[k].nachbar), felder);
    pruef("gespeicherter Stand wird in die Felder geladen (Titel „Alter Titel“)", felder.karte_titel.wert === "Alter Titel", felder.karte_titel.wert);
    const r = await p.evaluate(async () => {
      const gesendet = [];
      const alt = hvSenden; hvSenden = (art, teil, ziel) => { gesendet.push({ teil, ziel }); };
      const set = (id, v) => { const el = document.getElementById(id); el.value = v; el.dispatchEvent(new Event("input", { bubbles: true })); };
      set("hubKarteTitel", "Neuer Titel"); set("hubKarteEyebrow", "Frisch"); set("hubKarteText", "Ein Satz."); set("hubKarteKopfzeile", "Seit 2019");
      hvSenden = alt;
      const letzte = gesendet[gesendet.length - 1] || {};
      await hubTexteSichern();
      const a = JSON.parse(JSON.stringify(HUBTEXTE));
      set("hubKarteText", "");
      await hubTexteSichern();
      const b = JSON.parse(JSON.stringify(HUBTEXTE));
      document.getElementById("hubTexteZurueck").click();
      const nachZurueck = ["hubKarteTitel", "hubKarteEyebrow", "hubKarteText", "hubKarteKopfzeile", "hubWlanNetz"].map(id => document.getElementById(id).value);
      await hubTexteSichern();
      return { letzte, a, b, nachZurueck, c: JSON.parse(JSON.stringify(HUBTEXTE)) };
    });
    pruef("Tippen schickt die Texte an die Vorschau und schaltet sie auf die Speisekarte", (r.letzte.teil.hub_texte || {}).karte_titel === "Neuer Titel" && r.letzte.ziel === "speisekarte", r.letzte);
    pruef("„Übernehmen“ legt alle vier in hub_texte UND behält Slogan, WLAN und eigene Texte", r.a.karte_titel === "Neuer Titel" && r.a.karte_eyebrow === "Frisch" && r.a.karte_text === "Ein Satz." && r.a.karte_kopfzeile === "Seit 2019" && r.a.claim === "Alt-Slogan" && r.a.wlan_passwort === "alt123" && !!r.a.eigen && r.a.eigen.Hallo.de === "Servus", r.a);
    pruef("ein geleertes Feld entfernt seinen Schlüssel (leer = Vorgabe des Hauses), die anderen bleiben", !("karte_text" in r.b) && r.b.karte_titel === "Neuer Titel", r.b);
    pruef("„Auf Vorgabe zurück“ leert die vier Felder, lässt das WLAN — und das nächste „Übernehmen“ schreibt keinen karte_*-Schlüssel mehr", r.nachZurueck.slice(0, 4).every(x => x === "") && r.nachZurueck[4] === "Gast-Alt" && !Object.keys(r.c).some(k => /^karte_/.test(k)) && r.c.wlan_passwort === "alt123", [r.nachZurueck, r.c]);
    pruef("keine Ausnahme im Board", fehler.length === 0, fehler);

    /* „Beliebt“ am Gericht: der Schalter steht nur, wenn die Spalte da ist (migration-karte-kopf.sql) — sonst scheiterte „Sichern“ ganz. */
    await p.evaluate(() => { zeichneAlles(); });
    const ohne = await p.evaluate(async () => { const g = gerichte[0]; delete g.beliebt; gerichte.forEach(x => delete x.beliebt); blattOeffnen(g);
      const versteckt = document.getElementById("fBeliebtBlock").hidden; document.getElementById("speichern").click(); await new Promise(r => setTimeout(r, 400));
      return { versteckt, schluessel: Object.prototype.hasOwnProperty.call(g, "beliebt") }; });
    pruef("ohne Spalte: Schalter versteckt, Speichern schreibt kein „beliebt“ (die Spalte gibt es nicht)", ohne.versteckt === true && ohne.schluessel === false, ohne);
    const mit = await p.evaluate(async () => { gerichte.forEach(x => { x.beliebt = false; }); const g = gerichte[0]; blattOeffnen(g);
      const sichtbar = !document.getElementById("fBeliebtBlock").hidden, vorher = document.getElementById("fBeliebt").getAttribute("aria-pressed");
      document.getElementById("fBeliebt").click(); const danach = document.getElementById("fBeliebt").getAttribute("aria-pressed");
      document.getElementById("speichern").click(); await new Promise(r => setTimeout(r, 400));
      return { sichtbar, vorher, danach, gespeichert: g.beliebt }; });
    pruef("mit Spalte: Schalter sichtbar, Tipp schaltet ein, Speichern schreibt beliebt = true", mit.sichtbar && mit.vorher === "false" && mit.danach === "true" && mit.gespeichert === true, mit);
    const nein = await p.evaluate(async () => { const g = gerichte[1]; g.beliebt = true; blattOeffnen(g);
      const an = document.getElementById("fBeliebt").getAttribute("aria-pressed"); document.getElementById("fBeliebt").click(); document.getElementById("speichern").click(); await new Promise(r => setTimeout(r, 400));
      return { an, danach: g.beliebt }; });
    pruef("ein beliebtes Gericht öffnet mit eingeschaltetem Schalter; ausschalten + Speichern nimmt es heraus", nein.an === "true" && nein.danach === false, nein);
    pruef("keine Ausnahme beim Speichern", fehler.length === 0, fehler);
    await ctx.close();
  }

  /* ── 6 · Ein Haus ohne Schalter bleibt, wie es war ── */
  console.log("\n══ 6 · Haus ohne Startgrafik ══");
  {
    const h = await oeffneHub(b, { haus: "nordstern", breite: 390, hoehe: 900 });
    const k = await h.p.evaluate(() => ({ sg: document.body.dataset.sg || "", st: document.body.dataset.startgrafik || "", m: document.querySelectorAll(".sg-m, .sg-s, .botschaft").length, bz: typeof MARKENBLATT !== "undefined" && !!MARKENBLATT.startgrafik }));
    pruef("Nordstern: keine Startgrafik im Bild, kein Attribut, kein Eintrag im Markenblatt", k.sg === "" && k.st === "" && k.m === 0 && !k.bz, k);
    await h.ctx.close();
  }

  await b.close();
  console.log("\n" + ok + " ok, " + bad + " rot");
  process.exit(bad ? 1 : 0);
})();
