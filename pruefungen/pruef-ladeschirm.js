#!/usr/bin/env node
/* ═══════════════════════════════════════════════════════════════════
   pruef-ladeschirm.js · Ladeschirm mit geschriebenem Namen, alles
   vorgeladen, Live-Änderungen ohne Neuladen (10.11.)

   Anlass, Wunsch des Nutzers (10.11.): „Die Bilder werden immer extra
   geladen. Wenn man drunter scrollt, ist es erst weiß. […] Einfach einen
   Ladebildschirm, wo ‚Choco L'AMouR‘ in geschwungenen, langsamen Linien
   geschrieben wird, wie ein Ladebalken, der sich auflädt — und dabei soll
   die ganze Seite vorgeladen werden. Danach sofort Zugriff auf alles.
   Änderungen am Hub sollen jede Minute von selbst kommen, ohne dass die
   Seite weiß wird oder neu lädt — die Änderung soll einfach aufpoppen.“

   Bilder werden über CDP (Fetch) gestellt, NICHT über page.route: Ein
   page.route schaltet den Zwischenspeicher des Browsers ab, und dann holt
   jedes <img> sein Bild neu — die Probe „danach kommt nichts mehr“ wäre
   blind (gemessen beim Bau: mit page.route 400 ms je Bild erneut).

   1 · Erster Besuch, fünf Häuser (390 px) und Choco bei 320/430 px:
       Schirm im ersten Bild, Name in der Schreibschrift auf EINER Zeile,
       ganz im Bild, aria-label = Name, Begrüßung darunter, Kontrast
       Name ≥ 4,5:1 und Zierstrich ≥ 3:1 — Tag und Abend.
   2 · Fortschritt: Bilder 900 ms gebremst. Der Schirm geht erst zu, wenn
       JEDES Bild der Stufe 1 beantwortet ist; der Name wächst stetig; nie
       vor 1,6 s; danach stehen alle Bilder auf Start und Karte fertig da
       (BILD_BEREIT, complete, Deckkraft 1) und werden nicht neu geholt;
       die großen Fotos (Stufe 2) erst nach dem Schließen.
   3 · Ziele und Sonderfälle: tiefer Link, Neuladen im Besuch (Schleier),
       Vorschau, Vorführhaus ohne Gruß, reduzierte Bewegung.
   4 · Auswege: ein Bild antwortet nie, die Datenbank schweigt, die Karte
       antwortet 500.
   5 · Live: Takt 60 s, Änderung an Preis/neu/weg — Rolllage, Deckkraft,
       dieselben Knoten, Aufpoppen, Bild vor dem Element, gleiche Daten =
       keine Änderung, offenes Detailblatt wartet, Film bleibt.
   6 · Board: keine Willkommen-Animation mehr (Gruppe, Kachel, Anleitung).

   HUB_DIST / ADMIN_DATEI für Gegenbeweise auf Kopien.
   Ehrliche Grenze: kopfloses Chromium, kein iPhone; wie „geschwungen“ es
   wirkt, zeigt ein Foto, keine Zahl.
   ═══════════════════════════════════════════════════════════════════ */
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

const OBEN = path.join(__dirname, "..");
const DIST = process.env.HUB_DIST || path.join(OBEN, "dist");
const ADMIN = process.env.ADMIN_DATEI || path.join(OBEN, "seiten", "admin.html");
const SCHRIFTEN = path.join(OBEN, "auslieferung", "schriften");
const HAEUSER = fs.readdirSync(DIST).filter(d => fs.existsSync(path.join(DIST, d, "index.html"))).sort();
const PROJEKT = "https://quxwweuvdqtjsdwgjdrh.supabase.co";
const EIMER = PROJEKT + "/storage/v1/object/public/gerichte/";
const BETRIEB = "11111111-2222-3333-4444-555555555555";
const BILD = fs.readFileSync(path.join(__dirname, "werkzeug", "testbilder", "gericht.jpg"));

let n = 0, f = 0;
const pruef = (g, t, z) => { n++; if(!g) f++; console.log((g ? "  ok   " : "  FEHL ") + t + (z !== undefined && z !== "" ? "  → " + (typeof z === "string" ? z : JSON.stringify(z)).slice(0, 260) : "")); };
const warte = ms => new Promise(o => setTimeout(o, ms));

/* 14 Gerichte mit Foto in zwei Kategorien — genug Bilder, dass das Vorladen mehrere Runden braucht. */
function zeilenStandard(){
  const z = [];
  for(let i = 0; i < 14; i++) z.push({ id: "g" + i, name: "Gericht " + i, kategorie: i < 7 ? "Süßes" : "Herzhaft", karte: "speisekarte",
    karten: ["speisekarte"], preis: 5 + i, beschreibung: "Frisch gemacht.", allergene: "", verfuegbar: true, veg: false, vegan: false,
    reihenfolge: i, kat_sort: i < 7 ? 1 : 2, kat_emoji: null, bild: EIMER + BETRIEB + "/foto-" + i + "-q1080.jpg", bild_frei: null });
  return z;
}

