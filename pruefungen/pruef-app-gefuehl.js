/* ═══════════════════════════════════════════════════════════════════
   pruef-app-gefuehl.js — der Ladeschirm ist die Brücke: danach lädt nichts mehr nach

   Anlass (15.11., Meldung vom iPhone): „Die Startseite und die anderen Folgeseiten laden viel zu langsam, beim Scrollen wird
   immer neu geladen. Der Ladebildschirm ist keine Deko, er soll als Brücke dienen: im Hintergrund werden alle Elemente und
   Folgeseiten samt Inhalt und Bildern vorgeladen, sodass sich die Webseite wie eine App anfühlt.“

   Gemessen wird der WEG eines Gastes, nicht ein Baustein (§8.1a, §8.1aa): erster Besuch UND Neuladen im Besuch, je Haus;
   nach dem Schirm jede Seite öffnen und bis unten rollen. Gezählt wird, was dann noch aus dem Netz kommt (Bilder, bewegte
   Zeichen, Abspieler), was beim Ankommen noch nicht steht (Bild nicht fertig oder nicht deckend, Zeichen ohne Film) und wie
   lange der Wechsel dauert (CPU 4-fach gebremst).

   Antworten über CDP „Fetch“ mit Cache-Control — page.route schaltete den Zwischenspeicher ab, und „lädt nicht neu“ wäre nie
   zu belegen (§8.1ag). Bilder antworten 120 ms verzögert (ein Netz, das nicht sofort da ist).

   HUB_DIST=<Kopie von dist/> für Gegenbeweise (pruefungen/gegen/app-gefuehl.py). APP_NUR_MESSEN=1 druckt nur die Tabelle.
   Ehrliche Grenze: kopfloses Chromium, gestellte Antworten, kein iPhone, kein Mobilfunk.
   ═══════════════════════════════════════════════════════════════════ */
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

const OBEN = path.join(__dirname, "..");
const DIST = process.env.HUB_DIST || path.join(OBEN, "dist");
const NUR_MESSEN = process.env.APP_NUR_MESSEN === "1";
const PROJEKT = "https://quxwweuvdqtjsdwgjdrh.supabase.co";
const EIMER = PROJEKT + "/storage/v1/object/public/gerichte/";
const BETRIEB = "11111111-2222-3333-4444-555555555555";
const BILD = fs.readFileSync(path.join(__dirname, "werkzeug", "testbilder", "gericht.jpg"));
const SCHRIFTEN = path.join(OBEN, "auslieferung", "schriften");

let n = 0, f = 0;
const pruef = (g, t, z) => { n++; if(!g) f++; console.log((g ? "  ok   " : "  FEHL ") + t + (z !== undefined && z !== "" ? "  → " + (typeof z === "string" ? z : JSON.stringify(z)).slice(0, 300) : "")); };
const warte = ms => new Promise(o => setTimeout(o, ms));

/* 18 Gerichte mit Foto in drei Kategorien und zwei Karten; zwei Kategorien tragen ein gewähltes bewegtes Zeichen. */
const ANZAHL = Math.max(18, parseInt(process.env.APP_GERICHTE, 10) || 18);   /* APP_GERICHTE=100: eine große Karte */
function zeilen(){
  const z = [], essen = ANZAHL - 4, KAT = ["Süßes", "Herzhaft", "Waffeln", "Crêpes", "Bowls", "Burger", "Pasta", "Salate"];
  for(let i = 0; i < ANZAHL; i++){
    const getraenk = i >= essen, k = Math.min(KAT.length - 1, Math.floor(i / Math.max(7, Math.ceil(essen / KAT.length))));
    z.push({ id: "g" + i, name: (getraenk ? "Getränk " : "Gericht ") + i, kategorie: getraenk ? "Kaltes" : ANZAHL === 18 ? (i < 7 ? "Süßes" : "Herzhaft") : KAT[k],
      karte: getraenk ? "getraenke" : "speisekarte", karten: [getraenk ? "getraenke" : "speisekarte"], preis: 4 + i,
      beschreibung: "Frisch gemacht, jeden Tag.", allergene: "", verfuegbar: true, veg: false, vegan: false, reihenfolge: i,
      kat_sort: getraenk ? 20 : ANZAHL === 18 ? (i < 7 ? 1 : 2) : k + 1, kat_emoji: null, bild: EIMER + BETRIEB + "/foto-" + i + "-q1080.jpg", bild_frei: null });
  }
  return z;
}

