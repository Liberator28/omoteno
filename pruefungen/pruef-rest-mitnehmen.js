/* ═══════════════════════════════════════════════════════════════
   pruef-rest-mitnehmen.js — „Rest zum Mitnehmen“ (11.11.)
     NODE_PATH=$(npm root -g) node pruefungen/pruef-rest-mitnehmen.js
     (braucht dist/; HUB_DIST=… und ADMIN_DATEI=… für Gegenbeweise)

   Wunsch: „Man soll als Gast angeben können, ob man den Rest zum
   Mitnehmen haben möchte; der Kunde kann es als Option anbieten und an
   oder aus schalten.“ Gebaut als Serviceruf (Text in p_notiz wie
   „Wasser“/„Besteck“) — keine Spalte, keine Migration. Schalter:
   hub_stil.restMitnehmen, Board → Einstellungen → Bestellstand beim Gast.

   Geprüft:
   - Hub, zwei Häuser: ohne Wahl und bei jedem Nicht-true-Wert („true“
     als Text, 1, {}) kein Ruf „Rest“ und kein Knopf im Bestellpass; die
     anderen Gründe bleiben (zweite Quelle: SERVICE.rufe ohne „rest“).
   - Mit true: Knopf ≥ 44 px, Text übersetzt (en), echter Tipp + „Bescheid
     geben“ schickt GENAU den Satz als p_notiz an bestellung_aufgeben.
   - Bestellpass am Tisch: Knopf „Rest zum Mitnehmen“ ≥ 44 px, Tipp führt
     zu „Service rufen“ mit vorgewähltem „Rest“; ohne Tisch kein Knopf.
   - Board: Schalter in „Bestellstand beim Gast“, ohne Wahl aus, Tipp
     schreibt restMitnehmen:true frisch gelesen und zusammengeführt, aus
     nimmt den Schlüssel weg, 0 Zeilen → „Nur der Besitzer“, Schalter
     springt zurück; gespeicherter Stand wird gezeigt.
   ═══════════════════════════════════════════════════════════════ */
const { chromium } = require("playwright");
const path = require("path");
const fs = require("fs");
const { oeffneHub } = require("./werkzeug/start-hub");
const { gruppeZu } = require("./werkzeug/zentrale");

const OBEN = path.resolve(__dirname, "..");
const DIST = process.env.HUB_DIST || path.join(OBEN, "dist");
const ADMIN = process.env.ADMIN_DATEI || path.join(OBEN, "seiten", "admin.html");
const SATZ = "Den Rest bitte zum Mitnehmen einpacken";

let n = 0, f = 0;
const pruef = (g, t, z) => { n++; if(!g) f++; console.log((g ? "  ok   " : "  FEHL ") + t + (z !== undefined ? "  → " + (typeof z === "string" ? z : JSON.stringify(z)) : "")); };

