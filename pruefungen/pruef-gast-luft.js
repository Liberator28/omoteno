/* ═══════════════════════════════════════════════════════════════════
   PRÜFUNG · Gästeseite: Emojis in den Chips, kein Emoji vor dem Essen, Luft, alle Bereiche offen (09.11.)

     NODE_PATH=$(npm root -g) node pruefungen/pruef-gast-luft.js   (braucht dist/)
     HUB_DIST=… für Gegenbeweise auf Kopien

   Anlass: drei iPhone-Fotos von Choco (Premium). (1) Die Kategorie-Chips der Speisekarte zeigten Strichsymbole statt
   bewegter Emojis, der Schalter „Bewegte Emojis“ wirkte dort nicht. (2) Auf dem Teller und auf der Foodroulette-Karte lag ein
   bewegtes Emoji vor bzw. auf dem Foto des Gerichts. (3) Blöcke und Kacheln der Startseite wirkten gequetscht (gemessen
   9 px zwischen Kacheln, 6 px vom Bereichskopf zu den Kacheln, 16–18 px zwischen Blöcken). (4) Die unteren Bereiche der
   Startseite starteten zugeklappt.
   Geprüft:
     · Chips: Emojis an → jeder Chip trägt das bewegte Zeichen SEINER Kategorie (die Wahl des Wirts, sonst die Automatik),
       mindestens einer spielt wirklich; Emojis aus → Strichsymbol bei Premium; gewähltes Zeichen (kat_emoji) erscheint.
     · Kein Emoji über Essen: Teller (Foto und Freisteller), Flink-Bahn, Liste/Bühne/Raster, Foodroulette-Karte — wo ein
       Bild geladen ist, liegt kein Emoji in seiner Fläche (gemalte Rechtecke); ohne Foto steht das Zeichen; lädt das Bild
       nicht, steht ein ruhiges Zeichen statt einer leeren Fläche.
     · Luft: fünf Häuser × 360/390/430 px, jeder Abstand zwischen sichtbaren Blöcken ≥ 20 px, zwischen Kacheln ≥ 12 px,
       Kopf → Kacheln ≥ 10 px, kein Überlauf.
     · Offen: jeder Bereich offen, jede Kachel mit Höhe und antippbar (auch die letzte), Zuklappen per Tipp wirkt und
       überlebt das Neuzeichnen, nach dem Neuladen wieder alles offen, nichts davon im Gerät.
   ═══════════════════════════════════════════════════════════════════ */
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const { oeffneHub, EIMER, BETRIEB, OBEN, BILD } = require("./werkzeug/start-hub");
/* Die eingebaute Choco-Karte nennt Fotodateien neben dem Hub, die lokal fehlen — für die Foodroulette jedes Foto stellen. */
const jedesFoto = async p => p.route(/\.(jpe?g|png|webp)(\?|$)/i, r => r.fulfill({ status: 200, contentType: "image/jpeg", body: BILD.gericht }));

