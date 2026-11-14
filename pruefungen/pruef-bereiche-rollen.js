/* ═══════════════════════════════════════════════════════════════
   pruef-bereiche-rollen.js — „Was Personal und Manager sehen“ (14.11.)
     NODE_PATH=$(npm root -g) node pruefungen/pruef-bereiche-rollen.js
     (ADMIN_DATEI=… für Gegenbeweise)

   Wunsch: „Der Betreiber soll einstellen können 1. welche Bereiche das
   Personal sehen darf und 2. welche Bereiche der Manager sehen darf.“
   Gespeichert in betriebe.team_modus.bereicheAus = { personal:[…],
   manager:[…] } (ausgeblendete Reiter). Keine Migration: die Spalte lesen
   Mitglieder, nicht anon; schreiben darf nur der Besitzer (Wache).

   Über den echten Weg (gestelltes db, betriebWaehlen()) geprüft:
   - Besitzer: Gruppe mit acht Schaltern (zweite Quelle: die Reiter der
     Leiste), ≥ 44 px; ohne Stand alles sichtbar und „Speichern“ zu; Personal
     und Manager getrennt; der letzte sichtbare Reiter lässt sich nicht
     ausschalten (Satz); „Speichern“ liest team_modus FRISCH und führt
     zusammen (an/art/dienst eines anderen Geräts bleiben), alles sichtbar →
     Schlüssel weg, 0 Zeilen → „Nur der Besitzer“; der Besitzer selbst sieht
     immer alle Reiter; „Bestellungen verteilen“ speichern lässt bereicheAus stehen.
   - Personal (team, kueche) und Manager: genau die eigenen ausgeblendeten
     Reiter fehlen in Leiste oben, Leiste unten und „Mehr“, die anderen
     stehen; ein Link/Aufruf auf einen ausgeblendeten Reiter landet auf dem
     ersten sichtbaren; war der Startreiter ausgeblendet, steht der erste
     sichtbare; die Liste der anderen Rolle wirkt nicht.
   - Unlesbar (Fehler beim Lesen), Unsinn, alles ausgeblendet → nichts
     ausgeblendet (§7).
   - 360/1280 px ohne Überlauf, Team: die Schalter sind nicht bedienbar.
   ═══════════════════════════════════════════════════════════════ */
const { chromium } = require("playwright");
const path = require("path");
const fs = require("fs");
const { gruppeZu } = require("./werkzeug/zentrale");

const OBEN = path.resolve(__dirname, "..");
const ADMIN = process.env.ADMIN_DATEI || path.join(OBEN, "seiten", "admin.html");
let n = 0, f = 0;
const pruef = (g, t, z) => { n++; if(!g) f++; console.log((g ? "  ok   " : "  FEHL ") + t + (z !== undefined ? "  → " + (typeof z === "string" ? z : JSON.stringify(z)) : "")); };

/* Zweite Quelle: die Reiter der Leiste oben, aus der Datei gelesen. */
const QUELLE = fs.readFileSync(ADMIN, "utf8");
const REITER = [...QUELLE.slice(QUELLE.indexOf('<nav role="tablist">'), QUELLE.indexOf("</nav>", QUELLE.indexOf('<nav role="tablist">'))).matchAll(/data-tafel="([a-z]+)"/g)].map(m => m[1]);

