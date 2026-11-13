/* ═══════════════════════════════════════════════════════════════════
   PRÜFUNG · Board: nichts ragt heraus, nichts liegt aufeinander, nichts ist gequetscht, Abstände gleichmäßig (12.11.)

     NODE_PATH=$(npm root -g) node pruefungen/pruef-board-luft.js
     ADMIN_DATEI=… für Gegenbeweise auf Kopien, LUFT_FOTOS=<Ordner> legt je Fund ein Bild der Fläche ab,
     LUFT_BREITEN=390 schränkt die Breiten ein (zum schnellen Nachsehen; die Prüfung selbst fährt alle).

   Anlass: zwei iPhone-Fotos von „Bestellzeiten“ (Zeitfelder ragten aus der Karte, „Ruhetag“ lag auf dem Feld „Bis“) und der
   Auftrag „Schau nach unregelmäßigen Abständen, gequetschten Texten und Objekten im Board“. Gegenstück zu pruef-gast-luft.js.

   Zweite Quelle der Flächen: die Kacheln BEIDER Reiter („Einstellungen“, „Gästeseite gestalten“) — jede Unterseite wird über
   den echten Tipp geöffnet (werkzeug/zentrale.js) — und die Hauptreiter (Bestellungen, Karte, Ausgabe, Verfügbar,
   Reservierungen, Zahlen) samt Kachel-Übersichten. Vorführmodus mit gefüllten Listen.

   Je Fläche, 360/390/1280 px, hell und dunkel, dazu das „Safari-Modell“: Datums- und Zeitfelder bekommen eine eigene
   Mindestbreite von 180 px als Kaskaden-Ebene (steht wie die Regel des Browsers hinter jeder Regel der Seite zurück) —
   so sah das Foto aus, und Chromium allein zeigt es nicht.
     1 · Überstand: kein sichtbares Element ragt über den Inhaltsrand seiner Karte (rollende Bereiche ausgenommen),
         die Seite rollt nie waagerecht.
     2 · Aufeinander: keine zwei Bedienelemente überdecken sich (> 2 px in beiden Richtungen).
     3 · Gequetscht: kein Wort ist breiter als seine Box (gemessen mit der berechneten Schrift, 2 px Spiel), kein Text
         ist ohne „…“ abgeschnitten, eine kurze Beschriftung (≤ 24 Zeichen) braucht höchstens zwei Zeilen und endet nicht
         mit „…“ (lange Zusammenfassungen dürfen).
     4 · Kante an Kante: zwei gerahmte Bedienelemente nebeneinander/übereinander haben ≥ 4 px Luft — Ausnahme:
         Segmente einer Leiste (gemeinsamer Elternteil, Kanten bündig, d. h. ≤ 2 px überlappend).
     5 · Gleichmäßig: Geschwister derselben Art in einer Spalte (≥ 3) haben Abstände, die sich um ≤ 4 px unterscheiden.
     6 · Größe: jeder Knopf ≥ 44 px hoch, jedes Feld ≥ 40 px.
   Voraussetzungen, selbst geprüft: jede Unterseite wirklich offen, mindestens 25 Unterseiten gemessen (heute 28).
   ═══════════════════════════════════════════════════════════════════ */
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const { gruppeZu } = require("./werkzeug/zentrale.js");

const OBEN = path.join(__dirname, "..");
const ADMIN = process.env.ADMIN_DATEI || path.join(OBEN, "seiten", "admin.html");
const FOTOS = process.env.LUFT_FOTOS || "";
const BREITEN = process.env.LUFT_BREITEN ? process.env.LUFT_BREITEN.split(",").map(Number) : [360, 390, 1280];
const HAUPT = ["bestellungen", "speisekarte", "ausgabe", "verfuegbar", "reservierungen", "auswertung"];

let n = 0, f = 0;
function pruef(b, t, d){
  n++; if(!b) f++;
  console.log((b ? "  ok   " : "  FEHL ") + t + (d !== undefined ? "  → " + (typeof d === "string" ? d : JSON.stringify(d)).slice(0, 900) : ""));
}

