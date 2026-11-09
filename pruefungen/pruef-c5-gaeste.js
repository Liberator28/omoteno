/* ═══════════════════════════════════════════════════════════════════
   PRÜFUNG · Gast-Hub gestalten · Foodroulette, Ihre Worte, Texte — Block C5b (08.11.)

     NODE_PATH=$(npm root -g) node pruefungen/pruef-c5-gaeste.js   (braucht dist/)
     ADMIN_DATEI=… / HUB_DIST=… für Gegenbeweise auf Kopien

   Hub (hub_stil.frOhne, frBeliebt, frStart, gruss):
     · ohne Wahl und mit ungültigen Werten: dieselben Kandidaten, dieselben Lust-Chips, dieselbe Startansicht, derselbe Gruß;
     · frOhne nimmt Kategorien vom Rad UND aus den Lust-Chips; bliebe weniger als zwei, gilt die Wahl nicht (§7);
     · frBeliebt: „Beliebt“ zieht doppelt so oft — gemessen über 4000 Züge, mit Gegenfall; die Daten sind so gebaut,
       dass NUR diese Regel zwischen den beiden Anteilen steht (§8.1g F);
     · frStart: „Karten“ gilt beim ersten Besuch, die gemerkte Wahl des Gastes schlägt sie;
     · Sondergruß nur im Zeitraum (beide Tage, einschließlich), sonst der normale Gruß; < > fallen weg.
   Board, mit gestelltem db und dem echten Hub im Rahmen:
     · Foodroulette: Kategorien als Chips (Namen nur Text), gespeicherter Stand gewählt, ein Tipp ändert die Vorschau,
       nichts geschrieben, „Speichern“ frisch gelesen und zusammengeführt, Vorgaben fallen weg, 0 Zeilen → Satz,
       ungelesen zu;
     · Ihre Worte: Beispielsatz füllt das Feld wie Tippen (Vorschau folgt), Sondergruß in der Vorschau sofort, speichern
       mit Prüfung (bis vor von → Satz, nichts geschrieben), entfernen; Vorschau auf Englisch nur im Rahmen;
     · Texte: Ersetzen nur in eigenen Texten, erst beim zweiten Tipp, Ergebnis als Entwurf; CSV mit Formelschutz;
     · 44 px, 16 px, 360/1280 px ohne Überlauf.
   ═══════════════════════════════════════════════════════════════════ */
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const { oeffneHub, BETRIEB } = require("./werkzeug/start-hub");
const { gruppeZu } = require("./werkzeug/zentrale");

const OBEN = path.resolve(__dirname, "..");
const ADMIN = process.env.ADMIN_DATEI || path.join(OBEN, "seiten", "admin.html");
const DIST = process.env.HUB_DIST || path.join(OBEN, "dist");
const BASIS = "https://omoteno.test/h/";

let n = 0, f = 0;
function pruef(b, t, d) {
  n++; if (!b) f++;
  console.log((b ? "  ok   " : "  FEHL ") + t + (d !== undefined ? "  → " + (typeof d === "string" ? d : JSON.stringify(d)).slice(0, 260) : ""));
}
/* Banane ist „Beliebt“ (die Spalte beliebt=true), Waffel und Cola nicht. */
const zeilen = z => z.map(x => x.id === "g1" ? Object.assign({}, x, { beliebt: true }) : x);

