/* ═══════════════════════════════════════════════════════════════════
   PRÜFUNG · Bestellzeiten aus dem Board (11.11.)

   Anlass (Nutzer): „Man soll im Admin Board einstellen können, ab wann
   Bestellungen angenommen werden können, falls man länger macht oder
   früher anfängt.“ Bis dahin galt allein das Markenblatt (ZEITEN, beim
   Erzeugen eingebrannt).

   hub_stil.bestellzeiten (sieben Zeilen, Sonntag zuerst) ersetzt die Woche,
   hub_stil.heute {tag, von, bis} das Fenster GENAU eines Kalendertags.
   Beides gilt für Bestellen UND Anzeige (Pille, Haus-Seite, Reservieren).

   Hub (zwei Häuser, Uhr fest, §8.1j):
   - ohne Wahl: wie das Markenblatt (Zeiten selbst gesetzt)
   - Woche 08:00–22:00 → um 9 Uhr offen, Bestellen frei, Pille „bis 22:00“
     schon nach dem ERSTEN Laden (Live-Weg, nicht von Hand neu gezeichnet)
   - heute bis 01:00: 23:30 offen, 00:30 am Folgetag offen (Nachtschicht von
     gestern), 01:05 zu; dieselbe Ausnahme mit gestrigem Datum wirkt nicht
   - Ungültiges (25:00, sechs Zeilen, Text, Objekt, Auszeichnung, von = bis,
     31.02.) → Markenblatt; nichts läuft
   - Haus-Seite und Reservieren folgen; Vorführhaus bleibt rund um die Uhr
   - geteilter Block BESTELLZEITEN Hub = Board Zeichen für Zeichen
   Board (gestellte Datenbank, echter Tipp auf die Kachel):
   - Gruppe hat eine Kachel, Felder 16 px und ≥ 44 px, vorbelegt aus dem
     Markenblatt; „Speichern“ schreibt NUR hub_stil zusammengeführt
     (frisch gelesen, Fremdes bleibt), Grundeinstellung = Schlüssel weg
   - „Nur heute“ schreibt heute mit dem heutigen Datum, „1 Std länger“
     verschiebt, „Heute wie immer“ nimmt den Schlüssel weg
   - 0 Zeilen → „Nur der Besitzer“; ungültige Zeile → Satz, nichts geschrieben
   - Zeile unter dem Bestellstopp nennt das heutige Fenster und springt
   - 360/1280 px hell/dunkel ohne Überlauf, Knöpfe ≥ 44 px

   Gegenbeweise: HUB_DIST=… / ADMIN_DATEI=… auf Kopien.
   ═══════════════════════════════════════════════════════════════════ */
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");
const { oeffneHub } = require("./werkzeug/start-hub.js");
const { gruppeZu } = require("./werkzeug/zentrale.js");

const OBEN = path.join(__dirname, "..");
const ADMIN = process.env.ADMIN_DATEI || path.join(OBEN, "seiten", "admin.html");
const VORLAGE = process.env.VORLAGE || path.join(OBEN, "vorlagen", "hub.vorlage.html");

let n = 0, f = 0;
function pruef(b, t, d){ n++; if(!b) f++; console.log((b ? "  ok   " : "  FEHL ") + t + (d !== undefined ? "  → " + (typeof d === "string" ? d : JSON.stringify(d)) : "")); }

const WOCHE = z => Array(7).fill(z);
const MB = "10:30 – 00:30";   /* was start-hub.js als Markenblatt setzt */

/* Hub öffnen und den Stand lesen (ohne nachzuhelfen: die Pille ist, was der Live-Weg gezeichnet hat). */
async function hub(browser, haus, uhr, hubstil, extra){
  const h = await oeffneHub(browser, Object.assign({ haus, uhr, hubstil }, extra || {}));
  const st = await h.p.evaluate(() => {
    const o = jetztOffen();
    return { offen: o.offen, bis: o.bis || "", ab: o.ab || "", stopp: !!bestellStopp(),
      pille: ((document.getElementById("status") || {}).textContent || "").trim() };
  });
  return Object.assign(h, { st });
}

