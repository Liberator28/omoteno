/* ═══════════════════════════════════════════════════════════════════
   PRÜFUNG · Gestalter im Vollbild (Board, 17.11.)

     node erzeuger/erzeuge-hub.js --alle
     NODE_PATH=$(npm root -g) node pruefungen/pruef-gestalter.js      (ADMIN_DATEI= / HUB_DIST= für Gegenbeweise)

   Anlass (Nutzer 17.11.): Blöcke der Schnellauswahl einzeln anpassen und verschieben, Grundfunktionen frei wie ein Link
   zuordnen, fertige Layouts für die Seiten, „mehr wie ein Grafikprogramm … per Drag and drop im vollen Fenster, das man
   wieder verlassen kann, aber im Vollbildmodus trotzdem alle Bearbeitungsmöglichkeiten“.
   Geprüft über den echten Weg (gestelltes db, betriebWaehlen(), die ECHTE Hub-Datei im Rahmen): geteilter Block gleich;
   Einstieg per Tipp; das Fenster deckt alles, dahinter inert; Ziehen mit Maus UND Finger (CDP) ordnet Vorschau und Entwurf,
   ein Tipp wählt; jedes Feld wirkt sofort in der Vorschau, Tippen behält den Fokus; Rückgängig; Grenze 8; Entfernen erst
   beim zweiten Tipp; Anordnung und Layout je Seite; Speichern schreibt NUR schnell/seiten, frisch gelesen und
   zusammengeführt; 0 Zeilen und zu groß je ein Satz; Fertig fragt bei Ungespeichertem; Escape schließt nicht; Vollbild-
   Schalter mit Stellung; Team ohne Schreiben; 360/390/1280 px hell und dunkel ohne Überlauf, ≥ 44 px, ≥ 4,5:1.
   Ehrliche Grenzen: kopfloses Chromium, kein Gerät; das echte Vollbild ist gestellt (der kopflose Browser hat keins).
   ═══════════════════════════════════════════════════════════════════ */
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const { EIMER, BETRIEB, BILD } = require("./werkzeug/start-hub");
const { gruppeZu } = require("./werkzeug/zentrale");
const { schlechtester } = require("./werkzeug/messen");
const OBEN = path.resolve(__dirname, "..");
const ADMIN = process.env.ADMIN_DATEI || path.join(OBEN, "seiten", "admin.html");
const DIST = process.env.HUB_DIST || path.join(OBEN, "dist");
const VORLAGE = process.env.VORLAGE || path.join(OBEN, "vorlagen", "hub.vorlage.html");
const BASIS = "https://omoteno.test/h/";
let ok = 0, rot = 0;
const pruef = (b, t, d) => { if(b) ok++; else rot++; console.log((b ? "  ok   " : "  ROT  ") + t + (!b && d !== undefined ? "  → " + JSON.stringify(d).slice(0, 300) : "")); };
const warte = ms => new Promise(r => setTimeout(r, ms));

const block = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b); return i >= 0 && j > i ? s.slice(i, j) : null; };

