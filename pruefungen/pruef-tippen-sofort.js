/* ═══════════════════════════════════════════════════════════════
   pruef-tippen-sofort.js — ein längerer Tipp kommt genauso schnell an wie ein kurzer (13.11.)

     NODE_PATH=/opt/node22/lib/node_modules node pruefungen/pruef-tippen-sofort.js      (braucht dist/)
     Gegenbeweise: SEITEN_DIR=<Kopie von seiten/>  HUB_DIST=<Kopie von dist/>

   Anlass (Foto vom Nutzer, Startseite Choco): „Wenn man länger auf einen Button tippt, kommt man langsamer auf die Seite und es
   gibt eine Verzögerung.“ iOS hält einen längeren Druck für den Anfang eines Langdrucks — auf einem Link startet Safari seine
   Link-Vorschau, auf Text die Textauswahl, und den Tipp gibt es erst, wenn beide Gesten aufgegeben sind. Keine Seite hatte das
   für ihre Bedienelemente abgeschaltet.

   Geprüft wird je Seite (Gast-Hub zweier Häuser, jede Seite unter seiten/):
   1 · die Regel steht im Quelltext (-webkit-touch-callout:none — Chromium kennt die Eigenschaft nicht und kann sie nicht messen);
   2 · am gemalten Element (Links direkt im Fließtext ausgenommen — die bleiben kopierbar, auch das gemessen): <html> hat touch-action „manipulation“ (kein Warten auf einen Doppeltipp, Zoomen mit zwei Fingern bleibt);
       JEDES sichtbare Bedienelement (Link, Knopf, role=button/tab/…) hat user-select „none“ — auch keins, das eine spätere Regel
       wieder auswählbar macht; Eingabefelder bleiben auswählbar (sonst lässt Safari nicht hineintippen);
   3 · Hub: ein Fingerdruck von 80, 600 und 1000 ms auf eine Kachel — die Seite wechselt nach dem Loslassen gleich schnell.
   Ehrliche Grenze: Die Verzögerung selbst entsteht nur in Safari auf iOS; kopfloses Chromium zeigt sie nicht (gemessen: 25 ms nach
   dem Loslassen, gleich wie lange gedrückt). Belegt ist, dass die Abhilfe auf jeder Seite und an jedem Bedienelement greift,
   nicht, dass iOS sich danach richtet — das zeigt nur ein iPhone.
   ═══════════════════════════════════════════════════════════════ */
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const { oeffneHub } = require("./werkzeug/start-hub.js");

const OBEN = path.resolve(__dirname, "..");
const SEITEN = process.env.SEITEN_DIR || path.join(OBEN, "seiten");
const DIST = process.env.HUB_DIST || path.join(OBEN, "dist");
let n = 0, f = 0;
const pruef = (b, t, d) => { n++; if(!b) f++; console.log((b ? "  ok   " : "  FEHL ") + t + (d !== undefined ? "  → " + d : "")); };

const MESSUNG = () => {
  const sel = 'a[href], button, summary, [role=button], [role=tab], [role=switch], [role=option], [role=radio], [role=checkbox]';
  const sicht = e => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 1 && r.height > 1 && cs.visibility !== "hidden" && cs.display !== "none"; };
  const us = e => { const cs = getComputedStyle(e); return cs.userSelect || cs.webkitUserSelect; };
  /* Links im Fließtext (direkt in p/li/address/dd/td) bleiben absichtlich kopierbar — die E-Mail im Impressum */
  const imText = e => e.matches("a[href]") && e.parentElement && e.parentElement.matches("p,li,address,dd,td");
  const knoepfe = [...document.querySelectorAll(sel)].filter(sicht).filter(e => !imText(e));
  const textLinks = [...document.querySelectorAll("a[href]")].filter(sicht).filter(imText);
  const textLinksGesperrt = textLinks.filter(e => us(e) === "none").length;
  const auswaehlbar = knoepfe.filter(e => us(e) !== "none").map(e => (e.id ? "#" + e.id : e.tagName.toLowerCase() + "." + [...e.classList].slice(0, 2).join(".")) + " " + (e.textContent || "").trim().slice(0, 14));
  const felder = [...document.querySelectorAll('input:not([type=checkbox]):not([type=radio]):not([type=hidden]):not([type=range]), textarea')].filter(sicht);
  const gesperrt = felder.filter(e => us(e) === "none").map(e => e.id || e.name || e.type);
  return { touch: getComputedStyle(document.documentElement).touchAction, knoepfe: knoepfe.length, auswaehlbar, felder: felder.length, gesperrt, textLinks: textLinks.length, textLinksGesperrt };
};