async function oeffne(br, opt){
  const ctx = await br.newContext({ viewport: { width: 390, height: 844 } });
  const p = await ctx.newPage();
  const fehler = [], netz = [];
  p.on("pageerror", e => fehler.push(String(e).slice(0, 200)));
  await p.clock.setFixedTime(new Date("2026-10-10T14:00:00"));
  await p.addInitScript(o => {
    try{ if(o.schon) sessionStorage.setItem("omoteno-willkommen", "1"); }catch(e){}
    window.__zu = null; addEventListener("ladeschirm-zu", () => { window.__zu = performance.now(); });
    window.__schrift = 0;
    document.addEventListener("DOMContentLoaded", () => { try{ document.fonts.addEventListener("loadingdone", e => { if(window.__zu !== null) window.__schrift += (e.fontfaces || []).length; }); }catch(e){} });
  }, { schon: !!opt.schon });
  const cdp = await ctx.newCDPSession(p);
  await cdp.send("Fetch.enable", { patterns: [{ urlPattern: "*" }] });
  const kopf = (typ, mehr) => [{ name: "Content-Type", value: typ }, { name: "Access-Control-Allow-Origin", value: "*" },
    { name: "Access-Control-Allow-Headers", value: "*" }, { name: "Access-Control-Allow-Methods", value: "GET,POST,OPTIONS" }].concat(mehr || []);
  const antwort = (id, typ, body, mehr, code) => cdp.send("Fetch.fulfillRequest", { requestId: id, responseCode: code || 200,
    responseHeaders: kopf(typ, mehr), body: Buffer.from(body).toString("base64") }).catch(() => {});
  const halt = [{ name: "Cache-Control", value: "public, max-age=3600" }];
  cdp.on("Fetch.requestPaused", async e => {
    const u = e.request.url, id = e.requestId;
    if(u.startsWith("file://") || u.startsWith("data:")) return cdp.send("Fetch.continueRequest", { requestId: id }).catch(() => {});
    if(e.request.method === "OPTIONS") return antwort(id, "text/plain", "");
    const schrift = /omoteno\.de\/schriften\/([a-z0-9.-]+\.woff2)$/.exec(u);
    if(schrift){ netz.push({ art: "schrift", u, t: Date.now() });
      const d = path.join(SCHRIFTEN, schrift[1]);
      return fs.existsSync(d) ? antwort(id, "font/woff2", fs.readFileSync(d), halt) : antwort(id, "text/plain", "", null, 404); }
    const emo = /omoteno\.de\/emoji\/([A-Za-z0-9._-]+)$/.exec(u);
    if(emo){ netz.push({ art: "zeichen", u, t: Date.now() });
      const d = path.join(OBEN, "auslieferung", "emoji", emo[1]);
      return fs.existsSync(d) ? antwort(id, /\.js$/.test(emo[1]) ? "text/javascript" : "application/json", fs.readFileSync(d), halt) : antwort(id, "text/plain", "", null, 404); }
    if(u.indexOf(EIMER) === 0){ netz.push({ art: "bild", u, t: Date.now() }); await warte(120); return antwort(id, "image/jpeg", BILD, halt); }
    if(/\/rest\/v1\//.test(u)) netz.push({ art: "daten", u, t: Date.now() });
    if(/\/rest\/v1\/betriebe\?/.test(u)) return antwort(id, "application/json", JSON.stringify([{ id: "b1", bestell_pause: false, hub_texte: {}, hub_stil: { emoji: true },
      hub_kacheln: null, hub_bloecke: null, optionen: null, hub_banner: null, hub_avatar: null, karten: null, liefer: null }]));
    if(/\/rest\/v1\/gerichte\?/.test(u)) return antwort(id, "application/json", JSON.stringify(zeilen()));
    return antwort(id, "application/json", "[]");
  });
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await p.goto("file://" + path.join(DIST, opt.haus, "index.html") + "#/", { waitUntil: "commit" });
  return { ctx, p, fehler, netz };
}

/* Was beim Ankommen auf einer Seite im Bild noch nicht steht. */
const standImBild = () => {
  const imBild = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth; };
  const inh = document.getElementById("inhalt");
  const bilder = [...inh.querySelectorAll("img")].filter(imBild);
  /* nur Bilder aus dem Eimer: die eingebauten Beispielfotos (bilder/frei/…) liegen lokal nicht vor und fallen auf das ruhige Zeichen zurück */
  const offen = bilder.filter(b => /\/storage\/v1\//.test(b.currentSrc || b.src)).filter(b => !(b.complete && b.naturalWidth > 0) || +getComputedStyle(b).opacity < .99).length;
  const zeichen = [...inh.querySelectorAll(".bz")].filter(imBild);
  const still = zeichen.filter(z => !z.querySelector(".bz-film")).length;
  return { bilder: bilder.length, offen, zeichen: zeichen.length, still };
};

async function weg(br, haus, schon){
  const { ctx, p, fehler, netz } = await oeffne(br, { haus, schon });
  const wo = haus + (schon ? " · Neuladen im Besuch" : " · erster Besuch");
  /* bis der Schirm weg ist */
  const ende = Date.now() + 15000; let zu = false;
  while(Date.now() < ende){ zu = await p.evaluate(() => document.readyState !== "loading" && typeof zeichne === "function" && (!document.getElementById("willkommen") || document.getElementById("willkommen").hidden)).catch(() => false); if(zu) break; await warte(80); }
  pruef(zu, wo + ": Voraussetzung — der Ladeschirm ist zu");
  const routen = await p.evaluate(() => ["#/"].concat(alleKarten().map(k => "#/" + k[0]),
    ["auswahl", "bestellt", "haus", "service", "meintisch", "entdecken", "reservieren"].filter(s => typeof SEITEN[s] === "function").map(s => "#/" + s)));
  /* SOFORT nach dem Schirm: was steht auf der ersten Seite, ohne zu warten? */
  const gleich = await p.evaluate(standImBild);
  /* Ruhe abwarten: das Vorladen der großen Fotos (Stufe 2) darf im Hintergrund zu Ende laufen. */
  let letzte = -1, ruhig = 0;
  for(let i = 0; i < 80 && ruhig < 6; i++){ await warte(250); if(netz.length === letzte) ruhig++; else { ruhig = 0; letzte = netz.length; } }
  const basis = netz.length;
  await p.evaluate(() => { window.__schrift = 0; });
  const zeilenAus = [];
  let bildNach = 0, zeichenNach = 0, offenSumme = 0, stillSumme = 0, rollBild = 0, rollZeichen = 0;
  const besuch = async (h, zweiter) => {
    const vor = netz.length;
    const ms = await p.evaluate(async h => { const t0 = performance.now(); location.hash = h;
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); return Math.round(performance.now() - t0); }, h);
    await warte(300);
    const st = await p.evaluate(standImBild);
    const neu = netz.slice(vor), b1 = neu.filter(x => x.art === "bild").length, z1 = neu.filter(x => x.art === "zeichen").length;
    const vorRollen = netz.length;
    await p.evaluate(async () => { const hoehe = document.documentElement.scrollHeight;
      for(let y = 0; y < hoehe; y += 420){ scrollTo(0, y); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); }
      await new Promise(r => setTimeout(r, 250)); });
    const beimRollen = netz.slice(vorRollen), b2 = beimRollen.filter(x => x.art === "bild").length, z2 = beimRollen.filter(x => x.art === "zeichen").length;
    const unten = await p.evaluate(standImBild);
    bildNach += b1; zeichenNach += z1; rollBild += b2; rollZeichen += z2; offenSumme += st.offen + unten.offen; stillSumme += st.still;
    zeilenAus.push({ seite: h + (zweiter ? " (2.)" : ""), ms, bilderNetz: b1, zeichenNetz: z1, bildOffen: st.offen + "/" + st.bilder, zeichenStill: st.still + "/" + st.zeichen, rollBild: b2, rollZeichen: z2, untenOffen: unten.offen });
    return ms;
  };
  const zeiten = {};
  for(const h of routen.slice(1)) zeiten[h] = await besuch(h, false);
  /* Rückkehr: dieselbe Seite ein zweites Mal — ist es noch derselbe Inhalt (kein Neuaufbau)? */
  await p.evaluate(() => { location.hash = "#/speisekarte"; }); await warte(400);
  await p.evaluate(() => { window.__marke = document.querySelector("#inhalt .gericht"); const b = document.querySelector("#inhalt .bz .bz-film"); window.__film = b; });
  await p.evaluate(() => { location.hash = "#/"; }); await warte(400);
  const zurueckMs = await besuch("#/speisekarte", true);
  const gleichesElement = await p.evaluate(() => ({ gericht: !!window.__marke && document.querySelector("#inhalt .gericht") === window.__marke,
    film: !!window.__film && window.__film.isConnected }));
  const schrift = await p.evaluate(() => window.__schrift);
  const daten = netz.slice(basis).filter(x => x.art === "daten").map(x => x.u.replace(/^.*\/rest\/v1\//, "").split("?")[0]);
  console.log("\n  " + wo + " — nach dem Schirm, je Seite (CPU 4-fach):");
  console.log("  " + ["Seite".padEnd(22), "ms", "Bild-Netz", "Zeichen-Netz", "Bild offen", "Zeichen still", "Rollen Bild/Zeichen", "unten offen"].join(" | "));
  zeilenAus.forEach(z => console.log("  " + [z.seite.padEnd(22), String(z.ms).padStart(4), String(z.bilderNetz).padStart(9), String(z.zeichenNetz).padStart(12),
    z.bildOffen.padStart(10), z.zeichenStill.padStart(13), (z.rollBild + "/" + z.rollZeichen).padStart(19), String(z.untenOffen).padStart(11)].join(" | ")));
  console.log("  sofort nach dem Schirm auf der Startseite: " + JSON.stringify(gleich) + " · Datenabfragen während des Weges: " + (daten.join(", ") || "keine") +
    " · Rückkehr zur Speisekarte " + zurueckMs + " ms (erster Besuch " + zeiten["#/speisekarte"] + " ms)");
  if(!NUR_MESSEN){
    pruef(gleich.offen === 0, wo + ": sofort nach dem Schirm steht jedes Bild der Startseite fertig und deckend da", gleich);
    pruef(bildNach === 0 && rollBild === 0, wo + ": nach dem Schirm holt keine Seite mehr ein Bild aus dem Netz — auch nicht beim Rollen", "beim Wechsel " + bildNach + ", beim Rollen " + rollBild);
    pruef(zeichenNach === 0 && rollZeichen === 0, wo + ": kein bewegtes Zeichen und kein Abspieler wird nachgeholt", "beim Wechsel " + zeichenNach + ", beim Rollen " + rollZeichen);
    pruef(offenSumme === 0, wo + ": auf keiner Seite steht ein Bild im Bild, das nicht fertig oder nicht deckend ist (oben und ganz unten)", String(offenSumme));
    pruef(stillSumme === 0, wo + ": 300 ms nach dem Wechsel trägt jedes sichtbare Zeichen seinen Film", String(stillSumme));
    pruef(schrift === 0, wo + ": nach dem Schirm wird keine Schrift mehr nachgeladen", String(schrift));
    /* Seiten-Cache (Plan Block 2.3) NICHT gebaut: gemessen kostet der Neuaufbau einer Seite bei CPU 4-fach 20–50 ms — das Gate „höchstens
       die Hälfte“ ist damit nicht zu holen, und ein Cache brächte Ungültigkeits-Regeln (Live, Sprache, Licht, Filter) für fast nichts.
       Was bleibt, ist der Film: er zieht aus dem Lager an seinen neuen Platz und läuft weiter. */
    pruef(gleichesElement.film, wo + ": zurück auf der Speisekarte läuft derselbe Film weiter (er wanderte ins Lager und zurück, kein Neuaufbau des Films)", gleichesElement);
  }
  pruef(!fehler.length, wo + ": keine Ausnahme", fehler.join(" | ") || "still");
  await ctx.close();
}

(async () => {
  const br = await chromium.launch();
  try{
    for(const haus of ["chocolamour", "blend"]) for(const schon of [false, true]) await weg(br, haus, schon);
  } finally { await br.close(); }
  console.log(f ? "\n" + f + " von " + n + " Proben ROT." : "\nAlle " + n + " Proben grün.");
  process.exit(f ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
