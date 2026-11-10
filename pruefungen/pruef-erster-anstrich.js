#!/usr/bin/env node
/* ═══════════════════════════════════════════════════════════════════
   pruef-erster-anstrich.js · Der erste gemalte Bildaufbau ist schon der
   richtige (07.11.)

   Anlass, gemeldet vom Nutzer mit iPhone-Foto:
   · Hub: Vor der Willkommensanimation stand kurz der leere Hub da
     (dunkler Kopf, Knopfzeile, darunter Grau). Zwei Ursachen, beide
     gemessen: Der Schirm trug „hidden“ bis zum Ende des Hauptskripts
     (1,5 s Hub bei CPU 6-fach), und die gemerkte Licht-Wahl des Gastes
     kam erst dort an — body blendete 0,9 s von Creme über
     rgb(124,122,120) nach Schwarz.
   · Board: Mit „Ganz schwarz“ stand kurz das dunkelgrüne Board da
     (lichtAnwenden hinter 2 500 Zeilen Markup, 1,1 s).
   · Küche: dieselbe Fehlerart, dort sogar bis nach der Anmeldung.

   Gemessen wird bei CPU 6-fach in JEDEM Bild: ein Protokoll je
   requestAnimationFrame (berechnete Farben, Zustand des Schirms) und
   für den Willkommensschirm zusätzlich das GEMALTE Bild (CDP-Screencast,
   in einer Hilfsseite dekodiert).

   1 · Hub, erster Besuch, fünf Häuser: Der Schirm steht ab dem ersten
       Bild, an den Rändern ist jedes Bild Hausfarbe (kein Kopfband,
       keine Knopfzeile), die Bühne füllt sich danach.
   2 · Hub, zweiter Besuch, jede Licht-Wahl × zwei Häuser: <html> und
       body tragen in jedem Bild schon die Endfarbe.
   3 · Seit 10.11. (Ladeschirm): Ein tiefer Link bekommt den Schirm auch,
       der zweite Besuch nur einen Schleier; Vorschau und Demo ohne Gruß
       keinen (Voraussetzung: der Hub steht da).
   4 · Rückweg: Hauptskript wirft → der Schirm geht nach der Frist
       (LADE_MAX) von selbst.
   5 · Board und Küche: jede Wahl × Gerät hell/dunkel — jedes Bild hat
       schon die Endfarbe und das Ende-color-scheme.

   Gegenbeweise: HUB_DIST (Ordner mit <slug>/index.html), ADMIN_DATEI,
   KUECHE_DATEI zeigen auf Kopien.
   Ehrliche Grenze: kopfloses Chromium, kein iPhone.
   ═══════════════════════════════════════════════════════════════════ */
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

const OBEN = path.join(__dirname, "..");
const DIST = process.env.HUB_DIST || path.join(OBEN, "dist");
const ADMIN = process.env.ADMIN_DATEI || path.join(OBEN, "seiten", "admin.html");
const KUECHE = process.env.KUECHE_DATEI || path.join(OBEN, "seiten", "kueche.html");
const LIB = path.join(OBEN, "auslieferung", "lib");
const HAEUSER = fs.readdirSync(DIST).filter(d => fs.existsSync(path.join(DIST, d, "index.html"))).sort();

let n = 0, f = 0;
const pruef = (g, t, z) => { n++; if(!g) f++; console.log((g ? "  ok   " : "  FEHL ") + t + (z !== undefined && z !== "" ? "  → " + (typeof z === "string" ? z : JSON.stringify(z)).slice(0, 260) : "")); };