function quelle(datei, name){
  const s = fs.readFileSync(datei, "utf8");
  const m = /a,button,summary,\[role=button\][^{]*\{-webkit-touch-callout:none;-webkit-user-select:none;user-select:none\}/.test(s);
  pruef(m && /html\{touch-action:manipulation\}/.test(s), name + ": die Regel steht im Quelltext (Link-Vorschau und Textauswahl aus, kein Doppeltipp-Warten)");
}

(async () => {
  const br = await chromium.launch();
  /* ── Seiten unter seiten/ ── */
  console.log("\n══ Seiten ══");
  const seiten = fs.readdirSync(SEITEN).filter(d => d.endsWith(".html")).sort();
  pruef(seiten.length >= 12, "Voraussetzung: alle Seiten gefunden (zweite Quelle: das Verzeichnis)", seiten.length + " Seiten");
  for(const d of seiten){
    const datei = path.join(SEITEN, d);
    quelle(datei, d);
    const ctx = await br.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const p = await ctx.newPage();
    await p.route("**/*", r => r.request().url().startsWith("file://") ? r.continue() : r.abort());
    await p.goto("file://" + datei).catch(() => {}); await p.waitForTimeout(600);
    /* Board: im Vorführmodus messen, sonst gäbe es nur die Anmeldung */
    if(d === "admin.html") await p.evaluate(() => { try{ document.getElementById("tor").hidden = true; demoStarten(); }catch(e){} }).catch(() => {});
    await p.waitForTimeout(300);
    const m = await p.evaluate(MESSUNG);
    pruef(m.touch === "manipulation", d + ": <html> wartet nicht auf einen Doppeltipp (touch-action)", m.touch);
    pruef(m.knoepfe > 0 && m.auswaehlbar.length === 0, d + ": jedes sichtbare Bedienelement ohne Textauswahl (" + m.knoepfe + ")", m.auswaehlbar.slice(0, 5).join(" | "));
    if(m.felder) pruef(m.gesperrt.length === 0, d + ": Eingabefelder bleiben auswählbar (" + m.felder + ")", m.gesperrt.join(","));
    if(m.textLinks) pruef(m.textLinksGesperrt === 0, d + ": Links im Fließtext bleiben kopierbar (" + m.textLinks + ")", String(m.textLinksGesperrt));
    await ctx.close();
  }
  /* ── Gast-Hub ── */
  console.log("\n══ Gast-Hub ══");
  quelle(path.join(OBEN, "vorlagen", "hub.vorlage.html"), "hub.vorlage.html");
  for(const haus of ["chocolamour", "blend"]){
    if(!fs.existsSync(path.join(DIST, haus, "index.html"))){ pruef(false, haus + ": erzeugter Hub fehlt (erst erzeuge-hub.js --alle)"); continue; }
    quelle(path.join(DIST, haus, "index.html"), haus + " (dist)");
    const h = await oeffneHub(br, { haus, dist: DIST, korb: ["Banane Erdbeere"] }), p = h.p;
    for(const hash of ["#/", "#/speisekarte", "#/auswahl"]){
      await p.evaluate(x => { location.hash = x; }, hash); await p.waitForTimeout(700);
      const m = await p.evaluate(MESSUNG);
      pruef(m.touch === "manipulation", haus + " " + hash + ": kein Doppeltipp-Warten", m.touch);
      pruef(m.knoepfe > 3 && m.auswaehlbar.length === 0, haus + " " + hash + ": jedes Bedienelement ohne Textauswahl (" + m.knoepfe + ")", m.auswaehlbar.slice(0, 5).join(" | "));
      if(m.felder) pruef(m.gesperrt.length === 0, haus + " " + hash + ": Eingabefelder bleiben auswählbar (" + m.felder + ")", m.gesperrt.join(","));
    }
    /* Langer Druck auf eine Kachel: die Seite wechselt gleich schnell nach dem Loslassen */
    const c = await h.ctx.newCDPSession(p);
    const zeiten = [];
    for(const halt of [80, 600, 1000]){
      await p.evaluate(() => { location.hash = "#/"; }); await p.waitForTimeout(700);
      const r = await p.evaluate(() => { const k = [...document.querySelectorAll("a.kachel[href^='#/']")].find(a => { const b = a.getBoundingClientRect(); return b.width > 40 && b.height > 40; });
        if(!k) return null; k.scrollIntoView({ block: "center" }); const b = k.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, ziel: k.getAttribute("href") }; });
      if(!r){ pruef(false, haus + ": Voraussetzung: eine Kachel zum Antippen"); break; }
      await p.waitForTimeout(250);
      await p.evaluate(() => { window.__los = 0; window.__da = 0; addEventListener("hashchange", () => { if(!__da) __da = performance.now(); }, { once: true }); });
      await c.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: r.x, y: r.y }] });
      await p.waitForTimeout(halt);
      await p.evaluate(() => { __los = performance.now(); });
      await c.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      await p.waitForTimeout(500);
      const z = await p.evaluate(() => ({ dt: __da ? __da - __los : null, hash: location.hash }));
      zeiten.push(halt + " ms → " + (z.dt === null ? "kein Wechsel" : Math.round(z.dt) + " ms"));
      pruef(z.hash === r.ziel && z.dt !== null && z.dt < 120, haus + ": " + halt + " ms gedrückt → die Seite wechselt sofort nach dem Loslassen", z.hash + " · " + (z.dt === null ? "kein Wechsel" : Math.round(z.dt) + " ms"));
    }
    pruef(h.fehler.length === 0, haus + ": keine Skriptfehler", h.fehler.join(" | "));
    await h.ctx.close();
  }
  await br.close();
  console.log("\n" + (f ? f + " von " + n + " Proben FEHLGESCHLAGEN" : "Alle " + n + " Proben bestanden."));
  process.exit(f ? 1 : 0);
})();
