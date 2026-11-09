/* ═══════════════════════════════════════════════════════════════════
   PRÜFUNG · KI-Kennzeichnung der Gerichtfotos im Hub (09.11., Art. 50 Abs. 4 KI-VO)

     NODE_PATH=$(npm root -g) node pruefungen/pruef-ki-marke.js   (braucht dist/)
     HUB_DIST=… für Gegenbeweise auf Kopien

   Anlass (Nutzer): „Prüfe, ob die Bilder eine KI-Kennzeichnung brauchen … für alle Anwendungsbereiche wie beim Foto-Studio.“
   Bewertung: dokumente/recht/16-ki-kennzeichnung-stand-0911.md. Ein Profi-Foto (echtes Gericht in einer KI-Studioszene) ist ein
   realistisches KI-Produktbild → Marke „KI“ an JEDEM Ort, an dem es erscheint. Vorher: Marke nur im Detailblatt und nur mit der
   NICHT eingespielten Spalte bild_ki — live also nie.
   Geprüft (Choco Premium, Blend klassisch; Karte in allen Stilen, Startseite, Detailblatt, Foodroulette):
     · ein Profi-Foto (Adresse …/<Betrieb>/<Zeit>-profi.jpg) trägt die Marke — auch ohne bild_ki
     · ein Foto mit bild_ki === true trägt sie auch
     · ein eigenes Foto und ein reiner Freisteller tragen KEINE Marke
     · jedes gezeigte KI-Foto hat GENAU eine Marke (Ecke des Bildes, im Bild, ≤ 18 px hoch, fängt keinen Tipp, ≥ 4,5:1 auch
       über einem weißen Foto); nach jedem Neuzeichnen (Stilwechsel, Suche) wieder da
     · Detailblatt: „KI-bearbeitet“ beim Profi-Foto, nichts beim eigenen Foto
     · Englisch: „AI“; Vorführhaus (eigene Dateien): keine Marke
   ═══════════════════════════════════════════════════════════════════ */
const { chromium } = require("playwright");
const { oeffneHub, EIMER, BETRIEB } = require("./werkzeug/start-hub");

let n = 0, f = 0;
function pruef(b, t, d) { n++; if (!b) f++; console.log((b ? "  ok   " : "  FEHLER ") + t + (b || d === undefined ? "" : "  → " + (typeof d === "string" ? d : JSON.stringify(d)).slice(0, 320))); }

const PROFI = EIMER + BETRIEB + "/1731100000000-profi.jpg";
const FREI = EIMER + BETRIEB + "/1731100000000-frei.png";
const zeilen = z => {
  z[0].bild = PROFI;                                    /* Banane Erdbeere: Profi-Foto, OHNE bild_ki */
  z[1].bild = EIMER + BETRIEB + "/gericht.jpg";         /* Waffel Classic: eigenes Foto */
  z.push(Object.assign({}, z[1], { id: "g4", name: "Pancake Ahorn", reihenfolge: 2, bild: EIMER + BETRIEB + "/pancake.jpg", bild_ki: true }));
  z.push(Object.assign({}, z[1], { id: "g5", name: "Crêpe Zucker", reihenfolge: 3, bild: "", bild_frei: FREI }));
  return z;
};