/* Eine Seite unter Last öffnen und je Bild mitschreiben. */
async function laden(br, url, opt){
  const ctx = await br.newContext({ viewport: { width: 390, height: 844 }, colorScheme: opt.geraet || "light" });
  const p = await ctx.newPage();
  const fehler = [];
  p.on("pageerror", e => fehler.push(String(e).slice(0, 160)));
  await p.route("**/*", r => {
    const u = r.request().url();
    const lib = /\/lib\/([a-z0-9.\-]+\.js)$/.exec(u);
    if(lib && fs.existsSync(path.join(LIB, lib[1]))) return r.fulfill({ status: 200, contentType: "application/javascript", body: fs.readFileSync(path.join(LIB, lib[1])) });
    if(/halt\.probe/.test(u)) return;   /* nie beantwortet: hält „load“ auf */
    if(/supabase\.co/.test(u)){
      if(opt.halten) return;   /* nie beantwortet: der Ladeschirm steht bis zur Frist (10.11.) */
      return r.fulfill({ status: 200, contentType: "application/json", body: "[]" });
    }
    if(u.startsWith("file://")) return r.continue();
    return r.abort();
  });
  await p.addInitScript(o => {
    try{
      if(o.sitzung) for(const [k, v] of Object.entries(o.sitzung)) sessionStorage.setItem(k, v);
      if(o.speicher) for(const [k, v] of Object.entries(o.speicher)) localStorage.setItem(k, v);
      if(o.fenster) Object.assign(window, o.fenster);
    }catch(e){}
    window.__log = [];
    const bg = el => el ? getComputedStyle(el).backgroundColor : "";
    (function f(){
      try{
        const b = document.body, w = document.getElementById("willkommen");
        if(b) window.__log.push({
          html: bg(document.documentElement), body: bg(b),
          schema: document.documentElement.style.colorScheme || "",
          wk: w ? (getComputedStyle(w).display !== "none" ? "da" : "weg") : "fehlt",
          schleier: !!(w && w.classList.contains("schleier")),
          kopf: !!document.querySelector("header"),
          buehne: !!(w && getComputedStyle(w.querySelector(".lade-buehne") || w).display !== "none" && w.querySelector("[data-lade-name]") && w.querySelector("[data-lade-name]").textContent)
        });
      }catch(e){}
      requestAnimationFrame(f);
    })();
  }, { sitzung: opt.sitzung, speicher: opt.speicher, fenster: opt.fenster });
  const cdp = await ctx.newCDPSession(p);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 6 });
  const bilder = [];
  if(opt.bilder){
    cdp.on("Page.screencastFrame", async fr => { bilder.push(fr.data); try{ await cdp.send("Page.screencastFrameAck", { sessionId: fr.sessionId }); }catch(e){} });
    await cdp.send("Page.startScreencast", { format: "png", everyNthFrame: 1 });
  }
  await p.goto(url + (opt.hash || ""), { waitUntil: "commit" });
  await p.waitForTimeout(opt.warten || 3500);
  if(opt.bilder) await cdp.send("Page.stopScreencast");
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
  const log = await p.evaluate(() => window.__log);
  return { ctx, p, log, bilder, fehler };
}

/* Bildpunkte aus den Screencast-Bildern (PNG) lesen — in einer Hilfsseite. */
async function punkte(br, bilder, orte){
  const h = await br.newPage();
  const aus = [];
  for(const d of bilder){
    aus.push(await h.evaluate(async ([d, orte]) => {
      const im = await createImageBitmap(await (await fetch("data:image/png;base64," + d)).blob());
      const c = new OffscreenCanvas(im.width, im.height), x = c.getContext("2d"); x.drawImage(im, 0, 0);
      return orte.map(([fx, fy]) => Array.from(x.getImageData(Math.round(im.width * fx), Math.round(im.height * fy), 1, 1).data.slice(0, 3)));
    }, [d, orte]));
  }
  await h.close();
  return aus;
}
const rgb = s => (String(s).match(/[\d.]+/g) || []).slice(0, 3).map(Number);
const nah = (a, b) => a.length === 3 && b.length === 3 && a.every((v, i) => Math.abs(v - b[i]) <= 3);

