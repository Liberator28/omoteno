/* ═══════════════════════════════════════════════════════════════════
   PRÜFUNG · Jeder Knopf antwortet — sofort, knapp, groß genug

     NODE_PATH=/opt/node22/lib/node_modules node pruefungen/pruef-knoepfe.js
     (braucht dist/; Gegenbeweise: HUB_DIST= ADMIN_DATEI= SEITEN_DIR= KUECHE_DATEI= — Kopien, KNOPF_TEIL= schränkt ein)

   Anlass 13.11. (Nutzer, Bild „20 Principles of UX & Animation“): „Scanne
   alle Button-Animationen und Funktionen nach diesen Punkten“. Was davon an
   einem Knopf MESSBAR ist, steht hier — und nur das:

     · Rückmeldung (10 Exaggerated feedback, 17 Doherty): Wird ein Knopf
       gedrückt, ändert sich SICHTBAR etwas (am Knopf oder in ihm), bevor
       das Ergebnis da ist. Gemessen mit CDP CSS.forcePseudoState(:active),
       Übergänge abgeschaltet, Stil vorher/nachher verglichen. Knöpfe, die
       ihr Eindrücken per Skript setzen (Gerichtkarten, .druck), werden mit
       einem echten pointerdown geprüft.
     · Knappes Timing (9 Snappy, 20 Frequency of use): Hineindrücken über
       transform/scale höchstens 200 ms, keine Verzögerung, keine Bewegung
       über 500 ms an einem Knopf.
     · Kurve (6 Slow in & out): kein `linear` an einem Knopf.
     · Nur Compositor (Bewegungs-Skill §1): kein Übergang auf Layout,
       box-shadow oder filter, kein `transition: all`.
     · Fitts / größere Trefferfläche (13, 14): 44 × 44 px, gezählt mit
       einem ::before/::after, das die Fläche vergrößert. Ausgenommen:
       Links im Fließtext (WCAG 2.5.8).
     · Ohne Bewegung (reduzierte Bewegung): die Rückmeldung bleibt.
     · iPhone: iOS setzt :active nur, wenn über dem Knopf ein touchstart-
       Horcher hängt — jede Seite muss einen haben.

   Nicht messbar und deshalb NICHT hier (gehört in den Bericht, nicht in eine
   grüne Zeile): Hick/Miller (Zahl der Wahlen — ein Urteil), Jakob (Gewohntes),
   Postel (läuft je Feld in den Fachprüfungen), Squash & stretch, Bögen,
   Folgebewegung (gezeigt, nicht gezählt).

   Gegenbeweise auf Kopien (pruefungen/gegen/knoepfe.py).
   ═══════════════════════════════════════════════════════════════════ */
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const { oeffneHub } = require("./werkzeug/start-hub.js");
const { gruppeZu } = require("./werkzeug/zentrale.js");

const OBEN = path.join(__dirname, "..");
const SEITEN = process.env.SEITEN_DIR ? path.resolve(process.env.SEITEN_DIR) : path.join(OBEN, "seiten");
const ADMIN = process.env.ADMIN_DATEI ? path.resolve(process.env.ADMIN_DATEI) : path.join(SEITEN, "admin.html");
const KUECHE = process.env.KUECHE_DATEI ? path.resolve(process.env.KUECHE_DATEI) : path.join(SEITEN, "kueche.html");

let n = 0, f = 0;
const pruef = (b, t, d) => { n++; if(!b) f++; console.log((b ? "  ok   " : "  FEHL ") + t + (d !== undefined && d !== "" ? "  → " + d : "")); };

const SEL = 'button, a[href], [role=button], [role=switch], [role=tab], [role=checkbox], [role=radio], summary';

/* Namentliche Ausnahmen: was hier steht, ist bewusst so. Ein Muster versteckt, was es durchlässt (§8.1g D). */
const AUSNAHMEN = [
  { sel: "#saalPlan g[role=button], .sp-buehne g[role=button]", grund: "Tische/Bereiche im Saal-SVG: der Tipp wählt sofort aus (Ring + Blatt), Ziehen beim Einrichten — ein Eindrücken würde die gemessene Lage während des Zugs verschieben" }
];