/* ── Messung in der Seite ─────────────────────────────────────────── */
function messen(arg){
  const { wurzelSel, karteSel } = arg;
  const wurzel = document.querySelector(wurzelSel);
  const out = { ueber: [], auf: [], quetsch: [], kante: [], ungleich: [], klein: [] };
  if(!wurzel) return out;
  /* Sichtbar = Maße, nicht versteckt UND nicht vollständig von einem Vorfahren mit overflow ≠ visible weggeschnitten:
     zugeklappte Bereiche (Höhe 0, overflow:hidden) haben Kinder mit Maßen, die niemand sieht — die erste Fassung meldete
     dort „aufeinander“ (Schrift, Anleitung). Gemessen wird danach das SICHTBARE Rechteck. */
  const KLIPP = new Map();
  const sichtbarRect = e => {
    if(KLIPP.has(e)) return KLIPP.get(e);
    const q = e.getBoundingClientRect(); let r = { left: q.left, right: q.right, top: q.top, bottom: q.bottom };
    for(let a = e.parentElement; a && a !== document.body; a = a.parentElement){
      const s = getComputedStyle(a);
      if(s.overflowX !== "visible" || s.overflowY !== "visible"){ const c = a.getBoundingClientRect();
        if(s.overflowX !== "visible"){ r.left = Math.max(r.left, c.left); r.right = Math.min(r.right, c.right); }
        if(s.overflowY !== "visible"){ r.top = Math.max(r.top, c.top); r.bottom = Math.min(r.bottom, c.bottom); } }
    }
    r = r.right - r.left >= 1 && r.bottom - r.top >= 1 ? r : null;
    KLIPP.set(e, r); return r;
  };
  /* Inhalt eines geschlossenen <details> hat in Chromium Maße, wird aber nicht gemalt. */
  const zu = e => { const d = e.closest("details:not([open])"); return !!d && !e.closest("details:not([open]) > summary"); };
  const sicht = e => { if(zu(e)) return false; const q = e.getBoundingClientRect(); if(q.width < 1 || q.height < 1) return false;
    for(let a = e; a && a !== document.body; a = a.parentElement){ const s = getComputedStyle(a); if(s.visibility === "hidden" || +s.opacity === 0 || s.display === "none" || a.inert) return false; }
    return !!sichtbarRect(e); };
  const name = e => { const k = typeof e.className === "string" ? e.className.trim().split(/\s+/)[0] : "";
    const t = (e.getAttribute("aria-label") || e.textContent || "").replace(/\s+/g, " ").trim().slice(0, 28);
    return e.tagName.toLowerCase() + (e.id ? "#" + e.id : k ? "." + k : "") + (t ? " „" + t + "“" : ""); };
  const imSvg = e => e.closest("svg") && e.tagName.toLowerCase() !== "svg";
  const els = [...wurzel.querySelectorAll("*")].filter(e => !imSvg(e) && !e.closest("iframe,.hvrahmen,canvas,[data-luft-aus]") && sicht(e));
  /* Karte = nächster Vorfahr laut karteSel, sonst die Wurzel. Rollende Vorfahren innerhalb der Karte nehmen das Element aus. */
  const karteVon = e => e.closest(karteSel) || wurzel;
  const rand = k => { const q = k.getBoundingClientRect(), s = getComputedStyle(k);
    return { l: q.left + parseFloat(s.paddingLeft) + parseFloat(s.borderLeftWidth), r: q.right - parseFloat(s.paddingRight) - parseFloat(s.borderRightWidth) }; };
  const rollt = (e, k) => { for(let a = e.parentElement; a && a !== k && a !== document.body; a = a.parentElement){ const o = getComputedStyle(a).overflowX; if(o !== "visible") return true; } return false; };
  const fest = e => { for(let a = e; a && a !== wurzel; a = a.parentElement){ const p = getComputedStyle(a).position; if(p === "fixed" || p === "sticky") return true; } return false; };
  for(const e of els){
    const k = karteVon(e); if(k === e || fest(e) || rollt(e, k)) continue;
    const q = e.getBoundingClientRect(), r = rand(k);
    if(q.right > r.r + 1.5 || q.left < r.l - 1.5) out.ueber.push(name(e) + " " + Math.round(q.left) + "–" + Math.round(q.right) + " in " + Math.round(r.l) + "–" + Math.round(r.r));
  }
  /* 2 + 4 · Bedienelemente */
  const BED = "input:not([type=checkbox]):not([type=radio]):not([type=file]):not([type=hidden]):not([type=range]),select,textarea,button,a[href],[role=switch],[role=button],label.schalter";
  const bed = els.filter(e => e.matches(BED) && !fest(e));
  const gerahmt = e => { const s = getComputedStyle(e); return parseFloat(s.borderTopWidth) > 0 || !/rgba\(0, 0, 0, 0\)|transparent/.test(s.backgroundColor); };
  for(let i = 0; i < bed.length; i++) for(let j = i + 1; j < bed.length; j++){
    const A = bed[i], B = bed[j];
    if(A.contains(B) || B.contains(A)) continue;
    const a = sichtbarRect(A), b = sichtbarRect(B); if(!a || !b) continue;
    /* Absichtlich aufgelegt: ein absolut gesetztes Bedienelement liegt GANZ auf einem Geschwister-Bedienelement desselben
       Elternteils (Häkchen und „⋯“ auf der Gericht-Kachel). Das ist eine Ebene, keine Kollision. */
    const auflage = (x, y, rx, ry) => getComputedStyle(x).position === "absolute" && x.parentElement === y.parentElement &&
      rx.left >= ry.left - 1 && rx.right <= ry.right + 1 && rx.top >= ry.top - 1 && rx.bottom <= ry.bottom + 1;
    if(auflage(A, B, a, b) || auflage(B, A, b, a)) continue;
    const ix = Math.min(a.right, b.right) - Math.max(a.left, b.left), iy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    if(ix > 2 && iy > 2) out.auf.push(name(A) + " × " + name(B) + " (" + Math.round(ix) + "×" + Math.round(iy) + ")");
    else if(gerahmt(A) && gerahmt(B) && A.parentElement !== B.parentElement){
      /* nebeneinander: senkrechte Überdeckung > 8, waagerechter Abstand -2…3 — übereinander entsprechend */
      if((iy > 8 && ix > -4 && ix <= 2) || (ix > 8 && iy > -4 && iy <= 2)) out.kante.push(name(A) + " | " + name(B) + " (" + Math.round(Math.max(-ix, -iy)) + " px)");
    }
  }
  /* 3 · Gequetscht */
  const cv = document.createElement("canvas").getContext("2d");
  for(const e of els){
    const s = getComputedStyle(e); if(s.display === "inline" || s.display === "contents") continue;
    const text = [...e.childNodes].filter(x => x.nodeType === 3).map(x => x.textContent).join(" ").replace(/\s+/g, " ").trim();
    if(!text) continue;
    const innen = e.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight);
    if(!e.clientWidth) continue;
    cv.font = s.fontStyle + " " + s.fontWeight + " " + s.fontSize + " " + s.fontFamily;
    const ls = parseFloat(s.letterSpacing) || 0;
    /* Ein Bindestrich ist eine erlaubte Trennstelle („Gäste-|Newsletter“). */
    const wort = text.split(/ |(?<=-)/).reduce((m, w) => { const b = cv.measureText(s.textTransform === "uppercase" ? w.toUpperCase() : w).width + ls * w.length; return b > m.b ? { w, b } : m; }, { w: "", b: 0 });
    /* Mit Silbentrennung (hyphens:auto, lang="de") darf ein langes Wort umbrechen — dann mit Strich, nicht mitten im Wort. */
    if(wort.b > innen + 2 && s.hyphens !== "auto") out.quetsch.push(name(e) + " Wort „" + wort.w + "“ " + Math.round(wort.b) + " px in " + Math.round(innen) + " px");
    /* Abgeschnitten = weggeschnitten ohne „…“. Ein Bereich, der seitlich rollt (auto/scroll), schneidet nicht ab. */
    else if((s.overflowX === "hidden" || s.overflowX === "clip") && s.textOverflow !== "ellipsis" && e.scrollWidth > e.clientWidth + 1 && !e.children.length) out.quetsch.push(name(e) + " abgeschnitten");
    /* Eine KURZE Beschriftung (Name, Titel) endet nicht mit „…“ — „Speiseka…“ war der Anlass. Lange Zusammenfassungen dürfen. */
    else if(s.textOverflow === "ellipsis" && text.length <= 24 && e.scrollWidth > e.clientWidth + 1 && !e.closest("[data-luft-kurz]")) out.quetsch.push(name(e) + " mit „…“ gekürzt");
    else if(text.length <= 24 && text.indexOf(" ") > 0){
      /* Zeilen am gesetzten Text gezählt (Range), nicht an der Höhe: ein 44-px-Knopf mit kleiner Schrift ist EINE Zeile. */
      const zeilen = new Set();
      [...e.childNodes].filter(x => x.nodeType === 3 && x.textContent.trim()).forEach(x => { const r = document.createRange(); r.selectNodeContents(x);
        [...r.getClientRects()].forEach(q => { if(q.width > 1) zeilen.add(Math.round(q.top / 4)); }); });
      if(zeilen.size > 2) out.quetsch.push(name(e) + " " + zeilen.size + " Zeilen");
    }
  }
  /* 5 · Gleichmäßig: Geschwister derselben Art in einer Spalte */
  const eltern = new Set(els.map(e => e.parentElement).filter(Boolean));
  for(const p of eltern){
    const kinder = [...p.children].filter(k => sicht(k) && !fest(k) && getComputedStyle(k).position !== "absolute");
    const gruppen = {};
    kinder.forEach(k => { const art = k.tagName + "." + (typeof k.className === "string" ? k.className.trim().split(/\s+/).sort().join(".") : ""); (gruppen[art] = gruppen[art] || []).push(k); });
    for(const art in gruppen){
      const g = gruppen[art]; if(g.length < 3) continue;
      /* nur echte Spalten: jedes folgende Element steht unter dem vorigen, und sie sind direkte Nachbarn */
      const r = g.map(k => k.getBoundingClientRect());
      let spalte = true; for(let i = 1; i < r.length; i++){ if(r[i].top < r[i - 1].bottom - 1 || Math.abs(r[i].left - r[0].left) > 2) spalte = false; }
      const nachbarn = g.every((k, i) => i === 0 || k.previousElementSibling === g[i - 1]);
      if(!spalte || !nachbarn) continue;
      const luecken = r.slice(1).map((q, i) => Math.round(q.top - r[i].bottom));
      if(Math.max(...luecken) - Math.min(...luecken) > 4) out.ungleich.push(name(g[0]) + " ×" + g.length + " Abstände " + luecken.join("/"));
      /* Gerahmte Kästen (Rand + Rundung) einer Spalte brauchen Luft zueinander — sonst stoßen die Rahmen aneinander. */
      const kasten = k => { const st = getComputedStyle(k); return parseFloat(st.borderTopWidth) > 0 && parseFloat(st.borderBottomWidth) > 0 && parseFloat(st.borderTopLeftRadius) >= 6; };
      if(g.every(kasten) && Math.min(...luecken) < 4) out.kante.push(name(g[0]) + " ×" + g.length + " gerahmt, Abstände " + luecken.join("/"));
    }
  }
  /* 6 · Größe */
  for(const e of bed){
    const q = e.getBoundingClientRect();
    if(e.matches("input,select,textarea") && q.height < 40) out.klein.push(name(e) + " " + Math.round(q.height) + " px hoch");
    else if(e.matches("button,[role=switch],[role=button]") && q.height < 44 && !e.closest("[data-luft-klein]")){
      /* Tippfläche über ::before/::after zählt, wenn sie ≥ 44 ist (Leiste oben, Wippen) */
      const p = ["::before", "::after"].map(x => getComputedStyle(e, x)).find(s => s.content !== "none" && s.position === "absolute" && parseFloat(s.height) >= 44);
      if(!p) out.klein.push(name(e) + " " + Math.round(q.height) + " px hoch");
    }
  }
  for(const k in out) out[k] = [...new Set(out[k])];
  return out;
}