(async () => {
  const br = await chromium.launch();
  pruef(HAEUSER.length >= 2, "Voraussetzung: erzeugte Hubs gefunden", HAEUSER.join(", "));

  /* ── 1 · Hub, erster Besuch ─────────────────────────────────────── */
  console.log("\n1 · Hub, erster Besuch: Ladeschirm ab dem ersten Bild");
  for(const haus of HAEUSER){
    const url = "file://" + path.join(DIST, haus, "index.html");
    /* Seit 10.11. geht der Ladeschirm von selbst, sobald alles geladen ist — damit die 3,5 s Beobachtung den Schirm
       messen und nicht den Hub danach, antwortet die Datenbank hier nicht (halten). */
    const r = await laden(br, url, { bilder: true, halten: true, warten: 2000 });   /* 2 s liegen sicher in der Mindestdauer (1,8 s Schreiben + Ausblenden, CPU 6-fach länger) — auch im Vorführhaus ohne Datenbank */
    const mitKoerper = r.log.filter(z => z.kopf || z.wk !== "fehlt");
    const ohneSchirm = mitKoerper.filter(z => z.kopf && z.wk !== "da");
    pruef(mitKoerper.length > 3 && ohneSchirm.length === 0, haus + ": in jedem Bild mit Hub steht der Schirm davor",
      mitKoerper.length + " Bilder, ohne Schirm " + ohneSchirm.length);
    const gefuellt = r.log.some(z => z.buehne);
    pruef(gefuellt, haus + ": Voraussetzung — der Name steht im Schirm");
    /* Am gemalten Bild: die Ränder (Kopfband oben, Knopfzeile oben rechts,
       Leiste unten) sind in jedem Bild Hausfarbe. */
    const grund = rgb(await r.p.evaluate(() => { const w = document.getElementById("willkommen"); return w ? getComputedStyle(w).backgroundColor : ""; }));
    const orte = [[0.06, 0.02], [0.5, 0.02], [0.86, 0.11], [0.06, 0.6], [0.5, 0.985]];
    const px = await punkte(br, r.bilder, orte);
    const weiss = b => b.every(q => q[0] === 255 && q[1] === 255 && q[2] === 255);
    let i = 0; while(i < px.length && weiss(px[i]) && !nah([255, 255, 255], grund)) i++;
    const danach = px.slice(i);
    const falsch = danach.filter(b => !b.every(q => nah(q, grund)));
    pruef(danach.length >= 3 && falsch.length === 0, haus + ": gemalt — jedes Bild an den Rändern in Hausfarbe " + grund.join(","),
      danach.length + " Bilder, abweichend " + falsch.length + (falsch[0] ? " z. B. " + JSON.stringify(falsch[0]) : ""));
    /* Der Ladeschirm geht von selbst, wenn alles geladen ist (kein Tipp nötig). */
    let weg = false;
    for(let k = 0; k < 80 && !weg; k++){ await r.p.waitForTimeout(150); weg = await r.p.evaluate(() => !document.getElementById("willkommen")); }
    pruef(weg, haus + ": der Schirm geht von selbst und ist danach entfernt");
    pruef(r.fehler.length === 0, haus + ": keine Seitenfehler", r.fehler.join(" | "));
    await r.ctx.close();
  }

  /* ── 2 · Hub, zweiter Besuch: Licht-Wahl ab dem ersten Bild ──────── */
  console.log("\n2 · Hub, zweiter Besuch: Licht-Wahl ab dem ersten Bild");
  const zwei = ["chocolamour", "blend"].filter(h => HAEUSER.includes(h));
  pruef(zwei.length === 2, "Voraussetzung: Choco und Blend erzeugt", zwei.join(","));
  for(const haus of zwei) for(const wahl of ["auto", "hell", "weiss", "dunkel", "schwarz"]){
    const speicher = wahl === "auto" ? {} : { ["omoteno-licht-" + haus]: wahl };
    const r = await laden(br, "file://" + path.join(DIST, haus, "index.html"), { sitzung: { "omoteno-willkommen": "1" }, speicher });
    const ende = r.log[r.log.length - 1] || {};
    const abw = r.log.filter(z => z.html !== ende.html || z.body !== ende.body);
    const schema = r.log.filter(z => z.schema !== ende.schema);
    pruef(r.log.length > 3 && abw.length === 0 && schema.length === 0,
      haus + " · " + wahl + ": jedes Bild schon " + ende.body + " (" + ende.schema + ")",
      r.log.length + " Bilder, Farbe abweichend " + abw.length + (abw[0] ? " erst " + abw[0].body : "") + ", Schema abweichend " + schema.length);
    if(wahl === "schwarz") pruef(nah(rgb(ende.body), [0, 0, 0]), haus + " · schwarz: Voraussetzung — die Wahl kam an", ende.body);
    if(wahl === "weiss") pruef(nah(rgb(ende.body), [255, 255, 255]), haus + " · weiß: Voraussetzung — die Wahl kam an", ende.body);
    await r.ctx.close();
  }

  /* ── 3 · Kein früher Schirm, wo keiner hingehört ─────────────────── */
  console.log("\n3 · Kein früher Schirm, wo keiner hingehört");
  const choco = "file://" + path.join(DIST, "chocolamour", "index.html");
  {
    const r = await laden(br, choco, { hash: "#/speisekarte" });
    const ende = r.log.findIndex(z => z.wk === "fehlt" && z.kopf);
    const vorZu = r.log.slice(0, ende < 0 ? r.log.length : ende);
    pruef(vorZu.some(z => z.wk === "da"), "tiefer Link #/speisekarte: der Ladeschirm kommt auch hier (10.11.)", vorZu.length + " Bilder");
    pruef(vorZu.filter(z => z.kopf && z.wk !== "da").length === 0, "tiefer Link: bis er geht, liegt er in jedem Bild mit Hub davor");
    await r.ctx.close();
  }
  {
    const r = await laden(br, choco, { sitzung: { "omoteno-willkommen": "1" } });
    const da = r.log.filter(z => z.wk === "da");
    pruef(r.log.some(z => z.kopf), "zweiter Besuch: Voraussetzung — der Hub steht da");
    pruef(da.every(z => z.schleier), "zweiter Besuch: höchstens ein Schleier, nie der schreibende Schirm", da.length + " Bilder mit Schleier");
    await r.ctx.close();
  }
  const faelle = [
    ["Vorschau im Board", { fenster: { OMOTENO_VORSCHAU: true } }],
    ["Demo ohne Gruß", { fenster: { OMOTENO_DEMO: true, OMOTENO_DEMO_OHNE_GRUSS: true } }]
  ];
  for(const [name, opt] of faelle){
    const r = await laden(br, choco, opt);
    const da = r.log.filter(z => z.wk === "da");
    pruef(r.log.some(z => z.kopf), name + ": Voraussetzung — der Hub steht da");
    pruef(da.length === 0, name + ": in keinem Bild ein Ladeschirm", da.length + " Bilder mit Schirm");
    await r.ctx.close();
  }

  /* ── 4 · Rückweg, wenn das Hauptskript nie übernimmt ──────────────── */
  console.log("\n4 · Rückweg: Hauptskript wirft");
  {
    const quelle = fs.readFileSync(path.join(DIST, "chocolamour", "index.html"), "utf8");
    const i = quelle.indexOf("function ladeschirm(ersteKarte){");
    const start = quelle.lastIndexOf("<script>", i);
    pruef(i > 0 && start > 0, "Voraussetzung: Hauptskript gefunden");
    const kaputt = quelle.slice(0, start + 8) + "\nthrow new Error('Probe: Hauptskript fällt aus');\n" + quelle.slice(start + 8);
    /* Für die Tipp-Probe hält ein nie beantwortetes Bild „load“ auf — sonst
       wäre der Schirm schon durch „load“ weg und der Tipp prüfte nichts. */
    const ende = kaputt.lastIndexOf("</body>");
    const mitHalt = kaputt.slice(0, ende) + '<img src="https://halt.probe/x.png" alt="">' + kaputt.slice(ende);
    const orte = { tipp: path.join(require("os").tmpdir(), "erster-anstrich-t-" + process.pid + ".html"),
                   load: path.join(require("os").tmpdir(), "erster-anstrich-l-" + process.pid + ".html") };
    fs.writeFileSync(orte.tipp, mitHalt); fs.writeFileSync(orte.load, kaputt);
    /* Seit 10.11.: kein Tipp mehr nötig — der Antrieb im Gerüst schließt nach LADE_MAX von selbst, auch wenn das
       Hauptskript nie meldet und „load“ nie kommt (ein nie beantwortetes Bild hält es auf). */
    for(const art of ["tipp", "load"]){
      const ort = orte[art];
      const r = await laden(br, "file://" + ort, { warten: 1500 });
      pruef(r.log.some(z => z.wk === "da"), "Hauptskript tot (" + art + "): der Schirm steht (Voraussetzung)");
      pruef(r.fehler.some(e => /Probe: Hauptskript/.test(e)), "Voraussetzung (" + art + "): die Sabotage kam an", r.fehler.join(" | "));
      await r.p.waitForTimeout(8000);
      pruef(await r.p.evaluate(() => !document.getElementById("willkommen")), "Hauptskript tot (" + art + "): nach der Frist ist der Schirm von selbst weg");
      await r.ctx.close();
    }
    fs.unlinkSync(orte.tipp); fs.unlinkSync(orte.load);
  }

  /* ── 5 · Board und Küche ─────────────────────────────────────────── */
  console.log("\n5 · Board und Küche: Licht ab dem ersten Bild");
  const seiten = [
    ["Board", ADMIN, "omoteno-einstellungen", w => ({ licht: w }), ["auto", "hell", "dunkel", "weiss", "schwarz"]],
    ["Küche", KUECHE, "omoteno-kueche-einstellungen", w => w === "alt-hell" ? { hell: true } : { ansicht: w }, ["dunkel", "hell", "weiss", "schwarz", "alt-hell"]]
  ];
  for(const [name, datei, schl, wert, wahlen] of seiten) for(const wahl of wahlen) for(const geraet of ["light", "dark"]){
    if(name === "Küche" && geraet === "dark" && wahl !== "hell") continue;   /* die Küche folgt dem Gerät nicht */
    if(name === "Board" && geraet === "dark" && wahl !== "auto" && wahl !== "weiss") continue;
    const r = await laden(br, "file://" + datei, { geraet, speicher: { [schl]: JSON.stringify(wert(wahl)) }, warten: 2500 });
    const ende = r.log[r.log.length - 1] || {};
    const abw = r.log.filter(z => z.body !== ende.body || z.schema !== ende.schema);
    pruef(r.log.length > 3 && abw.length === 0, name + " · " + wahl + " · Gerät " + geraet + ": jedes Bild schon " + ende.body + " (" + ende.schema + ")",
      r.log.length + " Bilder, abweichend " + abw.length + (abw[0] ? " erst " + abw[0].body + " " + abw[0].schema : ""));
    if(wahl === "schwarz") pruef(nah(rgb(ende.body), [0, 0, 0]), name + " · schwarz: Voraussetzung — die Wahl kam an", ende.body);
    if(wahl === "weiss") pruef(nah(rgb(ende.body), [255, 255, 255]), name + " · weiß: Voraussetzung — die Wahl kam an", ende.body);
    await r.ctx.close();
  }

  await br.close();
  console.log("\n" + (f ? f + " von " + n + " Proben FEHLGESCHLAGEN." : "Alle " + n + " Proben bestanden."));
  process.exit(f ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