(async () => {
  const browser = await chromium.launch();
  const auf = o => oeffneHub(browser, Object.assign({ dist: DIST, zeilen }, o));
  const stand = p => p.evaluate(() => ({ kand: edKandidaten().map(e => e.n).sort().join("|"), lust: ehLustHTML(), modus: frModus, gruss: wkGrussText(),
    ohne: frOhneListe(), beliebt: frBeliebtAn(), start: frStartWahl() }));

  console.log("\n══ 1 · Hub ohne Wahl und mit ungültigen Werten ══");
  for (const haus of ["chocolamour", "blend", "nordstern", "minhkeey", "piugusto"]) {
    const a = await auf({ haus, hash: "#/entdecken" });
    const s0 = await stand(a.p); await a.ctx.close();
    pruef(s0.kand.length > 0 && s0.modus === "rad" && !s0.ohne.length && !s0.beliebt, haus + ": Voraussetzung ohne Wahl: Kandidaten da, Glücksrad", s0.kand.slice(0, 80));
    for (const ung of [{ frOhne: "Süßes", frBeliebt: "true", frStart: "Karten", gruss: "Frohes Fest" },
                       { frOhne: [1, {}, null], frBeliebt: 1, frStart: ["karten"], gruss: { text: "X", von: "morgen", bis: "2026-13-01" } },
                       { frOhne: { "0": "Süßes" }, frStart: "__proto__", gruss: { text: "X", von: "2026-10-12", bis: "2026-10-01" } }]) {
      const b = await auf({ haus, hash: "#/entdecken", hubstil: ung });
      const s1 = await stand(b.p); await b.ctx.close();
      pruef(JSON.stringify(s0) === JSON.stringify(s1), haus + ": " + JSON.stringify(ung).slice(0, 60) + " ändert nichts", JSON.stringify(s0) === JSON.stringify(s1) ? "" : [s0, s1]);
    }
  }

  console.log("\n══ 2 · Kategorien nicht aufs Rad ══");
  {
    /* Die Erwartung kommt aus der Seite selbst (zweite Quelle: alleKarten), nicht aus einer Liste in der Probe. */
    const h0 = await auf({ haus: "blend", hash: "#/entdecken" });
    const quelle = await h0.p.evaluate(() => { const g = {}; alleKarten().forEach(([k, d]) => d.forEach(gr => gr.eintraege.forEach(e => {
      if (e.p !== "–" && !FR_KEIN_GERICHT.test(e.n)) (g[gr.gruppe] = g[gr.gruppe] || []).push(e.n); }))); return g; });
    const s0 = await stand(h0.p); await h0.ctx.close();
    pruef(quelle["Getränke"] && quelle["Getränke"].includes("Cola") && /Cola/.test(s0.kand), "Voraussetzung: ohne Wahl ist Cola (Getränke) ein Kandidat", Object.keys(quelle));
    const ohneGetr = Object.keys(quelle).filter(k => k !== "Getränke").flatMap(k => quelle[k]).sort().join("|");
    const h = await auf({ haus: "blend", hash: "#/entdecken", hubstil: { frOhne: ["Getränke"] } });
    const s = await stand(h.p);
    pruef(s.kand === ohneGetr, "„Getränke“ ausgeschlossen: genau die Gerichte der anderen Kategorien bleiben", s.kand.slice(0, 120));

    const rad = await h.p.evaluate(() => { frFuellen(); return [...new Set(frFelder)]; });
    pruef(rad.length >= 2 && !rad.some(x => quelle["Getränke"].includes(x)), "das Rad trägt kein Getränk", rad);
    await h.ctx.close();
    /* Lust-Chips: nur eine Kategorie mit mindestens zwei Gerichten HAT einen Chip — an ihr wird gemessen (§8.1g). */
    const chipKat = Object.keys(quelle).find(k => quelle[k].length >= 2 && k !== "Süßes");
    pruef(!!chipKat && s0.lust.indexOf(">" + chipKat + "<") >= 0, "Voraussetzung: ohne Wahl hat „" + chipKat + "“ einen Lust-Chip");
    const hc = await auf({ haus: "blend", hash: "#/entdecken", hubstil: { frOhne: [chipKat] } });
    const sc = await stand(hc.p); await hc.ctx.close();
    pruef(sc.lust.indexOf(">" + chipKat + "<") < 0 && sc.lust.indexOf(">Süßes<") >= 0, "ausgeschlossen: kein Lust-Chip „" + chipKat + "“, „Süßes“ bleibt",
      sc.lust.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").slice(0, 160));
    /* Alle Kategorien bis auf eine mit EINEM Gericht ausgeschlossen: es blieben weniger als zwei → die Wahl gilt nicht. */
    const eins = Object.keys(quelle).find(k => quelle[k].length === 1);
    const alleAusser = Object.keys(quelle).filter(k => k !== eins).slice(0, 20);
    pruef(!!eins && Object.keys(quelle).length <= 21, "Voraussetzung: eine Kategorie mit genau einem Gericht", eins);
    const h2 = await auf({ haus: "blend", hash: "#/entdecken", hubstil: { frOhne: alleAusser } });
    const s2 = await stand(h2.p); await h2.ctx.close();
    pruef(s2.kand === s0.kand, "bliebe nur ein Gericht übrig, gilt die Wahl nicht — alle Kandidaten bleiben", s2.kand.slice(0, 80));
  }

  console.log("\n══ 3 · Beliebtes doppelt so oft ══");
  {
    const anteil = async st => { const h = await auf({ haus: "blend", hash: "#/entdecken", hubstil: st });
      const r = await h.p.evaluate(() => { frFelder = ["Banane Erdbeere", "Waffel Classic"];
        const top = findeGericht("Banane Erdbeere").top === true, probiert = probiertLaden().length;
        let b = 0; for (let i = 0; i < 4000; i++) if (ehZiehen("").n === "Banane Erdbeere") b++;
        return { top, probiert, anteil: b / 4000 }; });
      await h.ctx.close(); return r; };
    const ohne = await anteil({}), mit = await anteil({ frBeliebt: true });
    pruef(ohne.top && ohne.probiert === 0, "Voraussetzung: Banane trägt „Beliebt“, der Gast hat nichts probiert", ohne);
    pruef(ohne.anteil > 0.62 && ohne.anteil < 0.71, "ohne Wahl: Banane in etwa 2 von 3 Zügen (Gewicht 2:1)", ohne.anteil);
    pruef(mit.anteil > 0.76 && mit.anteil < 0.84, "mit Wahl: Banane in etwa 4 von 5 Zügen (Gewicht 4:1)", mit.anteil);
  }

  console.log("\n══ 4 · Startansicht ══");
  {
    const h = await auf({ haus: "blend", hash: "#/entdecken", hubstil: { frStart: "karten" } });
    const r = await h.p.evaluate(() => ({ modus: frModus, wahl: (document.getElementById("frWahl") || {}).dataset ? document.getElementById("frWahl").dataset.wahl : null,
      karten: !!document.getElementById("edFlaeche") || !!document.querySelector(".ed-seite .leer"), schl: FR_MODUS_SCHLUESSEL, gemerkt: localStorage.getItem(FR_MODUS_SCHLUESSEL) }));
    pruef(r.modus === "karten" && r.wahl === "karten" && r.karten && r.gemerkt === null, "erster Besuch: Karten wischen, nichts im Gerät gemerkt", r);
    await h.ctx.close();
    const g = await auf({ haus: "blend", hash: "#/entdecken", hubstil: { frStart: "karten" }, initSkript: "try{ localStorage.setItem('omoteno-fr-modus-blend', 'rad'); }catch(e){}" });
    const r2 = await g.p.evaluate(() => ({ modus: frModus, schl: FR_MODUS_SCHLUESSEL }));
    await g.ctx.close();
    pruef(r2.schl === "omoteno-fr-modus-blend" && r2.modus === "rad", "die gemerkte Wahl des Gastes („Rad“) schlägt die des Hauses", r2);
  }

  console.log("\n══ 5 · Sondergruß ══");
  {
    const gruss = async g => { const h = await auf({ haus: "blend", hubstil: g ? { gruss: g } : {} }); const r = await h.p.evaluate(() => wkGrussText()); await h.ctx.close(); return r; };
    const normal = await gruss(null);
    pruef(normal.length > 3, "Voraussetzung: der normale Gruß", normal);
    pruef(await gruss({ text: "Frohes <b>Fest</b>", von: "2026-10-09", bis: "2026-10-10" }) === "Frohes bFest/b", "heute = letzter Tag: Sondergruß, < > fallen weg");
    pruef(await gruss({ text: "Frohes Fest", von: "2026-10-10", bis: "2026-10-10" }) === "Frohes Fest", "von = bis = heute: Sondergruß");
    pruef(await gruss({ text: "Frohes Fest", von: "2026-10-11", bis: "2026-10-20" }) === normal, "vor dem Zeitraum: der normale Gruß");
    pruef(await gruss({ text: "Frohes Fest", von: "2026-10-01", bis: "2026-10-09" }) === normal, "nach dem Zeitraum: der normale Gruß");
    pruef(await gruss({ text: "Frohes Fest", von: "2026-10-01" }) === normal, "ohne zweiten Tag: der normale Gruß");
    pruef(await gruss({ text: "   ", von: "2026-10-01", bis: "2026-10-20" }) === normal, "leerer Text: der normale Gruß");
  }

  console.log("\n══ 6 · Board ══");
  const STIL = { frOhne: ["Getränke"], frBeliebt: true, emoji: true, fremd: { a: 1 }, gruss: { text: "Alt", von: "2026-12-20", bis: "2026-12-26" } };
  const TEXTE = { eigen: { "Zur Startseite": { de: "Zurück zum Start" }, "Bestellen": { de: "=HYPERLINK(1)", en: "Order" } } };
  const GERICHTE = [{ id: "g1", name: "Banane", kategorie: "Süßes", karte: "speisekarte", preis: 9 },
                    { id: "g2", name: "Cola", kategorie: "Getränke", karte: "speisekarte", preis: 3 },
                    { id: "g3", name: "Sauce", kategorie: '<img src=x onerror="window.__x=1">', karte: "speisekarte", preis: 1 }];
  const oeffne = async (breite, zeilenZurueck) => {
    const ctx = await browser.newContext({ viewport: { width: breite, height: 900 }, acceptDownloads: true });
    const p = await ctx.newPage();
    const fehler = [];
    p.on("pageerror", e => fehler.push(String(e).slice(0, 160)));
    await p.addInitScript(b => { window.HUB_VORSCHAU_BASIS = b; Element.prototype.requestFullscreen = function () { return Promise.resolve(); }; }, BASIS);
    await p.route("**/*", r => {
      const u = r.request().url();
      if (u.startsWith("file://")) return r.continue();
      if (u === BASIS + "blend/") return r.fulfill({ status: 200, contentType: "text/html; charset=utf-8", headers: { "Access-Control-Allow-Origin": "*" },
        body: fs.readFileSync(path.join(DIST, "blend", "index.html"), "utf8") });
      return r.fulfill({ status: 200, contentType: "application/json", headers: { "Access-Control-Allow-Origin": "*" }, body: "[]" });
    });
    await p.goto("file://" + ADMIN);
    await p.waitForTimeout(600);
    await p.evaluate(([bb, z]) => {
      window.__updates = []; window.__stil = JSON.parse(JSON.stringify(bb.hub_stil));
      function kette(tab) {
        const ruf = { schritte: [] };
        const px = new Proxy(function () {}, { get(_, k) {
          if (k === "then") return (res, rej) => {
            const hat = s => ruf.schritte.some(x => x[0] === s);
            let d = { data: [], error: null };
            if (tab === "betrieb_mitglieder") d = { data: [{ rolle: "inhaber", betriebe: Object.assign({}, bb, { hub_stil: JSON.parse(JSON.stringify(window.__stil)) }) }], error: null };
            else if (tab === "betriebe" && hat("update")) {
              const u = ruf.schritte.find(x => x[0] === "update")[1][0];
              window.__updates.push(JSON.parse(JSON.stringify(u)));
              if (z && u.hub_stil) window.__stil = JSON.parse(JSON.stringify(u.hub_stil));
              d = { data: z ? [{ id: bb.id }] : [], error: null };
            } else if (tab === "betriebe" && hat("maybeSingle")) d = { data: { hub_stil: JSON.parse(JSON.stringify(window.__stil)), optionen: null }, error: null };
            else if (hat("maybeSingle") || hat("single")) d = { data: null, error: null };
            return Promise.resolve(d).then(res, rej);
          };
          return (...a) => { ruf.schritte.push([k, a]); return px; };
        } });
        return px;
      }
      db = { from: kette, rpc: async () => ({ data: null, error: null }), channel: () => kette("kanal"), removeChannel: async () => {},
        storage: { from: () => ({ upload: async () => ({ error: null }), getPublicUrl: x => ({ data: { publicUrl: x } }) }) },
        functions: { invoke: async () => ({ data: null, error: null }) },
        auth: { getSession: async () => ({ data: { session: null } }), getUser: async () => ({ data: { user: { id: "u1" } } }),
                onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }) } };
      demo = false;
    }, [{ id: BETRIEB, slug: "blend", name: "Blend", rolle: "inhaber", bestell_pause: false, hub_texte: TEXTE, markenblatt: null, hub_stil: STIL }, zeilenZurueck]);
    await p.evaluate(async () => { document.getElementById("tor").hidden = true; await betriebWaehlen(); });
    await p.waitForTimeout(300);
    await p.evaluate(g => { gerichte.splice(0, gerichte.length, ...g); frWahlZeichnen(); }, GERICHTE);
    await p.evaluate(() => { const s = document.getElementById("scharf"); if (s) s.hidden = true; document.querySelector('[data-tafel="startseite"]').click(); });
    await p.waitForTimeout(500);
    return { ctx, p, fehler };
  };
  const rahmenLies = (p, x) => p.evaluate(x => { const h = hvAlle().gestalten; const w = h && h.frame && h.frame.contentWindow;
    if (!w) return "?"; try { return w.eval(x); } catch (e) { return "Fehler: " + e.message; } }, x);

  {
    const { ctx, p, fehler } = await oeffne(1280, true);
    pruef(await gruppeZu(p, "#gh-roulette"), "Voraussetzung: Unterseite „Foodroulette“ offen");
    const chips = await p.evaluate(() => [...document.querySelectorAll("#frOhneWahl [data-fr-ohne]")].map(b => [b.textContent, b.getAttribute("aria-checked"), Math.round(b.getBoundingClientRect().height), !!b.querySelector("img")]));
    pruef(chips.length === 3 && chips[1][0] === "Getränke" && chips[1][1] === "true" && chips[0][1] === "false", "Kategorien als Chips, gespeicherte gewählt", chips);
    pruef(chips.every(c => c[2] >= 44) && !chips.some(c => c[3]) && !(await p.evaluate(() => window.__x)), "Chips ≥ 44 px, Name nur als Text", chips.map(c => c[2]));
    pruef(await p.evaluate(() => document.getElementById("frBeliebt").getAttribute("aria-pressed")) === "true" && await p.evaluate(() => document.getElementById("frSichern").disabled),
      "„Beliebt öfter“ gewählt, „Speichern“ zu");
    await p.click('[data-fr-ohne="Süßes"]'); await p.click('#frStart [data-wahl="karten"]');
    await p.waitForTimeout(1600);
    const r = await rahmenLies(p, "JSON.stringify([frOhneListe(), frBeliebtAn(), frStartWahl(), seiteJetzt])");
    pruef(r === '[["Getränke","Süßes"],true,"karten","entdecken"]', "ein Tipp ändert die Vorschau (der Hub im Rahmen zeigt das Foodroulette)", r);
    pruef(await p.evaluate(() => window.__updates.length) === 0, "Wählen schreibt nichts");
    await p.evaluate(() => { window.__stil.fremd2 = "anderes Gerät"; });
    await p.click("#frSichern"); await p.waitForTimeout(400);
    const u = await p.evaluate(() => (window.__updates.pop() || {}).hub_stil || null);
    pruef(u && JSON.stringify(u.frOhne) === '["Getränke","Süßes"]' && u.frBeliebt === true && u.frStart === "karten" && u.fremd2 === "anderes Gerät" && u.emoji === true && u.gruss.text === "Alt",
      "„Speichern“: frisch gelesen und zusammengeführt", u);
    await p.click('[data-fr-ohne="Süßes"]'); await p.click('[data-fr-ohne="Getränke"]'); await p.click("#frBeliebt"); await p.click('#frStart [data-wahl=""]');
    await p.click("#frSichern"); await p.waitForTimeout(400);
    const u2 = await p.evaluate(() => (window.__updates.pop() || {}).hub_stil || null);
    pruef(u2 && !("frOhne" in u2) && !("frBeliebt" in u2) && !("frStart" in u2), "Vorgaben fallen aus der Spalte", u2 && Object.keys(u2));
    const ung = await p.evaluate(() => { FRW = null; FRW_GESP = null; frWahlZeichnen(); document.querySelector("[data-fr-ohne]").click(); document.getElementById("frBeliebt").click();
      return { zu: document.getElementById("frSichern").disabled, w: FRW }; });
    pruef(ung.zu && ung.w === null, "ungelesen: kein Entwurf, „Speichern“ zu", ung);

    /* Ihre Worte */
    pruef(await gruppeZu(p, "#gh-worte"), "Voraussetzung: Unterseite „Ihre Worte“ offen");
    const bsp = await p.evaluate(() => [...document.querySelectorAll(".wo-beispiele [data-wo-satz]")].map(b => Math.round(b.getBoundingClientRect().height)));
    pruef(bsp.length === 12 && bsp.every(h => h >= 44), "zwölf Beispielsätze, je ≥ 44 px", bsp);
    const satz = await p.evaluate(() => document.querySelector('[data-wo-fuer="hubGruss"] [data-wo-satz]:nth-child(2)').textContent);
    await p.click('[data-wo-fuer="hubGruss"] [data-wo-satz]:nth-child(2)');
    await p.waitForTimeout(1500);
    const wf = await p.evaluate(() => ({ wert: document.getElementById("hubGruss").value, fokus: document.activeElement.id,
      mass: document.getElementById("hubGrussMass").textContent, gut: TEXTMASS.hubGruss.gut }));
    pruef(wf.wert === satz && wf.fokus === "hubGruss", "ein Beispiel füllt das Feld, der Fokus steht darin", wf);
    /* Der Längenhinweis kommt nur über das input-Ereignis — der Fokus allein zöge die Vorschau schon nach (zwei Wege). */
    pruef(wf.mass === satz.length + "/" + wf.gut, "wie Tippen: der Längenhinweis am Feld zählt mit", wf.mass);
    pruef(await rahmenLies(p, "hubTexte.gruss") === satz, "die Vorschau folgt wie beim Tippen", await rahmenLies(p, "hubTexte.gruss"));
    pruef(await p.evaluate(() => [document.getElementById("sgText").value, document.getElementById("sgVon").value, document.getElementById("sgBis").value].join("|")) === "Alt|2026-12-20|2026-12-26",
      "Sondergruß: der gespeicherte Stand steht in den Feldern");
    await p.fill("#sgText", "Frohes <Fest>"); await p.waitForTimeout(1500);
    pruef(await rahmenLies(p, "wkGrussText()") === "Frohes Fest", "die Vorschau zeigt den Sondergruß sofort — auch vor seinem Zeitraum", await rahmenLies(p, "wkGrussText()"));
    await p.fill("#sgBis", "2026-12-01"); await p.click("#sgSichern"); await p.waitForTimeout(300);
    pruef(/vor dem ersten/.test(await p.evaluate(() => document.getElementById("sgSatz").textContent)) && await p.evaluate(() => window.__updates.length) === 0,
      "„bis“ vor „vom“: Satz, nichts geschrieben");
    await p.fill("#sgBis", "2026-12-31"); await p.click("#sgSichern"); await p.waitForTimeout(400);
    const g1 = await p.evaluate(() => (window.__updates.pop() || {}).hub_stil || null);
    pruef(g1 && JSON.stringify(g1.gruss) === '{"text":"Frohes Fest","von":"2026-12-20","bis":"2026-12-31"}' && g1.fremd2 === "anderes Gerät", "Sondergruß gespeichert, zusammengeführt", g1 && g1.gruss);
    await p.click("#sgWeg"); await p.waitForTimeout(400);
    const g2 = await p.evaluate(() => (window.__updates.pop() || {}).hub_stil || null);
    pruef(g2 && !("gruss" in g2) && g2.fremd2 === "anderes Gerät", "„Sondergruß entfernen“ nimmt den Schlüssel weg", g2 && Object.keys(g2));
    const felder = await p.evaluate(() => ["sgText", "sgVon", "sgBis"].map(id => { const e = document.getElementById(id); return [parseFloat(getComputedStyle(e).fontSize), Math.round(e.getBoundingClientRect().height)]; }));
    pruef(felder.every(([fs, h]) => fs >= 16 && h >= 44), "Felder 16 px, ≥ 44 px", felder);
    const vorSprache = await p.evaluate(() => localStorage.getItem("tapto-sprache"));
    await p.click("#woEnglisch"); await p.waitForTimeout(1500);
    pruef(await rahmenLies(p, "sprache") === "en" && await p.evaluate(() => localStorage.getItem("tapto-sprache")) === vorSprache,
      "„Vorschau auf Englisch“: der Rahmen spricht Englisch, im Gerät ist nichts gemerkt");
    await p.click("#woEnglisch"); await p.waitForTimeout(1200);
    pruef(await rahmenLies(p, "sprache") === "de", "wieder aus: Deutsch");

    /* Texte */
    pruef(await gruppeZu(p, "#txGruppe"), "Voraussetzung: Unterseite „Texte & Schrift“ offen");
    await p.evaluate(() => { document.querySelector(".tx-ersetzen").open = true; });
    await p.fill("#txErsetzVon", "Startseite");
    pruef(/nicht gefunden/.test(await p.evaluate(() => document.getElementById("txErsetzSatz").textContent)) && await p.evaluate(() => document.getElementById("txErsetzen").disabled),
      "eine Vorgabe („Zur Startseite“) wird nicht durchsucht — nur Ihre Texte");
    await p.fill("#txErsetzVon", "Start"); await p.fill("#txErsetzNach", "Anfang");
    pruef(/1 Stelle in 1/.test(await p.evaluate(() => document.getElementById("txErsetzSatz").textContent)), "„Start“: 1 Stelle in 1 Text", await p.evaluate(() => document.getElementById("txErsetzSatz").textContent));
    await p.click("#txErsetzen");
    pruef(await p.evaluate(() => TX["Zur Startseite"].de) === "Zurück zum Start" && /Wirklich/.test(await p.evaluate(() => document.getElementById("txErsetzen").textContent)), "erster Tipp: nichts ersetzt, Rückfrage");
    await p.click("#txErsetzen");
    const tx = await p.evaluate(() => ({ de: TX["Zur Startseite"].de, neu: TX_NEU.has("Zur Startseite"), anders: TX["Bestellen"].de, en: TX["Bestellen"].en, sichern: document.getElementById("txSichern").disabled }));
    pruef(tx.de === "Zurück zum Anfang" && tx.neu && tx.anders === "=HYPERLINK(1)" && tx.en === "Order" && !tx.sichern, "zweiter Tipp: ersetzt, als Entwurf zum Übersetzen, Fremdes unberührt, „Speichern“ offen", tx);
    pruef(await p.evaluate(() => window.__updates.length) === 0, "Ersetzen schreibt nichts");
    const [dl] = await Promise.all([p.waitForEvent("download"), p.click("#txCsv")]);
    const csv = fs.readFileSync(await dl.path(), "utf8");
    pruef(/^﻿Vorgabe;Ihr Text;Schrift;en/.test(csv) && /Zur Startseite;Zurück zum Anfang/.test(csv) && /Bestellen;'=HYPERLINK\(1\)/.test(csv) && !/;=HYPERLINK/.test(csv),
      "CSV: Kopfzeile, Ihre Texte, Formelschutz", csv.slice(0, 160));
    pruef(!fehler.length, "kein Seitenfehler", fehler);
    await ctx.close();
  }
  {
    const z = await oeffne(390, false);
    await gruppeZu(z.p, "#gh-roulette");
    await z.p.click('[data-fr-ohne="Süßes"]'); await z.p.click("#frSichern"); await z.p.waitForTimeout(400);
    pruef(/Nur der Besitzer/.test(await z.p.evaluate(() => document.getElementById("frSatz").textContent)), "Foodroulette: 0 Zeilen → „Nur der Besitzer …“");
    await gruppeZu(z.p, "#gh-worte");
    await z.p.fill("#sgText", "Hallo"); await z.p.click("#sgSichern"); await z.p.waitForTimeout(400);
    pruef(/Nur der Besitzer/.test(await z.p.evaluate(() => document.getElementById("sgSatz").textContent)), "Sondergruß: 0 Zeilen → derselbe Satz");
    await z.ctx.close();
  }
  for (const [breite, hell] of [[360, false], [360, true], [1280, true]]) {
    const o = await oeffne(breite, true);
    if (hell) await o.p.evaluate(() => document.body.classList.add("hell"));
    const ue = [];
    for (const g of ["#gh-roulette", "#gh-worte", "#txGruppe"]) { await gruppeZu(o.p, g); ue.push(await o.p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)); }
    pruef(ue.every(x => x <= 0), breite + " px " + (hell ? "hell" : "dunkel") + ": kein Überlauf", ue);
    await o.ctx.close();
  }

  await browser.close();
  console.log(`\n${n - f} von ${n} ok`);
  if (f) { console.log(f + " Fehler"); process.exit(1); }
})();