(async () => {
  const browser = await chromium.launch();

  console.log("\n══ Geteilter Block BESTELLZEITEN ══");
  {
    const blk = s => { const a = s.indexOf("/* ══ BESTELLZEITEN (geteilt"), e = s.indexOf("/* ══ Ende BESTELLZEITEN ══ */"); return a >= 0 && e > a ? s.slice(a, e) : null; };
    const h = blk(fs.readFileSync(VORLAGE, "utf8")), b = blk(fs.readFileSync(ADMIN, "utf8"));
    pruef(h && h.length > 800, "Block steht in der Vorlage", h && h.length);
    pruef(h && b && h === b, "Block im Board Zeichen für Zeichen gleich");
  }

  for(const haus of ["chocolamour", "blend"]){
    console.log("\n══ Hub · " + haus + " ══");
    /* Samstag 10.10.2026 */
    {
      const a = await hub(browser, haus, "2026-10-10T09:00:00", {});
      pruef(a.st.offen === false && a.st.stopp, "ohne Wahl um 9 Uhr zu (Markenblatt " + MB + ")", a.st);
      await a.ctx.close();
      const b = await hub(browser, haus, "2026-10-10T09:00:00", { bestellzeiten: WOCHE("08:00 – 22:00") });
      pruef(b.st.offen && !b.st.stopp && b.st.bis === "22:00", "Woche 08:00–22:00: um 9 Uhr offen, Bestellen frei", b.st);
      pruef(/22:00/.test(b.st.pille), "Pille nennt 22:00 schon nach dem Laden (Live-Weg)", b.st.pille);
      pruef(b.fehler.length === 0, "keine Skriptfehler", b.fehler.join(" | "));
      /* Haus-Seite und Reservieren folgen */
      const woche = await b.p.evaluate(() => { location.hash = "#/haus"; zeichne(); return [...document.querySelectorAll(".zeile .r")].map(e => e.textContent.trim()); });
      pruef(woche.length === 7 && woche.every(x => x === "08:00 – 22:00"), "Haus-Seite zeigt die Wochenzeiten", woche);
      const chips = await b.p.evaluate(() => resZeitVorschlaege().map(x => x.tag + " " + x.zeit));
      pruef(chips[0] === "2026-10-10 09:30", "Reservieren: erste Zeit aus dem neuen Fenster (09:30)", chips);
      await b.ctx.close();
      const c = await hub(browser, haus, "2026-10-10T09:00:00", {});
      const chipsMb = await c.p.evaluate(() => resZeitVorschlaege().map(x => x.tag + " " + x.zeit));
      pruef(chipsMb[0] === "2026-10-10 10:30", "Gegenfall ohne Wahl: erste Zeit 10:30", chipsMb);
      await c.ctx.close();
    }
    /* heute länger: Woche bis 22:00, heute bis 01:00 */
    {
      const stil = { bestellzeiten: WOCHE("10:00 – 22:00"), heute: { tag: "2026-10-10", von: "10:00", bis: "01:00" } };
      const a = await hub(browser, haus, "2026-10-10T23:30:00", stil);
      pruef(a.st.offen && a.st.bis === "01:00" && !a.st.stopp, "heute bis 01:00: um 23:30 offen", a.st);
      const woche = await a.p.evaluate(() => { location.hash = "#/haus"; zeichne(); const h = document.querySelector(".zeile.heute .r"); return h && h.textContent.trim(); });
      pruef(woche === "10:00 – 01:00", "Haus-Seite: heutige Zeile mit der Ausnahme", woche);
      await a.ctx.close();
      const b = await hub(browser, haus, "2026-10-11T00:30:00", stil);
      pruef(b.st.offen && b.st.bis === "01:00", "00:30 am Folgetag noch offen (Nachtschicht von gestern)", b.st);
      await b.ctx.close();
      const c = await hub(browser, haus, "2026-10-11T01:05:00", stil);
      pruef(!c.st.offen && c.st.stopp, "01:05 zu", c.st);
      await c.ctx.close();
      const d = await hub(browser, haus, "2026-10-10T23:30:00", { bestellzeiten: WOCHE("10:00 – 22:00") });
      pruef(!d.st.offen, "Gegenfall ohne Ausnahme: 23:30 zu", d.st);
      await d.ctx.close();
      const e = await hub(browser, haus, "2026-10-10T23:30:00", { bestellzeiten: WOCHE("10:00 – 22:00"), heute: { tag: "2026-10-09", von: "10:00", bis: "01:00" } });
      pruef(!e.st.offen, "Ausnahme mit gestrigem Datum wirkt heute nicht", e.st);
      await e.ctx.close();
      /* früher anfangen */
      const g = await hub(browser, haus, "2026-10-10T08:15:00", { heute: { tag: "2026-10-10", von: "08:00", bis: "00:30" } });
      pruef(g.st.offen && !g.st.stopp, "heute ab 08:00: um 08:15 offen (sonst 10:30)", g.st);
      await g.ctx.close();
    }
    /* Ungültiges → Markenblatt, nichts läuft */
    {
      const boese = [
        { bestellzeiten: WOCHE("25:00 – 22:00") },
        { bestellzeiten: WOCHE("08:00 – 22:00").slice(0, 6) },
        { bestellzeiten: "08:00 – 22:00" },
        { bestellzeiten: { 0: "08:00 – 22:00" } },
        { bestellzeiten: WOCHE("<img src=x onerror=window.__xss=1>") },
        { bestellzeiten: WOCHE("08:00 – 08:00") },
        { bestellzeiten: WOCHE("8:00 – 22:00") },
        { heute: { tag: "2026-02-31", von: "08:00", bis: "22:00" } },
        { heute: { tag: "2026-10-10", von: "08:00", bis: "08:00" } },
        { heute: { tag: "10.10.2026", von: "08:00", bis: "22:00" } },
        { heute: ["2026-10-10", "08:00", "22:00"] },
        { heute: { tag: "2026-10-10", von: "08:00\"><img src=x onerror=window.__xss=2>", bis: "22:00" } }
      ];
      let alle = true; const aus = [];
      for(const s of boese){
        const a = await hub(browser, haus, "2026-10-10T09:00:00", s);
        const xss = await a.p.evaluate(() => { location.hash = "#/haus"; zeichne(); return window.__xss || 0; });
        if(a.st.offen || xss || a.fehler.length){ alle = false; aus.push(JSON.stringify(s).slice(0, 60) + " → " + JSON.stringify(a.st) + " xss=" + xss); }
        await a.ctx.close();
      }
      pruef(alle, "12 ungültige Werte → Markenblatt (um 9 Uhr zu), nichts läuft", aus.join(" | ") || "ok");
    }
  }

  console.log("\n══ Vorführhaus und Vorschau ══");
  {
    const a = await oeffneHub(browser, { haus: "nordstern", uhr: "2026-10-10T04:00:00" });
    /* start-hub.js setzt ZEITEN nach dem Laden für jedes Haus auf 10:30 – 00:30 — hier wieder so, wie der Hub es im
       Vorführhaus selbst tut (rund um die Uhr), sonst misst die Probe das Werkzeug. */
    const d = await a.p.evaluate(() => { for(let i = 0; i < 7; i++) ZEITEN[i] = "00:00 – 23:59";
      const ohne = jetztOffen().offen; HUBSTIL = { bestellzeiten: Array(7).fill("Ruhetag"), heute: { tag: "2026-10-10", von: "12:00", bis: "13:00" } };
      return { demo: DEMO, ohne, mit: jetztOffen().offen }; });
    pruef(d.demo === true && d.ohne === true, "Voraussetzung: Vorführhaus mit DEMO, um 4 Uhr offen", d);
    pruef(d.mit === true, "Vorführhaus bleibt rund um die Uhr offen, auch mit Ruhetagen und Ausnahme im hub_stil", d);
    await a.ctx.close();
    const v = await oeffneHub(browser, { haus: "blend", uhr: "2026-10-10T09:00:00", vorschau: true });
    const vor = await v.p.evaluate(() => jetztOffen().offen);
    const nach = await v.p.evaluate(() => { vorschauSetzen({ hub_stil: { bestellzeiten: Array(7).fill("08:00 – 22:00") } }); return jetztOffen().offen; });
    pruef(vor === false && nach === true, "Vorschau übernimmt den Entwurf sofort", { vor, nach });
    await v.ctx.close();
  }

  console.log("\n══ Board ══");
  const GRUND = ["10:00 – 18:00", "Ruhetag", "11:00 – 22:00", "11:00 – 22:00", "11:00 – 22:00", "11:00 – 23:00", "10:00 – 23:00"];
  /* opt.grund: Kopie in der Datenbank (markenblatt.zeiten; null = keine), opt.hubZeiten: was /h/<slug>/zeiten.json liefert
     (undefined = keine Quelle eingerichtet, null = 404), opt.safari: Zeitfelder mit Safaris eigener Mindestbreite (12.11.) —
     als Kaskaden-Ebene, damit sie wie die Regel des Browsers hinter jeder Regel der Seite zurücksteht. */
  async function board(breite, licht, stil, opt){
    opt = opt || {};
    const ctx = await browser.newContext({ viewport: { width: breite, height: 900 } });
    const p = await ctx.newPage();
    const fehler = [];
    p.on("pageerror", e => fehler.push(String(e).slice(0, 160)));
    await p.clock.setFixedTime(new Date("2026-10-10T14:00:00"));
    if(opt.hubZeiten !== undefined) await p.addInitScript(() => { window.HUB_VORSCHAU_BASIS = "https://hub.test/h/"; });
    if(opt.safari) await p.addInitScript(() => { document.addEventListener("DOMContentLoaded", () => { const st = document.createElement("style");
      st.textContent = "@layer safari{input[type=time],input[type=date]{min-width:180px}}"; document.head.appendChild(st); }); });
    await p.route("**/*", r => {
      const u = r.request().url();
      if(u.startsWith("file://")) return r.continue();
      if(u === "https://hub.test/h/blend/zeiten.json") return opt.hubZeiten ? r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(opt.hubZeiten) }) : r.fulfill({ status: 404, body: "" });
      return r.abort();
    });
    await p.goto("file://" + ADMIN);
    await p.waitForTimeout(600);
    await p.evaluate(() => { const sc = document.getElementById("scharf"); if(sc) sc.hidden = true; });
    await p.evaluate(z => {
      window.__stil = z.stil; window.__schreib = []; window.__nullZeilen = false;
      function kette(tab){
        const ruf = { schritte: [] };
        const px = new Proxy(function(){}, { get(_, k){
          if(k === "then") return (res, rej) => {
            let d = { data: [], error: null };
            const sel = (ruf.schritte.find(s => s[0] === "select") || [0, [""]])[1][0] || "";
            const upd = ruf.schritte.find(s => s[0] === "update");
            if(tab === "betrieb_mitglieder") d = { data: [{ rolle: "inhaber", betriebe: { id: "b1", slug: "blend", name: "Blend", bestell_pause: false, hub_texte: {},
              markenblatt: z.grund ? { zeiten: z.grund } : {}, hub_stil: JSON.parse(JSON.stringify(z.stil)) } }], error: null };
            else if(tab === "betriebe" && upd){
              window.__schreib.push(JSON.parse(JSON.stringify(upd[1][0])));
              if(window.__nullZeilen) d = { data: [], error: null };
              else { window.__stil = upd[1][0].hub_stil; d = { data: [{ id: "b1" }], error: null }; }
            } else if(tab === "betriebe" && /hub_stil/.test(sel)) d = { data: { hub_stil: JSON.parse(JSON.stringify(window.__stil)) }, error: null };
            return Promise.resolve(d).then(res, rej);
          };
          return (...a) => { ruf.schritte.push([k, a]); return px; };
        } });
        return px;
      }
      db = { from: kette, rpc: async () => ({ data: null, error: null }), channel: () => kette("kanal"), removeChannel: async () => {}, storage: { from: () => kette("speicher") },
        functions: { invoke: async () => ({ data: null, error: null }) },
        auth: { getSession: async () => ({ data: { session: null } }), getUser: async () => ({ data: { user: { id: "u1" } } }),
                onAuthStateChange: () => ({ data: { subscription: { unsubscribe(){} } } }) } };
      demo = false;
    }, { stil: stil || { fremd: "x" }, grund: opt.grund === undefined ? GRUND : opt.grund });
    await p.evaluate(async () => { document.getElementById("tor").hidden = true; await betriebWaehlen(); });
    if(licht) await p.evaluate(l => { EINST.licht = l; lichtAnwenden(); }, licht);
    await p.waitForTimeout(300);
    return { ctx, p, fehler };
  }
  {
    const { ctx, p, fehler } = await board(390);
    /* Zeile unter dem Bestellstopp (Samstag: 10:00 – 23:00 aus der Grundeinstellung) */
    const kurz = await p.evaluate(() => { const b = document.getElementById("bzKurz"); const r = b.getBoundingClientRect(); return { t: b.textContent.replace(/\s+/g, " ").trim(), h: r.height }; });
    pruef(/Bestellungen heute: 10:00 – 23:00/.test(kurz.t) && kurz.h >= 44, "Zeile unter dem Bestellstopp nennt das heutige Fenster, ≥ 44 px", kurz);
    await p.click("#bzKurz"); await p.waitForTimeout(300);
    pruef(await p.evaluate(() => document.getElementById("t-einstellungen").dataset.euOffen === "bzGruppe"), "Tipp auf die Zeile öffnet „Bestellzeiten“");
    await p.evaluate(() => document.querySelector('[data-tafel="bestellungen"]').click());
    await p.evaluate(() => document.querySelector('[data-tafel="einstellungen"]').click());
    await p.waitForTimeout(300);
    pruef(await gruppeZu(p, "#bzWoche"), "Voraussetzung: Kachel „Bestellzeiten“ öffnet die Gruppe (echter Tipp)");
    const mass = await p.evaluate(() => [...document.querySelectorAll("#bzGruppe input[type=time], #bzGruppe button")].filter(e => e.getClientRects().length)
      .map(e => { const r = e.getBoundingClientRect(); return { id: e.id || e.getAttribute("aria-label") || e.textContent.trim(), h: Math.round(r.height), fs: parseFloat(getComputedStyle(e).fontSize), feld: e.tagName === "INPUT" }; }));
    const klein = mass.filter(m => m.h < 44 || (m.feld && m.fs < 16));
    pruef(mass.length >= 20 && !klein.length, "Felder 16 px, alles ≥ 44 px (" + mass.length + " gemessen)", klein);
    const vor = await p.evaluate(() => [...document.querySelectorAll("#bzWoche [data-bz-tag]")].map(r => r.dataset.bzTag + ":" +
      (r.querySelector("[data-bz-ruhe]").getAttribute("aria-pressed") === "true" ? "Ruhe" : r.querySelector("[data-bz-von]").value + "-" + r.querySelector("[data-bz-bis]").value)));
    pruef(vor.join() === "1:Ruhe,2:11:00-22:00,3:11:00-22:00,4:11:00-22:00,5:11:00-23:00,6:10:00-23:00,0:10:00-18:00", "Woche vorbelegt aus der Grundeinstellung, Montag zuerst", vor);
    pruef(await p.isDisabled("#bzSichern"), "unverändert: „Speichern“ gesperrt");
    /* Freitag länger */
    await p.fill('[data-bz-tag="5"] [data-bz-bis]', "01:00");
    await p.click("#bzSichern"); await p.waitForTimeout(300);
    const w1 = await p.evaluate(() => window.__schreib[window.__schreib.length - 1]);
    const erw = GRUND.slice(); erw[5] = "11:00 – 01:00";
    pruef(w1 && Object.keys(w1).join() === "hub_stil" && JSON.stringify(w1.hub_stil.bestellzeiten) === JSON.stringify(erw) && w1.hub_stil.fremd === "x",
      "„Speichern“ schreibt NUR hub_stil.bestellzeiten, zusammengeführt", w1 && w1.hub_stil);
    pruef(await p.isDisabled("#bzSichern") && !(await p.isDisabled("#bzZurueck")), "danach: Speichern zu, „Zurück zur Grundeinstellung“ frei");
    /* Ungültig → Satz, nichts geschrieben */
    const vorher = await p.evaluate(() => window.__schreib.length);
    await p.click('[data-bz-tag="1"] [data-bz-ruhe]');
    await p.fill('[data-bz-tag="1"] [data-bz-von]', "12:00");
    await p.fill('[data-bz-tag="1"] [data-bz-bis]', "12:00");
    await p.click("#bzSichern"); await p.waitForTimeout(300);
    const satz = await p.textContent("#bzSatz");
    pruef(await p.evaluate(() => window.__schreib.length) === vorher && /Montag: Von und Bis sind gleich/.test(satz), "von = bis → Satz, nichts geschrieben", satz);
    /* Zurück zur Grundeinstellung */
    await p.click("#bzZurueck"); await p.waitForTimeout(300);
    const w2 = await p.evaluate(() => window.__schreib[window.__schreib.length - 1]);
    pruef(w2 && !("bestellzeiten" in w2.hub_stil) && w2.hub_stil.fremd === "x", "„Zurück zur Grundeinstellung“ nimmt den Schlüssel weg", w2 && w2.hub_stil);
    /* Nur heute */
    const hv = await p.evaluate(() => [document.getElementById("bzHeuteVon").value, document.getElementById("bzHeuteBis").value, document.getElementById("bzHeuteStand").textContent]);
    pruef(hv[0] === "10:00" && hv[1] === "23:00" && /Heute wie immer: 10:00 – 23:00/.test(hv[2]), "„Nur heute“ vorbelegt mit dem heutigen Fenster", hv);
    await p.click("#bzLaenger"); await p.click("#bzLaenger");
    await p.click("#bzFrueher");
    pruef(await p.evaluate(() => document.getElementById("bzHeuteBis").value + " " + document.getElementById("bzHeuteVon").value) === "01:00 09:00",
      "„1 Std länger“ zweimal → 01:00, „1 Std früher“ → 09:00");
    await p.click("#bzHeuteSetzen"); await p.waitForTimeout(300);
    const w3 = await p.evaluate(() => window.__schreib[window.__schreib.length - 1]);
    pruef(w3 && JSON.stringify(w3.hub_stil.heute) === JSON.stringify({ tag: "2026-10-10", von: "09:00", bis: "01:00" }) && w3.hub_stil.fremd === "x",
      "„Für heute übernehmen“ schreibt heute mit dem heutigen Datum", w3 && w3.hub_stil);
    const st = await p.evaluate(() => [document.getElementById("bzHeuteStand").textContent, document.getElementById("bzKurzText").textContent, document.getElementById("bzHeuteWeg").disabled]);
    pruef(/Heute geändert: 09:00 – 01:00 \(bis nach Mitternacht\)/.test(st[0]) && /09:00 – 01:00.*geändert/.test(st[1]) && st[2] === false, "Stand und Zeile unter dem Bestellstopp zeigen die Änderung", st);
    const heuteText = await p.evaluate(() => btHeuteText(new Date()));
    pruef(/09:00 – 01:00 \(heute geändert\)/.test(heuteText), "„Betrieb · heute geöffnet“ folgt", heuteText);
    await p.click("#bzHeuteWeg"); await p.waitForTimeout(300);
    const w4 = await p.evaluate(() => window.__schreib[window.__schreib.length - 1]);
    pruef(w4 && !("heute" in w4.hub_stil) && w4.hub_stil.fremd === "x", "„Heute wie immer“ nimmt den Schlüssel weg", w4 && w4.hub_stil);
    /* 0 Zeilen */
    await p.evaluate(() => { window.__nullZeilen = true; });
    await p.click("#bzLaenger"); await p.click("#bzHeuteSetzen"); await p.waitForTimeout(300);
    pruef(/Nur der Besitzer kann die Bestellzeiten ändern/.test(await p.textContent("#bzSatz")), "0 Zeilen → „Nur der Besitzer kann die Bestellzeiten ändern.“", await p.textContent("#bzSatz"));
    pruef(fehler.length === 0, "keine Skriptfehler", fehler.join(" | "));
    await ctx.close();
  }
  {
    /* gespeicherter Stand wird gezeigt (§8.1m), ungültiger gespeicherter Wert nicht */
    const a = await board(390, null, { bestellzeiten: Array(7).fill("08:00 – 20:00") });
    await a.p.evaluate(() => document.querySelector('[data-tafel="einstellungen"]').click());
    await gruppeZu(a.p, "#bzWoche");
    const v = await a.p.evaluate(() => [document.querySelector('[data-bz-tag="1"] [data-bz-von]').value, document.getElementById("bzHerkunft").textContent]);
    pruef(v[0] === "08:00" && /eigenen/.test(v[1]), "gespeicherte Woche wird gezeigt", v);
    await a.ctx.close();
    const b = await board(390, null, { bestellzeiten: Array(7).fill("<b>08:00</b>") });
    await b.p.evaluate(() => document.querySelector('[data-tafel="einstellungen"]').click());
    await gruppeZu(b.p, "#bzWoche");
    const w = await b.p.evaluate(() => [document.querySelector('[data-bz-tag="1"] [data-bz-ruhe]').getAttribute("aria-pressed"), document.getElementById("bzHerkunft").textContent]);
    pruef(w[0] === "true" && /Grundeinstellung/.test(w[1]), "ungültige gespeicherte Woche → Grundeinstellung", w);
    await b.ctx.close();
  }

  {
    /* Grundeinstellung (12.11., Foto: jeder Tag „Ruhetag“): Quelle ist ZUERST der Hub (zeiten.json), dann die Kopie in der
       Datenbank, sonst unbekannt — und unbekannt ist nie „Ruhetag“. */
    const HUB = ["10:30 – 00:30", "10:30 – 23:00", "10:30 – 23:00", "10:30 – 23:00", "10:30 – 23:00", "10:30 – 23:00", "10:30 – 00:30"];
    const woche = p => p.evaluate(() => [...document.querySelectorAll("#bzWoche [data-bz-tag]")].map(r => r.dataset.bzTag + ":" +
      (r.querySelector("[data-bz-ruhe]").getAttribute("aria-pressed") === "true" ? "Ruhe" : r.querySelector("[data-bz-von]").value + "-" + r.querySelector("[data-bz-bis]").value)).join());
    const oeffne = async p => { await p.evaluate(() => document.querySelector('[data-tafel="einstellungen"]').click()); await gruppeZu(p, "#bzWoche"); await p.waitForTimeout(250); };
    {
      const a = await board(390, null, null, { hubZeiten: HUB });
      await oeffne(a.p);
      const w = await woche(a.p);
      pruef(w === "1:10:30-23:00,2:10:30-23:00,3:10:30-23:00,4:10:30-23:00,5:10:30-23:00,6:10:30-00:30,0:10:30-00:30",
        "zeiten.json des Hubs schlägt die Kopie in der Datenbank", w);
      const t = await a.p.evaluate(() => [document.getElementById("bzKurzText").textContent, btHeuteText(new Date("2026-10-10T14:00:00"))]);
      pruef(/10:30 – 00:30/.test(t[0]) && /Samstag: 10:30 – 00:30/.test(t[1]), "Zeile unter dem Bestellstopp und „Betrieb · heute geöffnet“ nehmen dieselbe Quelle", t);
      pruef(await a.p.isDisabled("#bzSichern"), "unverändert: „Speichern“ gesperrt");
      await a.ctx.close();
    }
    for(const [name, grund] of [["ohne Kopie in der Datenbank", null], ["Kopie mit „—“ (wie das Gerüst)", Array(7).fill("—")]]){
      const a = await board(390, null, null, { grund, hubZeiten: null });
      await oeffne(a.p);
      const w = await woche(a.p);
      const z = await a.p.evaluate(() => [document.getElementById("bzHerkunft").textContent, document.getElementById("bzKurzText").textContent,
        document.getElementById("bzHeuteStand").textContent, btHeuteText(new Date("2026-10-10T14:00:00"))]);
      pruef(!/Ruhe/.test(w) && w.split(",").every(x => /:-$/.test(x)), name + ": kein Tag als „Ruhetag“, alle Felder leer und offen", w);
      pruef(/ließen sich nicht lesen/.test(z[0]) && !/Ruhetag/.test(z[1] + z[2] + z[3]), name + ": Satz statt „Ruhetag“ (Herkunft, Zeile, Nur heute, Betrieb)", z);
      /* Speichern erst, wenn die ganze Woche steht */
      await a.p.fill('[data-bz-tag="1"] [data-bz-von]', "10:00"); await a.p.fill('[data-bz-tag="1"] [data-bz-bis]', "20:00");
      const halb = await a.p.isDisabled("#bzSichern");
      for(const t of [2, 3, 4, 5, 6]){ await a.p.fill('[data-bz-tag="' + t + '"] [data-bz-von]', "10:00"); await a.p.fill('[data-bz-tag="' + t + '"] [data-bz-bis]', "20:00"); }
      await a.p.click('[data-bz-tag="0"] [data-bz-ruhe]');
      const voll = await a.p.isDisabled("#bzSichern");
      pruef(halb === true && voll === false, name + ": „Speichern“ erst, wenn jeder Tag eine Zeit oder „Ruhetag“ hat", { halb, voll });
      await a.ctx.close();
    }
    {
      /* „Ruhetag“ blendet die Felder aus und sagt es; Safari-Modell: nichts ragt aus der Karte, nichts liegt aufeinander */
      const a = await board(360, null, null, { safari: true });
      await oeffne(a.p);
      const r = await a.p.evaluate(() => {
        const zeile = document.querySelector('#bzWoche [data-bz-tag="1"]');
        const zu = { felder: getComputedStyle(zeile.querySelector(".bzfelder")).display, satz: !zeile.querySelector(".bzzu").hidden };
        const karte = document.getElementById("bzGruppe").getBoundingClientRect(), cs = getComputedStyle(document.getElementById("bzGruppe"));
        const l = karte.left + parseFloat(cs.paddingLeft) - 1, rr = karte.right - parseFloat(cs.paddingRight) + 1;
        const els = [...document.querySelectorAll("#bzGruppe input, #bzGruppe button")].filter(e => e.getClientRects().length);
        const raus = els.filter(e => { const q = e.getBoundingClientRect(); return q.left < l || q.right > rr; }).map(e => e.id || e.getAttribute("aria-label"));
        const auf = [];
        for(let i = 0; i < els.length; i++) for(let j = i + 1; j < els.length; j++){
          const x = els[i].getBoundingClientRect(), y = els[j].getBoundingClientRect();
          if(Math.min(x.right, y.right) - Math.max(x.left, y.left) > 1 && Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top) > 1) auf.push((els[i].id || els[i].getAttribute("aria-label")) + " × " + (els[j].id || els[j].getAttribute("aria-label")));
        }
        const zeitbreite = Math.round(document.querySelector('[data-bz-tag="2"] [data-bz-von]').getBoundingClientRect().width);
        return { zu, raus, auf, zeitbreite, n: els.length };
      });
      pruef(r.zu.felder === "none" && r.zu.satz, "„Ruhetag“ (Montag): keine leeren Felder, ein Satz", r.zu);
      pruef(r.n >= 20 && !r.raus.length && !r.auf.length, "Safari-Modell (Zeitfeld ≥ 180 px) bei 360 px: nichts ragt aus der Karte, nichts liegt aufeinander", { raus: r.raus, auf: r.auf, zeitbreite: r.zeitbreite });
      /* Überschrift der Unterseite: Fokus ja, Ring nein — auch nach einer Taste (Chromium zeigt den Ring dann wie Safari) */
      await a.p.keyboard.press("Shift");
      const ring = await a.p.evaluate(() => { const h = document.querySelector("#bzGruppe h2.etitel"); h.tabIndex = -1; h.focus(); const s = getComputedStyle(h);
        return { fokus: document.activeElement === h, outline: s.outlineStyle, schatten: s.boxShadow, fv: h.matches(":focus-visible") }; });
      pruef(ring.fokus && ring.fv && (ring.outline === "none" || ring.outline === "") && ring.schatten === "none", "Überschrift nach dem Öffnen: Fokus ja, kein Ring", ring);
      await a.ctx.close();
    }
  }
  {
    /* Maße und Kontrast */
    const kontrast = (a, b) => { const L = c => { const [r, g, bl] = c.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * r + .7152 * g + .0722 * bl; };
      const x = L(a), y = L(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
    for(const breite of [360, 1280]) for(const licht of ["dunkel", "hell"]){
      const { ctx, p } = await board(breite, licht);
      await p.evaluate(() => document.querySelector('[data-tafel="einstellungen"]').click());
      await gruppeZu(p, "#bzWoche");
      const m = await p.evaluate(() => {
        const farbe = s => { const c = document.createElement("canvas").getContext("2d"); c.fillStyle = s; c.fillRect(0, 0, 1, 1); return [...c.getImageData(0, 0, 1, 1).data]; };
        const grund = el => { let e = el; while(e){ const c = farbe(getComputedStyle(e).backgroundColor); if(c[3] > 200) return c.slice(0, 3); e = e.parentElement; } return farbe(getComputedStyle(document.body).backgroundColor).slice(0, 3); };
        const ueber = document.documentElement.scrollWidth - document.documentElement.clientWidth;
        const paare = [...document.querySelectorAll("#bzGruppe .bzname, #bzGruppe b, #bzGruppe .feld span, #bzHeuteStand, #bzHerkunft, #bzKurz span")].filter(e => e.getClientRects().length)
          .map(e => ({ t: e.textContent.trim().slice(0, 24), s: farbe(getComputedStyle(e).color).slice(0, 3), g: grund(e) }));
        return { ueber, paare };
      });
      const schlecht = m.paare.filter(x => kontrast(x.s, x.g) < 4.5).map(x => x.t + " " + kontrast(x.s, x.g).toFixed(2));
      pruef(m.ueber <= 0 && m.paare.length >= 10 && !schlecht.length, breite + " px " + licht + ": kein Überlauf, Schrift ≥ 4,5:1 (" + m.paare.length + " gemessen)", schlecht.join(", ") || m.ueber);
      await ctx.close();
    }
  }

  await browser.close();
  console.log("\n" + (f ? f + " von " + n + " Proben rot." : "Alle " + n + " Proben grün."));
  process.exit(f ? 1 : 0);
})();
