/* ═══════════════════════════════════════════════════════════════════
   PRÜFUNG · Die Landingpage, kopflos durchgespielt

     NODE_PATH=/opt/node22/lib/node_modules node pruefungen/pruef-web.js

   Sie fragt sieben Dinge, die man einer Datei nicht ansieht:

   1 · Wie lange bis zum ERSTEN BILD, wenn der Schriftdienst nicht
       antwortet? Am 30.08. waren es 12 605 ms, weil der Stilbogen
       von fonts.googleapis.com blockierend eingebunden war. Der
       Besucher sah bis dahin nichts — kein Text, kein Gerüst. Das
       ist die Zahl, um die es hier geht.
   2 · Steht der Name des LAUFENDEN SCHRITTS auf jeder Breite im
       Bild? Bis zum 30.08. blendete eine Medienregel ihn unter
       700px aus; der Gast sah sechs namenlose Punkte.
   3 · Lassen sich Hub-Fenster UND Board-Fenster öffnen, bedienen
       und schließen — und rollt die Seite danach wieder? Ein
       Fenster, das die Seite feststellt, ist schlimmer als keines.
   4 · Schiebt etwas seitlich? Und wer?
   5 · Bei prefers-reduced-motion: läuft nichts endlos.
   6 · Ohne Netz: steht die Seite trotzdem vollständig?
   7 · Am Träger-Modell: Liegt der Schatten UNTER dem Gegenstand?
       Passt jede Zeile auf die A5-Fläche? Läuft eine Bewegung über
       ein Layout-Merkmal? Und wie lange dauert die Antwort auf ein
       Antippen? Gemessen am 08.09.: Der Schatten lag OBEN
       (elementFromPoint traf ihn bei 9,8 px Überlappung), die
       Schlagzeile lief von x −9 bis 109 in einer 100 breiten Fläche,
       zwei Balken liefen über `width`, und vom Tipp bis zum offenen
       Hub vergingen 820 ms.

   Gefahren wird OHNE Netz nach außen. Jede Anfrage, die nicht
   file:// ist, wird abgewiesen — genauso, wie es hinter einer Firma,
   mit Werbeblocker oder in einem schlechten Funkloch aussieht. Wenn
   die Seite DAS übersteht, übersteht sie alles.
   ═══════════════════════════════════════════════════════════════════ */
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

/* Die Datei hieß einmal omoteno-landingpage.html. Nach der
   Umbenennung fielen drei Prüfskripte mit ENOENT um und liefen
   monatelang nicht mehr, während in der Prüfliste stand, dass sie
   laufen (CLAUDE.md §8.2). Deshalb sucht auch diese ihre Datei
   neben sich und nennt im Fehlerfall alle Namen. */
const KANDIDATEN = ["omoteno-web.html", "omoteno-landingpage.html", "index.html"];
/* WEB_DATEI= für Gegenbeweise auf einer Kopie (§8.1k). */
const DATEI = process.env.WEB_DATEI || KANDIDATEN.map(n => path.join(__dirname, "..", "seiten", n))
                        .find(fs.existsSync);
if(!DATEI){
  console.error("Keine Landingpage gefunden. Gesucht: " + KANDIDATEN.join(", "));
  process.exit(1);
}
const ADRESSE = "file://" + DATEI;

/* Die Grenze für das erste Bild. 500 ms ist nicht willkürlich: Es
   ist die Schwelle, unterhalb derer ein Seitenaufbau als
   „sofort" wahrgenommen wird. Darüber beginnt das Warten. */
const GRENZE_MS = 500;

const MASSE = [
  { name:"Telefon kurz", width:390,  height:664 },
  { name:"Telefon",      width:390,  height:844 },
  { name:"Tablet",       width:820,  height:1180 },
  { name:"Rechner",      width:1440, height:900 }
];

let fehler = 0;
function pruef(gut, text, zusatz){
  console.log((gut ? "  ok   " : "  FEHL ") + text + (zusatz ? "  → " + zusatz : ""));
  if(!gut) fehler++;
}

/* Der Auffangkanal MUSS zuerst registriert werden. Wird er nach den
   Ausnahmen gesetzt, greift er nie — der Fehler hat in diesem
   Projekt schon einmal eine Stunde gekostet. */
async function ohneNetz(seite){
  await seite.route("**/*", r =>
    r.request().url().startsWith("file://") ? r.continue() : r.abort());
}