/* ── Board im Vorführmodus ────────────────────────────────────────── */
async function board(browser, breite, licht, safari){
  const ctx = await browser.newContext({ viewport: { width: breite, height: 900 }, hasTouch: breite < 900 });
  const p = await ctx.newPage();
  const fehler = [];
  p.on("pageerror", e => fehler.push(String(e).slice(0, 160)));
  await p.route("**/*", r => r.request().url().startsWith("file://") ? r.continue() : r.abort());
  await p.addInitScript(() => { Element.prototype.requestFullscreen = () => Promise.resolve(); });
  if(safari) await p.addInitScript(() => { document.addEventListener("DOMContentLoaded", () => { const st = document.createElement("style");
    st.textContent = "@layer safari{input[type=time],input[type=date]{min-width:180px}}"; document.head.appendChild(st); }); });
  await p.goto("file://" + ADMIN);
  await p.waitForTimeout(700);
  await p.evaluate(l => { document.getElementById("tor").hidden = true; demoStarten(); zeichneAlles();
    const sc = document.getElementById("scharf"); if(sc) sc.hidden = true;
    if(l && typeof lichtAnwenden === "function"){ EINST.licht = l; lichtAnwenden(); } }, licht);
  await p.waitForTimeout(500);
  return { ctx, p, fehler };
}