async function board(browser, o){
  const ctx = await browser.newContext({ viewport: { width: o.breite || 390, height: 900 } });
  const p = await ctx.newPage();
  const fehler = [];
  p.on("pageerror", e => fehler.push(String(e).slice(0, 160)));
  await p.route("**/*", r => r.request().url().startsWith("file://") ? r.continue() : r.abort());
  await p.goto("file://" + ADMIN);
  await p.waitForTimeout(600);
  await p.evaluate(() => { const sc = document.getElementById("scharf"); if(sc) sc.hidden = true; });
  await p.evaluate(z => {
    window.__tm = z.tm; window.__schreib = []; window.__nullZeilen = false; window.__lesefehler = z.lesefehler || false;
    function kette(tab){
      const ruf = { schritte: [] };
      const px = new Proxy(function(){}, { get(_, k){
        if(k === "then") return (res, rej) => {
          let d = { data: [], error: null };
          const sel = (ruf.schritte.find(s => s[0] === "select") || [0, [""]])[1][0] || "";
          const upd = ruf.schritte.find(s => s[0] === "update");
          if(tab === "betrieb_mitglieder") d = { data: [{ rolle: z.rolle, betriebe: { id: "b1", slug: "blend", name: "Blend", bestell_pause: false, hub_texte: {}, hub_stil: {} } }], error: null };
          else if(tab === "betriebe" && upd){
            window.__schreib.push(JSON.parse(JSON.stringify(upd[1][0])));
            if(window.__nullZeilen) d = { data: [], error: null };
            else { if(upd[1][0].team_modus) window.__tm = upd[1][0].team_modus; d = { data: [{ id: "b1" }], error: null }; }
          } else if(tab === "betriebe" && /team_modus/.test(sel)){
            d = window.__lesefehler ? { data: null, error: { message: "boom" } } : { data: { team_modus: window.__tm == null ? null : JSON.parse(JSON.stringify(window.__tm)) }, error: null };
          }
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
  }, o);
  await p.evaluate(async () => { document.getElementById("tor").hidden = true; await betriebWaehlen(); });
  await p.waitForTimeout(500);
  return { p, ctx, fehler };
}
const sichtbar = p => p.evaluate(() => {
  const da = sel => [...document.querySelectorAll(sel)].filter(b => !b.hidden && getComputedStyle(b).display !== "none").map(b => b.dataset.tafel);
  return { oben: da('nav[role=tablist] [data-tafel]'), unten: da("#befehlsleiste [data-tafel]"), mehr: da("#mehrfach [data-tafel]"),
    jetzt: (document.querySelector('nav[role=tablist] [aria-selected="true"]') || {}).dataset?.tafel,
    tafel: ([...document.querySelectorAll(".tafel")].find(t => !t.hidden) || {}).id };
});

(async () => {
  pruef(REITER.length === 8, "Voraussetzung: acht Reiter in der Leiste gelesen", REITER);
  const browser = await chromium.launch();

  console.log("\n══ Besitzer · Einstellung ══");
  {
    const b = await board(browser, { rolle: "inhaber", tm: { an: true, art: "hand", dienst: [1, 2] } });
    const p = b.p;
    await p.evaluate(() => document.querySelector('[data-tafel="einstellungen"]').click());
    await p.waitForTimeout(400);
    pruef(await gruppeZu(p, "#rsbListe"), "Voraussetzung: Unterseite „Was Personal und Manager sehen“ offen");
    const zeilen = await p.evaluate(() => [...document.querySelectorAll("#rsbListe [data-rsb]")].map(i => ({ id: i.dataset.rsb, an: i.checked,
      h: i.closest("label").getBoundingClientRect().height })));
    pruef(JSON.stringify(zeilen.map(z => z.id)) === JSON.stringify(REITER) && zeilen.every(z => z.an && z.h >= 44),
      "je Reiter der Leiste ein Schalter, alle an, ≥ 44 px", zeilen.map(z => z.id + " " + z.h));
    pruef(await p.evaluate(() => document.getElementById("rsbSichern").disabled), "ohne Änderung: „Speichern“ zu");
    const rolle = await p.evaluate(() => [...document.querySelectorAll("#rsbRolle [data-wahl]")].map(x => ({ w: x.dataset.wahl, c: x.getAttribute("aria-checked"), h: x.getBoundingClientRect().height })));
    pruef(rolle.length === 2 && rolle[0].c === "true" && rolle.every(x => x.h >= 44), "„Personal“ | „Manager“, Personal gewählt, ≥ 44 px", rolle);

    const kipp = async id => { await p.click('#rsbListe label:has([data-rsb="' + id + '"])'); await p.waitForTimeout(80); };
    await kipp("auswertung"); await kipp("einstellungen");
    pruef(await p.evaluate(() => document.querySelector('[data-rsb-wort="auswertung"]').textContent === "Ausgeblendet" && !document.getElementById("rsbSichern").disabled),
      "Personal: „Zahlen“ aus → „Ausgeblendet“, „Speichern“ frei");
    await p.click('#rsbRolle [data-wahl="manager"]'); await p.waitForTimeout(100);
    pruef(await p.evaluate(() => [...document.querySelectorAll("#rsbListe [data-rsb]")].every(i => i.checked)), "Manager getrennt: dort alles an");
    await kipp("reservierungen");
    /* Frisch gelesen: ein anderes Gerät hat inzwischen das Verteilen geändert. */
    await p.evaluate(() => { window.__tm = { an: false, art: "fair", dienst: [1, 2, 3], fremd: 1 }; });
    await p.click("#rsbSichern"); await p.waitForTimeout(400);
    const w1 = await p.evaluate(() => window.__schreib[window.__schreib.length - 1]);
    pruef(w1 && Object.keys(w1).join() === "team_modus" && w1.team_modus.an === false && w1.team_modus.art === "fair" && w1.team_modus.fremd === 1
      && JSON.stringify(w1.team_modus.bereicheAus) === JSON.stringify({ personal: ["auswertung", "einstellungen"], manager: ["reservierungen"] }),
      "„Speichern“: nur team_modus, frisch gelesen und zusammengeführt", w1);
    pruef(await p.evaluate(() => /Gespeichert/.test(document.getElementById("rsbSatz").textContent) && document.getElementById("rsbSichern").disabled), "Satz „Gespeichert“, danach zu");
    const sb = await sichtbar(p);
    pruef(sb.oben.length === 8 && sb.unten.length === 4 && sb.mehr.length === 4, "der Besitzer sieht weiter jeden Reiter", sb);

    /* Der letzte sichtbare bleibt. */
    await p.click('#rsbRolle [data-wahl="personal"]'); await p.waitForTimeout(100);
    for(const id of REITER.filter(x => x !== "auswertung" && x !== "einstellungen")) await kipp(id);
    const letzter = await p.evaluate(() => ({ an: [...document.querySelectorAll("#rsbListe [data-rsb]")].filter(i => i.checked).map(i => i.dataset.rsb),
      satz: document.getElementById("rsbSatz").textContent }));
    pruef(letzter.an.length === 1 && /Mindestens ein Bereich/.test(letzter.satz), "der letzte sichtbare Reiter bleibt an, mit Satz", letzter);

    /* Alles wieder sichtbar → Schlüssel weg. */
    for(const id of REITER) if(!(await p.isChecked('[data-rsb="' + id + '"]'))) await kipp(id);
    await p.click('#rsbRolle [data-wahl="manager"]'); await p.waitForTimeout(100);
    await kipp("reservierungen");
    await p.click("#rsbSichern"); await p.waitForTimeout(400);
    const w2 = await p.evaluate(() => window.__schreib[window.__schreib.length - 1]);
    pruef(w2 && !("bereicheAus" in w2.team_modus) && w2.team_modus.fremd === 1, "alles sichtbar: Schlüssel weg, der Rest bleibt", w2);

    await p.evaluate(() => { window.__nullZeilen = true; });
    await kipp("auswertung");
    await p.click("#rsbSichern"); await p.waitForTimeout(400);
    pruef(await p.evaluate(() => /Nur der Besitzer/.test(document.getElementById("rsbSatz").textContent)), "0 Zeilen → „Nur der Besitzer …“");
    await p.evaluate(() => { window.__nullZeilen = false; });

    /* „Bestellungen verteilen“ speichern lässt die Bereiche stehen. */
    await p.evaluate(() => { window.__tm = { an: false, art: "fair", dienst: [1], bereicheAus: { personal: ["auswertung"], manager: [] } }; });
    const vorher = await p.evaluate(() => window.__schreib.length);
    await p.evaluate(() => { document.getElementById("teamKnopf").click(); });
    await p.waitForTimeout(200);
    await p.evaluate(() => { document.getElementById("teamAn").click(); document.getElementById("teamSichern").click(); });
    await p.waitForTimeout(400);
    const w3 = await p.evaluate(() => window.__schreib[window.__schreib.length - 1]);
    pruef(await p.evaluate(() => window.__schreib.length) === vorher + 1 && w3 && w3.team_modus.art === "hand" && JSON.stringify(w3.team_modus.bereicheAus) === JSON.stringify({ personal: ["auswertung"], manager: [] }),
      "„Bestellungen verteilen“ speichern: bereicheAus bleibt", w3);
    pruef(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "390 px: kein Überlauf");
    pruef(!b.fehler.length, "keine Skriptfehler", b.fehler.join(" | "));
    await b.ctx.close();
  }
  {
    const b = await board(browser, { rolle: "inhaber", breite: 1280, tm: { bereicheAus: { personal: ["auswertung"], manager: ["einstellungen"] } } });
    await b.p.evaluate(() => document.querySelector('[data-tafel="einstellungen"]').click()); await b.p.waitForTimeout(300);
    await gruppeZu(b.p, "#rsbListe");
    const r = await b.p.evaluate(() => ({ aus: [...document.querySelectorAll("#rsbListe [data-rsb]")].filter(i => !i.checked).map(i => i.dataset.rsb),
      ueber: document.documentElement.scrollWidth > innerWidth }));
    pruef(JSON.stringify(r.aus) === '["auswertung"]' && !r.ueber, "1280 px: gespeicherter Stand für Personal gezeigt, kein Überlauf", r);
    const sb = await sichtbar(b.p);
    pruef(sb.oben.length === 8, "Besitzer sieht weiter jeden Reiter, auch mit gespeicherten Sperren", sb.oben);
    await b.ctx.close();
  }

  console.log("\n══ Personal und Manager ══");
  const TM = { an: false, art: "fair", bereicheAus: { personal: ["auswertung", "startseite", "einstellungen"], manager: ["reservierungen"] } };
  for(const [rolle, soll] of [["team", TM.bereicheAus.personal], ["kueche", TM.bereicheAus.personal], ["manager", TM.bereicheAus.manager]]){
    const b = await board(browser, { rolle, tm: TM });
    const s = await sichtbar(b.p);
    const alle = s.oben.concat(s.unten, s.mehr);
    pruef(soll.every(x => !alle.includes(x)) && REITER.filter(x => !soll.includes(x)).every(x => s.oben.includes(x)),
      rolle + ": genau die eigenen ausgeblendeten Reiter fehlen (oben, unten, „Mehr“)", s);
    await b.p.evaluate(z => tafelZeigen(z), soll[0]); await b.p.waitForTimeout(200);
    const s2 = await sichtbar(b.p);
    pruef(!soll.includes(s2.jetzt) && s2.tafel === "t-" + s2.jetzt, rolle + ": Aufruf eines ausgeblendeten Reiters landet auf einem sichtbaren", s2);
    pruef(!b.fehler.length, rolle + ": keine Skriptfehler", b.fehler.join(" | "));
    if(rolle === "team"){
      await b.p.evaluate(() => { RSB = rsbSauber({ personal: [] }); rsbAnwenden(); });
      await b.p.evaluate(() => document.querySelector('nav[role=tablist] [data-tafel="einstellungen"]').click()); await b.p.waitForTimeout(300);
      await gruppeZu(b.p, "#rsbListe");
      pruef(await b.p.evaluate(() => { const i = document.querySelector("#rsbListe [data-rsb]"); return !!i && !!i.closest("[inert]"); }), "team: die Schalter sind nicht bedienbar (inert)");
    }
    await b.ctx.close();
  }
  {
    const b = await board(browser, { rolle: "team", tm: { bereicheAus: { personal: ["bestellungen"] } } });
    const s = await sichtbar(b.p);
    pruef(s.jetzt === "speisekarte" && s.tafel === "t-speisekarte", "Startreiter ausgeblendet → der erste sichtbare steht", s);
    await b.ctx.close();
  }

  console.log("\n══ Rückfall (§7) ══");
  for(const [name, o] of [["Lesefehler", { tm: TM, lesefehler: true }],
    ["Unsinn", { tm: { bereicheAus: { personal: "auswertung", manager: [1, "x", "__proto__"] } } }],
    ["alles ausgeblendet", { tm: { bereicheAus: { personal: REITER.slice() } } }],
    ["Liste statt Objekt", { tm: { bereicheAus: ["auswertung"] } }]]){
    const b = await board(browser, Object.assign({ rolle: "team" }, o));
    const s = await sichtbar(b.p);
    pruef(s.oben.length === 8, "team · " + name + ": nichts ausgeblendet", s.oben);
    await b.ctx.close();
  }

  await browser.close();
  console.log("\n" + (f ? f + " von " + n + " Proben rot." : "Alle " + n + " Proben grün."));
  process.exit(f ? 1 : 0);
})();