(async () => {
  const browser = await chromium.launch();

  /* ══ 1 · Ladezeit ══════════════════════════════════════════════
     Zwei Fälle, weil sie verschiedene Dinge messen: Der Dienst
     ANTWORTET NICHT (hängt) ist der schlimme — ein abgewiesener
     Link scheitert sofort, ein hängender blockiert, solange der
     Browser wartet. Genau das war der 12-Sekunden-Fall. */
  console.log("\n══ Erstes Bild ══");
  for(const [was, art] of [["Schriftdienst hängt", "haengen"],
                           ["Schriftdienst abgewiesen", "abweisen"],
                           ["alles erreichbar", "durch"]]){
    const ctx = await browser.newContext({ viewport:{ width:390, height:844 } });
    const seite = await ctx.newPage();
    await seite.route("**/*", r => {
      const u = r.request().url();
      /* Seit 26.09. kommen die Schriften vom eigenen Server
         (/schriften/seiten.css) statt von Google. Der schlimmste Fall
         bleibt derselbe: der Schriftdienst hängt. Die Regel steht VOR
         dem file://-Durchlass, sonst träfe sie die eigene Datei nie. */
      if(/\/schriften\/|fonts\.(googleapis|gstatic)\.com/.test(u)){
        if(art === "haengen")  return new Promise(() => {});   /* nie antworten */
        if(art === "abweisen") return r.abort();
        return r.abort();          /* auch „durch" hat hier kein Netz */
      }
      if(u.startsWith("file://")) return r.continue();
      return r.abort();
    });
    await seite.goto(ADRESSE, { waitUntil:"domcontentloaded" });
    await seite.waitForTimeout(900);
    const farbe = await seite.evaluate(() => {
      const f = performance.getEntriesByType("paint")
        .find(x => x.name === "first-contentful-paint");
      return Math.round((f || {}).startTime || -1);
    });
    const text = (await seite.textContent("h1")) || "";
    pruef(farbe >= 0 && farbe < GRENZE_MS,
      was.padEnd(26) + "erstes Bild unter " + GRENZE_MS + " ms",
      farbe + " ms");
    pruef(text.trim().length > 10, "  und die Überschrift steht schon da",
      text.trim().replace(/\s+/g," ").slice(0, 46));
    await ctx.close();
  }

  /* Kein blockierender Fremdlink mehr im Kopf — das ist die
     Ursache, nicht nur die Wirkung. */
  const quelle = fs.readFileSync(DATEI, "utf8");
  let kopf = quelle.slice(0, quelle.indexOf("</head>"));

  /* Was in <noscript> steht, blockiert nichts, was der Besucher
     sonst schon sähe — dort läuft ohnehin kein Skript, das etwas
     nachladen könnte. Also erst herausnehmen. */
  kopf = kopf.replace(/<noscript>[\s\S]*?<\/noscript>/gi, "");

  /* Und die Ereignisbehandlung ebenfalls. Die erste Fassung dieser
     Prüfung schlug hier Fehlalarm: Der ENTBLOCKTE Link trägt
     onload="this.onload=null;this.rel='stylesheet'" — der Regex fand
     das rel='stylesheet' IM Handler und meldete genau die Zeile als
     Fehler, die den Fehler behebt. Ein Werkzeug, das Fehlalarm
     schlägt, bringt einem bei, es zu übergehen (CLAUDE.md §8.2). */
  const ohneHandler = kopf.replace(/\son[a-z]+\s*=\s*"[^"]*"/gi, "")
                          .replace(/\son[a-z]+\s*=\s*'[^']*'/gi, "");

  const blockend = (ohneHandler.match(/<link\b[^>]*>/gi) || [])
    .filter(z => /\brel\s*=\s*["']?stylesheet["']?/i.test(z))
    .filter(z => /https?:\/\//i.test(z));

  pruef(blockend.length === 0,
    "kein blockierender Stilbogen aus fremdem Netz im Kopf",
    blockend.length ? blockend[0].replace(/\s+/g," ").slice(0, 70) : "keiner");

  /* ══ 2–5 · je Maß ══════════════════════════════════════════════ */
  for(const m of MASSE){
    const ctx = await browser.newContext({ viewport:{ width:m.width, height:m.height } });
    const seite = await ctx.newPage();
    const konsole = [];
    seite.on("pageerror", e => konsole.push(String(e).slice(0,150)));
    seite.on("console", x => { if(x.type() === "error") konsole.push(x.text().slice(0,150)); });
    await ohneNetz(seite);
    await seite.goto(ADRESSE);
    /* Weicher Bildlauf würde jede Messung um Hunderte Millisekunden
       verfälschen — hier wird gemessen, nicht zugesehen. */
    await seite.addStyleTag({ content:"html{scroll-behavior:auto !important}" });
    await seite.waitForTimeout(400);

    console.log("\n══ " + m.name + " " + m.width + "×" + m.height + " ══");

    /* ── 2 · Der laufende Schritt hat einen Namen ── */
    const halt = await seite.evaluate(() => {
      const e = document.getElementById("abendHalt");
      return e ? { oben:e.offsetTop, hoch:e.offsetHeight } : null;
    });
    if(!halt){
      pruef(false, "die angeheftete Erzählung ist da", "#abendHalt fehlt");
    } else {
      const anzahl = await seite.evaluate(() => document.querySelectorAll(".szene").length);
      const namenlos = [];
      for(let i = 0; i < anzahl; i++){
        const weg = halt.hoch - m.height;
        await seite.evaluate(y => scrollTo(0, y),
          halt.oben + weg * (i / (anzahl - 1)) + 4);
        await seite.waitForTimeout(420);
        const s = await seite.evaluate(() => {
          const k = document.querySelector('.stufe[aria-current="true"]');
          if(!k) return { fehlt:true };
          const sp = k.querySelector("span");
          if(!sp) return { fehlt:true };
          const r = sp.getBoundingClientRect();
          const l = k.parentElement.getBoundingClientRect();
          return {
            name: sp.textContent.trim(),
            /* Sichtbar heißt: nicht display:none, breiter als null,
               INNERHALB der Leiste (die waagerecht rollt) und im
               Bild. Jede dieser vier Bedingungen war schon einmal
               die, an der es scheiterte. */
            sichtbar: getComputedStyle(sp).display !== "none" && r.width > 4 &&
                      r.left >= l.left - 1 && r.right <= l.right + 1 &&
                      r.top >= 0 && r.bottom <= innerHeight
          };
        });
        if(s.fehlt || !s.sichtbar) namenlos.push(i + (s.name ? " (" + s.name + ")" : ""));
      }
      pruef(namenlos.length === 0,
        "der Name des laufenden Schritts steht im Bild",
        namenlos.length ? "namenlos bei Szene " + namenlos.join(", ")
                        : "alle " + anzahl + " Szenen benannt");
    }

    /* ── 3 · Beide Fenster ── */
    await seite.evaluate(() => scrollTo(0, 0));
    await seite.waitForTimeout(200);

    for(const [wie, oeffner, ruhig] of [
      ["Hub",   "[data-hub]",   "#hubfenster"],
      ["Board", "[data-board]", "#boardfenster"]
    ]){
      const vorher = await seite.evaluate(() => scrollY);
      const auf = await seite.evaluate(w => {
        const k = document.querySelector(w);
        if(!k) return false;
        k.click(); return true;
      }, oeffner);
      if(!auf){ pruef(false, wie + "-Fenster hat einen Öffner", oeffner + " fehlt"); continue; }
      await seite.waitForTimeout(600);
      pruef(await seite.isVisible(ruhig), wie + "-Fenster geht auf");
      pruef(await seite.evaluate(() => document.documentElement.classList.contains("starr")),
        "  die Seite dahinter steht still");

      /* Bedienen: irgendein Knopf im Fenster muss etwas tun, ohne
         die Konsole zu füllen. Das Hub-Fenster zeigt seit dem 11.10.
         den ECHTEN Hub im Rahmen — ohne Netz (wie hier) steht dort ein
         Satz statt einer leeren Fläche. Geladen und bedient wird er in
         pruef-web-showcase.js über einen Server. */
      const getan = await seite.evaluate(r => {
        if(r === "#hubfenster"){
          const st = document.getElementById("hubStand");
          return st && !st.hidden && st.textContent.trim().length > 10 ? "getippt" : "Rahmen leer, ohne Satz";
        }
        const k = document.querySelector(r + " button:not([disabled]):not(.hub-zu)");
        if(!k) return "kein Knopf";
        k.click(); return "getippt";
      }, ruhig);
      pruef(getan === "getippt", wie === "Hub" ? "  und sagt ohne Netz, wo der echte Hub steht" : "  und lässt sich bedienen", getan);

      await seite.keyboard.press("Escape");
      await seite.waitForTimeout(500);
      pruef(!(await seite.isVisible(ruhig)), "  Escape macht es zu");
      pruef(!(await seite.evaluate(() => document.documentElement.classList.contains("starr"))),
        "  und gibt die Seite frei");
      const rollt = await seite.evaluate(async v => {
        scrollTo(0, v + 500);
        await new Promise(r => setTimeout(r, 250));
        const da = scrollY > v + 100;
        scrollTo(0, v);
        return da;
      }, vorher);
      pruef(rollt, "  die Seite rollt danach messbar wieder");
    }

    /* ── 4 · Schiebt etwas seitlich? ── */
    await seite.evaluate(() => scrollTo(0, 0));
    const schub = await seite.evaluate(() => {
      const ueber = document.documentElement.scrollWidth -
                    document.documentElement.clientWidth;
      if(ueber <= 1) return { ueber:0 };
      /* Wer schiebt? Benennen, nicht nur melden. */
      let schuld = null, breit = 0;
      document.querySelectorAll("body *").forEach(el => {
        const r = el.getBoundingClientRect();
        if(r.right > document.documentElement.clientWidth + 1 && r.width > breit){
          breit = r.width; schuld = el;
        }
      });
      return { ueber, wer: schuld
        ? schuld.tagName.toLowerCase() + (schuld.id ? "#" + schuld.id : "") +
          (typeof schuld.className === "string" && schuld.className
            ? "." + schuld.className.trim().split(/\s+/).slice(0,2).join(".") : "") +
          " (" + Math.round(breit) + "px)"
        : "unbekannt" };
    });
    pruef(schub.ueber <= 1, "nichts schiebt seitlich",
      schub.ueber ? schub.ueber + "px durch " + schub.wer : "0px");

    /* ── 6 · Ohne Netz steht die Seite ── */
    const stand = await seite.evaluate(() => ({
      zeichen: document.body.innerText.replace(/\s+/g," ").trim().length,
      abschnitte: document.querySelectorAll("section, .abend").length,
      leere: [...document.querySelectorAll("img")].filter(i => !i.complete || !i.naturalWidth).length
    }));
    pruef(stand.zeichen > 3000 && stand.abschnitte >= 5,
      "ohne Netz steht die Seite vollständig",
      stand.zeichen + " Zeichen, " + stand.abschnitte + " Abschnitte");

    const echt = konsole.filter(z => !/net::ERR|Failed to load resource/i.test(z));
    pruef(echt.length === 0, "kein Fehler in der Konsole", echt[0] || "still");
    await ctx.close();
  }

  /* ══ Das Board-Fenster im Ablauf ═══════════════════════════════
     Nicht „geht auf und zu" — das steht oben. Hier geht es um den
     Handgriff aus Szene 3: Bestellung annehmen, Wartezeit zusagen.
     Ein Fenster, das nur aufgeht, zeigt nichts; eines, in dem der
     Ablauf wirklich läuft, ist das Verkaufsargument. */
  console.log("\n══ Das Board bedienen ══");
  const bCtx = await browser.newContext({ viewport:{ width:1440, height:900 } });
  const brett = await bCtx.newPage();
  await ohneNetz(brett);
  await brett.goto(ADRESSE);
  await brett.waitForTimeout(400);
  await brett.evaluate(() => document.querySelector("[data-board]").click());
  await brett.waitForTimeout(500);

  const an = await brett.$('[data-bon] [data-tun="an"]');
  pruef(!!an, "die neue Bestellung trägt ihren Handgriff bei sich");
  if(an){
    await an.click(); await brett.waitForTimeout(250);
    const zeiten = await brett.$$('[data-tun="zeit"]');
    pruef(zeiten.length >= 3, "nach dem Annehmen stehen die Wartezeiten da",
      zeiten.length + " Knöpfe");
    if(zeiten[1]){ await zeiten[1].click(); await brett.waitForTimeout(250); }
    const stand = await brett.textContent(".brett-stand").catch(() => "");
    pruef(/zugesagt/.test(stand || ""), "die Zusage steht am Bon",
      (stand || "").trim().slice(0, 46));
  }

  /* Alle drei Ansichten gefüllt — ein Reiter, der leer aufgeht, ist
     schlimmer als keiner. */
  for(const [a, was] of [["pass",".brett-spalten"], ["zahlen",".brett-zahl"],
                         ["bons",".brett-bon"]]){
    await brett.click('[data-ansicht="' + a + '"]');
    await brett.waitForTimeout(220);
    pruef(await brett.isVisible("#boardKoerper " + was), "„" + a + "“ ist gefüllt",
      (await brett.textContent("#boardWo")).trim());
  }
  /* Die Abbildung aus einer Szene muss die Ansicht DIESER Szene
     öffnen, nicht irgendeine. */
  await brett.keyboard.press("Escape");
  await brett.waitForTimeout(400);
  await brett.evaluate(() => document.querySelector('[data-board="zahlen"]').click());
  await brett.waitForTimeout(500);
  pruef(/Auswertung/.test(await brett.textContent("#boardWo")),
    "die Abbildung aus Szene 6 öffnet die Ansicht aus Szene 6",
    (await brett.textContent("#boardWo")).trim());
  /* Zwei modale Fenster übereinander wären zweimal html.starr und
     ein Schließer, der das falsche zumacht. */
  await brett.click("#boardZumHub");
  await brett.waitForTimeout(600);
  pruef(await brett.isVisible("#hubfenster") && !(await brett.isVisible("#boardfenster")),
    "der Wechsel ins Hub-Fenster schließt das Board, statt zu stapeln");
  await brett.keyboard.press("Escape");
  await brett.waitForTimeout(400);
  pruef(!(await brett.evaluate(() => document.documentElement.classList.contains("starr"))),
    "und danach steht die Seite nicht fest");
  await bCtx.close();

  /* ══ 5 · Reduzierte Bewegung ═══════════════════════════════════
     Wer das einstellt, hat einen Grund — Migräne, Schwindel,
     Reisekrankheit. Eine Endlos-Animation ist dann kein Zierrat
     mehr, sondern der Grund, die Seite zu schließen. */
  console.log("\n══ Reduzierte Bewegung ══");
  const ruheCtx = await browser.newContext({
    viewport:{ width:390, height:844 }, reducedMotion:"reduce" });
  const ruhe = await ruheCtx.newPage();
  await ohneNetz(ruhe);
  await ruhe.goto(ADRESSE);
  await ruhe.waitForTimeout(700);
  const laufend = await ruhe.evaluate(() => [...document.querySelectorAll("*")]
    .filter(el => {
      const s = getComputedStyle(el);
      return s.animationName !== "none" && s.animationIterationCount === "infinite";
    })
    .map(el => el.tagName.toLowerCase() +
      (typeof el.className === "string" && el.className
        ? "." + el.className.trim().split(/\s+/)[0] : "")));
  pruef(laufend.length === 0, "nichts läuft endlos",
    laufend.length ? [...new Set(laufend)].join(", ") : "still");
  /* Und der Inhalt muss trotzdem da sein — „auf"-Elemente werden
     ohne Animation aufgedeckt, nicht versteckt gelassen. */
  const versteckt = await ruhe.evaluate(() => [...document.querySelectorAll(".auf")]
    .filter(el => getComputedStyle(el).opacity === "0").length);
  pruef(versteckt === 0, "und trotzdem ist alles zu sehen",
    versteckt ? versteckt + " unsichtbare Blöcke" : "nichts verborgen");
  await ruheCtx.close();

  /* ══ 7 · Bewegung und Tiefe am Träger ══════════════════════════
     Vier Messungen, und jede misst das GEMALTE, nicht den Quelltext.
     Der Unterschied ist nicht theoretisch: `getComputedStyle().zIndex`
     hätte auch dann „1" gemeldet, wenn der Schatten weiter obenauf
     läge — die Regel ist nicht das Bild (Skill `bewegung` §6). */
  console.log("\n══ Bewegung und Tiefe am Träger ══");

  /* 7a · Der Schatten liegt unter dem Gegenstand.
     Zwei Breiten, weil derselbe Fehler bei 1440×900 einmal unsichtbar
     war und bei 900×1000 offensichtlich (CLAUDE.md §8.1e). Und zwei
     Zustände, weil er beim Heranfahren weiter nach unten reicht. */
  for(const vp of [{ w:390, h:844 }, { w:1280, h:900 }]){
    const tCtx = await browser.newContext({ viewport:{ width:vp.w, height:vp.h } });
    const t = await tCtx.newPage();
    await ohneNetz(t);
    await t.goto(ADRESSE);
    await t.waitForTimeout(1500);
    for(const heran of [false, true]){
      const r = await t.evaluate((heran) => {
        const pl = document.querySelector(".plinth");
        if(!pl) return null;
        pl.classList.toggle("heran", heran);
        const st = document.getElementById("deckel").getBoundingClientRect();
        const sc = document.querySelector(".tischschatten").getBoundingClientRect();
        const ueber = st.bottom - sc.top;
        if(ueber <= 0) return { ueber:0 };
        const el = document.elementFromPoint((st.left + st.right) / 2,
                     (Math.max(st.top, sc.top) + Math.min(st.bottom, sc.bottom)) / 2);
        return { ueber:+ueber.toFixed(1),
                 imDeckel: !!(el && el.closest("#deckel")),
                 treffer: el ? (el.id || (el.className.baseVal || el.className || "")
                                          .toString().trim().split(/\s+/)[0] || el.tagName)
                             : "nichts" };
      }, heran);
      /* „Keine Überlappung" wäre kein Beweis, sondern eine Probe, die
         den Fehler nicht treffen KANN (CLAUDE.md §8.1g). Deshalb ist
         sie hier ein Fehler und keine stille Ausnahme. */
      pruef(!!r && r.ueber > 0, vp.w + "px" + (heran ? " heran" : "      ") +
        " · Schatten und Gegenstand überlappen überhaupt",
        r ? r.ueber + " px" : "kein Modell");
      if(r && r.ueber > 0){
        pruef(r.imDeckel, vp.w + "px" + (heran ? " heran" : "      ") +
          " · in der Überlappung liegt der GEGENSTAND obenauf", r.treffer);
      }
    }

    /* 7b · Jede Zeile passt auf die A5-Fläche.
       Alle <text>, nicht nur die eine, die einmal herausragte —
       sonst prüft die Prüfung meinen Fund statt die Fläche. */
    const zeilen = await t.evaluate(() => {
      const svg = document.querySelector(".f-hoch");
      if(!svg) return null;
      const war = svg.hasAttribute("hidden");
      svg.removeAttribute("hidden");
      const vb = svg.getAttribute("viewBox").split(/\s+/).map(Number);
      const r = [...svg.querySelectorAll("text")].map(e => {
        const b = e.getBBox();
        return { text:e.textContent.trim(), x1:+b.x.toFixed(1),
                 x2:+(b.x + b.width).toFixed(1), drin: b.x >= vb[0] && b.x + b.width <= vb[0] + vb[2] };
      });
      if(war) svg.setAttribute("hidden", "");
      return { breite:vb[2], zeilen:r };
    });
    pruef(!!zeilen && zeilen.zeilen.length >= 3, vp.w + "px · die A5-Fläche trägt ihre Zeilen",
      zeilen ? zeilen.zeilen.length + " Zeilen" : "keine Fläche");
    if(zeilen) for(const z of zeilen.zeilen){
      pruef(z.drin, vp.w + "px · „" + z.text.slice(0, 26) + "“ passt in die Fläche",
        "x " + z.x1 + " … " + z.x2 + " von 0 … " + zeilen.breite);
    }
    await tCtx.close();
  }

  /* 7c · Keine Bewegung über ein Layout-Merkmal.
     Kommentare vorher weg: Ein Beispiel im Fließtext darf keinen
     Fehlalarm schlagen — ein Werkzeug, das das tut, bringt einem bei,
     es zu übergehen (CLAUDE.md §8.2). */
  const quelltext = fs.readFileSync(DATEI, "utf8");
  const stile = (quelltext.match(/<style[^>]*>[\s\S]*?<\/style>/g) || [])
    .join("\n").replace(/\/\*[\s\S]*?\*\//g, "");
  const LAYOUT = ["width", "height", "top", "left", "right", "bottom", "margin", "padding"];
  const schuldig = [];
  for(const m of stile.matchAll(/transition(?:-property)?\s*:\s*([^;}]+)/g)){
    for(const teil of m[1].split(",")){
      const merkmal = teil.trim().split(/\s+/)[0];
      if(LAYOUT.includes(merkmal)) schuldig.push(merkmal + " in „" + teil.trim() + "“");
    }
  }
  pruef(schuldig.length === 0, "kein Übergang läuft über ein Layout-Merkmal",
    schuldig.length ? [...new Set(schuldig)].join(", ") : LAYOUT.length + " Merkmale geprüft");

  /* 7d · Die Antwort auf das Antippen.
     Gemessen wird das, was der Gast erlebt: vom Klick bis zum offenen
     Hub. Nicht die Zahl im Quelltext — zwischen dem Ende der Bewegung
     und dem offenen Fenster liegen noch Bildtakt und showModal.
     Grenze 500 ms: Der Skill `bewegung` §3 gibt einem ganzen Schirm
     320–500 ms. Einzüge (`animation … both`) und Pulse (`infinite`)
     sind hier ausdrücklich NICHT gemeint — die dürfen länger laufen,
     sie sind Vorführung und keine Bedienung. */
  const aCtx = await browser.newContext({ viewport:{ width:390, height:844 } });
  const a = await aCtx.newPage();
  await ohneNetz(a);
  await a.goto(ADRESSE);
  await a.waitForTimeout(1500);
  const antwort = await a.evaluate(async () => {
    const f = document.getElementById("hubfenster");
    const t0 = performance.now();
    document.getElementById("deckel").click();
    await new Promise(res => {
      const i = setInterval(() => { if(f.open){ clearInterval(i); res(); } }, 4);
      setTimeout(() => { clearInterval(i); res(); }, 5000);
    });
    return { offen:f.open, ms:Math.round(performance.now() - t0) };
  });
  pruef(antwort.offen, "das Antippen öffnet den Hub");
  pruef(antwort.offen && antwort.ms <= 500,
    "und zwar innerhalb von 500 ms", antwort.ms + " ms");

  /* Der Schatten darf nicht vor dem Gegenstand ankommen: Er läuft
     mit, sonst löst er sich optisch vom Ding. */
  const paar = await a.evaluate(() => {
    const pl = document.querySelector(".plinth");
    pl.classList.add("heran");
    const d = getComputedStyle(document.querySelector(".tischschatten")).transitionDuration;
    return d.split(",").map(v => parseFloat(v) * (/ms/.test(v) ? 1 : 1000));
  });
  pruef(paar.every(v => v > 0 && v <= 500), "der Schatten läuft mit dem Gegenstand",
    paar.join(" / ") + " ms");

  /* Und die beiden Balken laufen wirklich über transform: Nach einem
     Bildlauf muss sich die Matrix ändern und die Breite NICHT. */
  await a.evaluate(() => { document.documentElement.style.scrollBehavior = "auto"; });
  const balken = await a.evaluate(async () => {
    const b = document.getElementById("fortschritt");
    const vorher = { tf:getComputedStyle(b).transform, w:getComputedStyle(b).width };
    scrollTo(0, document.documentElement.scrollHeight / 2);
    await new Promise(r => setTimeout(r, 400));
    return { vorher, tf:getComputedStyle(b).transform, w:getComputedStyle(b).width };
  });
  pruef(balken.tf !== balken.vorher.tf && balken.w === balken.vorher.w,
    "der Fortschrittsbalken wächst über transform, nicht über width",
    balken.vorher.tf + " → " + balken.tf + ", Breite " + balken.w);
  await aCtx.close();

  /* ═══ DER DURCHGANG · zwei Baeume treten zur Seite ═══════════
     Vor dem Abschnitt, der erklaert, was Omotenashi heisst, geht der
     Leser durch zwei Baumumrisse hindurch. Drei Fragen, und die
     erste ist mit Abstand die wichtigste.                          */
  console.log("\n── Der Durchgang vor „Woher der Name kommt“ ──");
  const dCtx = await browser.newContext({ viewport:{width:1280,height:900} });
  const d = await dCtx.newPage();
  const dKons = [];
  d.on("pageerror", e => dKons.push(String(e).slice(0,130)));
  await ohneNetz(d);
  await d.goto(ADRESSE);
  await d.waitForTimeout(700);
  /* html{scroll-behavior:smooth} verfaelscht JEDE Messung am Scroll:
     scrollTo() laeuft dann als Animation, und wer danach misst,
     trifft die Mitte der Bewegung. Meine ersten vier Proben waren
     genau daran rot — sie meldeten "--auf 0" an einer Stelle, an der
     die Seite noch gar nicht angekommen war. */
  await d.addStyleTag({content:"html,body{scroll-behavior:auto!important}"});

  const dY = await d.evaluate(() => window.scrollY +
    document.getElementById("durchgangfeld").getBoundingClientRect().top);
  const dStand = () => d.evaluate(() => {
    const f = document.getElementById("durchgangfeld");
    const l = document.getElementById("baumLinks");
    const t = f && f.querySelector(".innen");
    const h = f && f.querySelector("h2");
    const g = el => getComputedStyle(el);
    return {
      auf:  g(f).getPropertyValue("--auf").trim(),
      x:    l ? new DOMMatrixReadOnly(g(l).transform).m41 : null,
      deck: l ? parseFloat(g(l).opacity) : null,
      textDeck: t ? parseFloat(g(t).opacity) : null,
      textHoch: t ? Math.round(t.getBoundingClientRect().height) : 0,
      obenauf: (() => { if(!h) return "keine h2";
        const r = h.getBoundingClientRect();
        const e = document.elementFromPoint(r.left + 8, r.top + r.height/2);
        return e ? (e === h || h.contains(e) ? "die Überschrift"
                   : (e.id || e.className || e.tagName)) : "ausserhalb"; })()
    };
  });
  const dZu = async off => { await d.evaluate(v => window.scrollTo(0, v), dY + off);
                             await d.waitForTimeout(280); };

  /* 1 · DER TEXT HAENGT AN NICHTS. Das ist der Punkt, an dem so
     etwas kaputtgeht: ein Abschnitt, der auf einen Beobachter
     wartet, der bei abgeschaltetem Skript nie kommt. Der Abschnitt
     erklaert das Wort im Firmennamen — er darf nie verdeckt sein. */
  await dZu(-300);
  const dVor = await dStand();
  pruef(dVor.textDeck === 1, "der Text steht VOR dem Durchgang schon voll da",
    "opacity " + dVor.textDeck);
  pruef(dVor.textHoch > 200, "und hat seine volle Höhe", dVor.textHoch + " px");
  pruef(dVor.obenauf === "die Überschrift",
    "kein Baum liegt über der Überschrift", dVor.obenauf);

  /* 2 · Und sie gehen wirklich auf — gemessen am transform, nicht an
     der Zahl. Die Zahl kann sich aendern, waehrend das Bild steht:
     Genau das war hier der Fall, weil --auf am Baum deklariert war
     und den geerbten Wert beschattete (§3.2 in Variablenform). */
  await dZu(-640);
  const dA = await dStand();
  await dZu(-40);
  const dB = await dStand();
  pruef(parseFloat(dA.auf) < 0.25, "davor stehen sie zu", "--auf " + dA.auf);
  pruef(parseFloat(dB.auf) > 0.85, "danach sind sie offen", "--auf " + dB.auf);
  pruef(Math.abs(dB.x) > Math.abs(dA.x) + 10,
    "und das Bild geht mit — nicht nur die Zahl",
    Math.round(dA.x) + " px → " + Math.round(dB.x) + " px");
  pruef(dB.deck < dA.deck, "beim Öffnen treten sie zurück",
    dA.deck.toFixed(2) + " → " + dB.deck.toFixed(2));

  /* 3 · Zurueckgescrollt gehen sie wieder zu. Sonst waere es eine
     Animation mit fester Dauer statt einer am Scrollen — und der
     Leser bestimmt hier das Tempo. */
  await dZu(-640);
  pruef(parseFloat((await dStand()).auf) < 0.25,
    "zurückgescrollt gehen sie wieder zu");
  pruef(dKons.length === 0, "keine Ausnahme dabei", dKons[0] || "still");
  await dCtx.close();

  /* 3b · Auf dem Telefon: die Baeume laufen nicht seitlich raus.
     Die zwei Baeume nehmen zusammen einen guten Teil der Breite ein
     (§3 im CSS begrenzt sie dort auf 38vw statt 46vw) — das wird
     hier gemessen, nicht angenommen. */
  const pCtx = await browser.newContext({ viewport:{width:390,height:844} });
  const ph = await pCtx.newPage();
  await ohneNetz(ph);
  await ph.goto(ADRESSE);
  await ph.waitForTimeout(600);
  await ph.addStyleTag({content:"html,body{scroll-behavior:auto!important}"});
  const pY = await ph.evaluate(() => window.scrollY +
    document.getElementById("durchgangfeld").getBoundingClientRect().top);
  await ph.evaluate(v => window.scrollTo(0, v), pY - 40);
  await ph.waitForTimeout(300);
  const pMass = await ph.evaluate(() => ({
    quer: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    textBreit: Math.round(document.querySelector("#durchgangfeld .innen")
                 .getBoundingClientRect().width),
    fenster: window.innerWidth
  }));
  pruef(pMass.quer <= 1, "390px · nichts läuft seitlich über",
    pMass.quer > 1 ? pMass.quer + " px" : "kein Überlauf");
  pruef(pMass.textBreit > pMass.fenster * 0.6,
    "390px · der Text behält seine Breite",
    pMass.textBreit + " von " + pMass.fenster + " px");
  await pCtx.close();

  /* 4 · Ohne Bewegung: offen, fertig, nichts wartet (§7). */
  const rCtx = await browser.newContext({ viewport:{width:1280,height:900},
                                          reducedMotion:"reduce" });
  const r = await rCtx.newPage();
  await ohneNetz(r);
  await r.goto(ADRESSE);
  await r.waitForTimeout(600);
  const rStand = await r.evaluate(() => {
    const f = document.getElementById("durchgangfeld");
    return { auf: getComputedStyle(f).getPropertyValue("--auf").trim(),
             textDeck: parseFloat(getComputedStyle(f.querySelector(".innen")).opacity) };
  });
  pruef(rStand.auf === "1",
    "ohne Bewegung stehen die Bäume sofort offen", "--auf " + rStand.auf);
  pruef(rStand.textDeck === 1, "und der Text ist voll da");
  await rCtx.close();

  /* ══ 9 · Neu im Haus (11.11.) ══════════════════════════════════
     Sechs Karten mit eigener Zeichnung auf dem Sockel. Gemessen am
     gemalten Stand nach dem Aufdecken: Inhalt, Kontrast jeder Schrift
     auf ihrer Karte, kein Überlauf, keine leere Fläche einspaltig,
     Bewegung nur transform/opacity und endlich, reduziert still. */
  console.log("\n══ Neu im Haus ══");
  const lum = c => { const m = c.match(/[\d.]+/g).map(Number);
    const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); };
    return .2126 * f(m[0]) + .7152 * f(m[1]) + .0722 * f(m[2]); };
  const verh = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  for(const m of [{w:360,h:780},{w:390,h:844},{w:820,h:1180},{w:1440,h:900}]){
    const nCtx = await browser.newContext({ viewport:{ width:m.w, height:m.h } });
    const n = await nCtx.newPage();
    await ohneNetz(n);
    await n.goto(ADRESSE);
    await n.waitForTimeout(400);
    const da = await n.evaluate(() => !!document.getElementById("neuheiten"));
    pruef(da, m.w + "px · Abschnitt „Neu im Haus“ steht da");
    if(!da){ await nCtx.close(); continue; }
    await n.evaluate(() => document.getElementById("neuheiten").scrollIntoView());
    for(let i = 0; i < 14; i++){ await n.mouse.wheel(0, 260); await n.waitForTimeout(90); }
    /* Voraussetzung: die letzte Karte war einmal im Bild (einspaltig liegt sie
       sonst noch unter dem Rand und ist zu Recht zu). */
    await n.evaluate(() => [...document.querySelectorAll("#neuheiten .nh-karte")].pop().scrollIntoView({ block:"center" }));
    await n.waitForTimeout(1300);
    const st = await n.evaluate(() => {
      const sek = document.getElementById("neuheiten");
      const karten = [...sek.querySelectorAll(".nh-karte")];
      const vw = document.documentElement.clientWidth;
      const schrift = [];
      for(const k of karten){
        const grund = getComputedStyle(k).backgroundColor;
        for(const t of k.querySelectorAll(".nh-was,h3,p"))
          schrift.push({ farbe:getComputedStyle(t).color, grund, was:t.tagName + " " + t.textContent.slice(0, 24) });
      }
      for(const t of sek.querySelectorAll(":scope .innen > .marke, :scope .innen > h2, :scope .innen > .lead, .nh-fuss"))
        schrift.push({ farbe:getComputedStyle(t).color, grund:getComputedStyle(sek).backgroundColor, was:t.className || t.tagName });
      const leer = karten.map(k => {
        const kr = k.getBoundingClientRect(), pr = k.querySelector("p").getBoundingClientRect();
        return Math.round(kr.bottom - pr.bottom - parseFloat(getComputedStyle(k).paddingBottom));
      });
      const spalten = new Set(karten.map(k => Math.round(k.getBoundingClientRect().left))).size;
      return {
        zahl: karten.length,
        voll: karten.every(k => k.querySelector("svg.nh-bild") && k.querySelector("h3").textContent.trim() && k.querySelector("p").textContent.trim()),
        aufgedeckt: karten.every(k => k.classList.contains("da") && +getComputedStyle(k).opacity === 1),
        ueber: document.documentElement.scrollWidth - vw,
        rausragt: karten.filter(k => { const r = k.getBoundingClientRect(); return r.left < -0.5 || r.right > vw + 0.5; }).length,
        schrift, leer, spalten,
        navZiel: !!document.querySelector('header nav a[href="#neuheiten"]')
      };
    });
    pruef(st.zahl === 6 && st.voll, m.w + "px · sechs Karten mit Zeichnung, Titel und Satz", st.zahl + " Karten");
    pruef(st.aufgedeckt, m.w + "px · alle Karten aufgedeckt (Deckkraft 1)");
    pruef(st.ueber <= 0 && st.rausragt === 0, m.w + "px · kein seitlicher Überlauf", st.ueber + " px, " + st.rausragt + " Karten ragen hinaus");
    const schwach = st.schrift.map(x => ({ ...x, r:verh(x.farbe, x.grund) })).filter(x => x.r < 4.5);
    pruef(st.schrift.length >= 20 && !schwach.length, m.w + "px · jede Schrift ≥ 4,5:1 auf ihrem Grund",
      st.schrift.length + " gemessen" + (schwach.length ? ", schwach: " + schwach.map(x => x.was + " " + x.r.toFixed(2)).join("; ") : ""));
    if(st.spalten === 1)
      pruef(Math.max(...st.leer) <= 8, m.w + "px · einspaltig keine leere Fläche unter dem Text", "größte " + Math.max(...st.leer) + " px");
    else pruef(st.spalten >= 2, m.w + "px · Karten nebeneinander (" + st.spalten + " Spalten)");
    if(m.w === 1440) pruef(st.navZiel, "Kopfleiste führt zu „Neu“");
    if(m.w === 390){
      const bew = await n.evaluate(() => {
        const out = [];
        for(const a of document.getElementById("neuheiten").getAnimations({ subtree:true })){
          if(!(a.effect && a.effect.getKeyframes)) continue;
          const props = new Set();
          a.effect.getKeyframes().forEach(k => Object.keys(k).forEach(p => props.add(p)));
          ["offset","computedOffset","easing","composite"].forEach(p => props.delete(p));
          const t = a.effect.getTiming();
          out.push({ name:a.animationName || a.transitionProperty || "?", props:[...props], endlich:Number.isFinite(t.iterations) });
        }
        return out;
      });
      const css = bew.filter(b => b.name && b.name.startsWith("nh"));
      pruef(css.length >= 6, "Zeichnungen haben ein Lebenszeichen", css.length + " Animationen");
      const falsch = css.filter(b => b.props.some(p => p !== "transform" && p !== "opacity") || !b.endlich);
      pruef(!falsch.length, "Lebenszeichen nur transform/opacity und endlich",
        falsch.map(b => b.name + ":" + b.props.join("/") + (b.endlich ? "" : " endlos")).join(", "));
    }
    await nCtx.close();
  }
  /* Anlass 11.11.: Das eigene clip-path jedes .auf machte die Schnittfläche
     für den IntersectionObserver leer — die Gegenüberstellung unter „Das
     Problem“ blieb in Chromium für immer unsichtbar. Jetzt: nach dem Rollen
     bis dorthin ist jede Zeile da. */
  const gCtx = await browser.newContext({ viewport:{ width:390, height:844 } });
  const gs = await gCtx.newPage();
  await ohneNetz(gs);
  await gs.goto(ADRESSE);
  await gs.waitForTimeout(400);
  const gZiel = await gs.evaluate(() => { const g = document.getElementById("gegen"); if(!g) return 0;
    return g.getBoundingClientRect().top + scrollY; });
  for(let y = 0; y < gZiel + 900; y += 300){ await gs.mouse.wheel(0, 300); await gs.waitForTimeout(80); }
  await gs.waitForTimeout(1300);
  const gSt = await gs.evaluate(() => [...document.querySelectorAll("#gegen .auf")].map(z =>
    ({ da:z.classList.contains("da"), op:+getComputedStyle(z).opacity, unten:z.getBoundingClientRect().top > innerHeight })));
  const gZu = gSt.filter(z => !z.unten && (!z.da || z.op < 1));
  pruef(gSt.length >= 3 && gZu.length === 0, "„Das Problem“: jede Zeile im oder über dem Bild ist aufgedeckt",
    gSt.length + " Zeilen, " + gZu.length + " unsichtbar");
  await gCtx.close();

  /* Ohne Bewegung: alles sofort da, nichts läuft. */
  const nrCtx = await browser.newContext({ viewport:{width:390,height:844}, reducedMotion:"reduce" });
  const nr = await nrCtx.newPage();
  await ohneNetz(nr);
  await nr.goto(ADRESSE);
  await nr.waitForTimeout(500);
  const nrSt = await nr.evaluate(() => {
    const sek = document.getElementById("neuheiten");
    if(!sek) return null;
    sek.scrollIntoView();
    const karten = [...sek.querySelectorAll(".nh-karte")];
    return { voll: karten.length > 0 && karten.every(k => +getComputedStyle(k).opacity === 1),
             laufend: sek.getAnimations({ subtree:true }).filter(a => a.playState === "running").length };
  });
  await nr.waitForTimeout(400);
  const nrLauf = await nr.evaluate(() => document.getElementById("neuheiten") ?
    document.getElementById("neuheiten").getAnimations({ subtree:true }).filter(a => a.playState === "running").length : -1);
  pruef(nrSt && nrSt.voll, "ohne Bewegung: Karten sofort ganz da");
  pruef(nrLauf === 0, "ohne Bewegung: nichts läuft", nrLauf + " laufend");
  await nrCtx.close();


  /* ══ 10 · Fünf Erwartungen (14.11.) ═══════════════════════════════
     Anlass: Wunsch „die Landingpage kann besser sein“ — mit der Regel „nur eigener Code, eigene Texte“ (CLAUDE.md §0.1).
     Jede große Zahl stammt aus DIESEM Projekt; die Fundstelle steht unten namentlich (zweite Quelle, §8.1g D). Eine Zahl
     ohne Eintrag hier ist rot — so kommt keine fremde Statistik unbemerkt auf die Seite. */
  console.log("\n══ Fünf Erwartungen ══");
  const OBEN = path.join(__dirname, "..");
  const lies = d => { try{ return fs.readFileSync(path.join(OBEN, d), "utf8"); }catch(e){ return ""; } };
  const EW_BELEGE = {
    "ew-sprache":     { zahl:"11",    wo:"vorlagen/hub.vorlage.html · SPRACHEN ohne Deutsch",
                        gilt: () => { const m = lies("vorlagen/hub.vorlage.html").match(/const SPRACHEN = \[([\s\S]*?)\];/); return !!m && (m[1].match(/code:"/g) || []).length - 1 === 11; } },
    "ew-ohneapp":     { zahl:"0",     wo:"erzeuger/erzeuge-hub.js · der Hub ist eine Webseite (index.html)",
                        gilt: () => /index\.html/.test(lies("erzeuger/erzeuge-hub.js")) },
    "ew-entscheiden": { zahl:"1",     wo:"CLAUDE.md · pruef-foodroulette-rad: „EIN Tipp in der Speisekarte → … das Rad dreht“",
                        gilt: () => lies("CLAUDE.md").includes("EIN Tipp in der Speisekarte → Seite wechselt UND das Rad dreht") },
    "ew-licht":       { zahl:"5",     wo:"vorlagen/hub.vorlage.html · LICHT_STUFEN",
                        gilt: () => { const m = lies("vorlagen/hub.vorlage.html").match(/const LICHT_STUFEN = \[([^\]]*)\]/); return !!m && m[1].split(",").length === 5; } },
    "ew-tempo":       { zahl:"0,5 s", wo:"CLAUDE.md · pruef-ladestart: „erste Datenbank-Abfrage … jetzt ~0,5 s“",
                        gilt: () => /erste Datenbank-Abfrage vorher bei ~3,5 s, jetzt ~0,5 s/.test(lies("CLAUDE.md")) }
  };
  for(const [id, b] of Object.entries(EW_BELEGE)) pruef(b.gilt(), "Beleg für „" + b.zahl + "“ (" + id + ") steht im Verzeichnis", b.wo);
  for(const m of [{w:360,h:780},{w:390,h:844},{w:820,h:1180},{w:1440,h:900}]){
    const eCtx = await browser.newContext({ viewport:{ width:m.w, height:m.h } });
    const e = await eCtx.newPage();
    const efehler = []; e.on("pageerror", x => efehler.push(String(x).slice(0, 120)));
    await ohneNetz(e);
    await e.goto(ADRESSE);
    await e.waitForTimeout(400);
    const da = await e.evaluate(() => !!document.getElementById("erwartungen"));
    pruef(da, m.w + "px · Abschnitt „Fünf Erwartungen“ steht da");
    if(!da){ await eCtx.close(); continue; }
    /* jede Karte einmal ins Bild — sie werden beim Rollen aufgedeckt */
    for(let i = 0; i < 5; i++){ await e.evaluate(k => { const c = document.querySelectorAll("#erwartungen .ew-karte")[k]; if(c) c.scrollIntoView({ block:"center" }); }, i); await e.waitForTimeout(260); }
    await e.waitForTimeout(1100);
    const st = await e.evaluate(belege => {
      const sek = document.getElementById("erwartungen"), vw = document.documentElement.clientWidth;
      const karten = [...sek.querySelectorAll(".ew-karte")], spruenge = [...sek.querySelectorAll("[data-ew-sprung]")];
      const grundVon = el => { for(let x = el; x; x = x.parentElement){ const c = getComputedStyle(x).backgroundColor; if(!/rgba\(0, 0, 0, 0\)|transparent/.test(c) && !/,\s*0\)$/.test(c)) return c; } return "rgb(255,255,255)"; };
      const schrift = [];
      for(const t of sek.querySelectorAll(".marke,h2,.lead,.ew-karte .ew-nr,.ew-karte h3,.ew-wert,.ew-einheit,.ew-satz,.ew-dich,.ew-zeig,.ew-sprung,.ew-weiter"))
        schrift.push({ farbe:getComputedStyle(t).color, grund:grundVon(t), was:(t.className || t.tagName) + " " + t.textContent.trim().slice(0, 20) });
      const knoepfe = [...sek.querySelectorAll("button,a")].map(k => { const r = k.getBoundingClientRect(); return { b:Math.round(r.width), h:Math.round(r.height), t:k.textContent.trim().slice(0, 16) }; });
      return {
        zahl: karten.length,
        voll: karten.map(k => ({ id:k.id, bild:!!k.querySelector("svg.ew-bild .ew-zug"), titel:!!(k.querySelector("h3") || {}).textContent, wert:(k.querySelector(".ew-wert") || {}).textContent || "",
          satz:!!(k.querySelector(".ew-satz") || {}).textContent, dich:!!(k.querySelector(".ew-dich") || {}).textContent,
          zeig:(k.querySelector("[data-ew-zeig]") || {}).dataset ? k.querySelector("[data-ew-zeig]").dataset.ewZeig : "",
          ziel: !!(k.querySelector("[data-ew-zeig]") && document.querySelector('#funktionen .fn-dia[data-schritt="' + k.querySelector("[data-ew-zeig]").dataset.ewZeig + '"] [data-zeig]')) })),
        spruenge: spruenge.map(b => b.dataset.ewSprung),
        aufgedeckt: karten.every(k => k.classList.contains("da") && +getComputedStyle(k).opacity === 1),
        ueber: document.documentElement.scrollWidth - vw,
        rausragt: karten.filter(k => { const r = k.getBoundingClientRect(); return r.left < -0.5 || r.right > vw + 0.5; }).length,
        schrift, knoepfe
      };
    });
    pruef(st.zahl === 5, m.w + "px · fünf Kapitel", st.zahl);
    const unvoll = st.voll.filter(k => !(k.bild && k.titel && k.wert && k.satz && k.dich && k.zeig && k.ziel));
    pruef(!unvoll.length, m.w + "px · jedes Kapitel mit Zeichnung, Titel, Zahl, Erwartung, „Für dich“ und Knopf zu einer echten Stelle im Telefon", JSON.stringify(unvoll).slice(0, 160));
    const ohneBeleg = st.voll.filter(k => !EW_BELEGE[k.id] || EW_BELEGE[k.id].zahl !== k.wert.trim());
    pruef(!ohneBeleg.length, m.w + "px · jede Zahl hat ihren Beleg (namentlich in dieser Prüfung)", ohneBeleg.map(k => k.id + "=" + k.wert).join(", "));
    pruef(JSON.stringify(st.spruenge) === JSON.stringify(st.voll.map(k => k.id)), m.w + "px · die Kapitel-Leiste nennt jedes Kapitel genau einmal, in Reihenfolge", st.spruenge.join(","));
    pruef(st.aufgedeckt, m.w + "px · alle Karten nach dem Rollen aufgedeckt (§4.7)");
    pruef(st.ueber <= 0 && !st.rausragt, m.w + "px · nichts läuft seitlich über", st.ueber + " / " + st.rausragt);
    const schwach = st.schrift.map(x => ({ ...x, v:verh(x.farbe, x.grund) })).filter(x => x.v < 4.5);
    pruef(!schwach.length, m.w + "px · jede Schrift ≥ 4,5:1 auf ihrem Grund (" + st.schrift.length + ")", schwach.slice(0, 3).map(x => x.was + " " + x.v.toFixed(2)).join(" | "));
    const klein = st.knoepfe.filter(k => k.h < 44 || k.b < 44);
    pruef(!klein.length, m.w + "px · jeder Knopf und Link ≥ 44 × 44 px", klein.map(k => k.t + " " + k.b + "×" + k.h).join(", "));
    /* Sprung über die Leiste: Kapitel 3 */
    /* Die Seite rollt per CSS weich (scroll-behavior) — die Probe stellt jede eigene Rollbewegung „instant“, sonst
       misst sie mitten im Gleiten (erster Lauf: drei Breiten rot, die Seite war richtig). */
    await e.evaluate(() => { const s = document.getElementById("erwartungen"); scrollTo({ top: scrollY + s.getBoundingClientRect().top, behavior:"instant" }); });
    await e.waitForTimeout(900);
    await e.evaluate(() => { const b = document.querySelector('[data-ew-sprung="ew-entscheiden"]'), l = b.closest(".ew-leiste");
      if(l.scrollWidth > l.clientWidth) l.scrollTo({ left: b.offsetLeft - l.offsetLeft - 12, behavior:"instant" });
      const r = b.getBoundingClientRect(); if(r.top < 60 || r.bottom > innerHeight) scrollTo({ top: scrollY + r.top - innerHeight / 2, behavior:"instant" }); });
    await e.waitForTimeout(500);
    const p0 = await e.evaluate(() => { const b = document.querySelector('[data-ew-sprung="ew-entscheiden"]'), r = b.getBoundingClientRect(); return { x:r.left + r.width / 2, y:r.top + r.height / 2 }; });
    await e.mouse.click(p0.x, p0.y);
    await e.waitForTimeout(1300);
    const nachSprung = await e.evaluate(() => { const k = document.getElementById("ew-entscheiden").getBoundingClientRect();
      return { oben:Math.round(k.top), an:(document.querySelector("[data-ew-sprung][aria-current]") || {}).dataset ? document.querySelector("[data-ew-sprung][aria-current]").dataset.ewSprung : "" }; });
    pruef(nachSprung.oben >= 0 && nachSprung.oben < m.h * .25 && nachSprung.an === "ew-entscheiden", m.w + "px · Tipp auf „Nicht lange suchen“ rollt zum Kapitel und markiert es", JSON.stringify(nachSprung));
    /* Markierung folgt dem Rollen: Kapitel 5 an die Linie */
    await e.evaluate(() => { const k = document.getElementById("ew-tempo"); scrollTo({ top: scrollY + k.getBoundingClientRect().top - Math.max(100, innerHeight * .15), behavior:"instant" }); });
    await e.waitForTimeout(500);
    const folgt = await e.evaluate(() => (document.querySelector("[data-ew-sprung][aria-current]") || {}).dataset ? document.querySelector("[data-ew-sprung][aria-current]").dataset.ewSprung : "");
    pruef(folgt === "ew-tempo", m.w + "px · beim Rollen folgt die Markierung (Kapitel 5)", folgt);
    /* „Im Telefon ansehen“ geht über „Zeig’s mir“ derselben Stelle */
    await e.evaluate(() => document.querySelector('#ew-licht [data-ew-zeig]').scrollIntoView({ block:"center", behavior:"instant" }));
    await e.waitForTimeout(300);
    await e.click('#ew-licht [data-ew-zeig]');
    await e.waitForTimeout(1200);
    const fn = await e.evaluate(() => { const d = document.querySelector('#funktionen .fn-dia.fn-an'); return d ? d.dataset.schritt : ""; });
    pruef(fn === "licht", m.w + "px · „Im Telefon ansehen“ (Helligkeit) stellt unter Funktionen genau diese Stelle ein", fn);
    pruef(!efehler.length, m.w + "px · keine Skriptfehler", efehler.join(" | "));
    await eCtx.close();
  }
  {
    const rCtx = await browser.newContext({ viewport:{width:390,height:844}, reducedMotion:"reduce" });
    const r = await rCtx.newPage();
    await ohneNetz(r);
    await r.goto(ADRESSE);
    await r.waitForTimeout(500);
    const voll = await r.evaluate(() => { const k = [...document.querySelectorAll("#erwartungen .ew-karte")]; return k.length === 5 && k.every(x => +getComputedStyle(x).opacity === 1); });
    pruef(voll, "Fünf Erwartungen · ohne Bewegung: jede Karte sofort ganz da");
    await rCtx.close();
  }
  await browser.close();
  console.log("\n" + (fehler ? fehler + " Fehler" : "Alles sauber."));
  process.exit(fehler ? 1 : 0);
})();
