/* ═══════════════════════════════════════════════════════════════════
   PRÜFUNG · Layouts je Seite (hub_stil.seiten, 17.11.)

     node erzeuger/erzeuge-hub.js --alle
     HUB_BASIS=<dist des alten Stands> NODE_PATH=$(npm root -g) node pruefungen/pruef-seitenlayouts.js

   Anlass (Nutzer 17.11.): „… die voreingestellten Layouts für die Seiten nutzen“. Jede Grundfunktion-Seite bekommt fertige
   Layouts (SEITEN_LAYOUTS im geteilten Block SCHNELL); der Hub setzt nur ein Attribut am body (data-seitenlayout).
   Geprüft: Positivliste; ohne Wahl ist jede Seite Zeichen für Zeichen wie der alte Stand (zweite Quelle HUB_BASIS) und trägt
   kein Attribut; jedes Layout am gemalten Bild (eigene Eigenschaft je Layout), bei 320/390/430 px und RTL ohne Überlauf,
   Bedienelemente ≥ 44 px, Überschrift ≥ 4,5:1; das Attribut verschwindet auf anderen Seiten; der Live-Weg übernimmt eine neue Wahl.
   Ehrliche Grenzen: kopfloses Chromium, kein Gerät; Speisekarte und Foodroulette haben eigene Wahlen und eigene Prüfungen.
   ═══════════════════════════════════════════════════════════════════ */
const { chromium } = require("playwright");
const path = require("path");
const { oeffneHub } = require("./werkzeug/start-hub.js");
const { schlechtester } = require("./werkzeug/messen.js");
const OBEN = path.resolve(__dirname, "..");
const DIST = process.env.HUB_DIST || path.join(OBEN, "dist");
const BASIS = process.env.HUB_BASIS || "";
let ok = 0, rot = 0;
const pruef = (b, t, d) => { if(b) ok++; else rot++; console.log((b ? "  ok   " : "  ROT  ") + t + (!b && d !== undefined ? "  → " + JSON.stringify(d).slice(0, 260) : "")); };
const LAYOUTS = { service: ["liste", "kacheln", "gross"], haus: ["mitte", "bild", "links"], wlan: ["standard", "mitte"], kontakt: ["standard", "mitte"], meintisch: ["standard", "kompakt"] };
const auf = (b, o) => oeffneHub(b, Object.assign({ dist: DIST, haus: "chocolamour", breite: 390, hoehe: 900 }, o));
/* „Mein Tisch“ zeigt den Kopf mit der Besuchszahl erst mit einer Antwort des Servers — hier gestellt, damit das Layout etwas hat. */
const gastDa = async p => { await p.evaluate(() => { localStorage.setItem(STAMMGAST_SCHLUESSEL, "probe-kennung"); gastStand.geladen = true; gastStand.ok = true; gastStand.besuche = 3; zeichne(); }); await p.waitForTimeout(200); };
const masse = p => p.evaluate(() => {
  const s = document.querySelector("#inhalt .seite"), cs = s ? getComputedStyle(s) : null;
  const bed = [...document.querySelectorAll("#inhalt .seite button, #inhalt .seite a.knopf")].filter(e => e.getClientRects().length && getComputedStyle(e).visibility !== "hidden")
    .map(e => { const r = e.getBoundingClientRect(); return [r.width, r.height]; });
  return { attr: document.body.dataset.seitenlayout || "", sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth,
    klein: bed.filter(([w, h]) => w < 44 || h < 44), ausrichtung: cs ? cs.textAlign : "" };
});

