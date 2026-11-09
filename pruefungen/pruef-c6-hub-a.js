/* ═══════════════════════════════════════════════════════════════════
   PRÜFUNG · Hub für den Gast · Zuletzt angesehen, Auswahl, Bestellpass — Block C6a (08.11.)

     NODE_PATH=$(npm root -g) node pruefungen/pruef-c6-hub-a.js   (braucht dist/; HUB_DIST=… für Gegenbeweise)

   · Startseite: ohne angesehene Gerichte KEIN neuer Teil (fünf Häuser); nach fünf Detailblättern höchstens vier,
     das jüngste zuerst, ein Tipp öffnet sein Blatt; nur sessionStorage, Eintrag in SPEICHER_EINTRAEGE; Vorschau zeigt nichts.
   · Auswahl: Entfernen (− bei 1 und ×) zeigt „Rückgängig“; ein Tipp bringt Menge UND Extras zurück; nach 5 s ist
     der Streifen weg; „Als Text teilen“ (Web Share, sonst Zwischenablage); „Pro Person“ 2–12, auf Cent, Rest genannt.
   · Bestellpass: „Noch ein Getränk?“ nur mit Getränk in der Bestellung, legt es in die Auswahl (keine Bestellung);
     „Personal rufen“ nur am Tisch; „Beleg kopieren“ = Posten und Summe.
   · Englisch übersetzt, Arabisch gespiegelt; 360 px ohne Überlauf, Knöpfe ≥ 44 px, Streifen ≥ 4,5:1.
   ═══════════════════════════════════════════════════════════════════ */
const { chromium } = require("playwright");
const path = require("path");
const { oeffneHub } = require("./werkzeug/start-hub");

const OBEN = path.resolve(__dirname, "..");
const DIST = process.env.HUB_DIST || path.join(OBEN, "dist");
let n = 0, f = 0;
function pruef(b, t, d) {
  n++; if (!b) f++;
  console.log((b ? "  ok   " : "  FEHL ") + t + (d !== undefined ? "  → " + (typeof d === "string" ? d : JSON.stringify(d)).slice(0, 240) : ""));
}
const lum = c => { const m = String(c).match(/[\d.]+/g).slice(0, 3).map(Number).map(v => v / 255).map(v => v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4)); return .2126 * m[0] + .7152 * m[1] + .0722 * m[2]; };
const kontrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
/* Teilen und Zwischenablage gestellt: was hinausginge, wird festgehalten. */
const TEILEN = `window.__geteilt = []; window.__kopiert = [];
  Object.defineProperty(navigator, "clipboard", { value: { writeText: t => { window.__kopiert.push(t); return Promise.resolve(); } }, configurable: true });`;
const MIT_SHARE = TEILEN + `navigator.share = d => { window.__geteilt.push(d); return Promise.resolve(); };`;