const EMO = path.join(OBEN, "auslieferung", "emoji");
const emojiRouten = async p => p.route("https://omoteno.de/emoji/**", r => {
  const datei = path.join(EMO, decodeURIComponent(new URL(r.request().url()).pathname.replace(/^\/emoji\//, "")));
  if (!datei.startsWith(EMO) || !fs.existsSync(datei)) return r.fulfill({ status: 404, body: "" });
  return r.fulfill({ status: 200, contentType: /\.js$/.test(datei) ? "application/javascript" : "application/json",
    headers: { "Access-Control-Allow-Origin": "*" }, body: fs.readFileSync(datei) });
});

let n = 0, f = 0;
function pruef(b, t, d) {
  n++; if (!b) f++;
  console.log((b ? "  ok   " : "  FEHL ") + t + (d !== undefined ? "  → " + (typeof d === "string" ? d : JSON.stringify(d)).slice(0, 300) : ""));
}
const HAEUSER = ["chocolamour", "blend", "nordstern", "minhkeey", "piugusto"];
/* Alle drei Gerichte „beliebt“ (Flink-Bahn braucht ≥ 2), g1 mit Freisteller. */
const zeilenBeliebt = z => z.map(x => Object.assign({}, x, { beliebt: true }));
/* Bilder des Eimers für Gerichte nicht ausliefern: das Bild „lädt nicht“. */
const gerichtBildWeg = async p => p.route(u => u.href.indexOf(EIMER) === 0 && !/\/(kopf|kacheln)\//.test(u.href), r => r.fulfill({ status: 404, body: "" }));

(async () => {
  const browser = await chromium.launch();

  console.log("\n══ 1 · Chips der Speisekarte ══");
  {
    const a = await oeffneHub(browser, { haus: "chocolamour", hash: "#/speisekarte", routen: emojiRouten,
      hubstil: { emoji: true }, zeilen: z => z.map(x => x.kategorie === "Süßes" ? Object.assign({}, x, { kat_emoji: "1f36a" }) : x) });
    await a.p.waitForTimeout(5500);
    const c = await a.p.evaluate(() => {
      const chips = [...document.querySelectorAll("#inhalt .chip[data-g]")];
      return { stil: document.body.dataset.startstil, n: chips.length,
        ohneBz: chips.filter(ch => !ch.querySelector(".bz")).map(ch => ch.dataset.g),
        mitIco: chips.filter(ch => ch.querySelector(".chip-ico")).length,
        falsch: chips.filter(ch => { const b = ch.querySelector(".bz"); return b && b.dataset.bz !== bzKategorie(ch.dataset.g, "speisekarte"); }).map(ch => ch.dataset.g),
        suess: (document.querySelector('#inhalt .chip[data-g="Süßes"] .bz') || {}).dataset,
        spielt: chips.filter(ch => ch.querySelector(".bz svg, .bz canvas")).length };
    });
    pruef(c.stil === "premium" && c.n >= 3, "Voraussetzung: Choco Premium, Chips da", c);
    pruef(!c.ohneBz.length && !c.mitIco && !c.falsch.length, "Emojis an: jeder Chip trägt das Zeichen seiner Kategorie, kein Strichsymbol", c);
    pruef(c.suess && c.suess.bz === "1f36a", "das vom Wirt gewählte Zeichen (kat_emoji) steht im Chip", c.suess);
    pruef(c.spielt >= 1, "mindestens ein Chip spielt seinen Film (das Zeichen ist wirklich bewegt)", c.spielt);
    pruef(!a.fehler.length, "keine Seitenfehler", a.fehler);
    await a.ctx.close();
    const b = await oeffneHub(browser, { haus: "chocolamour", hash: "#/speisekarte", hubstil: { emoji: false } });
    const d = await b.p.evaluate(() => { const chips = [...document.querySelectorAll("#inhalt .chip[data-g]")];
      return { n: chips.length, bz: chips.filter(ch => ch.querySelector(".bz")).length, ico: chips.filter(ch => ch.querySelector(".chip-ico")).length }; });
    pruef(d.n >= 3 && d.bz === 0 && d.ico === d.n, "Emojis aus: Premium-Chips tragen das ruhige Strichsymbol", d);
    await b.ctx.close();
  }

  console.log("\n══ 2 · Kein Emoji vor oder über einem Essensbild ══");
  /* Liegt ein sichtbares Zeichen (.bz oder Emoji-Text) in der Fläche eines geladenen Bildes? */
  const ueberBild = p => p.evaluate(() => {
    const r = el => el.getBoundingClientRect();
    const sicht = el => { const s = getComputedStyle(el); const b = r(el); return s.display !== "none" && s.visibility !== "hidden" && +s.opacity > .05 && b.width > 2 && b.height > 2; };
    const bilder = [...document.querySelectorAll("#inhalt img, .ed-karte img")].filter(i => i.complete && i.naturalWidth > 0 && sicht(i)
      && i.closest(".tl-teller, .ks-tbild, .gericht, .ed-bildflaeche, .ks-buehne, [data-detail]"));
    const zeichen = [...document.querySelectorAll("#inhalt .bz, #inhalt .bz-ruhig, .ed-karte .ed-emo")].filter(sicht);
    const treffer = [];
    /* Im Kartenstapel liegen die Karten übereinander: das Zeichen einer HINTEREN Karte ist von der vorderen verdeckt.
       Gezählt wird nur ein Zeichen derselben Karte. */
    bilder.forEach(i => { const a = r(i); zeichen.forEach(z => { const b = r(z);
      const ki = i.closest(".ed-karte"), kz = z.closest(".ed-karte"); if ((ki || kz) && ki !== kz) return;
      const ix = Math.min(a.right, b.right) - Math.max(a.left, b.left), iy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      if (ix > 4 && iy > 4) treffer.push((i.className || "img") + " ← " + (z.className || "z")); }); });
    return { bilder: bilder.length, treffer: [...new Set(treffer)].slice(0, 5) };
  });
  for (const stil of ["teller", "flink", "liste", "buehne", "raster"]) {
    /* „Beliebt“ nur für Flink (die Bahn braucht ≥ 2): mit Beliebtem zeigt die Premium-Karte zuerst die Highlights — der
       Teller stünde dann gar nicht da, und die Probe mäße etwas anderes (gefunden beim ersten Lauf). */
    const a = await oeffneHub(browser, { haus: "chocolamour", hash: "#/speisekarte", hubstil: { emoji: true, karte: stil }, zeilen: stil === "flink" ? zeilenBeliebt : undefined });
    await a.p.waitForTimeout(600);
    const da = await a.p.evaluate(s => document.querySelectorAll(({ teller: ".tl-teller img", flink: ".ks-tbild img", liste: ".gericht .gbild img",
      buehne: ".gericht .gbild img", raster: ".gericht .gbild img" })[s]).length, stil);
    const m = await ueberBild(a.p);
    pruef(da >= 1 && m.bilder >= 1 && !m.treffer.length, stil + ": Bilder des Stils da, kein Zeichen auf einem geladenen Foto", Object.assign({ da }, m));
    await a.ctx.close();
  }
  /* Teller mit Freisteller (durchsichtiges Bild — dort schien das Zeichen durch). */
  {
    const a = await oeffneHub(browser, { haus: "chocolamour", hash: "#/speisekarte", hubstil: { emoji: true, karte: "teller" },
      zeilen: z => z.map(x => x.id === "g1" ? Object.assign({}, x, { bild_frei: EIMER + BETRIEB + "/frei/g1.png" }) : x) });
    await a.p.waitForTimeout(600);
    const t = await a.p.evaluate(() => [...document.querySelectorAll(".tl-teller")].map(tl => ({
      img: !!tl.querySelector("img.tl-frei, img.tl-foto"), frei: !!tl.querySelector("img.tl-frei"), zeichen: !!tl.querySelector(".tl-zeichen, .bz") })));
    pruef(t.some(x => x.frei) && t.filter(x => x.img).every(x => !x.zeichen), "Teller mit Freisteller: nur das Bild, kein Zeichen darunter", t);
    pruef(t.some(x => !x.img && x.zeichen), "Gegenfall: ein Gericht ohne Foto (Cola) zeigt sein Zeichen auf dem Teller", t);
    await a.ctx.close();
  }
  /* Bild lädt nicht → ruhiges Zeichen, keine leere Fläche (Teller und Flink). */
  for (const stil of ["teller", "flink"]) {
    const a = await oeffneHub(browser, { haus: "chocolamour", hash: "#/speisekarte", hubstil: { emoji: true, karte: stil }, zeilen: stil === "flink" ? zeilenBeliebt : undefined, routen: gerichtBildWeg });
    await a.p.waitForTimeout(900);
    const k = await a.p.evaluate(s => {
      const sel = s === "teller" ? ".tl-teller" : ".ks-tbild";
      return [...document.querySelectorAll(sel)].map(el => ({ img: !!el.querySelector("img"), ruhig: !!el.querySelector(".bz-ruhig"), bz: !!el.querySelector(".bz"),
        text: el.textContent.trim().length > 0 }));
    }, stil);
    pruef(k.length >= 1 && k.every(x => !x.img && (x.ruhig || x.bz) && x.text), stil + ": Bild lädt nicht → ein Zeichen steht da, keine leere Fläche", k);
    pruef(k.some(x => x.ruhig), stil + ": … und das an Stelle des Bildes ist RUHIG (kein Film)", k);
    await a.ctx.close();
  }
  /* Foodroulette als Karten: einmal jedes Gericht mit Foto, einmal keines (Gegenfall). */
  const edKarten = p => p.evaluate(() => [...document.querySelectorAll(".ed-karte")].map(k => {
    const fl = k.querySelector(".ed-bildflaeche"), emo = k.querySelector(".ed-emo");
    return { foto: fl.classList.contains("mitfoto") || fl.classList.contains("mitpop"), emo: !!emo && getComputedStyle(emo).display !== "none" }; }));
  {
    /* Erst die Startseite (die nachgestellten Zeilen sind dann geladen), dann ins Foodroulette:
       ein tiefer Link mischte den Stapel aus der eingebauten Karte, bevor die Zeilen da waren. */
    const a = await oeffneHub(browser, { haus: "chocolamour", hubstil: { emoji: true, frStart: "karten" }, routen: jedesFoto,
      zeilen: z => z.map(x => Object.assign({}, x, { bild: x.bild || EIMER + BETRIEB + "/gericht.jpg" })) });
    await a.p.evaluate(() => { location.hash = "#/entdecken"; });
    await a.p.waitForTimeout(1500);
    const e = await edKarten(a.p);
    pruef(e.some(x => x.foto), "Voraussetzung: Karten mit geladenem Foto", e);
    pruef(e.filter(x => x.foto).every(x => !x.emo), "Foodroulette: auf keiner Karte mit Foto steht ein Emoji (kein Abzeichen mehr)", e);
    const m = await ueberBild(a.p);
    pruef(m.bilder >= 1 && !m.treffer.length, "… auch am gemalten Bild gemessen", m);
    await a.ctx.close();
    const b = await oeffneHub(browser, { haus: "chocolamour", hubstil: { emoji: true, frStart: "karten" },
      zeilen: z => z.map(x => Object.assign({}, x, { bild: "" })) });
    await b.p.evaluate(() => { location.hash = "#/entdecken"; });
    await b.p.waitForTimeout(1500);
    const e2 = await edKarten(b.p);
    pruef(e2.length >= 1 && e2.every(x => !x.foto && x.emo), "Gegenfall: Karten ohne Foto zeigen ihr Zeichen", e2);
    await b.ctx.close();
  }

  console.log("\n══ 3 · Luft auf der Startseite ══");
  const luftMessen = p => p.evaluate(() => {
    const r = el => el.getBoundingClientRect();
    const sicht = el => { const s = getComputedStyle(el); const b = r(el); return s.display !== "none" && s.visibility !== "hidden" && b.height > 2 && b.width > 2 && +s.opacity > 0.05; };
    const inh = document.getElementById("inhalt");
    const flach = []; [...inh.children].forEach(k => { if (k.matches(".sblock, .sblock-reihe")) flach.push(k.matches(".sblock") ? (k.firstElementChild || k) : k); else flach.push(k); });
    const bl = flach.filter(sicht).filter(k => !/fixed|absolute/.test(getComputedStyle(k).position));
    const bloecke = [];
    for (let i = 1; i < bl.length; i++) bloecke.push({ g: Math.round(r(bl[i]).top - r(bl[i - 1]).bottom), w: (bl[i - 1].className + "→" + bl[i].className).slice(0, 60) });
    const kacheln = [];
    document.querySelectorAll("#inhalt .gitter, #inhalt .schnellzeile").forEach(g => {
      const k = [...g.children].filter(sicht).map(r);
      for (let i = 0; i < k.length; i++) for (let j = 0; j < k.length; j++) if (i !== j) {
        const A = k[i], B = k[j];
        if (Math.abs(A.top - B.top) < 3 && B.left >= A.right - 1 && B.left - A.right < 60) kacheln.push(Math.round(B.left - A.right));
        if (B.top >= A.bottom - 1 && B.top - A.bottom < 60 && Math.min(A.right, B.right) - Math.max(A.left, B.left) > 10) kacheln.push(Math.round(B.top - A.bottom));
      }
    });
    const kopf = [...document.querySelectorAll("#inhalt .sbereich.offen")].map(s => { const k = s.querySelector(".sb-kopf"), g = s.querySelector(".gitter"); return g ? Math.round(r(g).top - r(k).bottom) : 99; });
    return { bloecke, kacheln, kopf, ueber: document.documentElement.scrollWidth - innerWidth,
             arten: bl.map(k => k.className.split(" ")[0]) };
  });
  const zuEng = (haus, m) => {
    const kb = m.bloecke.filter(x => x.g < 20), kk = m.kacheln.filter(x => x < 12), kp = m.kopf.filter(x => x < 10);
    if (!m.bloecke.length || !m.kacheln.length) return haus + ": nichts gemessen";
    if (kb.length || kk.length || kp.length || m.ueber > 0) return haus + " " + JSON.stringify({ kb, kk: kk.slice(0, 4), kp, ueber: m.ueber });
    return null;
  };
  for (const breite of [360, 390, 430]) {
    const eng = [];
    for (const haus of HAEUSER) {
      const a = await oeffneHub(browser, { haus, breite });
      const f = zuEng(haus, await luftMessen(a.p)); if (f) eng.push(f);
      await a.ctx.close();
    }
    pruef(!eng.length, breite + " px: Blöcke ≥ 20 px, Kacheln ≥ 12 px, Kopf → Kacheln ≥ 10 px, kein Überlauf (fünf Häuser)", eng);
  }
  /* Aufbau wie auf den Fotos vom 09.11. (Choco live): eigene Reihenfolge, Banner-Rad und „Nochmal wie letztes Mal“ stehen
     DIREKT hinter einem Bereich. Ein Bereich hatte nur oben Rand, beide Blöcke nur unten — gemessen 0–1 px. Die Messung
     oben sah es nie: ohne Banner und ohne letzte Bestellung gibt es diese Nachbarschaft nicht (§8.1g). */
  const bannerBild = n => EIMER + BETRIEB + "/banner/" + n + ".jpg";
  const BANNER = [{ id: "a", bild: bannerBild("a"), titel: "Probieren Sie Neues", zielTyp: "seite", zielWert: "speisekarte", reihenfolge: 0 },
                  { id: "b", bild: bannerBild("b"), titel: "Zwei", zielTyp: "seite", zielWert: "speisekarte", reihenfolge: 1 }];
  for (const breite of [360, 390]) {
    const eng = [], fehlt = [];
    for (const haus of HAEUSER) {
      const a = await oeffneHub(browser, { haus, breite, banner: BANNER });
      const vor = await a.p.evaluate(() => {
        const namen = [].concat(SPEISEKARTE, GETRAENKE).flatMap(g => (g && g.eintraege) || []).map(e => e.n).filter(n => { const g = findeGericht(n); return g && g.p !== "–"; }).slice(0, 4);
        try { localStorage.setItem(ZULETZT_SCHLUESSEL, JSON.stringify({ g: {}, b: { t: Date.now(), posten: namen.map(n => ({ n, m: 1 })) } })); } catch (e) {}
        const gr = [...document.querySelectorAll("#inhalt .sb-kopf")].map(k => k.dataset.sbAuf);
        const reihe = [{ id: "rubrik:" + gr[0] }, { id: "banner" }];
        if (gr[1]) reihe.push({ id: "rubrik:" + gr[1] });
        reihe.push({ id: "nochmal" }, { id: "schnell" });
        BLOECKE = reihe.map(b => Object.assign({ an: true, breite: "voll", groesse: "" }, b));
        zeichne();
        return { banner: !!document.querySelector("#inhalt .bnrad"), nochmal: !!document.querySelector("#inhalt .nmkarte"), bereiche: gr.length };
      });
      /* Das Vorführhaus (nordstern) nimmt keine Banner aus der Datenbank (pruef-demo.js) — dort nur „Nochmal“. */
      if ((!vor.banner && haus !== "nordstern") || !vor.nochmal) fehlt.push(haus + " " + JSON.stringify(vor));
      await a.p.waitForTimeout(300);
      const m = await luftMessen(a.p);
      const f = zuEng(haus, m); if (f) eng.push(f + " " + m.arten.join(">"));
      await a.ctx.close();
    }
    pruef(!fehlt.length, breite + " px: Voraussetzung — Banner-Rad und „Nochmal“ stehen da (fünf Häuser)", fehlt);
    pruef(!eng.length, breite + " px: Bereich → Banner-Rad → Bereich → „Nochmal“ → Schnellzugriff: jeder Abstand ≥ 20 px", eng);
  }

  console.log("\n══ 4 · Alle Bereiche offen ══");
  for (const haus of HAEUSER) {
    const a = await oeffneHub(browser, { haus, breite: 390 });
    const s0 = await a.p.evaluate(() => {
      const k = [...document.querySelectorAll("#inhalt .sb-kopf")];
      const kach = [...document.querySelectorAll("#inhalt .sbereich .kachel")];
      return { n: k.length, zu: k.filter(x => x.getAttribute("aria-expanded") !== "true").length,
               ohneHoehe: kach.filter(x => x.getBoundingClientRect().height < 20).length, kacheln: kach.length };
    });
    pruef(s0.n >= 2 && s0.zu === 0 && s0.kacheln >= 3 && !s0.ohneHoehe, haus + ": jeder Bereich offen, jede Kachel mit Höhe", s0);
    const letzte = await a.p.evaluate(() => { const k = [...document.querySelectorAll("#inhalt .sbereich .kachel")].pop();
      k.scrollIntoView({ block: "center" }); const b = k.getBoundingClientRect(); const t = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
      return !!t && k.contains(t); });
    pruef(letzte, haus + ": die letzte Kachel ist antippbar (nicht verdeckt)");
    if (haus === "chocolamour") {
      const zu = await a.p.evaluate(() => { const k = [...document.querySelectorAll("#inhalt .sb-kopf")].pop(); k.click();
        const g = k.dataset.sbAuf; zeichne();
        const k2 = [...document.querySelectorAll("#inhalt .sb-kopf")].find(x => x.dataset.sbAuf === g);
        return { nachTipp: k.getAttribute("aria-expanded"), nachZeichnen: k2 && k2.getAttribute("aria-expanded"),
                 speicher: Object.keys(sessionStorage).concat(Object.keys(localStorage)).filter(x => /bereich/.test(x)) }; });
      pruef(zu.nachTipp === "false" && zu.nachZeichnen === "false", "ein Tipp klappt zu, und das überlebt das Neuzeichnen", zu);
      pruef(!zu.speicher.length, "nichts davon im Gerät (kein Speicher-Eintrag)", zu.speicher);
      await a.p.evaluate(() => { try { sessionStorage.setItem("omoteno-bereiche", JSON.stringify({ "Für Ihren nächsten Besuch": false, "Jetzt am Tisch": false })); } catch (e) {} });
      await a.p.reload(); await a.p.waitForTimeout(1300);
      const neu = await a.p.evaluate(() => [...document.querySelectorAll("#inhalt .sb-kopf")].filter(x => x.getAttribute("aria-expanded") !== "true").length);
      pruef(neu === 0, "nach dem Neuladen ist wieder alles offen — auch ein alter Merkwert „zu“ wirkt nicht", neu);
    }
    pruef(!a.fehler.length, haus + ": keine Seitenfehler", a.fehler);
    await a.ctx.close();
  }

  await browser.close();
  console.log("\n" + (f ? f + " von " + n + " Proben FEHLGESCHLAGEN" : "Alle " + n + " Proben bestanden"));
  process.exit(f ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
