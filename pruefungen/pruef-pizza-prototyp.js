/* ═══════════════════════════════════════════════════════════════════
   PRÜFUNG · Prototyp „Pizza-Willkommen“ (dokumente/prototypen/pizza-willkommen/, 09.11.)

     NODE_PATH=$(npm root -g) node pruefungen/pruef-pizza-prototyp.js
     PROTO_DATEI=… für Gegenbeweise auf Kopien

   Der Prototyp wird NICHT ausgeliefert. Geprüft, damit die gewählte Richtung später ohne Überraschung in den Hub kann:
     · öffnet ohne Fehler, alle drei Bilder laden (naturalWidth), der Umschalter wechselt (aria-checked, Klasse, Bild),
       „Nochmal abspielen“ baut NEUE Elemente (§4.1)
     · jede Animation endlich und vor 3,5 s vorbei; jede Keyframe-Regel nur transform/opacity
     · Endbild nach finish() = Bild bei reduzierter Bewegung (Lage und Deckkraft jedes Teils)
     · Rollen ohne Rutschen: Weg = Winkel × Radius
     · reduzierte Bewegung: keine Animation
     · KI-Kennzeichnung: Gouache und Öl (fotorealistisch) tragen „KI“, der Papierschnitt nicht
     · Name, Gruß und Knopfschrift ≥ 4,5:1 auf ihrem Grund, Knöpfe ≥ 44 px, kein Überlauf bei 360 px
   ═══════════════════════════════════════════════════════════════════ */
const { chromium } = require("playwright");
const path = require("path");
const fs = require("fs");

const DATEI = process.env.PROTO_DATEI
  || path.join(__dirname, "..", "dokumente", "prototypen", "pizza-willkommen", "index.html");
if (!fs.existsSync(DATEI)) { console.error("Prototyp fehlt: " + DATEI); process.exit(2); }
const URL = "file://" + DATEI;
const RICHTUNGEN = ["gouache", "oel", "papier"];

let n = 0, f = 0;
function pruef(b, t, d) { n++; if (!b) f++; console.log((b ? "  ok   " : "  FEHLER ") + t + (b || d === undefined ? "" : "  → " + d)); }

/* Lage und Deckkraft aller Teile der Szene im Telefon */
const LAGE = () => [...document.querySelectorAll("#telefon .szene *")].map(e => {
  const r = e.getBoundingClientRect(); const cs = getComputedStyle(e);
  return { k: e.getAttribute("class") || e.tagName, x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), o: (+cs.opacity).toFixed(2) };
});

