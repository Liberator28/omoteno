/* ═══════════════════════════════════════════════════════════════
   pruef-service-pult.js — Service rufen als Bedienpult, Service Center (18.11.)

   Anlass: „Service rufen“ wird ein Pult. Jede Ruf-Art aus SERVICE.rufe ist eine Taste, EIN Tipp sendet, darunter steht
   das Service Center mit dem Stand, den das Team WIRKLICH meldet (neu → Übermittelt, arbeit → Vom Team angenommen,
   fertig → Erledigt). Gesendet wird über den vorhandenen Weg (bestellung_aufgeben), gemerkt in den vorhandenen Vorgängen.

   Geprüft (zwei Häuser, Server per Route gestellt, Uhr fest, §8.1j):
     Tasten = rufeSichtbar() (zweite Quelle), „rest“ nur mit Schalter · ohne Tisch: nichts hinaus, Feld fokussiert ·
     ein Tipp = genau ein Ruf mit Text/Tisch/Quelle · Doppeltipp = einer · dieselbe Taste danach gesperrt ·
     500 → Satz, kein „Übermittelt“, Taste wieder frei · Bremse → Satz mit Minuten · Status arbeit/fertig am SELBEN
     Element (§4.3) · Streifen auf der Serviceseite aus, auf der Startseite an · Neuladen behält die Zeilen ·
     alter Vorgang ohne „ruf“ über den Text zugeordnet · 10 Min ohne Annahme → „Nochmal rufen“ · kein erfundener Stand ·
     Bewegung nur transform/opacity, reduziert still · Maße, Überlauf, Layouts, Kontrast, Sprachen/RTL.

   Gegenbeweise: pruefungen/gegen/service-pult.py (HUB_DIST=).
   ═══════════════════════════════════════════════════════════════ */
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");
const { kontrast, schlechtester } = require("./werkzeug/messen.js");

const OBEN = path.resolve(__dirname, "..");
const DIST = process.env.HUB_DIST || path.join(OBEN, "dist");
const HAEUSER = ["chocolamour", "blend"];
const UHR = new Date("2026-10-10T14:00:00").getTime();

let gut = 0, schlecht = 0;
function pruef(ok, was, info){
  if(ok) gut++; else schlecht++;
  console.log((ok ? "  ok   " : "  ROT  ") + was + (info !== undefined ? "  · " + (typeof info === "string" ? info : JSON.stringify(info)).slice(0, 220) : ""));
}

/* Öffnet #/service mit gestelltem Server. netz.antwort setzt die Antwort auf bestellung_aufgeben, netz.status die auf
   bestellung_status. */
async function oeffne(browser, haus, opt){
  opt = opt || {};
  const ctx = await browser.newContext({ viewport:{ width: opt.breite || 390, height: 900 },
    reducedMotion: opt.reduziert ? "reduce" : "no-preference", colorScheme: "light" });
  const p = await ctx.newPage();
  const netz = { rufe: [], antwort: null, status: null, verzoegerung: 0 };
  const fehler = [];
  p.on("pageerror", e => fehler.push(String(e).slice(0, 200)));
  await p.clock.setFixedTime(new Date(opt.uhr || UHR));
  await p.addInitScript(o => {
    try{
      sessionStorage.setItem("omoteno-willkommen", "1");
      /* Schlüssel wie im Hub: hSchluessel(name) = "omoteno-<name>-<Haus>" */
      if(o.tisch) sessionStorage.setItem("omoteno-tisch-" + o.haus, o.tisch);
      if(o.sprache) localStorage.setItem("tapto-sprache", o.sprache);
      if(o.licht) localStorage.setItem("omoteno-licht-" + o.haus, o.licht);
    }catch(e){}
  }, { haus: haus, tisch: opt.tisch || "", sprache: opt.sprache || "", licht: opt.licht || "" });
  await p.route("**/*", r => {
    const u = r.request().url();
    if(u.startsWith("file://")) return r.continue();
    const json = (b, st) => r.fulfill({ status: st || 200, contentType: "application/json", body: JSON.stringify(b) });
    if(/rest\/v1\/betriebe/.test(u)) return json([{ id: "11111111-1111-1111-1111-111111111111", bestell_pause: false, bestell_pause_text: "",
      hub_texte: {}, hub_stil: Object.assign({}, opt.hubstil || {}) }]);
    if(/rpc\/bestellung_aufgeben/.test(u)){
      netz.rufe.push(JSON.parse(r.request().postData() || "{}"));
      const a = netz.antwort;
      const los = () => a ? json(a.body, a.status) : json("aaaaaaaa-bbbb-cccc-dddd-" + String(netz.rufe.length).padStart(12, "0"));
      return netz.verzoegerung ? setTimeout(los, netz.verzoegerung) : los();
    }
    if(/rpc\/bestellung_status/.test(u)){
      const nr = JSON.parse(r.request().postData() || "{}").nummer;
      const st = netz.status && (netz.status[nr] || netz.status["*"]);
      return json(st ? [st] : []);
    }
    return json([]);
  });
  await p.goto("file://" + path.join(DIST, haus, "index.html") + (opt.hash || "#/service"));
  await p.waitForTimeout(1100);
  /* Formularseiten übernehmen Live-Daten (hub_stil) erst beim nächsten Seitenwechsel — einmal neu zeichnen. */
  await p.evaluate(() => zeichne()); await p.waitForTimeout(150);
  /* Vorgänge NACH dem Laden über die Funktionen des Hubs — derselbe Speicher, den er beim Neuladen liest. */
  if(opt.vorgaenge){
    await p.evaluate(v => { vorgaenge = v; vorgaengeSichern(); zeichne(); }, opt.vorgaenge);
    await p.waitForTimeout(300);
  }
  return { ctx, p, netz, fehler };
}
const zustaende = p => p.evaluate(() => Object.fromEntries([...document.querySelectorAll("#inhalt .rufknopf[data-ruf]")]
  .map(k => [k.dataset.ruf, k.dataset.zustand + (k.disabled ? "/zu" : "")])));