async function oeffne(browser, breite, opt = {}){
  const bb = { id: BETRIEB, slug: "chocolamour", name: "Choco", rolle: opt.rolle || "inhaber", bestell_pause: false, hub_texte: {}, markenblatt: null,
    hub_stil: Object.assign({ emoji: true, fremd: { a: 1 } }, opt.stil || {}) };
  const ctx = await browser.newContext({ viewport: { width: breite, height: opt.hoehe || 900 }, hasTouch: !!opt.finger, colorScheme: opt.dunkel ? "dark" : "light" });
  const p = await ctx.newPage();
  const fehler = [];
  p.on("pageerror", e => fehler.push(String(e).slice(0, 200)));
  await p.addInitScript(b => { window.HUB_VORSCHAU_BASIS = b; Element.prototype.requestFullscreen = function(){ return Promise.resolve(); }; }, BASIS);
  await p.route("**/*", r => {
    const u = r.request().url();
    if(u.startsWith("file://")) return r.continue();
    if(u === BASIS + "chocolamour/") return r.fulfill({ status: 200, contentType: "text/html; charset=utf-8", headers: { "Access-Control-Allow-Origin": "*" },
      body: fs.readFileSync(path.join(DIST, "chocolamour", "index.html"), "utf8") });
    if(u.startsWith(EIMER)) return r.fulfill({ status: 200, contentType: "image/jpeg", body: BILD["kopf-hell"] });
    return r.fulfill({ status: 200, contentType: "application/json", headers: { "Access-Control-Allow-Origin": "*" }, body: "[]" });
  });
  await p.goto("file://" + ADMIN);
  await p.waitForTimeout(500);
  await p.evaluate(([bb, zeilen, tm]) => {
    window.__updates = []; window.__stil = JSON.parse(JSON.stringify(bb.hub_stil)); window.__zeilen = zeilen; window.__tm = JSON.parse(JSON.stringify(tm || {}));
    function kette(tab){
      const ruf = { schritte: [] };
      const px = new Proxy(function(){}, { get(_, k){
        if(k === "then") return (res, rej) => {
          const hat = s => ruf.schritte.some(x => x[0] === s);
          let d = { data: [], error: null };
          if(tab === "betrieb_mitglieder") d = { data: [{ rolle: bb.rolle, betriebe: Object.assign({}, bb, { hub_stil: JSON.parse(JSON.stringify(window.__stil)) }) }], error: null };
          else if(tab === "betriebe" && hat("update")){
            const u = ruf.schritte.find(x => x[0] === "update")[1][0];
            window.__updates.push(JSON.parse(JSON.stringify(u)));
            if(window.__zeilen && u.hub_stil) window.__stil = JSON.parse(JSON.stringify(u.hub_stil));
            if(window.__zeilen && u.team_modus) window.__tm = JSON.parse(JSON.stringify(u.team_modus));
            d = { data: window.__zeilen ? [{ id: bb.id }] : [], error: null };
          } else if(tab === "betriebe" && hat("maybeSingle") && ruf.schritte.some(x => x[0] === "select" && /team_modus/.test(String(x[1][0]))))
            d = { data: { team_modus: JSON.parse(JSON.stringify(window.__tm)) }, error: null };
          else if(tab === "betriebe" && hat("maybeSingle")) d = { data: { hub_stil: JSON.parse(JSON.stringify(window.__stil)) }, error: null };
          else if(hat("maybeSingle") || hat("single")) d = { data: null, error: null };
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
              onAuthStateChange: () => ({ data: { subscription: { unsubscribe(){} } } }) } };
    demo = false;
  }, [bb, opt.zeilen !== false, opt.tm]);
  await p.evaluate(async () => { document.getElementById("tor").hidden = true; await betriebWaehlen(); });
  await p.waitForTimeout(300);
  await p.evaluate(() => { const s = document.getElementById("scharf"); if(s) s.hidden = true; document.querySelector('[data-tafel="startseite"]').click(); });
  await p.waitForTimeout(400);
  return { ctx, p, fehler };
}
/* Den Gestalter über den ECHTEN Knopf öffnen und warten, bis der Hub im Rahmen steht und greifbar ist. */
async function gestalterAuf(p){
  const offen = await gruppeZu(p, "#gwkAuf");
  if(!offen) return false;
  await p.click("#gwkAuf");
  for(let i = 0; i < 40; i++){
    await p.waitForTimeout(150);
    const da = await p.evaluate(() => { const h = hvAlle().gestalter; try{ return !!(h && h.bereit && h.frame.contentWindow.document.querySelector(".schnellzeile [data-sz-i]") &&
      h.frame.contentWindow.document.documentElement.classList.contains("ordnen")); }catch(e){ return false; } });
    if(da) return true;
  }
  return false;
}
const rahmen = p => p.evaluate(() => {
  const h = hvAlle().gestalter, w = h && h.frame && h.frame.contentWindow; if(!w) return null;
  const d = w.document, z = d.querySelector(".schnellzeile");
  return { hash: w.location.hash, layout: z ? z.getAttribute("data-sz-layout") || "" : "", seitenlayout: d.body.dataset.seitenlayout || "",
    wege: [...d.querySelectorAll(".schnellzeile [data-sz-i]")].map(a => ({ i: +a.getAttribute("data-sz-i"), href: a.getAttribute("href"),
      text: (a.querySelector(".sz-t, b, strong") || a).textContent.trim().slice(0, 40), kl: a.className, gew: a.classList.contains("sz-gewaehlt") })) };
});
const entwurf = p => p.evaluate(() => JSON.parse(JSON.stringify(GWK.e)));
/* Lage eines Wegs im Rahmen → Koordinaten der Seite (Rahmen ist verkleinert). */
const lage = (p, i) => p.evaluate(i => {
  const h = hvAlle().gestalter, f = h.frame, fr = f.getBoundingClientRect();
  const m = fr.width / f.offsetWidth;
  const a = f.contentWindow.document.querySelector('.schnellzeile [data-sz-i="' + i + '"]');
  if(!a) return null;
  const r = a.getBoundingClientRect();
  return { x: fr.left + (r.left + r.width / 2) * m, y: fr.top + (r.top + r.height / 2) * m, w: r.width * m, h: r.height * m };
}, i);
const imBild = (p, i) => p.evaluate(i => { const h = hvAlle().gestalter, a = h.frame.contentWindow.document.querySelector('.schnellzeile [data-sz-i="' + i + '"]');
  if(a) a.scrollIntoView({ block: "center", behavior: "instant" }); }, i);

const FOTOS = process.env.GWK_FOTOS || "";
const foto = async (p, name) => { if(FOTOS) await p.screenshot({ path: path.join(FOTOS, name + ".png") }); };

(async () => {
  const browser = await chromium.launch();

  console.log("\n══ 1 · Geteilter Block ══");
  {
    const a = fs.readFileSync(ADMIN, "utf8"), h = fs.readFileSync(VORLAGE, "utf8");
    const A = "/* ══ SCHNELL (17.11.)", E = "/* ══ Ende SCHNELL ══ */";
    pruef(block(a, A, E) && block(a, A, E) === block(h, A, E), "Block SCHNELL: Board = Hub Zeichen für Zeichen");
  }

  console.log("\n══ 2 · Öffnen, Fenster, Ziehen ══");
  /* Gespeichert: in der MITTE ein Weg zu einer Kachel, die es nicht mehr gibt (e-alt) — im Hub unsichtbar. Nur so trennt die
     Probe „unsichtbare Wege behalten ihren Platz“ von einer Rechnung, die einfach durchnummeriert (am Ende stünde er auch ohne
     die Regel richtig, §8.1g F). Der Serviceruf taugt dafür nicht: die Vorschau zeigt ihn. */
  const GESPEICHERT = { w: [{ z: "auswahl" }, { z: "e-alt" }, { z: "speisekarte" }, { z: "entdecken" }] };
  const { ctx, p, fehler } = await oeffne(browser, 1280, { stil: { schnell: GESPEICHERT } });
  pruef(await gestalterAuf(p), "Voraussetzung: echter Tipp auf „Im Vollbild gestalten“ öffnet den Gestalter, der Hub steht im Rahmen und ist greifbar");
  const f1 = await p.evaluate(() => {
    const g = document.getElementById("gwk"), r = g.getBoundingClientRect();
    const hinten = [...document.body.children].filter(x => x !== g && !["SCRIPT", "STYLE"].includes(x.tagName) && x.getClientRects().length);
    return { deckt: r.left <= 0 && r.top <= 0 && r.right >= innerWidth && r.bottom >= innerHeight, oben: document.elementFromPoint(innerWidth / 2, innerHeight / 2).closest("#gwk") !== null,
      inert: hinten.every(x => x.inert), n: hinten.length, rollt: getComputedStyle(document.documentElement).overflow };
  });
  pruef(f1.deckt && f1.oben && f1.inert && f1.n > 0, "das Fenster deckt den ganzen Schirm, liegt obenauf, alles dahinter ist inert", f1);
  let r0 = await rahmen(p);
  const e0 = await entwurf(p);
  pruef(r0 && r0.wege.map(x => x.i).join() === "0,2,3" && JSON.stringify(e0.schnell) === JSON.stringify(GESPEICHERT),
    "der Entwurf ist der gespeicherte Stand; im Rahmen ohne Tisch die drei sichtbaren Wege", [e0.schnell, r0 && r0.wege.map(x => x.i)]);
  pruef(await p.evaluate(() => window.__updates.length) === 0, "Öffnen schreibt nichts");
  pruef(await p.evaluate(() => document.getElementById("gwkSichern").disabled && document.getElementById("gwkZurueck").disabled),
    "unverändert: Speichern und Rückgängig sind zu");

  /* Maus: Weg 0 hinter Weg 3 (breit, allein in der zweiten Reihe) ziehen. */
  await imBild(p, 0); await p.waitForTimeout(150);
  const a0 = await lage(p, 0), a2 = await lage(p, 3);
  pruef(a0 && a2, "Voraussetzung: die Wege liegen im Rahmen", [a0, a2]);
  await p.mouse.move(a0.x, a0.y); await p.mouse.down();
  for(let k = 1; k <= 12; k++){
    await p.mouse.move(a0.x + (a2.x - a0.x) * k / 12, a0.y + (a2.y + a2.h * .35 - a0.y) * k / 12); await p.waitForTimeout(25);
    /* Mitten im Zug stößt das Board die Vorschau an (wie der Abgleich nach dem Laden) — der Zug darf daran nicht sterben. */
    if(k === 6) await p.evaluate(() => hvAnwenden("gestalter"));
  }
  await p.mouse.up(); await p.waitForTimeout(700);
  const e1 = await entwurf(p), r1 = await rahmen(p);
  pruef(e1.schnell.w.map(x => x.z).join() === "speisekarte,e-alt,entdecken,auswahl",
    "Maus: Ziehen in der Vorschau ändert die Reihenfolge im Entwurf — auch wenn mitten im Zug neu angestoßen wird", e1.schnell.w.map(x => x.z));
  pruef(r1.wege.map(x => x.href).join() === "#/speisekarte,#/entdecken,#/auswahl", "… und die Vorschau zeigt die neue Reihenfolge", r1.wege.map(x => x.href));
  pruef(e1.schnell.w[1].z === "e-alt", "der unsichtbare Weg behält seinen Platz in der Mitte (§7)", e1.schnell.w.map(x => x.z));
  pruef(await p.evaluate(() => !document.getElementById("gwkZurueck").disabled && !document.getElementById("gwkSichern").disabled && window.__updates.length === 0),
    "nach dem Ziehen: Rückgängig und Speichern frei, geschrieben ist nichts");

  /* Tipp in der Vorschau wählt. */
  const b1 = await lage(p, 2);
  await p.mouse.click(b1.x, b1.y); await p.waitForTimeout(500);
  const w1 = await p.evaluate(() => ({ wahl: GWK.wahl, zeile: (document.querySelector('.gwk-zeile[aria-current="true"]') || {}).dataset, kopf: !!document.querySelector("#gwkT") }));
  const r2 = await rahmen(p);
  pruef(w1.wahl === 2 && w1.zeile && w1.zeile.gwkI === "2" && w1.kopf, "ein Tipp auf einen Weg in der Vorschau wählt ihn: Zeile markiert, Eigenschaften offen", w1);
  pruef(r2.wege.filter(x => x.gew).map(x => x.i).join() === "2", "… und der gewählte Weg trägt im Rahmen den Rahmen", r2.wege.map(x => [x.i, x.gew]));
  pruef(await p.evaluate(() => window.__updates.length) === 0 && JSON.stringify((await entwurf(p)).schnell) === JSON.stringify(e1.schnell),
    "ein Tipp ändert nichts am Entwurf");

  console.log("\n══ 3 · Eigenschaften wirken sofort ══");
  await p.click('[data-gwk-ziel="kontakt"]'); await p.waitForTimeout(600);
  let r = await rahmen(p);
  pruef((await entwurf(p)).schnell.w[2].z === "kontakt" && r.wege.find(x => x.i === 2).href === "#/kontakt", "„Führt zu: Kontakt“ setzt das Ziel — die Vorschau führt dorthin", r.wege);
  pruef(await p.evaluate(() => document.activeElement && document.activeElement.dataset.gwkZiel === "kontakt"), "der Fokus bleibt auf der gewählten Kachel");
  await p.click("#gwkT"); await p.keyboard.type("Wo wir sind", { delay: 15 }); await p.waitForTimeout(600);
  r = await rahmen(p);
  pruef(await p.evaluate(() => document.activeElement && document.activeElement.id === "gwkT"), "Tippen im Titel: der Fokus bleibt im Feld");
  pruef(r.wege.find(x => x.i === 2).text.indexOf("Wo wir sind") >= 0 && (await entwurf(p)).schnell.w[2].t === "Wo wir sind", "… die Vorschau zeigt den Titel, der Entwurf trägt ihn", r.wege.find(x => x.i === 2));
  await p.fill("#gwkT", 'Ab<b>"x'); await p.waitForTimeout(300);
  pruef((await entwurf(p)).schnell.w[2].t === "Abbx", "Titel nur als Text: < > \" fallen weg", (await entwurf(p)).schnell.w[2].t);
  await p.fill("#gwkT", "Wo wir sind"); await p.waitForTimeout(200);
  for(const [sel, kl] of [['[data-gwk-stil="hell"]', "sz-s-hell"], ['[data-gwk-effekt="aus"]', "sz-e-aus"], ['[data-gwk-breit="b"]', "sz-breit"]]){
    await p.click(sel); await p.waitForTimeout(500);
    r = await rahmen(p);
    pruef(r.wege.find(x => x.i === 2).kl.split(/\s+/).includes(kl), "„" + sel + "“ wirkt im Rahmen (" + kl + ")", r.wege.find(x => x.i === 2).kl);
  }
  await p.click('[data-gwk-kunst="stern"]'); await p.waitForTimeout(500);
  pruef((await entwurf(p)).schnell.w[2].k === "stern" && await p.evaluate(() => { const d = hvAlle().gestalter.frame.contentWindow.document;
    const a = d.querySelector('.schnellzeile [data-sz-i="2"]'); return !!(a && a.querySelector("svg")); }), "Bild „Stern“: Entwurf und Zeichnung im Rahmen");
  /* Rückgängig: der letzte Schritt (Bild) geht zurück, dann der davor (Breite). */
  await p.click("#gwkZurueck"); await p.waitForTimeout(400);
  pruef(!(await entwurf(p)).schnell.w[2].k && (await entwurf(p)).schnell.w[2].b === true, "Rückgängig nimmt genau den letzten Schritt zurück (Bild), die Breite bleibt");
  await p.click('[data-gwk-layout="liste"]'); await p.waitForTimeout(500);
  r = await rahmen(p);
  pruef((await entwurf(p)).schnell.l === "liste" && r.layout === "liste", "Anordnung „Liste“: Entwurf und Vorschau", r.layout);
  await p.click('[data-gwk-layout="raster"]'); await p.waitForTimeout(300);
  pruef(!("l" in (await entwurf(p)).schnell), "„Raster“ ist die Vorgabe und steht nicht im Entwurf");

  console.log("\n══ 4 · Blöcke anlegen, Grenze, Entfernen, Sätze ══");
  for(let k = 0; k < 6; k++){ const n = await p.$("#gwkNeu:not([disabled])"); if(n) await n.click(); await p.waitForTimeout(80); }
  const n8 = await p.evaluate(() => ({ n: GWK.e.schnell.w.length, zu: document.getElementById("gwkNeu").disabled }));
  pruef(n8.n === 8 && n8.zu, "„＋ Block“ bis acht, danach gesperrt", n8);
  await p.click('[data-gwk-wahl="7"]'); await p.waitForTimeout(150);
  await p.click("#gwkWeg"); await p.waitForTimeout(150);
  pruef(await p.evaluate(() => GWK.e.schnell.w.length) === 8 && /Wirklich/.test(await p.textContent("#gwkWeg")), "Entfernen: der erste Tipp fragt nur");
  await p.click("#gwkWeg"); await p.waitForTimeout(300);
  pruef(await p.evaluate(() => GWK.e.schnell.w.length) === 7, "… der zweite entfernt");
  await p.click('[data-gwk-wahl="0"]'); await p.waitForTimeout(150);
  await p.focus('[data-gwk-wahl="0"]'); await p.keyboard.press("Alt+ArrowDown"); await p.waitForTimeout(300);
  pruef(await p.evaluate(() => GWK.wahl === 1), "Alt + Pfeil verschiebt den gewählten Block (zweiter Weg ohne Ziehen)");
  await p.click('[data-gwk-satz="bar"]'); await p.waitForTimeout(400);
  const satz = await entwurf(p);
  pruef(satz.schnell.l === "kompakt" && satz.schnell.w.map(x => x.z).join() === "cocktails,getraenke,tischruf,musikwunsch", "fertiger Satz „Bar“ ersetzt den Entwurf", satz.schnell);
  await p.click("#gwkZurueck"); await p.waitForTimeout(300);
  pruef((await entwurf(p)).schnell.w.length === 7, "Rückgängig holt den Stand vor dem Satz zurück");

  console.log("\n══ 5 · Layouts je Seite ══");
  await p.click('[data-gwk-seite="service"]'); await p.waitForTimeout(800);
  r = await rahmen(p);
  pruef(r.hash === "#/service", "Seite „Service“: die Vorschau geht dorthin", r.hash);
  await p.click('[data-gwk-seitenlayout="kacheln"]'); await p.waitForTimeout(700);
  r = await rahmen(p);
  pruef((await entwurf(p)).seiten.service === "kacheln" && r.seitenlayout === "service-kacheln", "Layout „Kacheln“: Entwurf und Vorschau", [r.seitenlayout]);
  await p.click('[data-gwk-seite="haus"]'); await p.waitForTimeout(700);
  await p.click('[data-gwk-seitenlayout="links"]'); await p.waitForTimeout(700);
  r = await rahmen(p);
  pruef(r.hash === "#/haus" && r.seitenlayout === "haus-links", "Seite „Über uns“: Logo links", r);
  pruef(await p.evaluate(() => { try{ return !hvAlle().gestalter.frame.contentWindow.document.documentElement.classList.contains("ordnen"); }catch(e){ return false; } }),
    "außerhalb der Startseite ist im Rahmen nichts greifbar");
  await p.click('[data-gwk-seite="start"]'); await p.waitForTimeout(800);

  console.log("\n══ 6 · Speichern ══");
  await p.evaluate(() => { window.__stil.fremd2 = "anderes Gerät"; });
  const vor = await p.evaluate(() => JSON.parse(JSON.stringify(window.__stil)));
  await p.click("#gwkSichern"); await p.waitForTimeout(500);
  const up = await p.evaluate(() => window.__updates);
  const st = up[0] && up[0].hub_stil;
  pruef(up.length === 1 && Object.keys(up[0]).join() === "hub_stil", "Speichern schreibt genau einmal, nur hub_stil", up.map(u => Object.keys(u)));
  const andere = st ? Object.keys(st).filter(k => k !== "schnell" && k !== "seiten") : [];
  pruef(st && andere.every(k => JSON.stringify(st[k]) === JSON.stringify(vor[k])) && st.fremd2 === "anderes Gerät" && Object.keys(vor).every(k => k in st),
    "frisch gelesen und zusammengeführt: alles andere bleibt (auch der Stand eines anderen Geräts)", andere);
  const roh = await p.evaluate(() => ({ s: schnellSauber(GWK.e.schnell), se: seitenSauber(GWK.e.seiten) }));
  pruef(st && JSON.stringify(st.schnell) === JSON.stringify(roh.s) && JSON.stringify(st.seiten) === JSON.stringify(roh.se) && st.seiten.service === "kacheln",
    "gespeichert ist genau der geprüfte Entwurf", st && [st.schnell, st.seiten]);
  pruef(await p.evaluate(() => document.getElementById("gwkSichern").disabled && /Gespeichert/.test(document.getElementById("gwkSatz").textContent)), "danach: Satz und Speichern zu");
  /* Zu groß: acht Blöcke mit langen Titeln und Zeilen auf einem schon vollen hub_stil. */
  await p.evaluate(() => { const bb = meineBetriebe.find(x => x.id === betriebId); bb.hub_stil = Object.assign({}, bb.hub_stil, { ballast: "x".repeat(1900) });
    gwkAendern(e => { e.schnell.w = Array.from({ length: 8 }, (_, i) => ({ z: "auswahl", t: "T".repeat(24), u: "U".repeat(40) })); }); });
  const vorGross = await p.evaluate(() => window.__updates.length);
  await p.click("#gwkSichern"); await p.waitForTimeout(300);
  pruef(await p.evaluate(n => window.__updates.length === n && /Zu viel/.test(document.getElementById("gwkSatz").textContent), vorGross),
    "zu groß für die Spalte: ein Satz, nichts geschrieben");
  await p.evaluate(() => { const bb = meineBetriebe.find(x => x.id === betriebId); delete bb.hub_stil.ballast; window.__zeilen = false; });
  await p.click("#gwkSichern"); await p.waitForTimeout(400);
  pruef(await p.evaluate(() => /Nur der Besitzer/.test(document.getElementById("gwkSatz").textContent)), "0 Zeilen (RLS): „Nur der Besitzer …“ statt Erfolg");

  console.log("\n══ 7 · Vollbild, Escape, Fertig ══");
  await p.click("#gwkVoll"); await p.waitForTimeout(100);
  await p.evaluate(() => { Object.defineProperty(document, "fullscreenElement", { configurable: true, get: () => document.documentElement }); document.dispatchEvent(new Event("fullscreenchange")); });
  pruef(await p.getAttribute("#gwkVoll", "aria-pressed") === "true", "Vollbild: der Schalter zeigt seine Stellung");
  await p.evaluate(() => { Object.defineProperty(document, "fullscreenElement", { configurable: true, get: () => null }); document.dispatchEvent(new Event("fullscreenchange")); });
  await p.keyboard.press("Escape"); await p.waitForTimeout(200);
  pruef(await p.getAttribute("#gwkVoll", "aria-pressed") === "false" && await p.evaluate(() => GWK.offen && !document.getElementById("gwk").hidden),
    "Escape verlässt das Vollbild, der Gestalter bleibt offen (§8.1d)");
  await p.click("#gwkFertig"); await p.waitForTimeout(200);
  pruef(await p.evaluate(() => GWK.offen && /Nicht gespeichert/.test(document.getElementById("gwkSatz").textContent)), "Fertig mit Ungespeichertem: erst ein Satz, das Fenster bleibt");
  await p.click("#gwkFertig"); await p.waitForTimeout(300);
  const zu = await p.evaluate(() => ({ zu: document.getElementById("gwk").hidden, inert: [...document.body.children].some(x => x.inert), fokus: document.activeElement && document.activeElement.id }));
  pruef(zu.zu && !zu.inert && zu.fokus === "gwkAuf", "der zweite Tipp schließt: nichts mehr inert, der Fokus steht auf dem Einstieg", zu);
  pruef(!fehler.length, "keine Fehler im Board", fehler);
  await ctx.close();

  console.log("\n══ 8 · Finger ══");
  {
    const { ctx, p, fehler } = await oeffne(browser, 390, { finger: true, hoehe: 844 });
    pruef(await gestalterAuf(p), "Voraussetzung: 390 px, Gestalter offen");
    const v0 = await entwurf(p);
    pruef(v0.schnell.w.map(x => x.z).join() === "auswahl,speisekarte,entdecken,tischruf" && await p.evaluate(() => document.getElementById("gwkSichern").disabled),
      "ohne gespeicherte Wahl beginnt der Entwurf mit der Vorgabe — und gilt als unverändert (Speichern zu)", v0.schnell);
    await imBild(p, 0); await p.waitForTimeout(150);
    const a = await lage(p, 0), c = await lage(p, 1);
    const rand = await p.evaluate(() => { const r = hvAlle().gestalter.frame.parentElement.getBoundingClientRect(); return { top: r.top, bottom: r.bottom }; });
    pruef(a && c && a.y > rand.top && c.y < rand.bottom, "Voraussetzung: beide Wege liegen im sichtbaren Rahmen", [a, c, rand]);
    const cdp = await ctx.newCDPSession(p);
    const tp = (type, x, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
    await tp("touchStart", a.x, a.y);
    /* Erst ziehen, wenn das Stück gehoben ist: Kommt der Zug vor dem Halten (260 ms) an, ist es ein Rollen — unter Last
       verschiebt sich der Zeitgeber, und die Probe wäre ein Wackler statt eines Befunds (§8.1r). */
    let gehoben = false;
    for(let k = 0; k < 40 && !gehoben; k++){ await warte(50); gehoben = await p.evaluate(() => { try{ return !!hvAlle().gestalter.frame.contentWindow.document.querySelector(".ordnen-hebt"); }catch(e){ return false; } }); }
    pruef(gehoben, "Voraussetzung: nach dem Halten ist der Weg gehoben");
    for(let k = 1; k <= 12; k++){ await tp("touchMove", a.x + (c.x + c.w * .3 - a.x) * k / 12, a.y + (c.y - a.y) * k / 12); await warte(30); }
    if(process.env.GWK_DEBUG) console.log("vor Ende", await p.evaluate(() => { const w = hvAlle().gestalter.frame.contentWindow; return { reihe: [...w.document.querySelectorAll(".schnellzeile [data-sz-i]")].map(x => x.getAttribute("data-sz-i")), o: w.eval("JSON.stringify({ s: !!ORDNEN.s, aktiv: ORDNEN.aktiv, weg: ORDNEN.s && ORDNEN.s.weg, px: ORDNEN.px, py: ORDNEN.py })") }; }));
    await p.evaluate(() => { window.__fertig = []; const alt = window.vorschauOrdnenFertig; window.vorschauOrdnenFertig = (a, d) => { window.__fertig.push([a, d]); return alt(a, d); }; });
    await tp("touchEnd"); await p.waitForTimeout(700);
    if(process.env.GWK_DEBUG) console.log("nach Ende", await p.evaluate(() => window.__fertig));
    const e = await entwurf(p);
    pruef(e.schnell.w[0].z !== "auswahl", "Finger: Halten und Ziehen ordnet um", e.schnell.w.map(x => x.z));
    const m = await p.evaluate(() => {
      const g = document.getElementById("gwk"), fe = document.getElementById("gwkFeld");
      const klein = [...g.querySelectorAll("button,input")].filter(x => x.getClientRects().length && getComputedStyle(x).visibility !== "hidden")
        .map(x => { const r = x.getBoundingClientRect(); return [x.id || x.textContent.trim().slice(0, 14), Math.round(r.width), Math.round(r.height)]; }).filter(([, w, h]) => w < 44 || h < 44);
      const innen = [...fe.querySelectorAll("*")].filter(x => /auto|scroll/.test(getComputedStyle(x).overflowY) && x.scrollHeight > x.clientHeight + 1);
      const felder = [...g.querySelectorAll("input")].map(x => parseFloat(getComputedStyle(x).fontSize));
      return { sw: g.scrollWidth, cw: g.clientWidth, klein, innen: innen.length, felder };
    });
    pruef(m.sw <= m.cw && !m.klein.length && !m.innen, "390 px: kein Überlauf, alles ≥ 44 px, im Feld kein zweiter Scrollbereich (§3.8)", m);
    pruef(m.felder.every(x => x >= 16), "Eingabefelder 16 px (kein Zoom auf iOS)", m.felder);
    pruef(!fehler.length, "keine Fehler", fehler);
    await ctx.close();
  }

  console.log("\n══ 9 · Team ══");
  {
    const { ctx, p } = await oeffne(browser, 1280, { rolle: "team" });
    const inert = await p.evaluate(() => { const k = document.getElementById("gwkAuf"); return !!(k && k.closest("[inert]")); });
    pruef(inert, "Team: der Einstieg liegt in einer gesperrten Gruppe");
    await p.evaluate(() => gwkAuf()); await p.waitForTimeout(400);
    const t = await p.evaluate(() => ({ sichern: document.getElementById("gwkSichern").disabled, satz: document.getElementById("gwkSatz").textContent,
      alle: [...document.querySelectorAll("#gwkInhalt button, #gwkInhalt input")].every(x => x.disabled) }));
    await p.evaluate(() => gwkAendern(e => { e.schnell.w.reverse(); }));
    pruef(t.sichern && t.alle && /Nur der Besitzer/.test(t.satz) && await p.evaluate(() => GWK.e.schnell.w[0].z === "auswahl" && !GWK.verlauf.length),
      "… selbst geöffnet: alles gesperrt, Satz, keine Änderung möglich", t);
    await ctx.close();
  }

  console.log("\n══ 11 · Team-Board ══");
  {
    const { ctx, p, fehler } = await oeffne(browser, 1280, { tm: { bereicheAus: { personal: ["auswertung"], manager: [] }, modus: { an: false } } });
    pruef(await p.evaluate(() => document.getElementById("tswLeiste").hidden && !document.querySelector("#tswLeiste button")),
      "ohne gespeicherte Schnellwege: keine Leiste im Reiter Bestellungen");
    pruef(await gestalterAuf(p), "Voraussetzung: Gestalter offen");
    await p.click('[data-gwk-seite="team"]'); await p.waitForTimeout(200);
    const m0 = await p.evaluate(() => ({ bild: !document.getElementById("gwkTeamBild").hidden, rahmen: document.querySelector('.hvrahmen[data-hv="gestalter"]').hidden,
      knoepfe: document.querySelectorAll("#gwkTeamLeiste button").length, dazu: [...document.querySelectorAll("[data-gwk-tdazu]")].map(b => b.dataset.gwkTdazu) }));
    pruef(m0.bild && m0.rahmen && m0.knoepfe === 0 && m0.dazu.join() === "bestellungen,speisekarte,reservierungen,ausgabe,verfuegbar,auswertung,startseite,einstellungen",
      "Seite „Team-Board“: Mockup statt Hub, leer, jeder Reiter zum Dazunehmen (zweite Quelle: RSB_TAFELN)", m0);
    await p.click('[data-gwk-tdazu="verfuegbar"]'); await p.waitForTimeout(100);
    await p.click('[data-gwk-tdazu="auswertung"]'); await p.waitForTimeout(100);
    await p.click('[data-gwk-tdazu="reservierungen"]'); await p.waitForTimeout(100);
    await p.click('[data-gwk-thoch="2"]'); await p.waitForTimeout(100);
    const m1 = await p.evaluate(() => [...document.querySelectorAll("#gwkTeamLeiste button")].map(b => b.textContent));
    pruef(m1.join("|") === "Was gerade aus ist|Tische|Zahlen", "Dazunehmen und ↑ ordnen: das Mockup zeigt genau diese Knöpfe in dieser Folge", m1);
    pruef(await p.evaluate(() => !document.getElementById("gwkSichern").disabled), "eine Änderung am Team macht Speichern frei");
    await p.evaluate(() => { window.__tm.modus = { an: true, art: "fair", dienst: [1] }; });
    await p.click("#gwkSichern"); await p.waitForTimeout(500);
    const up = await p.evaluate(() => window.__updates);
    pruef(up.length === 1 && Object.keys(up[0]).join() === "team_modus" && JSON.stringify(up[0].team_modus.schnell) === '["verfuegbar","reservierungen","auswertung"]'
      && JSON.stringify(up[0].team_modus.bereicheAus) === '{"personal":["auswertung"],"manager":[]}' && up[0].team_modus.modus.an === true,
      "Speichern schreibt NUR team_modus — frisch gelesen und zusammengeführt (bereicheAus und Verteilen eines anderen Geräts bleiben), hub_stil unberührt", up);
    await p.click("#gwkFertig"); await p.waitForTimeout(300);
    await p.evaluate(() => document.querySelector('nav[role=tablist] [data-tafel="bestellungen"]').click()); await p.waitForTimeout(300);
    const l1 = await p.evaluate(() => ({ an: !document.getElementById("tswLeiste").hidden, k: [...document.querySelectorAll("#tswLeiste button")].map(b => [b.textContent, Math.round(b.getBoundingClientRect().height)]) }));
    pruef(l1.an && l1.k.map(x => x[0]).join("|") === "Was gerade aus ist|Tische|Zahlen" && l1.k.every(x => x[1] >= 44), "danach im Reiter Bestellungen: die Leiste mit genau diesen Knöpfen, ≥ 44 px", l1);
    await p.click('#tswLeiste [data-tsw="reservierungen"]'); await p.waitForTimeout(300);
    pruef(await p.evaluate(() => !document.getElementById("t-reservierungen").hidden), "ein Tipp führt in den Reiter");
    pruef(!fehler.length, "keine Fehler", fehler);
    await ctx.close();
    /* Personal: ein für die Rolle ausgeblendeter Reiter erscheint auch als Schnellweg nicht. */
    const t = await oeffne(browser, 390, { rolle: "team", tm: { schnell: ["auswertung", "verfuegbar", "fremd", 5, "verfuegbar"], bereicheAus: { personal: ["auswertung"], manager: [] } } });
    await t.p.waitForTimeout(400);
    const l2 = await t.p.evaluate(() => [...document.querySelectorAll("#tswLeiste button")].map(b => b.dataset.tsw));
    pruef(l2.join() === "verfuegbar", "Personal: ausgeblendeter Reiter fehlt, Unbekanntes und Doppeltes fallen weg", l2);
    await t.ctx.close();
    const k = await oeffne(browser, 390, { tm: { schnell: "verfuegbar" } });
    pruef(await k.p.evaluate(() => document.getElementById("tswLeiste").hidden), "Text statt Liste: keine Leiste");
    await k.ctx.close();
  }

  console.log("\n══ 10 · Breiten, hell und dunkel ══");
  for(const [breite, dunkel] of [[360, false], [390, true], [1280, false], [1280, true]]){
    const { ctx, p, fehler } = await oeffne(browser, breite, { dunkel });
    if(dunkel) await p.evaluate(() => { document.body.classList.remove("hell"); }); else await p.evaluate(() => { document.body.classList.add("hell"); });
    pruef(await gestalterAuf(p), breite + " px " + (dunkel ? "dunkel" : "hell") + ": Gestalter offen");
    await p.click('[data-gwk-wahl="0"]'); await p.waitForTimeout(1200);
    await foto(p, "gestalter-" + breite + (dunkel ? "-dunkel" : "-hell"));
    const grund = await p.evaluate(() => getComputedStyle(document.getElementById("gwk")).backgroundColor);
    pruef(dunkel ? /rgb\((\d{1,2}), (\d{1,2}), (\d{1,2})\)/.test(grund) : !/rgb\((\d{1,2}), (\d{1,2}), (\d{1,2})\)/.test(grund),
      breite + " px: Voraussetzung — die Fassung ist wirklich " + (dunkel ? "dunkel" : "hell"), grund);
    const m = await p.evaluate(() => { const g = document.getElementById("gwk");
      const raus = [...g.querySelectorAll("*")].filter(x => { const r = x.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < -1); }).length;
      return { sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, raus }; });
    pruef(m.sw <= m.cw && !m.raus, breite + " px: nichts ragt aus dem Fenster", m);
    const k = await schlechtester(p, "#gwk .gwk-leiste button, #gwk h3, #gwk .gwk-zeile button, #gwk .gwk-ziele button, #gwk .wahlreihe button", true);
    pruef(k !== null && k >= 4.5, breite + " px " + (dunkel ? "dunkel" : "hell") + ": jede Schrift ≥ 4,5:1", k);
    pruef(!fehler.length, "keine Fehler", fehler);
    await ctx.close();
  }

  await browser.close();
  console.log("\n" + ok + " ok, " + rot + " rot");
  process.exit(rot ? 1 : 0);
})();