(async () => {
  const browser = await chromium.launch();
  const fehler = [];

  /* 1 · Bedienung */
  console.log("\n— Bedienung —");
  let p = await browser.newPage({ viewport: { width: 1000, height: 900 } });
  p.on("pageerror", e => fehler.push(e.message));
  await p.goto(URL);
  for (const r of RICHTUNGEN) {
    await p.click(`.wahl [data-r="${r}"]`);
    await p.waitForFunction(() => { const i = document.querySelector("#telefon .pizza"); return i && i.complete; });
    const st = await p.evaluate(rr => {
      const s = document.querySelector("#telefon .szene"); const i = s.querySelector(".pizza");
      return { klasse: s.classList.contains("r-" + rr), bild: i.getAttribute("src"), breit: i.naturalWidth,
        gewaehlt: [...document.querySelectorAll(".wahl [role=radio]")].filter(b => b.getAttribute("aria-checked") === "true").map(b => b.dataset.r),
        notiz: document.querySelector("#notiz h2")?.textContent || "" };
    }, r);
    pruef(st.klasse, `${r}: Szene trägt die Richtung`);
    pruef(st.bild === r + ".webp" && st.breit > 0, `${r}: Bild geladen`, JSON.stringify(st));
    pruef(st.gewaehlt.length === 1 && st.gewaehlt[0] === r, `${r}: genau dieser Knopf gewählt`, st.gewaehlt.join(","));
    pruef(st.notiz.length > 0, `${r}: Beschreibung steht daneben`);
    const ki = await p.evaluate(() => !!document.querySelector("#telefon .teller .kichip"));
    pruef(ki === (r !== "papier"), `${r}: Marke „KI“ ${r !== "papier" ? "steht am fotorealistischen Bild" : "fehlt beim erkennbar illustrierten Papierschnitt"}`, ki);
  }
  const vorher = await p.evaluateHandle(() => document.querySelector("#telefon .szene"));
  await p.click("#nochmal");
  const neu = await p.evaluate(v => document.querySelector("#telefon .szene") !== v && document.querySelector("#telefon .szene").classList.contains("r-papier"), vorher);
  pruef(neu, "„Nochmal abspielen“ baut neue Elemente derselben Richtung");
  const knoepfe = await p.$$eval(".wahl button", bs => bs.map(b => Math.round(b.getBoundingClientRect().height)));
  pruef(knoepfe.every(h => h >= 44), "Umschalter-Knöpfe ≥ 44 px", knoepfe.join(","));

  /* Keyframes: nur transform/opacity */
  const fremd = await p.evaluate(() => {
    const aus = [];
    for (const sh of document.styleSheets) for (const regel of sh.cssRules) {
      if (regel.type !== CSSRule.KEYFRAMES_RULE) continue;
      for (const k of regel.cssRules) for (let i = 0; i < k.style.length; i++) {
        const prop = k.style[i]; if (prop !== "transform" && prop !== "opacity") aus.push(regel.name + ":" + prop);
      }
    }
    return aus;
  });
  pruef(fremd.length === 0, "Keyframes nur transform/opacity", fremd.join(", "));
  await p.close();

  /* 2 · je Richtung: Dauer, Endbild = reduziertes Bild, Rollen */
  for (const r of RICHTUNGEN) {
    console.log(`\n— ${r} —`);
    const bew = await browser.newPage({ viewport: { width: 390, height: 844 } });
    bew.on("pageerror", e => fehler.push(e.message));
    await bew.goto(URL);
    await bew.click(`.wahl [data-r="${r}"]`);
    await bew.waitForFunction(() => document.querySelector("#telefon .pizza").complete);
    const anim = await bew.evaluate(() => document.getAnimations().map(a => {
      const t = a.effect.getComputedTiming();
      return { name: a.animationName, ende: t.endTime, iter: t.iterations };
    }));
    pruef(anim.length >= 5, `${r}: Szene bewegt sich (${anim.length} Animationen)`);
    pruef(anim.every(a => isFinite(a.ende) && a.iter !== Infinity), `${r}: jede Animation endlich`);
    const spaet = anim.filter(a => a.ende > 3500);
    pruef(spaet.length === 0, `${r}: alles vor 3,5 s vorbei`, spaet.map(a => a.name + " " + a.ende).join(", "));

    if (r === "oel") {
      /* Rollen ohne Rutschen: mitten im Lauf Weg und Winkel ablesen */
      const roll = await bew.evaluate(() => {
        const img = document.querySelector("#telefon .pizza");
        const a = img.getAnimations()[0]; a.pause(); a.currentTime = a.effect.getComputedTiming().delay + 300;
        const m = new DOMMatrix(getComputedStyle(img).transform);
        const winkel = Math.atan2(m.b, m.a); const weg = m.e; const radius = img.getBoundingClientRect().width; /* gedreht: Box ändert sich nicht, Bild ist rund */
        a.play();
        return { winkel, weg, r: img.offsetWidth / 2 };
      });
      const soll = roll.winkel * roll.r;
      pruef(Math.abs(soll - roll.weg) < 2, "oel: rollt ohne Rutschen (Weg = Winkel × Radius)", `Weg ${roll.weg.toFixed(1)} px, Winkel×r ${soll.toFixed(1)} px`);
    }

    await bew.evaluate(() => document.getAnimations().forEach(a => a.finish()));
    const ende = await bew.evaluate(LAGE);

    const red = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
    red.on("pageerror", e => fehler.push(e.message));
    await red.goto(URL);
    await red.click(`.wahl [data-r="${r}"]`);
    await red.waitForFunction(() => document.querySelector("#telefon .pizza").complete);
    const redAnim = await red.evaluate(() => document.getAnimations().length);
    pruef(redAnim === 0, `${r}: reduzierte Bewegung ohne Animation`, redAnim);
    const still = await red.evaluate(LAGE);
    const abw = ende.map((e, i) => [e, still[i]]).filter(([a, b]) => !b || a.k !== b.k || Math.abs(a.x - b.x) > 1 || Math.abs(a.y - b.y) > 1 || a.o !== b.o);
    pruef(ende.length === still.length && abw.length === 0, `${r}: Endbild = Bild bei reduzierter Bewegung`, JSON.stringify(abw.slice(0, 3)));

    /* Kontrast am ruhenden Bild */
    const kon = await red.evaluate(() => {
      const rgb = s => (s.match(/[\d.]+/g) || []).map(Number);
      const lum = ([r, g, b]) => { const f = c => { c /= 255; return c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; }; return .2126 * f(r) + .7152 * f(g) + .0722 * f(b); };
      const ver = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
      const s = document.querySelector("#telefon .szene");
      const grund = rgb(getComputedStyle(s.querySelector(".grund")).backgroundColor);
      /* Papierschnitt: Schrift steht auf dem Blatt (::after) */
      const blatt = getComputedStyle(s.querySelector(".grund"), "::after").backgroundColor;
      const flaeche = s.classList.contains("r-papier") ? rgb(blatt) : grund;
      const k = s.querySelector(".knopf"); const kc = getComputedStyle(k);
      return {
        name: ver(rgb(getComputedStyle(s.querySelector(".name")).color), flaeche),
        gruss: ver(rgb(getComputedStyle(s.querySelector(".gruss")).color), flaeche),
        knopf: ver(rgb(kc.color), rgb(kc.backgroundColor)),
        knopfH: k.getBoundingClientRect().height
      };
    });
    pruef(kon.name >= 4.5 && kon.gruss >= 4.5, `${r}: Name/Gruß ≥ 4,5:1`, `${kon.name.toFixed(2)} / ${kon.gruss.toFixed(2)}`);
    pruef(kon.knopf >= 4.5 && kon.knopfH >= 44, `${r}: Knopf ≥ 4,5:1 und ≥ 44 px`, `${kon.knopf.toFixed(2)}, ${kon.knopfH} px`);
    await bew.close(); await red.close();
  }

  /* 3 · schmal */
  console.log("\n— 360 px —");
  p = await browser.newPage({ viewport: { width: 360, height: 780 } });
  await p.goto(URL);
  const ueber = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  pruef(ueber <= 0, "kein seitlicher Überlauf bei 360 px", ueber + " px");
  await p.close();

  pruef(fehler.length === 0, "kein Skriptfehler", fehler.join(" | "));
  await browser.close();
  console.log(`\n${n - f} von ${n} Proben grün.`);
  process.exit(f ? 1 : 0);
})();