/* Alle gezeigten Gerichtfotos und ihre Marken */
const LESEN = () => {
  const rgb = s => (String(s).match(/[\d.]+/g) || []).map(Number);
  const lum = c => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]); };
  const imgs = [...document.querySelectorAll("img")].filter(i => /\/gerichte\//.test(i.getAttribute("src") || "") && i.getClientRects().length);
  return imgs.map(i => {
    const src = i.getAttribute("src"), h = i.parentElement, chips = h ? h.querySelectorAll(":scope > .kichip") : [], wki = h ? h.querySelector(":scope > .wki") : null;
    const c = chips[0], r = h.getBoundingClientRect(), cr = c ? c.getBoundingClientRect() : null, cs = c ? getComputedStyle(c) : null;
    let kontrast = 0;
    if (c) { const b = rgb(cs.backgroundColor), a = b[3] ?? 1, mix = [0, 1, 2].map(k => b[k] * a + 255 * (1 - a)), x = lum(rgb(cs.color)), y = lum(mix); kontrast = (Math.max(x, y) + .05) / (Math.min(x, y) + .05); }
    /* Was die Marke sonst noch überdeckt: jedes sichtbare Element der Karte außer dem Foto, der Marke und ihren Vorfahren. */
    const karte = h.closest(".gericht, .kopfkarte, .ks-tipp, .tipp, .ed-karte, .fr-bild, .wbild") || h.parentElement;
    const deckt = !cr ? [] : [...karte.querySelectorAll("*")].filter(e => e !== c && e !== i && !e.contains(c) && !c.contains(e) && e.getClientRects().length && getComputedStyle(e).visibility !== "hidden" && +getComputedStyle(e).opacity > 0.05)
      .filter(e => { const q = e.getBoundingClientRect(); return q.width > 2 && q.height > 2 && q.left < cr.right - 1 && q.right > cr.left + 1 && q.top < cr.bottom - 1 && q.bottom > cr.top + 1; })
      .map(e => (e.getAttribute("class") || e.tagName).toString().slice(0, 30));
    return { datei: src.split("/").pop(), chips: chips.length, deckt, wki: !!wki, text: c ? c.textContent : "",
      drin: !!cr && cr.left >= r.left - 1 && cr.right <= r.right + 1 && cr.top >= r.top - 1 && cr.bottom <= r.bottom + 1,
      hoehe: cr ? Math.round(cr.height) : 0, tipp: cs ? cs.pointerEvents : "", sichtbar: !!cs && cs.display !== "none" && cs.visibility !== "hidden" && +cs.opacity > 0.9, kontrast };
  });
};
function bewerten(liste, wo){
  const ki = liste.filter(x => /-profi\.jpg$|pancake\.jpg$/.test(x.datei)), rest = liste.filter(x => !/-profi\.jpg$|pancake\.jpg$/.test(x.datei));
  pruef(liste.length > 0, wo + `: Voraussetzung — Gerichtfotos im Bild (${liste.length}, davon KI ${ki.length})`);
  const falsch = ki.filter(x => !(x.wki || (x.chips === 1 && x.drin && x.sichtbar && x.hoehe <= 18 && x.tipp === "none" && x.kontrast >= 4.5 && !x.deckt.length)));
  pruef(falsch.length === 0, wo + ": jedes KI-Foto trägt genau eine Marke im Bild (≤ 18 px, fängt keinen Tipp, ≥ 4,5:1, deckt nichts außer dem Foto)", falsch);
  const zuviel = rest.filter(x => x.chips || x.wki);
  pruef(zuviel.length === 0, wo + ": eigene Fotos und Freisteller ohne Marke", zuviel);
  return { profi: ki.filter(x => /-profi\.jpg$/.test(x.datei) && (x.chips === 1 || x.wki)).length, kiSpalte: ki.filter(x => /pancake\.jpg$/.test(x.datei) && (x.chips === 1 || x.wki)).length };
}