(async () => {
  const b = await chromium.launch();

  console.log("\n══ 1 · Positivliste ══");
  {
    const h = await auf(b, {});
    const r = await h.p.evaluate(() => ({
      gift: seitenSauber({ service: "kacheln", haus: "<b>", wlan: "mitte\"", kontakt: "liste", meintisch: "standard", speisekarte: "teller", __proto__: { service: "gross" } }),
      vorgabe: seitenSauber({ service: "liste", haus: "mitte" }), text: seitenSauber("service:kacheln"), liste: seitenSauber(["service"]),
      erbe: seitenSauber(Object.create({ service: "gross" })) }));
    pruef(JSON.stringify(r.gift) === '{"service":"kacheln"}', "nur bekannte Seiten mit bekanntem Layout; fremde Seite, Auszeichnung, falscher Wert, Vorgabe fallen weg", r.gift);
    pruef(r.vorgabe === null && r.text === null && r.liste === null && r.erbe === null, "nur Vorgaben, Text, Liste und Geerbtes → keine Wahl", r);
    await h.ctx.close();
  }

  console.log("\n══ 2 · Ohne Wahl wie vorher ══");
  for(const seite of Object.keys(LAYOUTS)){
    for(const haus of ["chocolamour", "blend"]){
      const a = await auf(b, { haus, hash: "#/" + seite }); const s1 = await a.p.evaluate(() => [document.getElementById("inhalt").innerHTML, document.body.dataset.seitenlayout]); await a.ctx.close();
      pruef(s1[1] === undefined, haus + " #/" + seite + ": ohne Wahl kein Attribut");
      if(BASIS){
        const c = await auf(b, { haus, hash: "#/" + seite, dist: BASIS }); const s0 = await c.p.evaluate(() => document.getElementById("inhalt").innerHTML); await c.ctx.close();
        pruef(s1[0].length > 100 && s1[0] === s0, haus + " #/" + seite + ": Inhalt Zeichen für Zeichen wie der alte Stand");
      }
      /* Mit Wahl ändert sich der INHALT nicht — nur das Attribut. */
      const w = {}; w[seite] = LAYOUTS[seite][1];
      const m = await auf(b, { haus, hash: "#/" + seite, hubstil: { seiten: w } }); const s2 = await m.p.evaluate(() => document.getElementById("inhalt").innerHTML); await m.ctx.close();
      pruef(s2 === s1[0], haus + " #/" + seite + ": mit Layout derselbe Inhalt (nur Anordnung)");
    }
  }
  if(!BASIS) console.log("  (HUB_BASIS fehlt — Vergleich mit dem alten Stand übersprungen)");

  console.log("\n══ 3 · Jedes Layout am gemalten Bild ══");
  for(const [seite, liste] of Object.entries(LAYOUTS)){
    for(const lay of liste){
      for(const [breite, sprache] of [[320, ""], [390, ""], [430, ""], [390, "ar"]]){
        const w = {}; w[seite] = lay;
        const h = await auf(b, { hash: "#/" + seite, hubstil: { seiten: w }, breite, sprache: sprache || undefined, kopf: seite === "haus" ? "hell" : undefined });
        if(seite === "meintisch") await gastDa(h.p);
        const m = await masse(h.p);
        const tag = "#/" + seite + " · " + lay + " · " + breite + (sprache ? " ar" : "") + " px";
        const soll = lay === liste[0] ? "" : seite + "-" + lay;
        pruef(m.attr === soll, tag + ": Attribut " + (soll || "fehlt (Vorgabe)"), m.attr);
        pruef(m.sw <= m.cw && !m.klein.length, tag + ": kein Überlauf, Bedienelemente ≥ 44 px", m);
        if(breite === 390 && !sprache){
          const k = await schlechtester(h.p, "#inhalt .seite h2", true);
          pruef(k !== null && k >= 4.5, tag + ": Überschrift ≥ 4,5:1", k);
          const e = await h.p.evaluate(([seite, lay]) => {
            const r = s => { const e = document.querySelector(s); return e ? e.getBoundingClientRect() : null; };
            if(seite === "service"){ const k = [...document.querySelectorAll(".rufknopf")].map(e => e.getBoundingClientRect()); const z = r(".rufreihe");
              return { n: k.length, halb: k.every(x => Math.abs(x.width - z.width / 2) < 12), voll: k.every(x => Math.abs(x.width - z.width) < 2), h: k[0] ? k[0].height : 0 }; }
            if(seite === "haus"){ const bi = r(".hp-bild"), lo = r(".hp-logo"), hp = r(".hp"); return { v: bi ? bi.width / bi.height : 0, logoLinks: lo && hp ? lo.left - hp.left : null, mitte: lo && hp ? Math.abs((lo.left + lo.width / 2) - (hp.left + hp.width / 2)) : null }; }
            if(seite === "wlan"){ const n = r(".wlan-netz"), s = r(".wlan-netz span:last-child") || r(".wlan-netz"); return { ausr: getComputedStyle(document.querySelector(".seite")).textAlign }; }
            if(seite === "kontakt") return { ausr: getComputedStyle(document.querySelector(".seite > h2")).textAlign };
            if(seite === "meintisch"){ const g = document.querySelector(".gastkopf"); return { pad: g ? getComputedStyle(g).paddingTop : null }; }
            return {};
          }, [seite, lay]);
          const EIGEN = {
            "service-liste": e.voll && e.n >= 3, "service-kacheln": e.halb && e.n >= 3, "service-gross": e.voll && e.h >= 78,
            "haus-mitte": e.mitte !== null && e.mitte < 2 && e.v > 0 && Math.abs(e.v - 4 / 3) > .1, "haus-bild": Math.abs(e.v - 4 / 3) < .02, "haus-links": e.logoLinks !== null && e.logoLinks < 30,
            "wlan-standard": e.ausr !== "center", "wlan-mitte": e.ausr === "center",
            "kontakt-standard": e.ausr !== "center", "kontakt-mitte": e.ausr === "center",
            "meintisch-standard": e.pad !== null && e.pad !== "12px", "meintisch-kompakt": e.pad === "12px" };
          pruef(EIGEN[seite + "-" + lay], tag + ": das Layout wirkt am Bild", e);
        }
        await h.ctx.close();
      }
    }
  }

  console.log("\n══ 4 · Attribut nur auf seiner Seite, Live-Weg ══");
  {
    const h = await auf(b, { hash: "#/service", hubstil: { seiten: { service: "kacheln", haus: "links" } } });
    const a1 = await h.p.evaluate(() => document.body.dataset.seitenlayout);
    await h.p.evaluate(() => { location.hash = "#/haus"; }); await h.p.waitForTimeout(250);
    const a2 = await h.p.evaluate(() => document.body.dataset.seitenlayout);
    await h.p.evaluate(() => { location.hash = "#/kontakt"; }); await h.p.waitForTimeout(250);
    const a3 = await h.p.evaluate(() => document.body.dataset.seitenlayout);
    await h.p.evaluate(() => { location.hash = "#/"; }); await h.p.waitForTimeout(250);
    const a4 = await h.p.evaluate(() => document.body.dataset.seitenlayout);
    pruef(a1 === "service-kacheln" && a2 === "haus-links" && a3 === undefined && a4 === undefined, "Attribut folgt der Seite, fehlt auf Seiten ohne Wahl und auf der Startseite", [a1, a2, a3, a4]);
    await h.ctx.close();
    const v = await auf(b, { hash: "#/service" });
    await v.p.route("**/rest/v1/betriebe?**", r => r.fulfill({ status: 200, contentType: "application/json",
      body: JSON.stringify([{ id: "b1", bestell_pause: false, hub_texte: {}, hub_stil: { seiten: { service: "gross" } }, hub_kacheln: null, hub_bloecke: null,
        optionen: null, hub_banner: null, hub_avatar: null, karten: null, liefer: null }]) }));
    await v.p.evaluate(() => karteAuffrischen()); await v.p.waitForTimeout(1200);
    /* Auf Formularseiten bleibt der Gast in Ruhe (sanftNachzeichnen) — die Wahl greift beim nächsten Seitenwechsel. */
    const still = await v.p.evaluate(() => [JSON.stringify(HUBSTIL.seiten), document.body.dataset.seitenlayout]);
    await v.p.evaluate(() => { location.hash = "#/"; }); await v.p.waitForTimeout(300);
    await v.p.evaluate(() => { location.hash = "#/service"; }); await v.p.waitForTimeout(300);
    const danach = await v.p.evaluate(() => document.body.dataset.seitenlayout);
    pruef(still[0] === '{"service":"gross"}' && still[1] === undefined && danach === "service-gross",
      "Live-Weg: die neue Wahl kommt an, ändert die offene Seite nicht und gilt beim nächsten Seitenwechsel ohne Neuladen", [still, danach]);
    await v.ctx.close();
    /* Auf „Haus“ zeichnet der Live-Weg neu, sobald sich das Aussehen ändert (aussehenFp) — dort gilt die Wahl sofort. */
    const hh = await auf(b, { hash: "#/haus", kopf: "hell" });
    /* Nur die Wahl ändert sich — sonst zeichnet schon das fehlende Kopfbild neu, und die Probe wäre blind (§8.1g F). */
    const kopfJetzt = await hh.p.evaluate(() => HUBSTIL.kopf);
    await hh.p.route("**/rest/v1/betriebe?**", r => r.fulfill({ status: 200, contentType: "application/json",
      body: JSON.stringify([{ id: "b1", bestell_pause: false, hub_texte: {}, hub_stil: { kopf: kopfJetzt, seiten: { haus: "links" } }, hub_kacheln: null, hub_bloecke: null,
        optionen: null, hub_banner: null, hub_avatar: null, karten: null, liefer: null }]) }));
    await hh.p.evaluate(() => karteAuffrischen()); await hh.p.waitForTimeout(1500);
    pruef(await hh.p.evaluate(() => document.body.dataset.seitenlayout) === "haus-links", "Live-Weg auf „Haus“: die neue Wahl gilt ohne Seitenwechsel");
    await hh.ctx.close();
  }

  await b.close();
  console.log("\n" + ok + " ok, " + rot + " rot");
  process.exit(rot ? 1 : 0);
})();