/* ── im Browser: Knöpfe einsammeln ─────────────────────────────── */
function markieren(arg){
  const w = document.querySelector(arg.wurzel) || document.body;
  document.querySelectorAll("[data-kn]").forEach(e => e.removeAttribute("data-kn"));
  const liste = [];
  let i = 0;
  for(const e of w.querySelectorAll(arg.sel)){
    if(e.disabled || e.closest("[inert],[aria-hidden=true],[hidden]")) continue;
    const r = e.getBoundingClientRect();
    if(r.width < 1 || r.height < 1) continue;
    if(!e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    const ausnahme = arg.ausnahmen.find(a => e.matches(a.sel));
    if(ausnahme){ liste.push({ i: -1, ausnahme: ausnahme.sel }); continue; }
    /* Link im Fließtext: Tippfläche nach WCAG 2.5.8 ausgenommen (Textknoten neben ihm in derselben Zeile). */
    const imText = e.tagName === "A" && getComputedStyle(e).display === "inline" && e.parentElement &&
      /\S/.test([...e.parentElement.childNodes].filter(x => x.nodeType === 3).map(x => x.textContent).join(""));
    /* Eindrücken per Skript (druckStart im Hub): Karte mit data-detail */
    const jsDruck = !!(e.closest("[data-detail]") && e.closest(".gericht,.dazu-karte") && !e.closest(".gplus,.gmenge,[data-merk],[data-menge],[data-dazu]"));
    e.setAttribute("data-kn", String(i));
    let w2 = r.width, h2 = r.height;
    for(const ps of ["::before", "::after"]){ const s = getComputedStyle(e, ps);
      if(s.content !== "none" && s.position === "absolute" && s.pointerEvents !== "none"){ w2 = Math.max(w2, parseFloat(s.width) || 0); h2 = Math.max(h2, parseFloat(s.height) || 0); } }
    const name = e.tagName.toLowerCase() + (e.id ? "#" + e.id : "") + (typeof e.className === "string" && e.className.trim() ? "." + e.className.trim().split(/\s+/).slice(0, 2).join(".") : "")
      + " «" + (e.getAttribute("aria-label") || e.textContent || "").trim().replace(/\s+/g, " ").slice(0, 24) + "»";
    liste.push({ i, name, w: Math.round(w2), h: Math.round(h2), imText, jsDruck });
    i++;
  }
  return liste;
}
function zustand(i){
  const e = document.querySelector('[data-kn="' + i + '"]');
  const eig = ["transform", "opacity", "background-color", "color", "box-shadow", "filter", "border-color", "scale", "translate", "outline-color", "text-decoration-color"];
  const sig = [];
  const els = [e, ...[...e.querySelectorAll("*")].slice(0, 40)];
  for(const x of els){ const s = getComputedStyle(x); sig.push(eig.map(k => s.getPropertyValue(k)).join("|"));
    for(const ps of ["::before", "::after"]){ const t = getComputedStyle(x, ps); if(t.content !== "none") sig.push(eig.map(k => t.getPropertyValue(k)).join("|")); } }
  const s = getComputedStyle(e);
  return { sig: sig.join("§"), tp: s.transitionProperty, td: s.transitionDuration, tf: s.transitionTimingFunction, tdl: s.transitionDelay };
}
async function jsDruckProbe(i){
  const e = document.querySelector('[data-kn="' + i + '"]');
  const r = e.getBoundingClientRect();
  const o = { bubbles: true, pointerId: 7, pointerType: "touch", isPrimary: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 };
  e.dispatchEvent(new PointerEvent("pointerdown", o));
  await new Promise(z => setTimeout(z, 90));
  const k = e.closest(".gericht,.dazu-karte");
  const da = !!(k && k.classList.contains("druck"));
  e.dispatchEvent(new PointerEvent("pointercancel", o));
  return da;
}
const ms = x => parseFloat(x) * (/ms/.test(x) ? 1 : 1000);
function uebergang(z){
  const p = z.tp.split(/,\s*/), d = z.td.split(/,\s*/), f2 = z.tf.split(/,(?![^(]*\))\s*/), dl = z.tdl.split(/,\s*/);
  return p.map((x, k) => ({ p: x, d: ms(d[k % d.length]), f: f2[k % f2.length], dl: ms(dl[k % dl.length]) }));
}

/* ── eine Fläche messen ─────────────────────────────────────────── */
async function flaeche(p, cdp, titel, wurzel, opt){
  opt = opt || {};
  const liste = await p.evaluate(markieren, { wurzel, sel: SEL, ausnahmen: AUSNAHMEN });
  const echte = liste.filter(k => k.i >= 0);
  const { root } = await cdp.send("DOM.getDocument", { depth: 0 });
  for(const k of echte){
    const { nodeId } = await cdp.send("DOM.querySelector", { nodeId: root.nodeId, selector: '[data-kn="' + k.i + '"]' });
    k.nodeId = nodeId;
    if(!nodeId) continue;
    k.normal = await p.evaluate(zustand, k.i);
    await cdp.send("CSS.forcePseudoState", { nodeId, forcedPseudoClasses: ["active"] });
    k.aktivT = await p.evaluate(zustand, k.i);
    await cdp.send("CSS.forcePseudoState", { nodeId, forcedPseudoClasses: [] });
  }
  const aus = await p.addStyleTag({ content: "*,*::before,*::after{transition:none!important;animation-play-state:paused!important}" });
  const funde = { rueck: [], zeit: [], kurve: [], teuer: [], flaeche: [] };
  for(const k of echte){
    if(!k.nodeId) continue;
    const a = await p.evaluate(zustand, k.i);
    await cdp.send("CSS.forcePseudoState", { nodeId: k.nodeId, forcedPseudoClasses: ["active"] });
    const b = await p.evaluate(zustand, k.i);
    await cdp.send("CSS.forcePseudoState", { nodeId: k.nodeId, forcedPseudoClasses: [] });
    let rueck = a.sig !== b.sig;
    if(!rueck && k.jsDruck) rueck = await p.evaluate(jsDruckProbe, k.i);
    if(!rueck) funde.rueck.push(k.name);
    if(!opt.nurRueck){
      for(const [wo, t] of [["los", uebergang(k.normal)], ["gedrückt", uebergang(k.aktivT)]]){
        for(const x of t){
          if(!(x.d > 0)) continue;
          if(x.p === "all") funde.teuer.push(k.name + " " + wo + ": transition all");
          if(/^(width|height|top|left|right|bottom|margin.*|padding.*|box-shadow|filter|max-height|max-width)$/.test(x.p)) funde.teuer.push(k.name + " " + wo + ": " + x.p);
          if(x.f === "linear") funde.kurve.push(k.name + " " + wo + ": linear " + x.p);
          if(x.dl > 0) funde.zeit.push(k.name + " " + wo + ": Verzögerung " + x.p + " " + x.dl + " ms");
          if(wo === "gedrückt" && /^(transform|scale|all)$/.test(x.p) && x.d > 200) funde.zeit.push(k.name + ": Hineindrücken " + x.p + " " + x.d + " ms");
          if(x.d > 500) funde.zeit.push(k.name + " " + wo + ": " + x.p + " " + x.d + " ms");
        }
      }
      if(!k.imText && (k.w < 44 || k.h < 44)) funde.flaeche.push(k.name + " " + k.w + "×" + k.h);
    }
  }
  await aus.evaluate(e => e.remove());
  const roh = Object.values(funde).reduce((s, x) => s + x.length, 0);
  const z = x => [...new Set(x)].slice(0, 6).join(" ; ");
  if(!roh){ pruef(true, titel + ": " + echte.length + " Knöpfe, jeder antwortet" + (opt.nurRueck ? "" : ", knapp, ≥ 44 px")); return echte.length; }
  pruef(!funde.rueck.length, titel + ": jeder Knopf zeigt beim Drücken etwas", z(funde.rueck));
  if(!opt.nurRueck){
    pruef(!funde.zeit.length, titel + ": Hineindrücken ≤ 200 ms, keine Verzögerung", z(funde.zeit));
    pruef(!funde.kurve.length, titel + ": keine lineare Kurve an Knöpfen", z(funde.kurve));
    pruef(!funde.teuer.length, titel + ": nur transform/opacity/Farbe im Übergang", z(funde.teuer));
    pruef(!funde.flaeche.length, titel + ": Tippfläche ≥ 44 × 44 px", z(funde.flaeche));
  }
  return echte.length;
}

/* touchstart-Horcher auf document/html/body — vor der Seite eingehängt. NICHT window: ob iOS einen Horcher am
   window für :active gelten lässt, ist nicht belegt (der Gegenbeweis G2 blieb grün, weil der Hub einen am window
   für den Live-Abgleich hat). Verlangt wird die belegte Form. */
const HORCHER = `(() => { window.__ts = 0; const o = EventTarget.prototype.addEventListener;
  EventTarget.prototype.addEventListener = function(t, f, x){ if(t === "touchstart" && (this === document || this === document.documentElement || this === document.body)) window.__ts++; return o.call(this, t, f, x); }; })();`;

/* ── 1 · Hub ───────────────────────────────────────────────────── */
async function hub(br, reduziert){
  console.log("\n══ 1 · Gästeseite" + (reduziert ? " — reduzierte Bewegung" : "") + " ══");
  let summe = 0;
  for(const [haus, stil] of [["chocolamour", "premium"], ["blend", "klassisch"]]){
    const h = await oeffneHub(br, { haus, stil, korb: ["Banane Erdbeere"], reduziert, initSkript: HORCHER });
    const cdp = await h.ctx.newCDPSession(h.p); await cdp.send("DOM.enable"); await cdp.send("CSS.enable");
    if(!reduziert) pruef(await h.p.evaluate(() => window.__ts > 0), haus + ": touchstart-Horcher am Dokument (iOS zeigt sonst kein :active)");
    const routen = reduziert ? ["#/", "#/speisekarte", "#/auswahl"] : ["#/", "#/speisekarte", "#/auswahl", "#/entdecken", "#/service", "#/haus", "#/meintisch", "#/reservieren", "#/bestellt", "#/kontakt"];
    for(const r of routen){
      await h.p.evaluate(x => { location.hash = x; }, r); await h.p.waitForTimeout(650);
      summe += await flaeche(h.p, cdp, haus + " " + r, "body", { nurRueck: reduziert });
    }
    if(!reduziert){
      /* Geöffnete Flächen: Detailblatt eines Gerichts, Sprachliste */
      await h.p.evaluate(() => { location.hash = "#/speisekarte"; }); await h.p.waitForTimeout(600);
      const det = await h.p.$(".gericht [data-detail]");
      if(det){ await det.click(); await h.p.waitForTimeout(1300); }   /* nach dem gestaffelten Einblenden (.oeffnet, 0,95 s) */
      const offen = await h.p.evaluate(() => { const w = document.querySelector(".warenkarte"); return !!(w && w.classList.contains("an")); });
      pruef(offen, haus + ": Voraussetzung — das Detailblatt ist offen");
      if(offen) summe += await flaeche(h.p, cdp, haus + " Detailblatt", ".warenkarte");
      await h.p.keyboard.press("Escape"); await h.p.waitForTimeout(500);
      const sk = await h.p.$("#sprachknopf, .sprachknopf");
      if(sk){ await sk.click(); await h.p.waitForTimeout(400);
        const liste = await h.p.evaluate(() => !!document.querySelector(".sprachliste:not([hidden])"));
        if(liste) summe += await flaeche(h.p, cdp, haus + " Sprachliste", ".sprachliste");
        await h.p.keyboard.press("Escape"); }
    }
    pruef(!h.fehler.length, haus + ": keine Skriptfehler", h.fehler.join(" | "));
    await h.ctx.close();
  }
  pruef(summe >= (reduziert ? 60 : 250), "Voraussetzung: genug Knöpfe gemessen (" + summe + ")");
}

/* ── 2 · Board ─────────────────────────────────────────────────── */
async function board(br, reduziert){
  console.log("\n══ 2 · Board" + (reduziert ? " — reduzierte Bewegung" : "") + " ══");
  const ctx = await br.newContext({ viewport: { width: 390, height: 900 }, hasTouch: true, reducedMotion: reduziert ? "reduce" : "no-preference" });
  const p = await ctx.newPage();
  const fehler = [];
  p.on("pageerror", e => fehler.push(String(e).slice(0, 160)));
  await p.route("**/*", r => r.request().url().startsWith("file://") ? r.continue() : r.abort());
  await p.addInitScript(() => { Element.prototype.requestFullscreen = () => Promise.resolve(); });
  await p.addInitScript(HORCHER);
  await p.goto("file://" + ADMIN); await p.waitForTimeout(700);
  await p.evaluate(() => { document.getElementById("tor").hidden = true; demoStarten(); zeichneAlles(); const sc = document.getElementById("scharf"); if(sc) sc.hidden = true; });
  await p.waitForTimeout(500);
  if(!reduziert) pruef(await p.evaluate(() => window.__ts > 0), "Board: touchstart-Horcher am Dokument");
  const cdp = await ctx.newCDPSession(p); await cdp.send("DOM.enable"); await cdp.send("CSS.enable");
  let summe = 0;
  const tafeln = reduziert ? ["bestellungen", "einstellungen"] : ["bestellungen", "speisekarte", "reservierungen", "ausgabe", "verfuegbar", "auswertung", "startseite", "einstellungen"];
  for(const t of tafeln){
    await p.evaluate(x => tafelZeigen(x), t); await p.waitForTimeout(400);
    summe += await flaeche(p, cdp, "Board " + t, "body", { nurRueck: reduziert });
  }
  const gruppen = await p.evaluate(() => [...document.querySelectorAll(".tafel[data-eu-kacheln] > .egruppe:not(.eu-uebersicht)")].map(g => g.id).filter(Boolean));
  let offen = 0;
  for(const g of (reduziert ? gruppen.slice(0, 8) : gruppen)){
    await p.evaluate(id => { const t = document.getElementById(id).closest(".tafel"); if(t && t.hidden) tafelZeigen(t.id.replace(/^t-/, "")); }, g);
    await p.waitForTimeout(120);
    if(!(await gruppeZu(p, "#" + g))) continue;
    offen++; await p.waitForTimeout(150);
    summe += await flaeche(p, cdp, "Board · " + g, "#" + g, { nurRueck: reduziert });
  }
  pruef(offen >= (reduziert ? 6 : 25), "Voraussetzung: Unterseiten geöffnet (" + offen + " von " + gruppen.length + ")");
  pruef(summe >= (reduziert ? 80 : 400), "Voraussetzung: genug Knöpfe gemessen (" + summe + ")");
  pruef(!fehler.length, "Board: keine Skriptfehler", fehler.join(" | "));
  await ctx.close();
}

/* ── 3 · Küche (gestellte Bons) ────────────────────────────────── */
async function kueche(br){
  console.log("\n══ 3 · Küche ══");
  const B = "11111111-1111-1111-1111-111111111111";
  const jetzt = new Date().toISOString();
  const bons = [
    { id: "k1", betrieb_id: B, quelle: "tisch", status: "neu", tisch: "4", notiz: "ohne Zwiebeln", zeitpunkt: jetzt, wartezeit_min: null, bestaetigt_um: null,
      kueche_fertig_um: null, theke_fertig_um: null, storno: [], pruefen: false, positionen: [{ name: "Suppe", menge: 1 }, { name: "Cola", menge: 2 }], positionen_fertig: {} },
    { id: "k2", betrieb_id: B, quelle: "tisch", status: "arbeit", tisch: "7", notiz: null, zeitpunkt: jetzt, wartezeit_min: 15, bestaetigt_um: jetzt,
      kueche_fertig_um: null, theke_fertig_um: null, storno: [], pruefen: false, positionen: [{ name: "Steak", menge: 2 }], positionen_fertig: {} }
  ];
  const ctx = await br.newContext({ viewport: { width: 1280, height: 900 }, hasTouch: true });
  const p = await ctx.newPage();
  const fehler = [];
  p.on("pageerror", e => fehler.push(String(e).slice(0, 160)));
  await p.route("**/*", r => {
    const u = decodeURIComponent(r.request().url());
    const json = b => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(b) });
    if(u.startsWith("file://")) return r.continue();
    if(u.includes("/rest/v1/bestellungen")) return json(r.request().method() === "GET" ? bons : []);
    if(u.includes("/rest/v1/gerichte")) return json([{ name: "Cola", karte: "getraenke", spur: "theke" }, { name: "Suppe", karte: "speisen", spur: "kueche" }, { name: "Steak", karte: "speisen", spur: "kueche" }]);
    if(u.includes("/rest/v1/betriebe")) return json([{ id: B, name: "Prüfhaus" }]);
    if(u.includes("/auth/")) return json({ access_token: "t", refresh_token: "r", expires_in: 3600, token_type: "bearer", user: { id: "u1" } });
    return json([]);
  });
  await p.addInitScript(() => { localStorage.setItem("omoteno-kueche-sitzung", JSON.stringify({ access_token: "t", refresh_token: "r", expires_at: Math.floor(Date.now() / 1000) + 3600 })); });
  await p.addInitScript(HORCHER);
  await p.goto("file://" + KUECHE);
  await p.waitForSelector("#feld .bon", { timeout: 6000 }).catch(() => {});
  await p.waitForTimeout(900);
  pruef(await p.evaluate(() => document.querySelectorAll("#feld .bon").length >= 2), "Voraussetzung: zwei Bons stehen da");
  pruef(await p.evaluate(() => window.__ts > 0), "Küche: touchstart-Horcher am Dokument");
  const cdp = await ctx.newCDPSession(p); await cdp.send("DOM.enable"); await cdp.send("CSS.enable");
  const k = await flaeche(p, cdp, "Küche · Bons und Leiste", "body");
  pruef(k >= 8, "Voraussetzung: genug Knöpfe gemessen (" + k + ")");
  pruef(!fehler.length, "Küche: keine Skriptfehler", fehler.join(" | "));
  await ctx.close();
}