(async () => {
  const browser = await chromium.launch();
  const rpcFang = async p => {
    p.__rpc = [];
    await p.route("**/rest/v1/rpc/bestellung_aufgeben", r => {
      p.__rpc.push(r.request().postData() || "");
      return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ id: "z1", gast_kennung: "q1" }) });
    });
  };
  const auf = o => oeffneHub(browser, Object.assign({ dist: DIST, uhr: "2026-10-10T14:00:00", routen: rpcFang }, o));
  const rufe = p => p.evaluate(() => [...document.querySelectorAll("#inhalt [data-ruf]")].map(b => b.dataset.ruf));

  console.log("\n══ Hub · aus ══");
  for(const haus of ["chocolamour", "blend"]){
    for(const [name, wert] of [["ohne Wahl", undefined], ["„true“ als Text", "true"], ["1", 1], ["{}", {}]]){
      const h = await auf({ haus, hash: "#/service", hubstil: wert === undefined ? {} : { restMitnehmen: wert } });
      const r = await rufe(h.p);
      const soll = await h.p.evaluate(() => SERVICE.rufe.filter(x => x.id !== "rest").map(x => x.id));
      pruef(r.length >= 3 && !r.includes("rest") && JSON.stringify(r) === JSON.stringify(soll), haus + " · " + name + ": kein „Rest“, alle anderen Gründe da", r);
      await h.ctx.close();
    }
  }

  console.log("\n══ Hub · an ══");
  for(const haus of ["chocolamour", "blend"]){
    const h = await auf({ haus, hash: "#/service", hubstil: { restMitnehmen: true } });
    const r = await rufe(h.p);
    pruef(r.includes("rest"), haus + ": Ruf „Rest“ steht da", r);
    const k = await h.p.evaluate(() => { const b = document.querySelector('#inhalt [data-ruf="rest"]'); if(!b) return null;
      const q = b.getBoundingClientRect(); return { h: q.height, w: q.width, t: b.textContent.trim(), svg: !!b.querySelector("svg") }; });
    pruef(k && k.h >= 44 && k.w >= 44 && k.t === SATZ && k.svg, haus + ": Knopf ≥ 44 px mit Satz und Zeichen", k);
    await h.p.click('#inhalt [data-ruf="rest"]'); await h.p.waitForTimeout(150);
    pruef(await h.p.evaluate(() => !!document.querySelector('#inhalt [data-ruf="rest"].an')), haus + ": Tipp wählt „Rest“");
    await h.p.fill("#sTisch", "7").catch(() => {});
    await h.p.click('#inhalt [data-aktion="service"]'); await h.p.waitForTimeout(600);
    const body = h.p.__rpc.map(x => { try{ return JSON.parse(x); }catch(e){ return {}; } }).pop() || {};
    pruef(body.p_notiz === SATZ && body.p_quelle === "service" && String(body.p_tisch || body.p_tischnummer || "").indexOf("7") >= 0,
      haus + ": „Bescheid geben“ schickt genau den Satz als Serviceruf", { notiz: body.p_notiz, quelle: body.p_quelle, tisch: body.p_tisch || body.p_tischnummer });
    pruef(h.fehler.length === 0, haus + ": keine Skriptfehler", h.fehler.join(" | "));
    await h.ctx.close();
  }
  {
    const h = await auf({ haus: "blend", hash: "#/service", hubstil: { restMitnehmen: true }, sprache: "en" });
    const t = await h.p.evaluate(() => { const b = document.querySelector('#inhalt [data-ruf="rest"]'); return b ? b.textContent.trim() : ""; });
    pruef(t === "Please pack the rest to take away", "Englisch übersetzt", t);
    await h.ctx.close();
  }

  console.log("\n══ Bestellpass ══");
  const pass = async (stil, tisch) => {
    const h = await auf({ haus: "blend", hubstil: stil });
    await h.p.evaluate(t => { letzteBestellung = { nummer: "abc", tagesnummer: "17", tisch: t, posten: [{ n: "Waffel Classic", m: 1 }], summe: 8.5 };
      location.hash = "#/bestellt"; }, tisch);
    await h.p.waitForTimeout(400);
    return h;
  };
  {
    const h = await pass({ restMitnehmen: true }, "5");
    const k = await h.p.evaluate(() => { const a = document.querySelector('#inhalt [data-ruf-vorwahl="rest"]'); if(!a) return null;
      return { h: a.getBoundingClientRect().height, t: a.textContent.trim(), href: a.getAttribute("href") }; });
    pruef(k && k.h >= 44 && k.t === "Rest zum Mitnehmen" && k.href === "#/service", "am Tisch: Knopf „Rest zum Mitnehmen“ ≥ 44 px", k);
    if(k){
      await h.p.click('#inhalt [data-ruf-vorwahl="rest"]'); await h.p.waitForTimeout(500);
      const s = await h.p.evaluate(() => ({ hash: location.hash, an: (document.querySelector("#inhalt .rufknopf.an") || {}).dataset }));
      pruef(s.hash === "#/service" && s.an && s.an.ruf === "rest", "Tipp führt zu „Service rufen“ mit vorgewähltem „Rest“", s);
      /* Die Vorwahl gilt einmal: zurück und erneut auf „Service rufen“ → nichts gewählt. */
      await h.p.evaluate(() => { location.hash = "#/"; }); await h.p.waitForTimeout(300);
      await h.p.evaluate(() => { location.hash = "#/service"; }); await h.p.waitForTimeout(300);
      pruef(await h.p.evaluate(() => !document.querySelector("#inhalt .rufknopf.an")), "die Vorwahl gilt nur einmal");
    }
    await h.ctx.close();
  }
  {
    const h = await pass({ restMitnehmen: true }, "");
    pruef(await h.p.evaluate(() => !document.querySelector('[data-ruf-vorwahl]')), "ohne Tisch: kein Knopf");
    await h.ctx.close();
    const h2 = await pass({}, "5");
    pruef(await h2.p.evaluate(() => !document.querySelector('[data-ruf-vorwahl]') && !!document.querySelector('#inhalt a[href="#/service"]')),
      "aus: kein Knopf, „Personal rufen“ bleibt");
    await h2.ctx.close();
  }

  console.log("\n══ Board ══");
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 900 } });
    const p = await ctx.newPage();
    const fehler = [];
    p.on("pageerror", e => fehler.push(String(e).slice(0, 160)));
    await p.route("**/*", r => r.request().url().startsWith("file://") ? r.continue() : r.abort());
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
              hub_stil: JSON.parse(JSON.stringify(z.cache)) } }], error: null };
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
    }, { stil: { vibration: true, fremd: "x", neu: 1 }, cache: { vibration: true, fremd: "x" } });
    await p.evaluate(async () => { document.getElementById("tor").hidden = true; await betriebWaehlen(); });
    await p.waitForTimeout(300);
    await p.evaluate(() => document.querySelector('[data-tafel="einstellungen"]').click());
    await p.waitForTimeout(400);
    pruef(await gruppeZu(p, "#vzRest"), "Voraussetzung: Unterseite „Bestellstand beim Gast“ offen");
    const zeile = await p.evaluate(() => { const l = document.querySelector("label.ezeile:has(#vzRest)"); if(!l) return null;
      return { h: l.getBoundingClientRect().height, t: l.querySelector("b").textContent, an: document.getElementById("vzRest").checked }; });
    pruef(zeile && zeile.h >= 44 && zeile.t === "Rest zum Mitnehmen anbieten" && zeile.an === false, "Schalter da, ≥ 44 px, ohne Wahl aus", zeile);
    await p.click("label.ezeile:has(#vzRest)"); await p.waitForTimeout(300);
    const w1 = await p.evaluate(() => window.__schreib[window.__schreib.length - 1]);
    pruef(w1 && Object.keys(w1).join() === "hub_stil" && w1.hub_stil.restMitnehmen === true && w1.hub_stil.vibration === true && w1.hub_stil.fremd === "x" && w1.hub_stil.neu === 1,
      "an: schreibt restMitnehmen:true, frisch gelesen und zusammengeführt", w1 && w1.hub_stil);
    pruef(await p.isChecked("#vzRest"), "Schalter steht an");
    await p.click("label.ezeile:has(#vzRest)"); await p.waitForTimeout(300);
    const w2 = await p.evaluate(() => window.__schreib[window.__schreib.length - 1]);
    pruef(w2 && !("restMitnehmen" in w2.hub_stil) && w2.hub_stil.vibration === true, "aus: Schlüssel weg, der Rest bleibt", w2 && w2.hub_stil);
    await p.evaluate(() => { window.__nullZeilen = true; });
    await p.click("label.ezeile:has(#vzRest)"); await p.waitForTimeout(300);
    const satz = await p.evaluate(() => (document.getElementById("meldung") || {}).textContent || "");
    pruef(/Nur der Besitzer/.test(satz) && !(await p.isChecked("#vzRest")), "0 Zeilen → Satz, Schalter springt zurück", satz);
    pruef(fehler.length === 0, "keine Skriptfehler", fehler.join(" | "));
    await ctx.close();
  }
  {
    /* Gespeicherter Stand wird gezeigt (§8.1m). */
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const p = await ctx.newPage();
    await p.route("**/*", r => r.request().url().startsWith("file://") ? r.continue() : r.abort());
    await p.goto("file://" + ADMIN); await p.waitForTimeout(600);
    await p.evaluate(() => { document.getElementById("tor").hidden = true; const sc = document.getElementById("scharf"); if(sc) sc.hidden = true;
      meineBetriebe = [{ id: "b1", name: "Blend", hub_stil: { restMitnehmen: true } }]; betriebId = "b1"; vzZeichnen(); });
    pruef(await p.evaluate(() => document.getElementById("vzRest").checked), "gespeichertes true → Schalter an");
    await p.evaluate(() => { meineBetriebe[0].hub_stil = { restMitnehmen: "true" }; vzZeichnen(); });
    pruef(await p.evaluate(() => !document.getElementById("vzRest").checked), "„true“ als Text → Schalter aus (wie im Hub)");
    await ctx.close();
  }

  await browser.close();
  console.log("\n" + (f ? f + " von " + n + " Proben rot." : "Alle " + n + " Proben grün."));
  process.exit(f ? 1 : 0);
})();