(async () => {
  const browser = await chromium.launch();
  const auf = o => oeffneHub(browser, Object.assign({ dist: DIST }, o));

  console.log("\n══ 1 · Startseite ohne angesehene Gerichte ══");
  for (const haus of ["chocolamour", "blend", "nordstern", "minhkeey", "piugusto"]) {
    const h = await auf({ haus });
    const r = await h.p.evaluate(() => ({ teil: !!document.querySelector(".gesehen"), speicher: sessionStorage.getItem(GESEHEN_SCHL) }));
    pruef(!r.teil && r.speicher === null, haus + ": kein Teil „Zuletzt angesehen“, nichts gemerkt", r);
    pruef(!h.fehler.length, haus + ": kein Seitenfehler", h.fehler);
    await h.ctx.close();
  }

  console.log("\n══ 2 · Zuletzt angesehen ══");
  {
    const h = await auf({ haus: "blend", hash: "#/speisekarte" });
    /* Fünf Gerichte aus allen Karten des Hauses; das erste über einen echten Tipp in der Speisekarte, die übrigen über detailOeffnen. */
    const namen = await h.p.evaluate(() => { const l = []; alleKarten().forEach(([k, d]) => d.forEach(gr => gr.eintraege.forEach(e => { if (!l.includes(e.n)) l.push(e.n); }))); return l.slice(0, 5); });
    pruef(namen.length === 5, "Voraussetzung: fünf Gerichte im Haus", namen);
    await h.p.click('#inhalt [data-detail="' + encodeURIComponent(namen[0]) + '"] >> nth=0'); await h.p.waitForTimeout(300);
    pruef(await h.p.evaluate(() => detailName), "Voraussetzung: der echte Tipp öffnet das Blatt");
    await h.p.keyboard.press("Escape"); await h.p.waitForTimeout(250);
    for (const nm of namen.slice(1)) { await h.p.evaluate(nm => detailOeffnen(nm), nm); await h.p.waitForTimeout(150); await h.p.keyboard.press("Escape"); await h.p.waitForTimeout(150); }
    await h.p.evaluate(() => { location.hash = "#/"; }); await h.p.waitForTimeout(400);
    const r = await h.p.evaluate(() => ({ chips: [...document.querySelectorAll(".gesehen .gs-chip")].map(b => [b.textContent, Math.round(b.getBoundingClientRect().height)]),
      sess: sessionStorage.getItem(GESEHEN_SCHL), lokal: Object.keys(localStorage).filter(k => /gesehen/.test(k)), eintrag: SPEICHER_EINTRAEGE.some(e => e.m === "omoteno-gesehen-") }));
    const erwartet = namen.slice(1).reverse();
    pruef(r.chips.length === 4 && r.chips.map(c => c[0]).join("|") === erwartet.join("|"), "vier, das jüngste zuerst", [r.chips.map(c => c[0]), erwartet]);
    pruef(r.chips.every(c => c[1] >= 44), "Chips ≥ 44 px", r.chips.map(c => c[1]));
    pruef(r.sess && !r.lokal.length && r.eintrag, "nur in der Sitzung gemerkt, Eintrag in SPEICHER_EINTRAEGE", r);
    await h.p.click(".gesehen .gs-chip >> nth=1"); await h.p.waitForTimeout(400);
    const offen = await h.p.evaluate(() => ({ an: document.getElementById("warenkarte").classList.contains("an"), name: detailName }));
    pruef(offen.an && offen.name === erwartet[1], "ein Tipp öffnet genau dieses Blatt", offen);
    await h.ctx.close();
    const v = await auf({ haus: "blend", vorschau: true, initSkript: "sessionStorage.setItem('omoteno-gesehen-blend', JSON.stringify(['Waffel Classic']))" });
    pruef(!(await v.p.evaluate(() => !!document.querySelector(".gesehen"))), "in der Vorschau des Boards kein Teil „Zuletzt angesehen“");
    await v.ctx.close();
    const x = await auf({ haus: "blend", initSkript: "sessionStorage.setItem('omoteno-gesehen-blend', JSON.stringify(['<img src=x onerror=window.__x=1>', 7, 'Waffel Classic']))" });
    const rx = await x.p.evaluate(() => ({ chips: [...document.querySelectorAll(".gesehen .gs-chip")].map(b => b.textContent), x: window.__x }));
    pruef(rx.chips.join("|") === "Waffel Classic" && !rx.x, "unbekannte oder kaputte Einträge fallen still weg", rx);
    await x.ctx.close();
  }

  console.log("\n══ 3 · Auswahl: Rückgängig, Teilen, Pro Person ══");
  {
    const h = await auf({ haus: "blend", hash: "#/auswahl", korb: ["Waffel Classic", "Banane Erdbeere"], initSkript: MIT_SHARE });
    await h.p.evaluate(() => { merk["Waffel Classic"].m = 2; optWahl["Waffel Classic"] = { probe: ["X"] }; merkSpeichern(); $("inhalt").innerHTML = SEITEN.auswahl(); });
    const minus = '[data-menge="' + encodeURIComponent("Waffel Classic") + '"][data-dir="-1"]';
    await h.p.click(minus); await h.p.click(minus); await h.p.waitForTimeout(350);
    const s1 = await h.p.evaluate(() => { const r = document.getElementById("rueckStreifen"), k = r && r.querySelector("button");
      return { da: !!r, text: r ? r.textContent : "", korb: !!merk["Waffel Classic"], h: k ? Math.round(k.getBoundingClientRect().height) : 0,
               farbe: k ? [getComputedStyle(k).color, getComputedStyle(k).backgroundColor] : null }; });
    pruef(s1.da && /Waffel Classic/.test(s1.text) && !s1.korb, "− bei 1 entfernt; der Streifen nennt das Gericht", s1);
    pruef(s1.h >= 44 && s1.farbe && kontrast(s1.farbe[0], s1.farbe[1]) >= 4.5, "„Rückgängig“ ≥ 44 px, ≥ 4,5:1", s1.farbe && kontrast(s1.farbe[0], s1.farbe[1]).toFixed(2));
    await h.p.click("[data-rueck]"); await h.p.waitForTimeout(200);
    const s2 = await h.p.evaluate(() => ({ m: merk["Waffel Classic"] && merk["Waffel Classic"].m, opt: JSON.stringify(optWahl["Waffel Classic"] || null), streifen: !!document.getElementById("rueckStreifen"),
      zeile: !!document.querySelector('[data-zeile="' + encodeURIComponent("Waffel Classic") + '"]') }));
    pruef(s2.m === 1 && s2.opt === '{"probe":["X"]}' && !s2.streifen && s2.zeile, "ein Tipp: Zeile mit Menge und Extras zurück, Streifen weg", s2);
    await h.p.click('[data-menge="' + encodeURIComponent("Banane Erdbeere") + '"][data-dir="-1"]'); await h.p.waitForTimeout(300);
    pruef(await h.p.evaluate(() => !!document.getElementById("rueckStreifen")), "Voraussetzung: Streifen nach dem nächsten Entfernen da");
    await h.p.waitForTimeout(5300);
    pruef(await h.p.evaluate(() => !document.getElementById("rueckStreifen") && !merk["Banane Erdbeere"]), "nach 5 s ist der Streifen weg, das Gericht bleibt entfernt");
    /* Teilen */
    await h.p.evaluate(() => { merk["Banane Erdbeere"] = { n: "Banane Erdbeere", p: "10,90", b: "", m: 1 }; merk["Waffel Classic"].m = 1; merkSpeichern(); $("inhalt").innerHTML = SEITEN.auswahl(); });
    await h.p.click('[data-aktion="auswahlTeilen"]'); await h.p.waitForTimeout(200);
    const geteilt = await h.p.evaluate(() => window.__geteilt.map(d => d.text));
    pruef(geteilt.length === 1 && /1 × Waffel Classic/.test(geteilt[0]) && /1 × Banane Erdbeere – 10,90 €/.test(geteilt[0]) && /Zwischensumme: 19,40 €/.test(geteilt[0]),
      "„Als Text teilen“: Posten, Preise, Zwischensumme", geteilt[0]);
    /* Pro Person */
    const pp = async () => h.p.evaluate(() => document.getElementById("ppBetrag").textContent);
    pruef(await pp() === "Für 2 Personen: je 9,70 €", "zwei Personen: je 9,70 €", await pp());
    await h.p.click('[data-pp="1"]');
    pruef(await pp() === "Für 3 Personen: je 6,46 € Es bleiben 2 Cent übrig.", "drei Personen: je 6,46 €, 2 Cent Rest", await pp());
    for (let i = 0; i < 12; i++) await h.p.click('[data-pp="1"]');
    pruef(await h.p.evaluate(() => document.getElementById("ppZahl").textContent) === "12", "höchstens 12");
    for (let i = 0; i < 14; i++) await h.p.click('[data-pp="-1"]');
    pruef(await h.p.evaluate(() => document.getElementById("ppZahl").textContent) === "2", "mindestens 2");
    const kn = await h.p.evaluate(() => [...document.querySelectorAll("[data-pp], [data-aktion=auswahlTeilen]")].map(b => Math.round(b.getBoundingClientRect().height)));
    pruef(kn.every(x => x >= 44), "Knöpfe ≥ 44 px", kn);
    pruef(!h.fehler.length, "kein Seitenfehler", h.fehler);
    await h.ctx.close();
    const ohne = await auf({ haus: "blend", hash: "#/auswahl", korb: ["Waffel Classic"], initSkript: TEILEN });
    await ohne.p.click('[data-aktion="auswahlTeilen"]'); await ohne.p.waitForTimeout(200);
    const k = await ohne.p.evaluate(() => ({ kop: window.__kopiert, satz: document.getElementById("awMelde").textContent }));
    pruef(k.kop.length === 1 && /Waffel Classic/.test(k.kop[0]) && k.satz === "Kopiert.", "ohne Web Share: in die Zwischenablage, mit Satz", k);
    await ohne.ctx.close();
  }

  console.log("\n══ 4 · Bestellpass ══");
  {
    const bestellt = async (o, b) => {
      const h = await auf(Object.assign({ haus: "blend", initSkript: TEILEN }, o));
      const r = await h.p.evaluate(b => {
        const getr = []; alleKarten().forEach(([k, d]) => { if (karteIstGetraenk(k)) d.forEach(gr => gr.eintraege.forEach(e => { if (e.p !== "–") getr.push(e.n); })); });
        const posten = (b.getraenk ? [{ n: getr[0], m: 2 }] : []).concat([{ n: "Waffel Classic", m: 1 }]);
        letzteBestellung = { nummer: "abc", tagesnummer: "17", tisch: b.tisch || "", posten, summe: 12.5 };
        location.hash = "#/bestellt";
        return getr[0];
      }, b);
      await h.p.waitForTimeout(400);
      h.getraenk = r; return h;
    };
    const h = await bestellt({}, { getraenk: true, tisch: "5" });
    const r = await h.p.evaluate(() => ({ g: !!document.querySelector('[data-aktion="getraenkNochmal"]'), ruf: !!document.querySelector('#inhalt a[href="#/service"]'),
      beleg: !!document.querySelector('[data-aktion="belegKopieren"]'), anfragen: 0 }));
    pruef(r.g && r.ruf && r.beleg, "mit Getränk am Tisch: alle drei Wege da", r);
    const vor = h.anfragen.filter(u => /rpc\/bestellung/.test(u)).length;
    await h.p.click('[data-aktion="getraenkNochmal"]'); await h.p.waitForTimeout(400);
    const g = await h.p.evaluate(nm => ({ hash: location.hash, m: merk[nm] && merk[nm].m, n: Object.keys(merk) }), h.getraenk);
    pruef(g.hash === "#/auswahl" && g.m === 1 && g.n.length === 1, "„Noch ein Getränk?“ legt genau das Getränk in die Auswahl", g);
    pruef(h.anfragen.filter(u => /rpc\/bestellung/.test(u)).length === vor, "keine Bestellung abgeschickt");
    await h.p.evaluate(() => { location.hash = "#/bestellt"; }); await h.p.waitForTimeout(300);
    await h.p.click('[data-aktion="belegKopieren"]'); await h.p.waitForTimeout(200);
    const beleg = await h.p.evaluate(() => window.__kopiert[0] || "");
    pruef(/Bestellung 17 · Tisch 5/.test(beleg) && /2 × /.test(beleg) && /1 × Waffel Classic/.test(beleg) && /Summe: 12,50 €/.test(beleg), "„Beleg kopieren“: Nummer, Tisch, Posten, Summe", beleg);
    const hoch = await h.p.evaluate(() => [...document.querySelectorAll('[data-aktion="getraenkNochmal"], #inhalt a[href="#/service"], [data-aktion="belegKopieren"]')].map(b => Math.round(b.getBoundingClientRect().height)));
    pruef(hoch.every(x => x >= 44), "≥ 44 px", hoch);
    await h.ctx.close();
    const h2 = await bestellt({}, { getraenk: false });
    const r2 = await h2.p.evaluate(() => ({ g: !!document.querySelector('[data-aktion="getraenkNochmal"]'), ruf: !!document.querySelector('#inhalt a[href="#/service"]') }));
    pruef(!r2.g && !r2.ruf, "ohne Getränk und ohne Tisch: weder „Noch ein Getränk?“ noch „Personal rufen“", r2);
    await h2.ctx.close();
  }

  console.log("\n══ 5 · Sprachen und Breite ══");
  for (const [sp, breite] of [["en", 390], ["ar", 360], ["de", 360]]) {
    const h = await auf({ haus: "blend", hash: "#/auswahl", korb: ["Waffel Classic", "Banane Erdbeere"], sprache: sp, breite });
    await h.p.click('[data-menge="' + encodeURIComponent("Banane Erdbeere") + '"][data-dir="-1"]'); await h.p.waitForTimeout(300);
    const r = await h.p.evaluate(() => ({ teilen: document.querySelector('[data-aktion="auswahlTeilen"]').textContent, pp: document.querySelector(".pp-l").textContent,
      rueck: document.querySelector("[data-rueck]").textContent, dir: document.documentElement.dir, ueber: document.documentElement.scrollWidth - document.documentElement.clientWidth }));
    if (sp === "en") pruef(r.teilen === "Share as text" && r.pp === "Per person" && r.rueck === "Undo", "Englisch übersetzt", r);
    if (sp === "ar") pruef(r.dir === "rtl" && r.rueck !== "Rückgängig", "Arabisch gespiegelt und übersetzt", r);
    pruef(r.ueber <= 0, sp + " " + breite + " px: kein Überlauf", r.ueber);
    await h.ctx.close();
  }

  await browser.close();
  console.log(`\n${n - f} von ${n} ok`);
  if (f) { console.log(f + " Fehler"); process.exit(1); }
})();