/* opt: haus, breite, hash, schon (Neuladen im Besuch), reduziert, bildVerzug (ms), bildHaengt (Teil der Adresse, nie beantwortet),
        dbStill (Datenbank antwortet nie), gerichteFehler, zeilen (Funktion → Liste), vorschau, fenster (Objekt für window), uhr */
async function oeffne(br, opt){
  opt = opt || {};
  const ctx = await br.newContext({ viewport: { width: opt.breite || 390, height: 844 }, reducedMotion: opt.reduziert ? "reduce" : "no-preference" });
  const p = await ctx.newPage();
  const fehler = [], bilder = [], zeichen = [];
  const stand = { zeilen: opt.zeilen ? opt.zeilen() : zeilenStandard(), gerichteAbrufe: 0 };
  p.on("pageerror", e => fehler.push(String(e).slice(0, 200)));
  if(opt.uhr) await p.clock.setFixedTime(new Date(opt.uhr));
  await p.addInitScript(o => {
    try{ if(o.schon) sessionStorage.setItem("omoteno-willkommen", "1"); }catch(e){}
    if(o.vorschau) window.OMOTENO_VORSCHAU = true;
    if(o.fenster) Object.assign(window, o.fenster);
    /* Erstes Bild: steht der Schirm schon? Und je Bild der Fortschritt. */
    window.__bilder = [];
    window.__zu = null;
    addEventListener("ladeschirm-zu", () => { window.__zu = performance.now(); });
    (function f(){
      const s = document.getElementById("willkommen");
      if(document.body) window.__bilder.push({ t: performance.now(), da: !!(s && !s.hidden && getComputedStyle(s).display !== "none"),
        hub: !!document.getElementById("inhalt"),
        p: s && s.style.getPropertyValue("--lade-p") !== "" ? parseFloat(s.style.getPropertyValue("--lade-p")) : null,
        haupt: typeof window.ladeschirm === "function" });
      if(window.__bilder.length < 900) requestAnimationFrame(f);
    })();
  }, { schon: !!opt.schon, vorschau: !!opt.vorschau, fenster: opt.fenster || null });
  const cdp = await ctx.newCDPSession(p);
  await cdp.send("Fetch.enable", { patterns: [{ urlPattern: "*" }] });
  const kopf = (typ, mehr) => [{ name: "Content-Type", value: typ }, { name: "Access-Control-Allow-Origin", value: "*" },
    { name: "Access-Control-Allow-Headers", value: "*" }, { name: "Access-Control-Allow-Methods", value: "GET,POST,OPTIONS" }].concat(mehr || []);
  const antwort = (id, typ, body, mehr, code) => cdp.send("Fetch.fulfillRequest", { requestId: id, responseCode: code || 200,
    responseHeaders: kopf(typ, mehr), body: Buffer.from(body).toString("base64") }).catch(() => {});
  cdp.on("Fetch.requestPaused", async e => {
    const u = e.request.url, id = e.requestId;
    if(u.startsWith("file://") || u.startsWith("data:")) return cdp.send("Fetch.continueRequest", { requestId: id }).catch(() => {});
    if(e.request.method === "OPTIONS") return antwort(id, "text/plain", "");
    const schrift = /omoteno\.de\/schriften\/([a-z0-9.-]+\.woff2)$/.exec(u);
    if(schrift && fs.existsSync(path.join(SCHRIFTEN, schrift[1]))) return antwort(id, "font/woff2", fs.readFileSync(path.join(SCHRIFTEN, schrift[1])), [{ name: "Cache-Control", value: "max-age=3600" }]);
    /* Bewegte Zeichen und ihr Abspieler (10.11.): echte Dateien, jede Anfrage mit Zeit festgehalten. */
    const emo = /omoteno\.de\/emoji\/([A-Za-z0-9._-]+)$/.exec(u);
    if(emo){
      zeichen.push({ u, datei: emo[1], start: Date.now() });
      const d = path.join(OBEN, "auslieferung", "emoji", emo[1]);
      if(fs.existsSync(d)) return antwort(id, /\.js$/.test(emo[1]) ? "text/javascript" : "application/json", fs.readFileSync(d), [{ name: "Cache-Control", value: "public, max-age=3600" }]);
      return antwort(id, "text/plain", "", null, 404);
    }
    if(u.indexOf(EIMER) === 0){
      const eintrag = { u, start: Date.now(), ende: null };
      bilder.push(eintrag);
      if(opt.bildHaengt && u.indexOf(opt.bildHaengt) >= 0) return;   /* nie beantwortet */
      if(opt.bildVerzug) await warte(opt.bildVerzug);
      eintrag.ende = Date.now();
      return antwort(id, "image/jpeg", BILD, [{ name: "Cache-Control", value: "public, max-age=3600" }]);
    }
    if(/\/rest\/v1\//.test(u) && opt.dbStill) return;
    if(/\/rest\/v1\/betriebe\?/.test(u)) return antwort(id, "application/json", JSON.stringify([{ id: "b1", bestell_pause: false, hub_texte: {}, hub_stil: {},
      hub_kacheln: null, hub_bloecke: null, optionen: null, hub_banner: null, hub_avatar: null, karten: null, liefer: null }]));
    if(/\/rest\/v1\/gerichte\?/.test(u)){
      stand.gerichteAbrufe++;
      if(opt.gerichteFehler) return antwort(id, "application/json", '{"message":"boom"}', null, 500);
      /* Sortiert wie die echte Abfrage (order=karte,kat_sort,reihenfolge,id) — sonst landete ein neues Gericht immer hinten. */
      const sortiert = stand.zeilen.slice().sort((a, b) => (a.karte > b.karte) - (a.karte < b.karte) || a.kat_sort - b.kat_sort ||
        a.reihenfolge - b.reihenfolge || (a.id > b.id) - (a.id < b.id));
      return antwort(id, "application/json", JSON.stringify(sortiert));
    }
    return antwort(id, "application/json", "[]");
  });
  const start = Date.now();
  await p.goto("file://" + path.join(DIST, opt.haus || "chocolamour", "index.html") + (opt.hash || ""), { waitUntil: "commit" });
  return { ctx, p, fehler, bilder, zeichen, stand, start };
}
/* Wartet, bis der Schirm weg ist (oder die Frist um). */
async function bisZu(p, frist){
  const ende = Date.now() + (frist || 12000);
  while(Date.now() < ende){
    /* Erst wenn das Dokument steht — vorher fehlt der Schirm, weil er noch nicht gelesen ist („nichts da“ ≠ „zu“, §8.1g). */
    const weg = await p.evaluate(() => document.readyState !== "loading" && (!document.getElementById("willkommen") || document.getElementById("willkommen").hidden)).catch(() => false);
    if(weg) return true;
    await warte(60);
  }
  return false;
}
const lum = rgb => { const k = c => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }; return .2126 * k(rgb[0]) + .7152 * k(rgb[1]) + .0722 * k(rgb[2]); };
const kontrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
const rgb = s => { const m = String(s).match(/[\d.]+/g); if(!m) return null; if(/color\(srgb/.test(s)) return m.slice(0, 3).map(v => Math.round(+v * 255)); return m.slice(0, 3).map(Number); };

(async () => {
  const br = await chromium.launch();
  try{
    /* ── 1 · Erster Besuch ─────────────────────────────────────────── */
    console.log("\n1 · Erster Besuch: Schirm, Name, Begrüßung, Kontrast");
    pruef(HAEUSER.length >= 5, "Voraussetzung: fünf erzeugte Häuser", HAEUSER.join(", "));
    const faelle = HAEUSER.map(h => ({ haus: h, breite: 390 })).concat([{ haus: "chocolamour", breite: 320 }, { haus: "chocolamour", breite: 430 },
      { haus: "chocolamour", breite: 390, uhr: "2026-10-10T21:30:00", abend: true }, { haus: "blend", breite: 390, uhr: "2026-10-10T21:30:00", abend: true }]);
    for(const fa of faelle){
      const nm = fa.haus + " " + fa.breite + (fa.abend ? " abends" : "");
      const { ctx, p, fehler } = await oeffne(br, fa);
      await p.waitForTimeout(700);
      const z = await p.evaluate(() => {
        const s = document.getElementById("willkommen");
        if(!s) return null;
        const namen = [...s.querySelectorAll("[data-lade-name]")].map(e => e.textContent);
        const nameEl = s.querySelector(".lade-fenster .lade-name"), geist = s.querySelector(".lade-geist .lade-name");
        const r = geist.getBoundingClientRect(), cs = getComputedStyle(nameEl);
        const pfad = s.querySelector(".lade-fenster .lade-schwung path");
        return { aria: s.getAttribute("aria-label"), rolle: s.getAttribute("role"), namen, betrieb: BETRIEB.name,
          familie: cs.fontFamily, schrift: document.fonts.check('400 40px "omo-lade"'), gr: parseFloat(cs.fontSize), hoehe: r.height,
          links: r.left, rechts: r.right, breite: innerWidth, farbe: cs.color, grund: getComputedStyle(s).backgroundColor,
          strich: getComputedStyle(pfad).stroke, gruss: document.getElementById("wkWort").textContent, grussSoll: wkGrussText(),
          grussDa: getComputedStyle(document.getElementById("wkWort")).display !== "none", ueber: document.documentElement.scrollWidth > innerWidth };
      });
      /* Jedes Bild, in dem schon etwas vom Hub gelesen ist, zeigt den Schirm davor (vorher steht nur der Grund in Hausfarbe). */
      const erstes = await p.evaluate(() => { const b = window.__bilder.filter(x => x.hub); return { n: b.length, ohne: b.filter(x => !x.da).length }; });
      pruef(erstes.n > 0 && erstes.ohne === 0, nm + ": in jedem Bild mit Hub steht der Schirm davor", erstes);
      pruef(z && z.rolle === "progressbar" && z.aria === z.betrieb && z.namen.length === 2 && z.namen.every(x => x === z.betrieb),
        nm + ": Name in Bahn und Fenster = BETRIEB.name, aria-label dazu", z && { aria: z.aria, namen: z.namen, b: z.betrieb });
      pruef(z && /^"?omo-lade"?/.test(z.familie) && z.schrift, nm + ": Schreibschrift (Pacifico) geladen und gesetzt", z && z.familie);
      pruef(z && z.hoehe < z.gr * 1.75, nm + ": der Name steht auf EINER Zeile", z && { h: z.hoehe, gr: z.gr });
      pruef(z && z.links >= 0 && z.rechts <= z.breite && !z.ueber && z.gr >= 26, nm + ": Name ganz im Bild, kein Überlauf, ≥ 26 px", z && { l: z.links, r: z.rechts, gr: z.gr });
      pruef(z && z.gruss && z.gruss === z.grussSoll && z.grussDa, nm + ": Begrüßung darunter", z && z.gruss);
      const kn = z && kontrast(rgb(z.farbe), rgb(z.grund)), ks = z && kontrast(rgb(z.strich), rgb(z.grund));
      pruef(kn >= 4.5, nm + ": Name ≥ 4,5:1 auf dem Grund", kn && kn.toFixed(2));
      pruef(ks >= 3, nm + ": Zierstrich ≥ 3:1", ks && ks.toFixed(2));
      pruef(!fehler.length, nm + ": keine Fehler", fehler.join(" | "));
      await ctx.close();
    }

    /* ── 2 · Fortschritt und Vorladen ──────────────────────────────── */
    console.log("\n2 · Fortschritt: erst zu, wenn jedes Bild da ist; danach nichts mehr nachladen");
    {
      const { ctx, p, fehler, bilder, zeichen } = await oeffne(br, { haus: "chocolamour", bildVerzug: 900 });
      await p.exposeFunction("__jetzt", () => Date.now());
      await p.evaluate(() => addEventListener("ladeschirm-zu", () => window.__jetzt().then(t => { window.__zuNode = t; })));
      const zu = await bisZu(p, 15000);
      await p.waitForTimeout(150);
      const zuNode = await p.evaluate(() => window.__zuNode);
      const stufe1 = bilder.filter(b => /-q320\./.test(b.u));
      const vorZu = bilder.filter(b => b.start <= zuNode);
      pruef(zu && zuNode, "Schirm geht zu (Voraussetzung)");
      pruef(stufe1.length >= 10, "Voraussetzung: ≥ 10 Bilder der Stufe 1 angefragt", stufe1.length);
      pruef(stufe1.every(b => b.ende && b.ende <= zuNode), "jedes Bild der Stufe 1 war beantwortet, bevor der Schirm zuging",
        stufe1.filter(b => !b.ende || b.ende > zuNode).map(b => b.u.split("/").pop()));
      pruef(!vorZu.some(b => /-q1080\./.test(b.u)), "große Fotos (Stufe 2) erst nach dem Schließen", vorZu.filter(b => /-q1080/.test(b.u)).map(b => b.u.split("/").pop()));
      const verlauf = await p.evaluate(() => window.__bilder.filter(x => x.p !== null).map(x => x.p));
      const faellt = verlauf.some((x, i) => i && x < verlauf[i - 1] - 1e-6);
      pruef(verlauf.length > 20 && !faellt, "der Name wächst stetig (nie zurück)", { bilder: verlauf.length });
      pruef(verlauf.some(x => x > .2 && x < .8), "Zwischenstände sichtbar (kein Sprung von 0 auf 1)");
      /* Danach: Startseite und Karte stehen fertig da, ohne neue Anfrage. */
      const vorher = bilder.length;
      const start = await p.evaluate(() => [...document.querySelectorAll("#inhalt img")].map(i => ({ u: i.getAttribute("src"), b: BILD_BEREIT.has(i.getAttribute("src")),
        c: i.complete && i.naturalWidth > 0, o: getComputedStyle(i).opacity })));
      await p.evaluate(() => { location.hash = "#/speisekarte"; });
      await p.waitForTimeout(40);
      const karte = await p.evaluate(() => [...document.querySelectorAll("#inhalt img")].map(i => ({ u: i.getAttribute("src"), b: BILD_BEREIT.has(i.getAttribute("src")),
        c: i.complete && i.naturalWidth > 0, o: getComputedStyle(i).opacity })));
      const neuK = bilder.slice(vorher).filter(b => /-q320\./.test(b.u));
      pruef(karte.length >= 14, "Voraussetzung: Karte zeigt die Gerichte mit Foto", karte.length);
      pruef(start.concat(karte).every(x => x.b && x.c && x.o === "1"), "jedes Bild auf Start und Karte: vorgeladen, fertig, Deckkraft 1 — sofort",
        start.concat(karte).filter(x => !(x.b && x.c && x.o === "1")).slice(0, 4));
      pruef(!neuK.length, "kein Bild der Karte wird neu geholt", neuK.map(b => b.u.split("/").pop()));
      /* Bewegte Zeichen der Karte (10.11., gemessen: Datei und Abspieler kamen erst beim Öffnen, +0,5 s): jede Datei, die die
         Karte zeigt, und der Abspieler wurden angefragt, BEVOR der Schirm zuging — und beim Öffnen kommt nichts nach. */
      const codes = await p.evaluate(() => Array.from(new Set([...document.querySelectorAll("#inhalt .bz[data-bz]")].map(e => e.dataset.bz))));
      const vorZuZeichen = zeichen.filter(z => z.start <= zuNode).map(z => z.datei);
      pruef(codes.length >= 2, "Voraussetzung: die Karte zeigt bewegte Zeichen (Kategorie-Chips)", codes.join(","));
      pruef(codes.every(c => vorZuZeichen.includes(c + ".json")), "jede Zeichen-Datei der Karte war geholt, bevor der Schirm zuging",
        codes.filter(c => !vorZuZeichen.includes(c + ".json")));
      pruef(vorZuZeichen.some(d => /^lottie-[\d.]+\.min\.js$/.test(d)), "der Abspieler war geholt, bevor der Schirm zuging", vorZuZeichen.filter(d => /\.js$/.test(d)));
      const nachKarte = zeichen.filter(z => z.start > zuNode);
      pruef(!nachKarte.length, "beim Öffnen der Karte wird kein Zeichen und kein Abspieler nachgeladen", nachKarte.map(z => z.datei));
      await p.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      await p.waitForTimeout(80);
      const unten = await p.evaluate(() => [...document.querySelectorAll("#inhalt img")].filter(i => { const r = i.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; })
        .map(i => ({ c: i.complete && i.naturalWidth > 0, o: getComputedStyle(i).opacity })));
      pruef(unten.length && unten.every(x => x.c && x.o === "1"), "ganz unten in der Karte: jedes Bild im Bild steht schon da", unten.length);
      await p.waitForTimeout(2500);
      pruef(bilder.some(b => /-q1080\./.test(b.u) && b.start > zuNode), "Stufe 2 lädt danach still die großen Fotos");
      pruef(!fehler.length, "keine Fehler", fehler.join(" | "));
      await ctx.close();
    }
    {
      const { ctx, p } = await oeffne(br, { haus: "chocolamour" });
      await bisZu(p, 12000);
      const z = await p.evaluate(() => ({ zu: window.__zu, erst: window.__bilder[0] && window.__bilder[0].t }));
      /* Schreibkurve 1,8 s + Ausblenden 0,46 s; ohne Mindestdauer ging er beim Gegenbeweis nach 1,4 s zu (Laden + Ausblenden). */
      pruef(z.zu - z.erst >= 1900, "schnelles Netz: der Name schreibt trotzdem ruhig (≥ 1,8 s Schreiben + Ausblenden)", Math.round(z.zu - z.erst) + " ms");
      const uebergang = await p.evaluate(() => { const s = document.createElement("div"); s.className = "willkommen"; document.body.appendChild(s);
        const t = getComputedStyle(s).transitionProperty; s.remove();
        const b = document.createElement("div"); b.className = "lade-buehne"; document.body.appendChild(b); const t2 = getComputedStyle(b).transitionProperty; b.remove();
        return [t, t2]; });
      pruef(uebergang.every(t => t.split(",").every(x => /^\s*(opacity|transform)\s*$/.test(x))), "Schirm und Bühne bewegen nur opacity/transform", uebergang);
      await ctx.close();
    }

    /* ── 3 · Ziele und Sonderfälle ─────────────────────────────────── */
    console.log("\n3 · Tiefer Link, Neuladen im Besuch, Vorschau, Vorführhaus, reduzierte Bewegung");
    {
      const { ctx, p } = await oeffne(br, { haus: "chocolamour", hash: "#/speisekarte" });
      const erstes = await p.evaluate(() => new Promise(o => requestAnimationFrame(() => { const b = window.__bilder.filter(x => x.hub); o(b.length > 0 && b.every(x => x.da)); })));
      pruef(erstes === true, "tiefer Link (#/speisekarte): auch hier steht der Schirm vor dem Hub");
      await bisZu(p);
      const seite = await p.evaluate(() => ({ s: seiteJetzt, n: document.querySelectorAll("#inhalt .gericht").length }));
      pruef(seite.s === "speisekarte" && seite.n >= 14, "danach steht der Gast auf seinem Ziel", seite);
      await ctx.close();
    }
    {
      const { ctx, p } = await oeffne(br, { haus: "chocolamour", schon: true, bildVerzug: 900 });
      await p.waitForTimeout(120);
      const z = await p.evaluate(() => { const s = document.getElementById("willkommen"); return s && { schleier: s.classList.contains("schleier"), pe: getComputedStyle(s).pointerEvents }; });
      pruef(z && z.schleier && z.pe === "none", "Neuladen im Besuch: nur ein Schleier, der keinen Tipp fängt", z);
      const zu = await bisZu(p, 3000);
      const t = await p.evaluate(() => window.__zu - window.__bilder[0].t);
      pruef(zu && t < 1600, "der Schleier wartet nicht auf Bilder und schreibt nicht (≤ 1,5 s)", Math.round(t) + " ms");
      await ctx.close();
    }
    {
      const { ctx, p } = await oeffne(br, { haus: "chocolamour", vorschau: true });
      await p.waitForTimeout(1500);
      const z = await p.evaluate(() => { const s = document.getElementById("willkommen"); return { da: !!s, sichtbar: !!(s && !s.hidden), sitzung: sessionStorage.getItem("omoteno-willkommen") }; });
      pruef(z.da && !z.sichtbar && z.sitzung === null, "Vorschau im Board: Schirm bleibt im Gerüst, erscheint nicht, merkt nichts", z);
      await p.evaluate(() => vorschauZeige("gruss"));
      const g = await p.evaluate(() => { const s = document.getElementById("willkommen"); return { sichtbar: !s.hidden, p: s.style.getPropertyValue("--lade-p"), gruss: document.getElementById("wkWort").textContent }; });
      pruef(g.sichtbar && g.p === "1" && g.gruss, "Vorschau „Gruß“: Name ganz geschrieben, Begrüßung darunter", g);
      await ctx.close();
    }
    {
      const { ctx, p } = await oeffne(br, { haus: "nordstern", fenster: { OMOTENO_DEMO: true, OMOTENO_DEMO_OHNE_GRUSS: true } });
      await p.waitForTimeout(1200);
      const da = await p.evaluate(() => !!document.getElementById("willkommen"));
      pruef(!da, "Vorführhaus ohne Gruß (Telefon der Landingpage): kein Schirm");
      await ctx.close();
    }
    {
      const { ctx, p, fehler } = await oeffne(br, { haus: "chocolamour", reduziert: true });
      await bisZu(p, 8000);
      const verlauf = await p.evaluate(() => window.__bilder.filter(x => x.p !== null).map(x => x.p));
      pruef(verlauf.length && verlauf[0] === 1, "reduzierte Bewegung: der Name steht sofort ganz da", verlauf.slice(0, 3));
      pruef(!fehler.length, "reduziert: keine Fehler", fehler.join(" | "));
      await ctx.close();
    }

    /* ── 4 · Auswege ───────────────────────────────────────────────── */
    console.log("\n4 · Auswege: nichts hält den Gast länger als 8 s fest");
    {
      const { ctx, p, start } = await oeffne(br, { haus: "chocolamour", bildHaengt: "foto-3-q320" });
      const zu = await bisZu(p, 11000);
      const dauer = Date.now() - start;
      pruef(zu && dauer <= 9500, "ein Bild antwortet nie → der Schirm öffnet trotzdem (≤ 8 s + Ausblenden)", dauer + " ms");
      await ctx.close();
    }
    {
      const { ctx, p, start } = await oeffne(br, { haus: "chocolamour", dbStill: true });
      const zu = await bisZu(p, 11000);
      const dauer = Date.now() - start;
      const inhalt = await p.evaluate(() => document.querySelectorAll("#inhalt *").length);
      pruef(zu && dauer <= 9500 && inhalt > 20, "die Datenbank schweigt → Schirm öffnet, der Hub steht mit der eingebauten Karte", { dauer, inhalt });
      await ctx.close();
    }
    {
      const { ctx, p } = await oeffne(br, { haus: "chocolamour", gerichteFehler: true });
      const zu = await bisZu(p, 11000);
      const inhalt = await p.evaluate(() => document.querySelectorAll("#inhalt *").length);
      pruef(zu && inhalt > 20, "Karte antwortet 500 → Schirm öffnet, eingebaute Karte bleibt", inhalt);
      await ctx.close();
    }

    /* ── 5 · Live ──────────────────────────────────────────────────── */
    console.log("\n5 · Live: jede Minute, ohne Neuladen, ohne Sprung");
    {
      const takt = await (async () => {
        const { ctx, p } = await oeffne(br, { haus: "chocolamour", schon: true });
        await p.waitForTimeout(1500);
        const r = await p.evaluate(() => ({ takt: LIVE_TAKT, quelle: karteAuffrischen.toString() }));
        await ctx.close();
        return r;
      })();
      const quelltext = fs.readFileSync(path.join(DIST, "chocolamour", "index.html"), "utf8");
      pruef(takt.takt === 60000 && /setInterval\(\(\) => \{ if\(!document\.hidden\) karteAuffrischen\(\); \}, LIVE_TAKT\)/.test(quelltext),
        "Takt: die Karte wird jede Minute gefragt (LIVE_TAKT = 60 000 ms, am setInterval)", takt.takt);
      pruef(/if\(document\.hidden\) return;/.test(takt.quelle), "im Hintergrund kein Abruf");
      pruef(/aktionenLaden\(\); \}, 60000\)/.test(quelltext), "Aktionen ebenfalls jede Minute");

      const { ctx, p, fehler, bilder, stand } = await oeffne(br, { haus: "chocolamour", schon: true, hash: "#/speisekarte" });
      await bisZu(p, 4000);
      await p.waitForTimeout(600);
      /* Ohne den Scroll-Anker des Browsers (Safari hat keinen): Die Rolllage muss liveAnwenden() selbst halten. Mit ihm
         blieb der Gegenbeweis „Anker weg“ grün — Chromium hielt die Lage allein (§8.1g E: zwei Gürtel). */
      await p.addStyleTag({ content: "html,body{overflow-anchor:none}" });
      await p.evaluate(() => window.scrollTo(0, 900));
      await p.waitForTimeout(800);
      /* Vorher festhalten: Knoten, Anker im Bild, Film in einem Chip. */
      await p.evaluate(() => {
        window.__alt = [...document.querySelectorAll("#inhalt .gericht")];
        const anker = window.__alt.find(e => e.getBoundingClientRect().top > 60);
        window.__anker = { e: anker, top: anker.getBoundingClientRect().top };
        window.__film = document.querySelector("#inhalt .chip .bz");
        window.__deck = [];
        const inh = document.getElementById("inhalt");
        (function f(){ window.__deck.push(getComputedStyle(inh).opacity); if(window.__deck.length < 600) requestAnimationFrame(f); })();
        window.__einfuegen = {};
        new MutationObserver(l => l.forEach(m => m.addedNodes.forEach(k => { if(k.nodeType === 1 && k.matches && k.matches(".gericht")) window.__einfuegen[k.getAttribute("data-live")] = performance.now(); })))
          .observe(inh, { childList: true, subtree: true });
      });
      const vorher = await p.evaluate(() => ({ n: window.__alt.length, y: scrollY }));
      const bilderVorher = bilder.length;
      /* Änderung: Preis von „Gericht 3“, ein neues Gericht OBEN in der ersten Kategorie, „Gericht 10“ fällt weg. */
      stand.zeilen = stand.zeilen.filter(z => z.id !== "g10");
      stand.zeilen.find(z => z.id === "g3").preis = 99;
      stand.zeilen.push({ id: "g20", name: "Neues Gericht", kategorie: "Süßes", karte: "speisekarte", karten: ["speisekarte"], preis: 12, beschreibung: "Neu.",
        allergene: "", verfuegbar: true, veg: false, vegan: false, reihenfolge: -1, kat_sort: 1, kat_emoji: null, bild: EIMER + BETRIEB + "/neu-q1080.jpg", bild_frei: null });
      const abrufeVorher = stand.gerichteAbrufe;
      await p.evaluate(() => karteAuffrischen());
      await p.waitForTimeout(450);
      const mitte = await p.evaluate(() => [...document.querySelectorAll("#inhalt .live-neu")].map(e => e.getAttribute("data-live")));
      await p.waitForTimeout(2200);
      const nach = await p.evaluate(() => {
        const jetzt = [...document.querySelectorAll("#inhalt .gericht")];
        const key = n => "g:" + encodeURIComponent(n);
        const g3 = jetzt.find(e => e.getAttribute("data-live") === key("Gericht 3"));
        const neu = jetzt.find(e => e.getAttribute("data-live") === key("Neues Gericht"));
        const img = neu && neu.querySelector("img");
        const res = performance.getEntriesByType("resource").find(r => /neu-q320/.test(r.name));
        return { n: jetzt.length, gleich: window.__alt.filter(e => e.isConnected).length, preis: g3 && g3.querySelector(".gpz").textContent,
          neu: !!neu, img: img && { c: img.complete && img.naturalWidth > 0, o: getComputedStyle(img).opacity },
          weg: !!jetzt.find(e => e.getAttribute("data-live") === key("Gericht 10")), minDeck: Math.min(...window.__deck.map(Number)),
          anker: window.__anker.e.isConnected ? window.__anker.e.getBoundingClientRect().top - window.__anker.top : null,
          y: scrollY, film: !!(window.__film && window.__film.isConnected), nochNeu: document.querySelectorAll("#inhalt .live-neu").length,
          bildFertig: res ? res.responseEnd : null, eingefuegt: window.__einfuegen[key("Neues Gericht")] };
      });
      pruef(stand.gerichteAbrufe === abrufeVorher + 1, "Voraussetzung: genau ein neuer Abruf der Karte");
      pruef(nach.neu && /99,00/.test(nach.preis || "") && !nach.weg && nach.n === vorher.n, "die Änderung ist da: neuer Preis, neues Gericht, eines weg", nach);
      pruef(nach.gleich === vorher.n - 1, "jedes unveränderte Gericht ist DASSELBE Element (§4.3)", { gleich: nach.gleich, vorher: vorher.n });
      pruef(nach.minDeck === 1, "die Seite wird nie ausgeblendet (Deckkraft von #inhalt in jedem Bild 1)", nach.minDeck);
      pruef(nach.anker !== null && Math.abs(nach.anker) <= 1 && nach.y > vorher.y, "die Rolllage hält (ohne Scroll-Anker des Browsers): das Gericht im Bild bleibt an seiner Stelle, obwohl oben eines dazukam",
        { anker: nach.anker, y: [vorher.y, nach.y] });
      pruef(nach.img && nach.img.c && nach.img.o === "1", "das Foto des neuen Gerichts steht sofort fertig da", nach.img);
      pruef(nach.bildFertig !== null && nach.eingefuegt !== undefined && nach.bildFertig <= nach.eingefuegt, "sein Bild war geladen, BEVOR das Gericht erschien",
        { bild: nach.bildFertig, element: nach.eingefuegt });
      const neuAnfragen = bilder.slice(bilderVorher).map(b => b.u.split("/").pop());
      pruef(neuAnfragen.length >= 1 && neuAnfragen.every(u => /^neu-/.test(u)), "nur das neue Bild wird geholt — die anderen nicht noch einmal", neuAnfragen);
      pruef(mitte.indexOf("g:" + encodeURIComponent("Gericht 3")) >= 0 && mitte.indexOf("g:" + encodeURIComponent("Neues Gericht")) >= 0 &&
        mitte.indexOf("g:" + encodeURIComponent("Gericht 4")) < 0, "geändert und neu poppen auf (.live-neu), Unverändertes nicht", mitte);
      pruef(nach.nochNeu === 0, "nach dem Aufpoppen ist die Klasse wieder weg (§4.1)", nach.nochNeu);
      pruef(nach.film, "ein bewegtes Zeichen im Chip bleibt dasselbe Element (sein Film läuft weiter)");
      /* Gleiche Daten: nichts darf sich rühren. */
      /* Ein laufender Emoji-Film ändert sein eigenes SVG in jedem Bild — das ist der Film, nicht das Nachzeichnen. */
      await p.evaluate(() => { window.__mut = 0; new MutationObserver(l => { window.__mut += l.filter(m => { const el = m.target.nodeType === 1 ? m.target : m.target.parentElement;
          return !(el && el.closest(".bz-film")); }).length; })
        .observe(document.getElementById("inhalt"), { subtree: true, childList: true, attributes: true, characterData: true }); karteAuffrischen(); });
      await p.waitForTimeout(1500);
      pruef(await p.evaluate(() => window.__mut) === 0 && stand.gerichteAbrufe === abrufeVorher + 2, "gleiche Daten: abgerufen, aber keine einzige Änderung an der Seite");
      /* Offenes Detailblatt: die Änderung wartet. */
      await p.evaluate(() => detailOeffnen("Gericht 4"));
      await p.waitForTimeout(500);
      stand.zeilen.find(z => z.id === "g4").preis = 77;
      await p.evaluate(() => karteAuffrischen());
      await p.waitForTimeout(1500);
      const offen = await p.evaluate(() => ({ an: document.getElementById("warenkarte").classList.contains("an"), name: detailName,
        preis: document.querySelector('#inhalt [data-live="g:' + encodeURIComponent("Gericht 4") + '"] .gpz').textContent }));
      pruef(offen.an && offen.name === "Gericht 4" && !/77,00/.test(offen.preis), "ein offenes Detailblatt bleibt offen, die Karte darunter wartet", offen);
      await p.evaluate(() => detailSchliessen());
      await p.waitForTimeout(1800);
      const zu = await p.evaluate(() => document.querySelector('#inhalt [data-live="g:' + encodeURIComponent("Gericht 4") + '"] .gpz').textContent);
      pruef(/77,00/.test(zu), "nach dem Schließen kommt die Änderung", zu);
      pruef(!fehler.length, "Live: keine Fehler", fehler.join(" | "));
      await ctx.close();
    }
    {
      const { ctx, p, stand } = await oeffne(br, { haus: "chocolamour", schon: true, hash: "#/speisekarte", reduziert: true });
      await bisZu(p, 4000); await p.waitForTimeout(500);
      stand.zeilen.find(z => z.id === "g2").preis = 55;
      await p.evaluate(() => karteAuffrischen());
      await p.waitForTimeout(300);
      const z = await p.evaluate(() => ({ neu: document.querySelectorAll(".live-neu").length,
        preis: document.querySelector('#inhalt [data-live="g:' + encodeURIComponent("Gericht 2") + '"] .gpz').textContent }));
      pruef(/55,00/.test(z.preis) && z.neu === 0, "reduzierte Bewegung: die Änderung steht da, ohne Aufpoppen", z);
      await ctx.close();
    }

    /* ── 6 · Board ─────────────────────────────────────────────────── */
    console.log("\n6 · Board: keine Willkommen-Animation mehr");
    {
      const a = fs.readFileSync(ADMIN, "utf8");
      pruef(!/id="wzGruppe"/.test(a) && !/data-gh-sprung="wzGruppe"/.test(a) && !/id:"wzGruppe"/.test(a), "keine Gruppe, kein Sprung, keine Kachel „Willkommen“");
      pruef(!/WILLKOMMEN-SZENEN/.test(a) && !/gh-willkommen/.test(a), "kein Szenen-Block und kein Eintrag in der Anleitung");
      pruef(/Ladeschirm/.test(a), "das Gruß-Feld nennt den Ladeschirm");
      const h = fs.readFileSync(path.join(DIST, "chocolamour", "index.html"), "utf8");
      pruef(!/WILLKOMMEN-SZENEN|wzSzeneHTML|data-wk-ziel/.test(h), "Hub: keine Szenen und keine Knöpfe mehr im Schirm");
    }
  }catch(e){
    pruef(false, "Prüfung lief durch", String(e && e.stack || e).slice(0, 400));
  }finally{
    await br.close();
  }
  console.log("\n" + (n - f) + " von " + n + " Proben grün.");
  process.exit(f ? 1 : 0);
})();