const ZAEHL = {};
async function flaeche(p, titel, wurzelSel, karteSel, tag){
  const m = await p.evaluate(messen, { wurzelSel, karteSel });
  const zeile = (k, wort) => pruef(!m[k].length, tag + " · " + titel + ": " + wort, m[k].length ? m[k].slice(0, 8).join(" ; ") : undefined);
  const roh = Object.values(m).reduce((s, x) => s + x.length, 0);
  ZAEHL[tag] = (ZAEHL[tag] || 0) + 1;
  if(roh && FOTOS){ fs.mkdirSync(FOTOS, { recursive: true });
    const el = await p.$(wurzelSel); if(el) await el.screenshot({ path: path.join(FOTOS, (tag + "-" + titel).replace(/[^a-z0-9äöüß-]+/gi, "_") + ".png") }).catch(() => {}); }
  /* Eine Zeile je Fläche und Art, damit eine rote Prüfung sagt, WO. Grüne Flächen fassen sich zusammen. */
  if(!roh){ pruef(true, tag + " · " + titel + ": sauber"); return; }
  zeile("ueber", "nichts ragt heraus"); zeile("auf", "nichts liegt aufeinander"); zeile("quetsch", "nichts gequetscht");
  zeile("kante", "keine Kante an Kante"); zeile("ungleich", "gleichmäßige Abstände"); zeile("klein", "Knöpfe ≥ 44, Felder ≥ 40 px");
}