(async () => {
  const browser = await chromium.launch();
  const fehler = [];

  for (const [haus, stil] of [["chocolamour", undefined], ["blend", "klassisch"]]) {
    console.log(`\n══ ${haus} ══`);
    const { p } = await oeffneHub(browser, { haus, stil, hash: "#/speisekarte", zeilen });
    p.on("pageerror", e => fehler.push(haus + ": " + e.message));
    await p.waitForTimeout(900);
    const kiGesehen = { profi: 0, kiSpalte: 0 };
    for (const k of ["liste", "buehne", "raster", "flink"]) {
      await p.evaluate(kk => { HUBSTIL.karte = kk; zeichne(); }, k);
      await p.waitForTimeout(400);
      const b = bewerten(await p.evaluate(LESEN), `${haus} Karte „${k}“`); kiGesehen.profi += b.profi; kiGesehen.kiSpalte += b.kiSpalte;
    }
    pruef(kiGesehen.profi >= 4 && kiGesehen.kiSpalte >= 4, `${haus}: in jedem Kartenstil markiert gesehen — Profi-Foto ohne bild_ki UND Foto mit bild_ki`, kiGesehen);
    /* Detailblatt */
    for (const [name, soll] of [["Banane Erdbeere", true], ["Waffel Classic", false]]) {
      await p.evaluate(nm => { HUBSTIL.karte = "liste"; zeichne(); }, name);
      await p.waitForTimeout(200);
      const knopf = p.locator(`.ginfo[data-detail="${encodeURIComponent(name)}"]`).first();
      await knopf.scrollIntoViewIfNeeded(); await knopf.click(); await p.waitForTimeout(500);
      const d = await p.evaluate(() => { const w = document.querySelector("#warenkarte .wbild .wki"); return w ? w.textContent : ""; });
      pruef(soll ? d === "KI-bearbeitet" : d === "", `${haus}: Detailblatt „${name}“ ${soll ? "nennt „KI-bearbeitet“" : "ohne Marke"}`, d);
      await p.keyboard.press("Escape"); await p.waitForTimeout(400);
    }
    /* Startseite und Foodroulette */
    await p.evaluate(() => { location.hash = "#/"; }); await p.waitForTimeout(700);
    bewerten(await p.evaluate(LESEN), `${haus} Startseite`);
    await p.evaluate(() => { location.hash = "#/entdecken"; }); await p.waitForTimeout(900);
    const fr = await p.evaluate(LESEN);
    if (fr.length) bewerten(fr, `${haus} Foodroulette`); else pruef(true, `${haus} Foodroulette: kein Foto im Bild (Rad) — nichts zu kennzeichnen`);
    await p.context().close();
  }

  console.log("\n══ Sprache und Vorführhaus ══");
  {
    const { p } = await oeffneHub(browser, { haus: "blend", hash: "#/speisekarte", zeilen, sprache: "en" });
    await p.waitForTimeout(900);
    const t = await p.evaluate(() => [...new Set([...document.querySelectorAll(".kichip")].map(c => c.textContent + "|" + c.getAttribute("aria-label")))]);
    pruef(t.length === 1 && t[0] === "AI|Edited with AI", "Englisch: „AI“, Vorlesetext übersetzt", t);
    await p.context().close();
  }
  {
    const { p } = await oeffneHub(browser, { haus: "nordstern", hash: "#/speisekarte" });
    await p.waitForTimeout(900);
    const c = await p.evaluate(() => document.querySelectorAll(".kichip, .wki").length);
    pruef(c === 0, "Vorführhaus mit eigenen Fotos: keine KI-Marke", c);
    await p.context().close();
  }

  console.log("\n══ Newsletter (geteilter Block NEWSLETTER-VARIANTEN) ══");
  {
    const NL = require("../erzeuger/newsletter-varianten.js");
    const m = require("../markenblaetter/blend.json");
    const mit = [{ name: "Banane Erdbeere", preis: 10.9, bild: PROFI }, { name: "Waffel", preis: 8.5, bild: EIMER + BETRIEB + "/gericht.jpg" },
                 { name: "Pancake", preis: 9, bild: EIMER + BETRIEB + "/pancake.jpg", bild_ki: true }];
    const ohne = [{ name: "Waffel", preis: 8.5, bild: EIMER + BETRIEB + "/gericht.jpg" }];
    for (const v of ["kampagne", "liefer", "edel"]) {
      const a = NL.bauen(m, "blend", "gutschein", v, mit), b = NL.bauen(m, "blend", "gutschein", v, ohne);
      pruef(/Foto mit KI bearbeitet/.test(a) && !/Foto mit KI bearbeitet/.test(b), `Mail „${v}“: Zeile „Foto mit KI bearbeitet“ nur bei einem KI-Foto`);
    }
    const g = NL.gerichteWaehlen(mit).map(x => x.name + ":" + x.ki).join(",");
    pruef(g === "Banane Erdbeere:true,Waffel:false,Pancake:true", "Auswahl: Profi-Foto und bild_ki gelten als KI, ein eigenes Foto nicht", g);
    /* Kontrast der Zeile am gerenderten Mail-Bild, jedes Haus × Variante × Art */
    const fs = require("fs"), path = require("path");
    const blaetter = fs.readdirSync(path.join(__dirname, "..", "markenblaetter")).filter(x => x.endsWith(".json"));
    const seite = await browser.newPage();
    const schlecht = [];
    for (const bl of blaetter) for (const v of ["kampagne", "liefer", "edel"]) for (const art of ["gutschein", "rueckholung"]) {
      const mb = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "markenblaetter", bl), "utf8"));
      await seite.setContent(NL.bauen(mb, bl.replace(".json", ""), art, v, mit).replace(/<img [^>]*>/g, ""));
      const w = await seite.evaluate(() => {
        const rgb = s => (String(s).match(/[\d.]+/g) || []).map(Number);
        const lum = c => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]); };
        const grund = el => { for (let e = el; e; e = e.parentElement) { const c = rgb(getComputedStyle(e).backgroundColor); if (c.length === 3 || c[3] > .9) return c; } return [255, 255, 255]; };
        return [...document.querySelectorAll("div")].filter(d => d.textContent === "Foto mit KI bearbeitet").map(d => {
          const a = lum(rgb(getComputedStyle(d).color)), b = lum(grund(d)); return (Math.max(a, b) + .05) / (Math.min(a, b) + .05); });
      });
      if (!w.length || w.some(x => x < 4.5)) schlecht.push(bl + " " + v + " " + art + ": " + (w.map(x => x.toFixed(2)).join("/") || "fehlt"));
    }
    await seite.close();
    pruef(schlecht.length === 0, `Mail: Zeile „Foto mit KI bearbeitet“ ≥ 4,5:1 in ${blaetter.length} Häusern × 3 Varianten × 2 Arten`, schlecht);
    const k = NL.bauen(m, "blend", "gutschein", "klassisch", mit);
    pruef(!/Foto mit KI bearbeitet/.test(k) && !/gerichte\//.test(k), "„klassisch“ zeigt keine Gerichtfotos und bleibt unverändert");
  }

  pruef(fehler.length === 0, "keine Seitenfehler", fehler.slice(0, 3).join(" | "));
  await browser.close();
  console.log(`\n${n - f} von ${n} Proben grün.`);
  process.exit(f ? 1 : 0);
})();