const zeilen = p => p.evaluate(() => [...document.querySelectorAll("#svcZentrale .svc-zeile")]
  .map(z => ({ stand: z.dataset.stand, text: z.textContent.replace(/\s+/g, " ").trim() })));
const melde = p => p.evaluate(() => (document.getElementById("melde") || {}).textContent || "");

(async () => {
  for(const h of HAEUSER) if(!fs.existsSync(path.join(DIST, h, "index.html"))){
    console.log("dist/ fehlt — erst node erzeuger/erzeuge-hub.js --alle"); process.exit(2);
  }
  const browser = await chromium.launch();

  for(const haus of HAEUSER){
    console.log("\n══ " + haus + " · Tasten und Senden ══");
    /* — Tasten = rufeSichtbar() — */
    let h = await oeffne(browser, haus);
    const s = await h.p.evaluate(() => ({ soll: rufeSichtbar().map(r => r.id), ist: [...document.querySelectorAll("#inhalt .rufknopf[data-ruf]")].map(k => k.dataset.ruf),
      alt: !!document.querySelector('[data-aktion="service"]') }));
    pruef(s.ist.length >= 5 && JSON.stringify(s.ist) === JSON.stringify(s.soll) && !s.ist.includes("rest"), "eine Taste je sichtbarem Ruf, „rest“ ohne Schalter nicht", s.ist.join(","));
    pruef(!s.alt, "kein Zwei-Schritt-Knopf „Bescheid geben“ mehr");

    /* — ohne Tisch: nichts hinaus, Feld fokussiert — */
    await h.p.click('[data-ruf="kommen"]'); await h.p.waitForTimeout(300);
    pruef(h.netz.rufe.length === 0 && await h.p.evaluate(() => document.activeElement && document.activeElement.id === "sTisch"),
      "ohne Tischnummer: kein Ruf, das Feld hat den Fokus", { rufe: h.netz.rufe.length, satz: await melde(h.p) });

    /* — Mechanik (zweite Runde): Gehäuse, Wand, Kappe; Finger drückt die Kappe 4 px bis auf die Wand, Schatten flacher,
         Lichtkante an; danach zurück an dieselbe Stelle — gemessen mit den Übergängen, nicht ohne sie — */
    const bau = await h.p.evaluate(() => [...document.querySelectorAll("#inhalt .rufknopf")].every(k =>
      k.querySelector(".svc-wand") && k.querySelector(".svc-kappe") && k.querySelector(".svc-linie") && k.querySelector(".svc-led") &&
      k.querySelector(".svc-rand") && k.querySelector(".svc-funke")) && !!document.querySelector("#inhalt .svc-konsole .rufreihe"));
    pruef(bau, "jede Taste: Gehäuse in der Konsole, Wand, Kappe, Lichtkante, LED, Rahmenlicht, Energie-Ring");
    {
      const box = await h.p.evaluate(() => { const k = document.querySelector('[data-ruf="runde"]'); const r = k.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
      const lage = () => h.p.evaluate(() => { const k = document.querySelector('[data-ruf="runde"]');
        return { kappe: k.querySelector(".svc-kappe").getBoundingClientRect().top, wand: k.querySelector(".svc-wand").getBoundingClientRect().top,
          schatten: +getComputedStyle(k.querySelector(".svc-kappe"), "::after").opacity, linie: +getComputedStyle(k.querySelector(".svc-linie")).opacity }; });
      const vor = await lage();
      await h.p.mouse.move(box.x, box.y); await h.p.mouse.down(); await h.p.waitForTimeout(180);
      const unten = await lage();
      await h.p.mouse.move(box.x, 5); await h.p.mouse.up(); await h.p.waitForTimeout(400);
      const nach = await lage();
      pruef(Math.abs(unten.kappe - vor.kappe - 4) <= .6 && Math.abs(unten.wand - vor.wand) <= .1, "gedrückt: die Kappe geht 4 px hinab, die Wand bleibt (Anschlag)", { vor: vor.kappe, unten: unten.kappe });
      pruef(unten.schatten < vor.schatten - .4 && unten.linie > .9, "gedrückt: Schatten flacher, Lichtkante an", { schatten: [vor.schatten, unten.schatten], linie: unten.linie });
      pruef(Math.abs(nach.kappe - vor.kappe) <= .3, "losgelassen: die Kappe federt an ihre Stelle zurück", { vor: vor.kappe, nach: nach.kappe });
      pruef(h.netz.rufe.length === 0, "Voraussetzung: der weggezogene Finger hat nichts gesendet", h.netz.rufe.length);
      /* Feinschliff 21.11.: ein sehr kurzer Tipp (iPhone: oft < 50 ms) muss trotzdem sichtbar drücken — die Kappe bleibt
         mindestens 130 ms unten; danach federt sie zurück. Gemessen mit weggezogenem Finger, damit nichts gesendet wird. */
      await h.p.mouse.move(box.x, box.y); await h.p.mouse.down(); await h.p.mouse.move(box.x, 5); await h.p.mouse.up();
      await h.p.waitForTimeout(60);
      const kurz = await lage();
      await h.p.waitForTimeout(450);
      const kurzNach = await lage();
      pruef(Math.abs(kurz.kappe - vor.kappe - 4) <= .8, "sehr kurzer Tipp: 60 ms nach dem Loslassen ist die Kappe noch unten (sichtbarer Druck)", { vor: vor.kappe, kurz: kurz.kappe });
      pruef(Math.abs(kurzNach.kappe - vor.kappe) <= .3 && h.netz.rufe.length === 0, "… und federt danach zurück, ohne etwas zu senden", { nach: kurzNach.kappe, rufe: h.netz.rufe.length });
      await h.p.mouse.move(box.x, box.y); await h.p.mouse.down(); await h.p.waitForTimeout(150);
      const led = await h.p.evaluate(() => { const l = document.querySelector('[data-ruf="runde"] .svc-led');
        return { scale: getComputedStyle(l).scale, hof: +getComputedStyle(l, "::after").opacity }; });
      await h.p.mouse.move(box.x, 5); await h.p.mouse.up(); await h.p.waitForTimeout(400);
      pruef(parseFloat(led.scale) > 1.05 && led.hof >= .5, "gedrückt: die LED wird sofort größer und heller", led);
      pruef(h.netz.rufe.length === 0, "Voraussetzung: auch dieser Druck hat nichts gesendet", h.netz.rufe.length);
    }
    /* — LEDs in Bereitschaft: langsam atmend, versetzt (keine Lichterkette), nur transform/opacity — */
    {
      /* Auf einer FRISCHEN Seite: jeder Druck startet das Atmen seiner Taste neu — nach den Proben oben wären die Tasten
         schon dadurch versetzt, und die Probe könnte den Gleichtakt nicht sehen (Gegenbeweis P19 blieb so grün). */
      const fr = await oeffne(browser, haus, { tisch: "4" });
      const b = await fr.p.evaluate(() => [...document.querySelectorAll('#inhalt .rufknopf[data-zustand="bereit"] .svc-led')].map(l => {
        const a = l.getAnimations({ subtree: true }).find(x => x.animationName === "svcLedAtmen");
        return a ? { dauer: a.effect.getTiming().duration, endlos: a.effect.getTiming().iterations === Infinity, zeit: Math.round((a.effect.getComputedTiming().progress || 0) * 3400) } : null; }));   /* Phase MIT Verzögerung — currentTime kennt sie nicht */
      pruef(b.length >= 4 && b.every(x => x && x.endlos && x.dauer >= 3000), "Bereitschaft: jede LED atmet langsam (≥ 3 s)", b);
      pruef(new Set(b.filter(Boolean).map(x => Math.round(x.zeit / 100))).size >= 4, "… versetzt, nicht im Gleichtakt", b.map(x => x && x.zeit));
      await fr.ctx.close();
      const alt = await h.p.evaluate(() => ({ punkte: document.querySelectorAll("#inhalt .svc-kled, #inhalt .svc-kkopf").length,
        schirm: !!document.querySelector("#svcZentrale .svc-zschirm") }));
      pruef(alt.punkte === 0, "die drei Schmuckpunkte ohne Bedeutung sind weg", alt.punkte);
      pruef(alt.schirm, "Service Center im Gehäuse des Pults: Rahmen mit hellem Schirm darin");
    }

    /* — ein Tipp = genau ein Ruf — */
    await h.p.fill("#sTisch", "12");
    const el1 = await h.p.$('[data-ruf="kommen"]');
    await h.p.evaluate(() => { document.querySelector('[data-ruf="kommen"]').__probe = 1; });
    h.netz.verzoegerung = 300;
    await h.p.click('[data-ruf="kommen"]'); await h.p.waitForTimeout(60);
    const zuend = await h.p.evaluate(() => { const k = document.querySelector('[data-ruf="kommen"]');
      return { z: k.classList.contains("svc-zuendung"), an: k.getAnimations({ subtree: true }).map(a => a.animationName) }; });
    pruef(zuend.z && zuend.an.includes("svcRahmen") && zuend.an.includes("svcImpuls"), "Zündung: ein Lichtimpuls läuft einmal um den Rahmen und über die Kappe", zuend.an);
    await h.p.waitForTimeout(330);
    const energie = await h.p.evaluate(() => { const k = document.querySelector('[data-ruf="kommen"]');
      return { e: k.classList.contains("svc-energie"), an: k.getAnimations({ subtree: true }).map(a => a.animationName) }; });
    pruef(energie.e && energie.an.includes("svcFunke"), "angekommen: einmal Energie (Ring aus der LED)", energie.an);
    await h.p.waitForTimeout(1100);
    pruef(await h.p.evaluate(() => { const k = document.querySelector('[data-ruf="kommen"]'); return !k.classList.contains("svc-zuendung") && !k.classList.contains("svc-energie"); }),
      "Zündung und Energie sind danach wieder weg (einmalig)");
    h.netz.verzoegerung = 0;
    pruef((await melde(h.p)) === "", "kein zusätzlicher Erfolgssatz — Taste und Service Center sagen es (keine Dopplung)", await melde(h.p));
    const r1 = h.netz.rufe[0] || {};
    const sollText = await h.p.evaluate(() => SERVICE.rufe.find(r => r.id === "kommen").text);
    pruef(h.netz.rufe.length === 1 && r1.p_quelle === "service" && r1.p_notiz === sollText && String(r1.p_tisch) === "12",
      "ein Tipp: genau ein Serviceruf mit Text und Tisch", { n: h.netz.rufe.length, notiz: r1.p_notiz, tisch: r1.p_tisch });
    let z = await zustaende(h.p);
    pruef(z.kommen === "ok/zu", "danach: Taste „Übermittelt“ und gesperrt", z.kommen);
    pruef(await h.p.evaluate(() => document.querySelector('[data-ruf="kommen"]').__probe === 1), "dieselbe Taste, kein Neuaufbau (§4.3)");
    await el1.click({ force: true }).catch(() => {}); await h.p.waitForTimeout(300);
    pruef(h.netz.rufe.length === 1, "zweiter Tipp auf dieselbe Taste schickt nichts", h.netz.rufe.length);
    let zl = await zeilen(h.p);
    pruef(zl.length === 1 && zl[0].stand === "ok" && /14:00/.test(zl[0].text), "Service Center: eine Zeile „Übermittelt“ mit Zeit", zl);
    pruef(await h.p.evaluate(() => document.getElementById("vstreifen").hidden), "auf der Serviceseite kein Streifen (keine Doppelanzeige)");

    /* — Doppeltipp (langsamer Server) — */
    h.netz.verzoegerung = 400;
    await h.p.dblclick('[data-ruf="runde"]'); await h.p.waitForTimeout(100);
    z = await zustaende(h.p);
    pruef(z.runde === "sendet/zu", "während des Sendens: „Wird gesendet“ und gesperrt", z.runde);
    await h.p.waitForTimeout(700);
    pruef(h.netz.rufe.length === 2, "Doppeltipp: genau ein Ruf", h.netz.rufe.length);
    h.netz.verzoegerung = 0;

    /* — Fehler 500 — */
    h.netz.antwort = { status: 500, body: { message: "boom" } };
    await h.p.click('[data-ruf="wasser"]'); await h.p.waitForTimeout(500);
    z = await zustaende(h.p); zl = await zeilen(h.p);
    pruef(z.wasser === "fehler" && /bemerkbar/.test(await melde(h.p)), "500: Taste zeigt Fehler, bleibt bedienbar, ehrlicher Satz", z.wasser);
    pruef(!zl.some(x => x.stand === "ok" && /Wasser/.test(x.text)) && zl.some(x => x.stand === "fehler"), "500: kein „Übermittelt“, eine Fehlerzeile", zl.map(x => x.stand));
    const warn = await h.p.evaluate(() => { const l = document.querySelector('[data-ruf="wasser"] .svc-led');
      return { farbe: getComputedStyle(l).backgroundColor, rot: getComputedStyle(document.body).getPropertyValue("--rot"),
        an: l.getAnimations({ subtree: true }).map(a => [a.animationName, a.effect.getTiming().iterations]) }; });
    pruef(warn.an.some(([n, i]) => n === "svcWarnen" && i >= 2 && i <= 4) && !warn.an.some(([, i]) => i === Infinity),
      "Fehler: die LED warnt ein paar Mal und steht dann rot (kein Dauerblinken)", warn.an);
    await h.p.clock.setFixedTime(new Date(UHR + 7000));
    await h.p.evaluate(() => serviceZentraleZeichnen()); await h.p.waitForTimeout(100);
    z = await zustaende(h.p); zl = await zeilen(h.p);
    pruef(z.wasser === "bereit" && !zl.some(x => x.stand === "fehler"), "nach ein paar Sekunden ist die Taste wieder bereit", z.wasser);

    /* — Bremse — */
    h.netz.antwort = { status: 400, body: { code: "P0001", message: "zu viele", hint: "bremse:7", details: null } };
    await h.p.click('[data-ruf="wasser"]'); await h.p.waitForTimeout(500);
    pruef(/7/.test(await melde(h.p)) && (await zustaende(h.p)).wasser === "bereit", "Bremse vom Server: Satz mit seinen Minuten, kein Fehlerzustand", await melde(h.p));
    h.netz.antwort = null;

    /* — Stand vom Team: arbeit (5 Min) → fertig, am selben Element — */
    const nr1 = h.netz.rufe.length ? "aaaaaaaa-bbbb-cccc-dddd-000000000001" : "";
    await h.p.evaluate(() => { document.querySelector("#svcZentrale").__probe = 1; });
    h.netz.status = { [nr1]: { status: "arbeit", wartezeit_min: 5, tagesnummer: null } };
    await h.p.evaluate(() => vorgaengeAbfragen()); await h.p.waitForTimeout(500);
    zl = await zeilen(h.p); z = await zustaende(h.p);
    const k = zl.find(x => /Tisch|einmal/.test(x.text) && x.stand === "angenommen");
    pruef(!!k && /angenommen/i.test(k.text) && /5 Min/.test(k.text), "arbeit + 5 Min: „Vom Team angenommen · ca. 5 Min“", zl.map(x => x.text));
    const unter = await h.p.evaluate(() => { const f = id => { const k = document.querySelector('[data-ruf="' + id + '"]');
      return { led: getComputedStyle(k.querySelector(".svc-led")).backgroundColor, linie: getComputedStyle(k.querySelector(".svc-linie")).backgroundColor,
        voll: getComputedStyle(k.querySelector(".svc-voll")).backgroundColor, stand: k.querySelector(".svc-standtext").textContent }; };
      return { ok: f("runde"), an: f("kommen"), wechsel: !!document.querySelector('#svcZentrale .svc-zeile[data-stand="angenommen"].wechsel') }; });
    pruef(unter.ok.voll !== unter.an.voll && unter.ok.linie !== unter.an.linie && unter.ok.stand !== unter.an.stand,
      "„Übermittelt“ und „Vom Team angenommen“ sind nicht zu verwechseln (Rahmen, Lichtkante, Wort)", unter);
    pruef(unter.wechsel, "der Wechsel des Stands leuchtet an der Zeile kurz auf");
    await h.p.waitForTimeout(1000);
    const still = await h.p.evaluate(() => { const endlos = sel => [...document.querySelectorAll(sel)].flatMap(e => e.getAnimations({ subtree: true }))
      .filter(a => a.effect && a.effect.getTiming().iterations === Infinity).map(a => a.animationName);
      return { ok: endlos('[data-ruf="runde"] .svc-led, [data-ruf="runde"] .svc-linie, [data-ruf="runde"] .svc-rand'),
        an: endlos('[data-ruf="kommen"] .svc-led, [data-ruf="kommen"] .svc-linie, [data-ruf="kommen"] .svc-rand'),
        zeilen: endlos('#svcZentrale .svc-zeile') }; });
    pruef(!still.ok.length && !still.an.length && !still.zeilen.length, "„Übermittelt“ und „Angenommen“ stehen nach der Aktivierung still (kein Dauerblinken)", still);
    pruef(z.kommen === "angenommen/zu" && await h.p.evaluate(() => document.querySelector('[data-ruf="kommen"]').__probe === 1 && document.querySelector("#svcZentrale").__probe === 1),
      "Taste „angenommen“, dieselben Elemente", z.kommen);
    h.netz.status = { [nr1]: { status: "fertig", wartezeit_min: 5, tagesnummer: null } };
    await h.p.evaluate(() => vorgaengeAbfragen()); await h.p.waitForTimeout(500);
    zl = await zeilen(h.p); z = await zustaende(h.p);
    pruef(zl.some(x => x.stand === "erledigt" && /Erledigt/.test(x.text)) && z.kommen === "bereit", "fertig: „Erledigt“, die Taste ist wieder bereit", { z: z.kommen, zl: zl.map(x => x.stand) });
    const ord = await h.p.evaluate(() => ({ offenOben: [...document.querySelectorAll("#svcZentrale .svc-zliste:first-of-type .svc-zeile")].every(z => z.dataset.stand !== "erledigt"),
      fertigUnten: [...document.querySelectorAll("#svcZentrale .svc-zfertig .svc-zeile")].map(z => z.dataset.stand) }));
    pruef(ord.offenOben && ord.fertigUnten.length === 1 && ord.fertigUnten[0] === "erledigt", "Offenes oben, Erledigtes darunter in einer eigenen Liste", ord);
    const alles = await h.p.evaluate(() => document.getElementById("inhalt").textContent + " " + document.getElementById("vstreifen").textContent);
    pruef(!/unterwegs|bei Ihnen|on the way/i.test(alles), "kein erfundener Stand („unterwegs“, „bei Ihnen“)");
    pruef(await h.p.evaluate(() => !("Wir sind unterwegs" in TEXTE) && !("Jemand ist bei Ihnen" in TEXTE) && V_STUFEN_SERVICE.arbeit.text === "Vom Team angenommen"),
      "der Streifen nutzt dieselben ehrlichen Sätze");

    /* — Neuladen behält die Zeilen, Startseite zeigt den Streifen — */
    const vorher = (await zeilen(h.p)).filter(x => x.stand !== "fehler").length;
    await h.p.reload(); await h.p.waitForTimeout(1100);
    pruef((await zeilen(h.p)).length === vorher && vorher >= 2, "Neuladen: dieselben Zeilen", { vorher, nachher: (await zeilen(h.p)).length });
    await h.p.evaluate(() => { location.hash = "#/"; }); await h.p.waitForTimeout(600);
    pruef(await h.p.evaluate(() => !document.getElementById("vstreifen").hidden), "auf der Startseite steht der Streifen weiter");
    pruef(h.fehler.length === 0, "keine Skriptfehler", h.fehler);
    await h.ctx.close();

    /* — „rest“ mit Schalter — */
    h = await oeffne(browser, haus, { hubstil: { restMitnehmen: true }, tisch: "4" });
    pruef(await h.p.evaluate(() => !!document.querySelector('#inhalt [data-ruf="rest"]')), "mit Schalter steht die Taste „Rest zum Mitnehmen“");
    pruef(await h.p.evaluate(() => !document.getElementById("sTisch") && !!document.querySelector("#svcZentrale .svc-zkopf")),
      "Tisch bekannt: kein Feld, das Center nennt den Tisch", await h.p.evaluate(() => document.querySelector("#svcZentrale").textContent));
    await h.ctx.close();

    /* — alter Vorgang ohne „ruf“; 10 Min ohne Annahme → „Nochmal rufen“ — */
    const text = "Etwas Wasser, bitte";
    h = await oeffne(browser, haus, { tisch: "4", vorgaenge: [
      { art: "service", nummer: "v-alt", tisch: "4", ruftext: text, status: "neu", zeit: UHR - 60000 },
      { art: "service", nummer: "v-lang", tisch: "4", ruf: "runde", ruftext: "Noch eine Runde, bitte", status: "neu", zeit: UHR - 11 * 60000 }] });
    z = await zustaende(h.p);
    pruef(z.wasser === "ok/zu", "alter Vorgang ohne „ruf“ wird über den Text zugeordnet", z.wasser);
    pruef(z.runde === "erneut" && await h.p.evaluate(() => /Nochmal/.test(document.querySelector('[data-ruf="runde"]').textContent)),
      "nach 10 Min ohne Annahme: „Nochmal rufen“, bedienbar", z.runde);
    await h.p.click('[data-ruf="runde"]'); await h.p.waitForTimeout(500);
    pruef(h.netz.rufe.length === 1, "„Nochmal rufen“ schickt einen neuen Ruf", h.netz.rufe.length);
    await h.ctx.close();
  }

  console.log("\n══ Bewegung ══");
  {
    const h = await oeffne(browser, "chocolamour", { tisch: "3" });
    h.netz.verzoegerung = 600;
    await h.p.click('[data-ruf="zahlen"]'); await h.p.waitForTimeout(150);
    const an = await h.p.evaluate(() => {
      const k = document.querySelector('[data-ruf="zahlen"]');
      const a = k.getAnimations({ subtree: true });
      const props = new Set();
      a.forEach(x => x.effect && x.effect.getKeyframes().forEach(f => Object.keys(f).forEach(p => { if(!["offset","easing","composite","computedOffset"].includes(p)) props.add(p); })));
      /* Nur Elemente mit einer Dauer — ohne Übergang meldet der Browser „all 0s“. */
      const t = [...document.querySelectorAll("#inhalt .rufknopf, #inhalt .rufknopf *")].map(e => getComputedStyle(e))
        .filter(cs => cs.transitionDuration.split(",").some(d => parseFloat(d) > 0)).map(cs => cs.transitionProperty).join(",");
      return { n: a.length, props: [...props], trans: t };
    });
    pruef(an.n >= 2, "beim Senden laufen Lichtlauf und Impuls", an.n);
    pruef(an.props.length && an.props.every(p => /^(transform|opacity|translate|scale)$/.test(p)), "Animationen nur transform/translate/scale/opacity", an.props);
    const trans = an.trans.split(",").map(x => x.trim()).filter(x => x && x !== "all" && x !== "none");
    pruef(!/\ball\b/.test(an.trans) && trans.every(x => /^(transform|opacity|translate|scale)$/.test(x)), "Übergänge nur transform/translate/opacity", [...new Set(trans)]);
    await h.ctx.close();
    const r = await oeffne(browser, "chocolamour", { tisch: "3", reduziert: true });
    r.netz.verzoegerung = 600;
    await r.p.click('[data-ruf="zahlen"]'); await r.p.waitForTimeout(150);
    const n = await r.p.evaluate(() => document.querySelector("#inhalt").getAnimations({ subtree: true })
      .filter(a => a.effect && a.effect.target && a.effect.target.closest(".rufreihe, #svcZentrale")).length);
    pruef(n === 0, "reduzierte Bewegung: im Pult läuft nichts", n);
    await r.ctx.close();
  }

  console.log("\n══ Maße, Layouts, Kontrast, Sprachen ══");
  for(const haus of HAEUSER){
    for(const licht of ["hell", "dunkel", "weiss", "schwarz"]){
      for(const breite of [320, 390, 430]){
        for(const layout of [null, "kacheln", "gross"]){
          if(layout && breite !== 320) continue;
          if(licht !== "hell" && (breite !== 390 || layout)) continue;
          const h = await oeffne(browser, haus, { breite, licht, tisch: "8", hubstil: layout ? { seiten: { service: layout } } : {},
            vorgaenge: [{ art: "service", nummer: "v1", tisch: "8", ruf: "zahlen", ruftext: "Wir möchten zahlen", status: "arbeit", warte: 5, zeit: UHR - 60000 }] });
          const m = await h.p.evaluate(() => {
            const ks = [...document.querySelectorAll("#inhalt .rufknopf")].map(k => k.getBoundingClientRect());
            const raus = document.documentElement.scrollWidth - innerWidth;
            let abstand = 99;
            for(let i = 0; i < ks.length; i++) for(let j = i + 1; j < ks.length; j++){
              const a = ks[i], b = ks[j];
              const dx = Math.max(0, Math.max(a.left, b.left) - Math.min(a.right, b.right));
              const dy = Math.max(0, Math.max(a.top, b.top) - Math.min(a.bottom, b.bottom));
              abstand = Math.min(abstand, Math.max(dx, dy));
            }
            /* Auch color(srgb 0–1 / a): color-mix() kommt so heraus — ohne das stieg die Messung über das dunkle Gehäuse
               des Service Centers hinweg zum hellen Seitengrund (1,13:1, ein Messfehler, kein Befund). */
            const lies = c => { let x = /rgba?\(([\d.]+)[, ]+([\d.]+)[, ]+([\d.]+)/.exec(c); if(x) return [+x[1], +x[2], +x[3]];
              x = /color\(srgb ([\d.e-]+) ([\d.e-]+) ([\d.e-]+)/.exec(c); return x ? [x[1] * 255, x[2] * 255, x[3] * 255] : null; };
            const alpha = c => { const a = /rgba\(.*,\s*([\d.]+)\)$/.exec(c) || /color\(srgb [^/]*\/\s*([\d.]+)\)/.exec(c); return a ? +a[1] : 1; };
            const grundVon = e => { for(let k = e; k; k = k.parentElement){ const bg = getComputedStyle(k).backgroundColor, c = lies(bg);
              if(c && alpha(bg) > .95) return c; } return null; };
            const paare = [];
            [["#inhalt .rufknopf .ruftext", ".svc-kappe"], ["#inhalt .rufknopf .svc-standtext", ".svc-kappe"],
             ["#svcZentrale .svc-zname", "#svcZentrale"], ["#svcZentrale .svc-zstand", "#svcZentrale"], ["#svcZentrale .svc-zzeit", "#svcZentrale"],
             ["#svcZentrale .svc-zkopf", "#svcZentrale"]].forEach(([t, g]) => {
              document.querySelectorAll(t).forEach(e => paare.push({ t, f: lies(getComputedStyle(e).color), g: grundVon(e) }));
            });
            return { h: Math.min(...ks.map(k => k.height)), w: Math.min(...ks.map(k => k.width)), raus, abstand, paare, grund: getComputedStyle(document.documentElement).backgroundColor };
          });
          const tag = haus + " " + licht + " " + breite + (layout ? " " + layout : "");
          const lw = await h.p.evaluate(() => { try{ return localStorage.getItem(LICHT_SCHLUESSEL); }catch(e){ return null; } });
          pruef(lw === licht, tag + ": Voraussetzung: Licht-Wahl liegt an", lw);
          pruef(m.h >= 64 && m.w >= 44 && m.raus <= 0 && m.abstand >= 10, tag + ": Tasten ≥ 64 px, Abstand ≥ 10, kein Überlauf", { h: m.h, w: m.w, raus: m.raus, abstand: m.abstand });
          const schlecht = m.paare.filter(x => !x.f || !x.g || kontrast(x.f, x.g) < 4.5).map(x => x.t + " " + (x.f && x.g ? kontrast(x.f, x.g).toFixed(2) : "?"));
          pruef(m.paare.length >= 10 && !schlecht.length, tag + ": jede Schrift ≥ 4,5:1 auf ihrer Fläche", schlecht.slice(0, 3));
          if(!layout && breite === 390){
            /* Auf der Kappe liegt ein leiser Verlauf: dort zählt der schlechteste gemalte Bildpunkt hinter dem Namen. */
            const w = await schlechtester(h.p, '#inhalt .rufknopf[data-ruf="runde"] .ruftext', true);
            pruef(w && w >= 4.5, tag + ": Name auf der Kappe ≥ 4,5:1 am schlechtesten Bildpunkt", w && w.toFixed(2));
          }
          await h.ctx.close();
        }
      }
    }
  }
  for(const sprache of ["en", "ar"]){
    const h = await oeffne(browser, "chocolamour", { sprache, tisch: "2", breite: 360 });
    const r = await h.p.evaluate(() => ({ dir: document.documentElement.dir, t: document.getElementById("inhalt").textContent,
      raus: document.documentElement.scrollWidth - innerWidth }));
    pruef(!/Antippen zum Rufen|Service Center ·|Keine offenen Rufe|Ein Tipp genügt/.test(r.t) && r.raus <= 0 && (sprache !== "ar" || r.dir === "rtl"),
      sprache + ": übersetzt" + (sprache === "ar" ? ", rechts nach links" : "") + ", kein Überlauf", { dir: r.dir, raus: r.raus });
    await h.p.click('[data-ruf="zahlen"]'); await h.p.waitForTimeout(500);
    const t2 = await h.p.evaluate(() => document.getElementById("svcZentrale").textContent);
    pruef(!/Übermittelt|gesendet/.test(t2) && t2.length > 5, sprache + ": Service Center übersetzt", t2.slice(0, 80));
    await h.ctx.close();
  }

  await browser.close();
  console.log("\n" + gut + " ok, " + schlecht + " rot");
  process.exit(schlecht ? 1 : 0);
})();