(async () => {
  const browser = await chromium.launch();
  const laeufe = [];
  for(const b of BREITEN) laeufe.push([b, "dunkel", false]);
  if(BREITEN.indexOf(390) >= 0) laeufe.push([390, "hell", false]);
  laeufe.push([BREITEN.indexOf(360) >= 0 ? 360 : BREITEN[0], "dunkel", true]);
  for(const [breite, licht, safari] of laeufe){
    const tag = breite + (licht === "hell" ? " hell" : "") + (safari ? " Safari" : "");
    console.log("\n══ " + tag + " ══");
    const { ctx, p, fehler } = await board(browser, breite, licht, safari);
    /* Unterseiten beider Reiter */
    const gruppen = await p.evaluate(() => [...document.querySelectorAll(".tafel[data-eu-kacheln] > .egruppe:not(.eu-uebersicht)")]
      .map(g => ({ id: g.id, tafel: g.parentElement.id.replace(/^t-/, ""), t: ((g.querySelector("h2.etitel") || {}).textContent || g.id).trim() })));
    let offen = 0;
    for(const g of gruppen){
      await p.evaluate(t => tafelZeigen(t), g.tafel); await p.waitForTimeout(120);
      const ok = await gruppeZu(p, "#" + g.id).catch(() => false);
      if(!ok){ pruef(false, tag + " · Voraussetzung: „" + g.t + "“ öffnet über ihre Kachel"); continue; }
      offen++;
      await p.waitForTimeout(200);
      await flaeche(p, g.t, "#" + g.id, ".egruppe", tag);
    }
    pruef(offen >= 25 && offen === gruppen.length, tag + " · Voraussetzung: jede Unterseite geöffnet und gemessen", offen + " von " + gruppen.length);
    /* Kachel-Übersichten und Hauptreiter */
    for(const t of ["einstellungen", "startseite"]){
      await p.evaluate(x => { tafelZeigen(x); const z = document.querySelector("#t-" + x + " > .eu-zurueck"); if(document.getElementById("t-" + x).dataset.euOffen && z) z.click(); }, t);
      await p.waitForTimeout(250);
      await flaeche(p, "Übersicht " + t, "#t-" + t + " > .eu-uebersicht", ".eu-abschnitt,.eu-uebersicht", tag);
    }
    for(const t of HAUPT){
      await p.evaluate(x => tafelZeigen(x), t); await p.waitForTimeout(350);
      await flaeche(p, "Reiter " + t, "#t-" + t, ".karte,.egruppe,.bkarte,.kat,.tafel", tag);
    }
    const quer = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    pruef(quer <= 0, tag + " · die Seite rollt nie waagerecht", quer);
    pruef(!fehler.length, tag + " · keine Skriptfehler", fehler.slice(0, 3).join(" | "));
    await ctx.close();
  }
  await browser.close();
  console.log("\n" + (f ? f + " von " + n + " Proben rot." : "Alle " + n + " Proben grün."));
  process.exit(f ? 1 : 0);
})();
