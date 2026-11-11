/* ═══════════════════════════════════════════════════════════════════
   PRÜFUNG · Eigene Bilder in Textbausteinen (11.11.)

   Anlass (Nutzer, Foto „So sieht es der Gast“): „Man soll bei den
   Textbausteinen auch eigene Bilder einfügen, mit drei unterschiedlichen
   Formatierungen, auch wieder mit manuellem Zuschneiden.“

   hub_bloecke[eigen].bild (nur Eimer „gerichte“ DIESES Projekts, Ordner
   <Betrieb>/bloecke/) und .bildform: oben (16:9) · seite (1:1) · hinter
   (4:3, Text auf dem Bild). Geteilter Block BLOECKE (blockBildSauber).

   Hub (zwei Häuser, 360/430 px):
   - jede Form am gemalten Bild: Seitenverhältnis, Lage zum Text, kein Überlauf
   - „hinter“: weiße Schrift auf einem REIN WEISSEN Foto ≥ 4,5:1 (schlechtester
     gemalter Bildpunkt, §8.1ac), Titel und Text
   - halb breit: „seite“ steht über dem Text
   - Ungültiges (fremder Server, http, anderer Ordner, Anführungszeichen,
     javascript:, data:, unbekannte Form, __proto__) → kein Bild bzw. „oben“,
     keine Anfrage an einen fremden Server
   - Bild lädt nicht → Baustein wie ohne Bild (keine weiße Schrift auf der Karte)
   - nur Bild ohne Text wird gezeigt; das Bild ist im Ladeschirm vorgeladen
   Board (gestellte Datenbank und gestellter Speicher):
   - Form-Wahl ≥ 44 px, „Bild wählen“ öffnet den Zuschnitt im Verhältnis der Form
   - Zoom/Schieben ohne Rand; „Übernehmen“ lädt GENAU ein JPEG im Verhältnis
     der Form nach <Betrieb>/bloecke/ hoch, die Adresse geht in den Entwurf
   - „Speichern“ schreibt hub_bloecke mit bild und bildform
   - Formwechsel nach dem Zuschnitt sagt, dass neu gewählt werden muss
   - „Bild entfernen“ nimmt beide Schlüssel weg; Vorführmodus lädt nichts hoch
   - geteilter Block Hub = Board Zeichen für Zeichen; #ebBlatt ist wischbar

   Gegenbeweise: HUB_DIST=… / ADMIN_DATEI=… / VORLAGE=… auf Kopien.
   ═══════════════════════════════════════════════════════════════════ */
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");
const { oeffneHub, EIMER, BETRIEB } = require("./werkzeug/start-hub.js");
const { gruppeZu } = require("./werkzeug/zentrale.js");
const { schlechtester } = require("./werkzeug/messen.js");

const OBEN = path.join(__dirname, "..");
const ADMIN = process.env.ADMIN_DATEI || path.join(OBEN, "seiten", "admin.html");
const VORLAGE = process.env.VORLAGE || path.join(OBEN, "vorlagen", "hub.vorlage.html");
const TESTBILD = path.join(__dirname, "werkzeug", "testbilder", "karte.jpg");

let n = 0, f = 0;
function pruef(b, t, d){ n++; if(!b) f++; console.log((b ? "  ok   " : "  FEHL ") + t + (d !== undefined ? "  → " + (typeof d === "string" ? d : JSON.stringify(d)) : "")); }

const BILD = name => EIMER + BETRIEB + "/bloecke/" + name + ".jpg";
const TEXT = { titel: "Erleben Sie süße Momente", text: "Schon seit fünf Jahren steht unser Haus für ausgefallene Desserts und hausgemachte Klassiker.", knopf: "Jetzt probieren", ziel: "#/speisekarte" };

async function hub(browser, haus, breite, bloecke, extra){
  return oeffneHub(browser, Object.assign({ haus, breite, bloecke, gerichtFoto: "gericht" }, extra || {}));
}
/* Lage von Bild, Titel und Baustein am gemalten Bild. */
const lage = (p, id) => p.evaluate(id => {
  const s = document.querySelector('[data-eigen="' + id + '"]'); if(!s) return null;
  const r = e => { if(!e) return null; const b = e.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height, r: b.right, b: b.bottom }; };
  const img = s.querySelector(".se-bild img");
  return { klasse: s.className, s: r(s), bild: r(s.querySelector(".se-bild")), h2: r(s.querySelector("h2")), p: r(s.querySelector("p")),
    geladen: !!(img && img.complete && img.naturalWidth > 0), src: img ? img.getAttribute("src") : "",
    farbe: getComputedStyle(s.querySelector("h2") || s).color,
    ueber: document.documentElement.scrollWidth - document.documentElement.clientWidth };
}, id);

