/* ═══════════════════════════════════════════════════════════════════
   PRÜFUNG · Leere Auswahl und „noch nichts bestellt“ mit Szene (09.11.)

     NODE_PATH=$(npm root -g) node pruefungen/pruef-leer-auswahl.js   (braucht dist/)
     HUB_DIST=… für Gegenbeweise auf Kopien

   Anlass (Nutzer, iPhone-Foto „Bestellungen“ ohne Bestellung): Dort standen nur „Ihre Auswahl“ und „Zur Karte“.
   Gewünscht: eine Grafik im Stil der mitgeschickten flachen Illustration. Jetzt: leerBildHTML() — die
   Servicekraft wartet mit dem Block am gedeckten Tisch, der Stuhl ist frei, die Lampe leuchtet.
   Geprüft, alle Häuser × 360/430 px × hell/ganz schwarz:
     · #/bestellt ohne Bestellung UND #/auswahl ohne Gemerktes zeigen die Szene, Titel und Satz, darunter „Zur Karte“
     · Szene ganz im Bild, kein seitlicher Überlauf, aria-hidden; jede Form hat eine eigene Füllung (kein
       Schwarz aus Versehen, §8.1e); die Karte hinter der Szene ist hell — die dunklen Teile (Schürze, Lampe)
       stehen ≥ 3:1 auf ihr, auch abends
     · Titel und Satz ≥ 4,5:1 auf dem Grund der Seite
     · Bewegung: nur transform/opacity, endlich, vorbei vor 2 s; Endbild = Bild bei reduzierter Bewegung;
       reduziert läuft nichts
     · Gegenfälle: mit Bestellung bzw. mit Gemerktem keine Szene
     · Englisch: der Satz ist übersetzt
   ═══════════════════════════════════════════════════════════════════ */
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const { oeffneHub } = require("./werkzeug/start-hub");

const DIST = process.env.HUB_DIST || path.join(__dirname, "..", "dist");
const HAEUSER = fs.readdirSync(DIST).filter(h => fs.existsSync(path.join(DIST, h, "index.html")));
let n = 0, f = 0;
function pruef(b, t, d) { n++; if (!b) f++; console.log((b ? "  ok   " : "  FEHLER ") + t + (b || d === undefined ? "" : "  → " + (typeof d === "string" ? d : JSON.stringify(d)).slice(0, 300))); }

/* Misst die Seite: Szene, Texte, Kontraste, Formen. */
const MESSEN = () => {
  const rgb = s => { const m = String(s).match(/[\d.]+/g) || [0, 0, 0, 0]; return m.map(Number); };
  const lum = c => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]); };
  const ver = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  const grund = el => { for (let e = el; e; e = e.parentElement) { const c = rgb(getComputedStyle(e).backgroundColor); if (c.length < 4 || c[3] > 0.9) return c; } return [255, 255, 255]; };
  const h = document.querySelector("#inhalt .lbild-huelle");
  if (!h) return { da: false };
  const svg = h.querySelector("svg.lbild"), r = svg.getBoundingClientRect();
  const titel = h.querySelector(".lbild-titel"), satz = h.querySelector(".lbild-satz");
  const formen = [...svg.querySelectorAll("path,rect,ellipse,circle")];
  const ohne = formen.filter(e => !e.getAttribute("fill")).map(e => e.outerHTML.slice(0, 60));
  const schwarz = formen.filter(e => getComputedStyle(e).fill === "rgb(0, 0, 0)").length;
  const karte = svg.querySelector(".lbild-teppich");
  const dunkel = [...svg.querySelectorAll('[fill="#1F1B18"]')].length;
  const knopf = h.parentElement.querySelector('a.knopf[href="#/speisekarte"]');
  return {
    da: true, hidden: svg.getAttribute("aria-hidden"), l: Math.round(r.left), re: Math.round(r.right), b: Math.round(r.width), hoch: Math.round(r.height),
    ueber: document.documentElement.scrollWidth - innerWidth,
    titel: titel ? titel.textContent : "", satz: satz ? satz.textContent : "",
    kTitel: titel ? ver(rgb(getComputedStyle(titel).color), grund(titel)) : 0,
    kSatz: ver(rgb(getComputedStyle(satz).color), grund(satz)),
    ohne, schwarz, formen: formen.length,
    kKarte: karte ? ver(rgb(getComputedStyle(karte).fill), [0x1F, 0x1B, 0x18]) : 0, dunkel,
    knopf: !!knopf && knopf.getBoundingClientRect().top > r.bottom
  };
};