/* ── 4 · Weitere Seiten ────────────────────────────────────────── */
async function seiten(br){
  console.log("\n══ 4 · Landingpage, Start, Konto, Master, Einkauf, Rechtstexte ══");
  for(const s of ["omoteno-web", "start", "konto", "master", "einkauf", "datenschutz", "impressum", "agb", "avv"]){
    const ctx = await br.newContext({ viewport: { width: 390, height: 900 }, hasTouch: true });
    const p = await ctx.newPage();
    const fehler = [];
    p.on("pageerror", e => fehler.push(String(e).slice(0, 160)));
    await p.route("**/*", r => r.request().url().startsWith("file://") ? r.continue() : r.abort());
    await p.addInitScript(HORCHER);
    await p.goto("file://" + path.join(SEITEN, s + ".html")); await p.waitForTimeout(900);
    pruef(await p.evaluate(() => window.__ts > 0), s + ": touchstart-Horcher am Dokument");
    const cdp = await ctx.newCDPSession(p); await cdp.send("DOM.enable"); await cdp.send("CSS.enable");
    const k = await flaeche(p, cdp, s, "body");
    pruef(k >= 1, "Voraussetzung: " + s + " hat Knöpfe (" + k + ")");
    await ctx.close();
  }
}

(async () => {
  /* KNOPF_TEIL=hub,board,kueche,seiten,ruhig — für Gegenbeweise nur den Teil, den die Sabotage trifft. */
  const TEIL = (process.env.KNOPF_TEIL || "hub,board,kueche,seiten,ruhig").split(",");
  const br = await chromium.launch();
  if(TEIL.includes("hub")) await hub(br, false);
  if(TEIL.includes("board")) await board(br, false);
  if(TEIL.includes("kueche")) await kueche(br);
  if(TEIL.includes("seiten")) await seiten(br);
  if(TEIL.includes("ruhig")){ await hub(br, true); await board(br, true); }
  await br.close();
  console.log("\n" + (f ? "✗ " + f + " von " + n + " Proben rot" : "✓ alle " + n + " Proben grün"));
  process.exit(f ? 1 : 0);
})();