(async () => {
  const browser = await chromium.launch();

  console.log("\n══ Geteilter Block BLOECKE ══");
  {
    const blk = s => { const a = s.indexOf("/* BLOECKE — GETEILTER BLOCK"), e = s.indexOf("/* ENDE BLOECKE */"); return a >= 0 && e > a ? s.slice(a, e) : null; };
    const h = blk(fs.readFileSync(VORLAGE, "utf8")), b = blk(fs.readFileSync(ADMIN, "utf8"));
    pruef(h && /blockBildSauber/.test(h) && /BLOCK_BILDMASS/.test(h), "Block trägt blockBildSauber und die drei Maße");
    pruef(h && b && h === b, "Block im Board Zeichen für Zeichen gleich");
  }

  for(const haus of ["chocolamour", "blend"]) for(const breite of [360, 430]){
    console.log("\n══ Hub · " + haus + " · " + breite + " px ══");
    const bloecke = [
      Object.assign({ id: "eigen-ob01", bild: BILD("eigen-ob01-1"), bildform: "oben" }, TEXT),
      Object.assign({ id: "eigen-se01", bild: BILD("eigen-se01-1"), bildform: "seite" }, TEXT),
      Object.assign({ id: "eigen-hi01", bild: BILD("eigen-hi01-1"), bildform: "hinter" }, TEXT),
      { id: "eigen-nu01", bild: BILD("eigen-nu01-1"), bildform: "oben" },
      { id: "schnell" }
    ];
    const h = await hub(browser, haus, breite, bloecke, { gerichtFoto: "gericht-weiss" });
    const ob = await lage(h.p, "eigen-ob01"), se = await lage(h.p, "eigen-se01"), hi = await lage(h.p, "eigen-hi01"), nu = await lage(h.p, "eigen-nu01");
    pruef(ob && se && hi && ob.geladen && se.geladen && hi.geladen, "Voraussetzung: drei Bausteine mit geladenem Bild", [ob, se, hi].map(x => x && x.geladen));
    pruef(ob && Math.abs(ob.bild.w / ob.bild.h - 16 / 9) < .03 && ob.bild.b <= ob.h2.y + 1 && Math.abs(ob.bild.w - ob.s.w) <= 2.5,
      "„oben“: 16:9 über die ganze Breite, über dem Titel", ob && { v: (ob.bild.w / ob.bild.h).toFixed(3), bild: ob.bild.b, titel: ob.h2.y });
    pruef(se && Math.abs(se.bild.w / se.bild.h - 1) < .03 && se.bild.r <= se.h2.x + 1 && se.bild.y < se.h2.b,
      "„seite“: quadratisch links neben dem Titel", se && { v: (se.bild.w / se.bild.h).toFixed(3), bildRechts: se.bild.r, titelLinks: se.h2.x });
    pruef(hi && hi.h2.y >= hi.bild.y && hi.h2.b <= hi.bild.b + 1 && hi.p.b <= hi.bild.b + 1 && hi.bild.w / hi.bild.h <= 4 / 3 + .03,
      "„hinter“: Titel und Text liegen auf dem Bild (mind. 4:3 hoch)", hi && { bild: [hi.bild.y, hi.bild.b], titel: hi.h2.y, text: hi.p.b });
    await h.p.evaluate(() => document.querySelector('[data-eigen="eigen-hi01"]').scrollIntoView({ block: "center", behavior: "instant" }));
    await h.p.waitForTimeout(150);
    const kt = await schlechtester(h.p, '[data-eigen="eigen-hi01"] h2', true), kp = await schlechtester(h.p, '[data-eigen="eigen-hi01"] p', true);
    pruef(kt >= 4.5 && kp >= 4.5, "„hinter“ auf rein weißem Foto: Titel und Text ≥ 4,5:1 (schlechtester Bildpunkt)", { titel: kt && kt.toFixed(2), text: kp && kp.toFixed(2) });
    const knopf = await h.p.evaluate(() => { const k = document.querySelector('[data-eigen="eigen-hi01"] .knopf'); const r = k && k.getBoundingClientRect(); return r ? r.height : 0; });
    pruef(knopf >= 44, "Knopf auf dem Bild ≥ 44 px", knopf);
    pruef(nu && nu.geladen && nu.s.h > 40, "nur Bild ohne Text wird gezeigt", nu && nu.s);
    pruef([ob, se, hi].every(x => x && x.ueber <= 0), "kein seitlicher Überlauf", ob && ob.ueber);
    const vor = await h.p.evaluate(() => bilderStufe1());
    pruef(["eigen-ob01-1", "eigen-se01-1", "eigen-hi01-1"].every(n => vor.some(u => u.indexOf(n) >= 0)), "die Bilder stehen in der Vorlade-Liste des Ladeschirms", vor.filter(u => /bloecke/.test(u)).length);
    pruef(h.fehler.length === 0, "keine Skriptfehler", h.fehler.join(" | "));
    await h.ctx.close();
  }

  console.log("\n══ Hub · halb breit, Ungültiges, Ausfall ══");
  {
    const h = await hub(browser, "chocolamour", 390, [
      Object.assign({ id: "eigen-ha01", breite: "halb", bild: BILD("eigen-ha01-1"), bildform: "seite" }, TEXT),
      Object.assign({ id: "eigen-ha02", breite: "halb" }, TEXT)]);
    const ha = await lage(h.p, "eigen-ha01");
    pruef(ha && ha.bild.b <= ha.h2.y + 1 && Math.abs(ha.bild.w / ha.bild.h - 1) < .03, "halb breit: „seite“ steht quadratisch über dem Text", ha && { bild: ha.bild, titel: ha.h2.y });
    await h.ctx.close();
  }
  {
    /* Neben einem höheren Nachbarn beginnt ein halber Baustein mit Bild oben — kein leerer Streifen über dem Bild. */
    const h = await hub(browser, "chocolamour", 390, [
      Object.assign({ id: "eigen-hb01", breite: "halb", bild: BILD("hb01"), bildform: "seite" }, TEXT),
      Object.assign({ id: "eigen-hb02", breite: "halb", bild: BILD("hb02"), bildform: "oben" }, { titel: "Kurz", text: "Ein Satz." })]);
    const kurz = await lage(h.p, "eigen-hb02");
    pruef(kurz && kurz.bild && Math.abs(kurz.bild.y - kurz.s.y) <= 1.5, "halb breit neben höherem Nachbarn: das Bild beginnt oben am Baustein", kurz && { bild: kurz.bild.y, baustein: kurz.s.y });
    await h.ctx.close();
  }
  {
    const h = await hub(browser, "blend", 390, [Object.assign({ id: "eigen-hk01", bild: BILD("hk01"), bildform: "hinter" }, TEXT)]);
    const k = await h.p.evaluate(() => { const s = document.querySelector('[data-eigen="eigen-hk01"]'), kn = s.querySelector(".knopf");
      return { k: kn.getBoundingClientRect().width, s: s.getBoundingClientRect().width }; });
    pruef(k.k < k.s * .8, "„hinter“: der Knopf ist so breit wie sein Text, nicht über die ganze Breite", k);
    await h.ctx.close();
  }
  {
    const boese = [
      ["fremder Server", "https://boese.example/" + BETRIEB + "/bloecke/x.jpg"],
      ["http", BILD("x").replace("https:", "http:")],
      ["anderer Ordner", EIMER + BETRIEB + "/kopf/x.jpg"],
      ["Anführungszeichen", BILD("x\" onerror=\"window.__xss=1")],
      ["javascript:", "javascript:window.__xss=2"],
      ["data:", "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="],
      ["fremdes Projekt", "https://fremd123456789012345.supabase.co/storage/v1/object/public/gerichte/" + BETRIEB + "/bloecke/x.jpg"],
      ["Ordner unter Betrieb", EIMER + BETRIEB + "/bloecke/../kopf/x.jpg"]
    ];
    const bl = boese.map(([, u], i) => Object.assign({ id: "eigen-bo" + String(i).padStart(2, "0"), bild: u, bildform: "hinter" }, TEXT));
    bl.push(Object.assign({ id: "eigen-fo01", bild: BILD("fo01"), bildform: "__proto__" }, TEXT));
    bl.push(Object.assign({ id: "eigen-fo02", bild: BILD("fo02"), bildform: "Hinter" }, TEXT));
    const h = await hub(browser, "chocolamour", 390, bl);
    const st = await h.p.evaluate(() => ({ bilder: [...document.querySelectorAll('[data-eigen^="eigen-bo"] .se-bild')].length,
      klassen: [...document.querySelectorAll('[data-eigen^="eigen-bo"]')].map(s => s.className),
      fo: ["eigen-fo01", "eigen-fo02"].map(id => { const s = document.querySelector('[data-eigen="' + id + '"]'); return s && s.className; }),
      xss: window.__xss || 0, saubere: bloeckeSauber([{ id: "eigen-zz01", bild: 5 }, { id: "eigen-zz02", bild: ["x"] }]).map(b => "bild" in b) }));
    pruef(st.bilder === 0 && st.klassen.length === 8 && st.klassen.every(k => !/bild-/.test(k)), "8 ungültige Adressen → kein Bild, Baustein mit Text bleibt", st.klassen.length);
    pruef(st.fo.every(k => / bild-oben/.test(k || "")), "unbekannte Form („__proto__“, „Hinter“) → „oben“", st.fo);
    pruef(!st.xss && st.saubere.every(x => x === false), "nichts läuft, Zahl/Liste statt Adresse fällt weg", st);
    pruef(!h.anfragen.some(u => /boese\.example|fremd123456789012345/.test(u)), "keine Anfrage an einen fremden Server", h.anfragen.filter(u => /boese|fremd123/.test(u)));
    await h.ctx.close();
  }
  {
    const h = await hub(browser, "chocolamour", 390, [Object.assign({ id: "eigen-ka01", bild: BILD("kaputt"), bildform: "hinter" }, TEXT)],
      { routen: async p => p.route(/\/bloecke\/kaputt\.jpg$/, r => r.fulfill({ status: 404, body: "" })) });
    await h.p.waitForTimeout(300);
    const ka = await lage(h.p, "eigen-ka01");
    pruef(ka && !/bild-/.test(ka.klasse) && !ka.bild && ka.farbe !== "rgb(255, 255, 255)", "Bild lädt nicht → Baustein wie ohne Bild, keine weiße Schrift auf der Karte", ka && { klasse: ka.klasse, farbe: ka.farbe });
    await h.ctx.close();
  }

  console.log("\n══ Board ══");
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 900 }, hasTouch: true });
    const p = await ctx.newPage();
    const pf = [];
    p.on("pageerror", e => pf.push(String(e).slice(0, 160)));
    await p.route("**/*", r => r.request().url().startsWith("file://") ? r.continue() : r.abort());
    await p.addInitScript(() => { Element.prototype.requestFullscreen = () => Promise.resolve(); });
    await p.goto("file://" + ADMIN); await p.waitForTimeout(800);
    await p.evaluate(() => { document.getElementById("tor").hidden = true; demoStarten(); zeichneAlles();
      const sc = document.getElementById("scharf"); if(sc) sc.hidden = true; tafelZeigen("startseite"); kbAusZeile([]); kbZeichnen(); });
    await p.waitForTimeout(400);
    pruef(await gruppeZu(p, "#gh-aufbau"), "Voraussetzung: Unterseite „Aufbau“ offen");
    pruef(await p.evaluate(() => /\["#ebBlatt"/.test(document.documentElement.outerHTML)), "#ebBlatt steht in blaetterWischbar()");
    /* Vorführmodus: kein Hochladen */
    await p.click("#afbNeuText"); await p.waitForTimeout(250);
    const id = await p.evaluate(() => AFBSTAND[0].id);
    const zeile = '[data-afb="' + id + '"]';
    const formen = await p.evaluate(z => [...document.querySelectorAll(z + " [data-afb-bildform]")].map(b => ({ w: b.dataset.afbBildform, h: Math.round(b.getBoundingClientRect().height), t: b.textContent.trim(), an: b.getAttribute("aria-checked") })), zeile);
    pruef(formen.length === 3 && formen.every(x => x.h >= 44) && formen.map(x => x.w).join() === "oben,seite,hinter" && formen[0].an === "true",
      "drei Formen ≥ 44 px, ohne Wahl „Bild oben“", formen);
    const wahl = await p.evaluate(z => { const l = document.querySelector(z + " label.afb-bildwahl"); const r = l.getBoundingClientRect(); return { h: r.height, t: l.textContent.trim() }; }, zeile);
    pruef(wahl.h >= 44 && /Bild wählen/.test(wahl.t), "„Bild wählen“ ≥ 44 px", wahl);
    await p.click(zeile + ' [data-afb-bildform="seite"]'); await p.waitForTimeout(150);
    await p.setInputFiles(zeile + " [data-afb-bilddatei]", TESTBILD); await p.waitForTimeout(500);
    const rahmen = await p.evaluate(() => { const r = document.getElementById("ebRahmen").getBoundingClientRect(); return { offen: !document.getElementById("ebBlatt").hidden, v: r.width / r.height, rechts: r.right, links: r.left, schirm: document.documentElement.clientWidth }; });
    pruef(rahmen.offen && Math.abs(rahmen.v - 1) < .02, "„Bild wählen“ öffnet den Zuschnitt im Verhältnis der Form (Neben dem Text 1:1)", rahmen);
    pruef(rahmen.links >= 0 && rahmen.rechts <= rahmen.schirm, "der Zuschnitt-Rahmen liegt ganz im Bild (vorher ragte er auf dem Telefon 14 px hinaus)", rahmen);
    await p.click("#ebBlattOk"); await p.waitForTimeout(200);
    pruef(/Vorführmodus/.test(await p.textContent("#ebBlattStand")) && !(await p.evaluate(i => !!afbFinden(i).bild, id)), "Vorführmodus: nichts hochgeladen, kein Bild im Entwurf", await p.textContent("#ebBlattStand"));
    await p.click("#ebBlattWeg"); await p.waitForTimeout(500);

    /* Gestellte Datenbank und gestellter Speicher */
    await p.evaluate(b => {
      window.__hoch = []; window.__schrieb = [];
      demo = false; betriebId = b; meineBetriebe = [{ id: b, name: "Probe", rolle: "inhaber" }];
      const eimer = SUPABASE_URL + "/storage/v1/object/public/gerichte/";
      db = { from: () => ({
          select: () => ({ eq: () => ({ maybeSingle: () => Promise.resolve({ data: { hub_bloecke: null }, error: null }) }) }),
          update: d => ({ eq: () => ({ select: () => { window.__schrieb.push(d); return Promise.resolve({ data: [{ id: b }], error: null }); } }) }) }),
        storage: { from: eimerName => ({
          upload: async (pfad, blob, o) => { const bm = await createImageBitmap(blob);
            window.__hoch.push({ eimerName, pfad, typ: o && o.contentType, w: bm.width, h: bm.height, groesse: blob.size }); return { error: null }; },
          getPublicUrl: pfad => ({ data: { publicUrl: eimer + pfad } }) }) } };
    }, BETRIEB);
    await p.setInputFiles(zeile + " [data-afb-bilddatei]", TESTBILD); await p.waitForTimeout(500);
    /* Zoom und weit nach rechts schieben: nie ein Rand */
    await p.evaluate(() => { const z = document.getElementById("ebZoom"); z.value = 200; z.dispatchEvent(new Event("input")); });
    const r0 = await p.evaluate(() => { const r = document.getElementById("ebRahmen").getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
    await p.mouse.move(r0.x, r0.y); await p.mouse.down(); await p.mouse.move(r0.x + 400, r0.y + 400, { steps: 6 }); await p.mouse.up();
    const z = await p.evaluate(() => ({ zoom: ebZuschnitt.zoom, dx: ebZuschnitt.dx, dy: ebZuschnitt.dy }));
    pruef(z.zoom === 2 && z.dx <= 0 && z.dy <= 0, "Zoom 2× und Schieben bis an den Rand: kein leerer Rand (dx, dy ≤ 0)", z);
    await p.click("#ebBlattOk"); await p.waitForTimeout(800);
    const hoch = await p.evaluate(() => window.__hoch);
    const h0 = hoch[0] || {};
    pruef(hoch.length === 1 && h0.eimerName === "gerichte" && h0.typ === "image/jpeg" && new RegExp("^" + BETRIEB + "/bloecke/" + id + "-\\d+\\.jpg$").test(h0.pfad),
      "„Übernehmen“ lädt GENAU ein JPEG nach <Betrieb>/bloecke/ hoch", h0);
    pruef(h0.w === 600 && h0.h === 600, "Ausschnitt im Verhältnis der Form (600 × 600)", { w: h0.w, h: h0.h });
    const ent = await p.evaluate(i => { const b = afbFinden(i); return { bild: b.bild, form: b.bildform, abbild: afbAbbild().find(e => e.id === i), offen: !document.getElementById("ebBlatt").hidden }; }, id);
    pruef(ent.bild && ent.bild.indexOf(h0.pfad) > 0 && ent.form === "seite" && ent.abbild.bild === ent.bild && ent.abbild.bildform === "seite",
      "Adresse und Form im Entwurf und im Abbild", ent.abbild);
    await p.waitForTimeout(500);
    const schau = await p.evaluate(z => { const s = document.querySelector(z + " .afb-bildschau"); const r = s && s.getBoundingClientRect(); return r ? r.width / r.height : 0; }, zeile);
    pruef(Math.abs(schau - 1) < .03, "Vorschau im Board im Verhältnis der Form", schau);
    await p.fill(zeile + " [data-afb-titel]", "Mit Bild");
    await p.click("#afbSichern"); await p.waitForTimeout(400);
    const geschrieben = await p.evaluate(() => window.__schrieb[window.__schrieb.length - 1]);
    const e = geschrieben && geschrieben.hub_bloecke && geschrieben.hub_bloecke.find(x => x.id === id);
    pruef(e && e.bild === ent.bild && e.bildform === "seite" && e.titel === "Mit Bild", "„Speichern“ schreibt bild und bildform in hub_bloecke", e);
    pruef(JSON.stringify(geschrieben.hub_bloecke).length < 9000, "unter der Schranke der Spalte (< 10 000 Byte)", JSON.stringify(geschrieben.hub_bloecke).length);
    /* Formwechsel nach dem Zuschnitt */
    await p.click(zeile + ' [data-afb-bildform="hinter"]'); await p.waitForTimeout(200);
    const hinweis = await p.evaluate(z => document.querySelector(z + " .afb-bildblock").textContent, zeile);
    pruef(/passt nicht mehr zum Zuschnitt/.test(hinweis) && await p.evaluate(i => afbFinden(i).bildform === "hinter", id), "Formwechsel nach dem Zuschnitt: Satz „neu wählen“, Form gesetzt", hinweis.slice(0, 80));
    await p.setInputFiles(zeile + " [data-afb-bilddatei]", TESTBILD); await p.waitForTimeout(500);
    const v2 = await p.evaluate(() => { const r = document.getElementById("ebRahmen").getBoundingClientRect(); return r.width / r.height; });
    pruef(Math.abs(v2 - 4 / 3) < .02, "neues Bild: Zuschnitt jetzt 4:3 („Text auf dem Bild“)", v2.toFixed(3));
    await p.click("#ebBlattOk"); await p.waitForTimeout(800);
    const h1 = (await p.evaluate(() => window.__hoch))[1] || {};
    const nachher = await p.evaluate(z => document.querySelector(z + " .afb-bildblock").textContent, zeile);
    pruef(h1.w === 600 && h1.h === 450 && !/passt nicht mehr/.test(nachher), "Ausschnitt 600 × 450, der Satz ist weg", { w: h1.w, h: h1.h });
    /* entfernen */
    await p.click(zeile + " [data-afb-bildweg]"); await p.waitForTimeout(200);
    const weg = await p.evaluate(i => { const e = afbAbbild().find(x => x.id === i); return { bild: "bild" in e, form: "bildform" in e }; }, id);
    pruef(!weg.bild && !weg.form, "„Bild entfernen“ nimmt bild und bildform aus dem Abbild", weg);
    /* ungültige Adresse im Entwurf geht nie hinaus */
    const gift = await p.evaluate(i => { const b = afbFinden(i); b.bild = "https://boese.example/x.jpg"; b.bildform = "oben"; return afbAbbild().find(x => x.id === i); }, id);
    pruef(!("bild" in gift), "eine fremde Adresse im Entwurf geht nicht in hub_bloecke", gift);
    /* Maße 360 und 1280 */
    for(const w of [360, 1280]){
      await p.setViewportSize({ width: w, height: 900 }); await p.waitForTimeout(250);
      await p.evaluate(i => { const b = afbFinden(i); b.bild = SUPABASE_URL + "/storage/v1/object/public/gerichte/" + betriebId + "/bloecke/x.jpg"; b.bildform = "seite"; AFB_OFFEN.add(i); afbZeichnen(); }, id);
      const m = await p.evaluate(z => ({ ueber: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        klein: [...document.querySelectorAll(z + " .afb-bildblock button, " + z + " .afb-bildblock label.afb-bildwahl")].filter(e => e.getClientRects().length && e.getBoundingClientRect().height < 44).map(e => e.textContent.trim()) }), zeile);
      pruef(m.ueber <= 0 && !m.klein.length, w + " px: kein Überlauf, Bildknöpfe ≥ 44 px", m);
    }
    pruef(pf.length === 0, "keine Skriptfehler im Board", pf.join(" | "));
    await ctx.close();
  }

  await browser.close();
  console.log("\n" + (f ? f + " von " + n + " Proben rot." : "Alle " + n + " Proben grün."));
  process.exit(f ? 1 : 0);
})();