(async () => {
  const browser = await chromium.launch();
  const fehler = [];
  pruef(HAEUSER.length >= 2, "Voraussetzung: mindestens zwei Häuser in dist/", HAEUSER);

  console.log("\n══ 1 · Szene in jedem Haus ══");
  for (const haus of HAEUSER) for (const breite of [360, 430]) for (const licht of ["hell", "schwarz"]) for (const hash of ["#/bestellt", "#/auswahl"]) {
    const { p } = await oeffneHub(browser, { haus, breite, hash, reduziert: true });
    p.on("pageerror", e => fehler.push(haus + ": " + e.message));
    await p.evaluate(s => { try { lichtSetzen(s); } catch (e) {} }, licht);
    await p.evaluate(h => { if (h === "#/auswahl") { for (const k of Object.keys(merk)) delete merk[k]; } else letzteBestellung = null; zeichne(); }, hash);
    await p.waitForTimeout(1000);
    const m = await p.evaluate(MESSEN);
    const wo = `${haus} ${breite} px ${licht} ${hash}`;
    if (!m.da) { pruef(false, wo + ": Szene steht da", m); await p.context().close(); continue; }
    pruef(m.l >= 0 && m.re <= breite && m.b >= 200 && m.ueber <= 0 && m.hidden === "true", wo + ": Szene ganz im Bild, ≥ 200 px breit, kein Überlauf, aria-hidden", m);
    pruef(m.titel.length > 3 && m.satz.length > 10 && m.knopf, wo + ": Titel, Satz und darunter „Zur Karte“", m);
    pruef(m.kTitel >= 4.5 && m.kSatz >= 4.5, wo + `: Titel ${m.kTitel.toFixed(2)}:1, Satz ${m.kSatz.toFixed(2)}:1 (≥ 4,5)`, m);
    pruef(m.ohne.length === 0 && m.schwarz === 0 && m.formen > 30, wo + `: jede der ${m.formen} Formen mit eigener Füllung, nichts unbeabsichtigt schwarz`, m.ohne);
    pruef(m.kKarte >= 3 && m.dunkel >= 3, wo + `: dunkle Teile ${m.kKarte.toFixed(1)}:1 auf der hellen Karte (≥ 3)`, m);
    await p.context().close();
  }

  console.log("\n══ 2 · Gegenfälle und Sprache ══");
  {
    const { p } = await oeffneHub(browser, { haus: "chocolamour", hash: "#/bestellt" });
    p.on("pageerror", e => fehler.push(e.message));
    await p.waitForTimeout(600);
    const vor = await p.evaluate(() => !!document.querySelector("#inhalt .lbild"));
    pruef(vor, "Voraussetzung: ohne Bestellung steht die Szene da");
    const mit = await p.evaluate(() => {
      letzteBestellung = { nummer: "A12", posten: [{ n: "Cola", m: 1 }], summe: 3.5, zeit: Date.now(), stufe: "eingang" };
      zeichne(); return !!document.querySelector("#inhalt .lbild");
    });
    pruef(!mit, "mit einer Bestellung keine Szene (der Bestellstand steht da)");
    await p.evaluate(() => { location.hash = "#/auswahl"; });
    await p.waitForTimeout(300);
    const gemerkt = await p.evaluate(() => {
      const g = [].concat(SPEISEKARTE, GETRAENKE).flatMap(k => k.eintraege || k.gerichte || [k]).find(x => x && x.n && x.p);
      if (!g) return null;
      merk[g.n] = { n: g.n, p: g.p, m: 1 }; zeichne(); return !!document.querySelector("#inhalt .lbild");
    });
    pruef(gemerkt === false, "mit etwas in der Auswahl keine Szene", gemerkt);
    await p.context().close();
  }
  {
    const { p } = await oeffneHub(browser, { haus: "blend", hash: "#/bestellt", sprache: "en" });
    await p.waitForTimeout(600);
    const s = await p.evaluate(() => ({ t: (document.querySelector(".lbild-titel") || {}).textContent, s: (document.querySelector(".lbild-satz") || {}).textContent }));
    pruef(s.t === "Nothing selected yet" && /browsing the menu/.test(s.s || ""), "Englisch: Titel und Satz übersetzt", s);
    await p.context().close();
  }

  console.log("\n══ 3 · Bewegung ══");
  {
    const { p } = await oeffneHub(browser, { haus: "chocolamour", hash: "#/bestellt" });
    await p.waitForTimeout(100);
    const a = await p.evaluate(() => {
      const anim = document.querySelector("#inhalt .lbild-huelle").getAnimations({ subtree: true });
      const props = new Set();
      anim.forEach(x => x.effect.getKeyframes().forEach(k => Object.keys(k).forEach(p => { if (!["offset", "computedOffset", "easing", "composite"].includes(p)) props.add(p); })));
      return { n: anim.length, ende: Math.max(0, ...anim.map(x => x.effect.getComputedTiming().endTime)), endlich: anim.every(x => isFinite(x.effect.getComputedTiming().endTime)), props: [...props] };
    });
    pruef(a.n >= 3, `die Szene erzählt (${a.n} Animationen)`, a);
    pruef(a.endlich && a.ende <= 2000, `jede Animation endlich, alles vorbei nach ${Math.round(a.ende)} ms (≤ 2000)`, a);
    pruef(a.props.every(x => x === "transform" || x === "opacity"), "nur transform/opacity", a.props);
    const lage = () => [...document.querySelectorAll("#inhalt .lbild *")].map(e => { const r = e.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y), (+getComputedStyle(e).opacity).toFixed(2)].join(","); });
    await p.evaluate(() => document.getAnimations().forEach(x => { try { x.finish(); } catch (e) {} }));
    const ende = await p.evaluate(lage);
    const { p: q } = await oeffneHub(browser, { haus: "chocolamour", hash: "#/bestellt", reduziert: true });
    await q.waitForTimeout(400);
    const still = await q.evaluate(lage);
    const nRed = await q.evaluate(() => document.querySelector("#inhalt .lbild-huelle").getAnimations({ subtree: true }).length);
    pruef(nRed === 0, "reduzierte Bewegung: nichts läuft", nRed);
    const abw = ende.map((x, i) => x === still[i] ? null : i).filter(x => x !== null);
    pruef(ende.length === still.length && abw.length === 0, "Endbild = Bild bei reduzierter Bewegung (Lage und Deckkraft jedes Teils)", abw.slice(0, 5));
    await p.context().close(); await q.context().close();
  }

  pruef(fehler.length === 0, "keine Seitenfehler", fehler.slice(0, 3).join(" | "));
  await browser.close();
  console.log(`\n${n - f} von ${n} Proben grün.`);
  process.exit(f ? 1 : 0);
})();
