/* ═══════════════════════════════════════════════════════════════════
   PRÜFUNG · Gast-Hub gestalten · Projekte, Stil der Speisekarte, Extras — Block C5a (08.11.)

     NODE_PATH=$(npm root -g) node pruefungen/pruef-c5-board.js   (braucht dist/)
     ADMIN_DATEI=… / HUB_DIST=… für Gegenbeweise auf Kopien

   Hub (hub_stil.preisKurz, hub_stil.beschreibung):
     · ohne Wahl und mit ungültigen Werten ist die Speisekarte Zeichen für Zeichen die alte (fünf Häuser);
     · „Preise ohne ,00“ kürzt NUR in der Karte (8,00 → 8 €, 10,90 bleibt), die Auswahl zeigt den vollen Preis;
     · Beschreibung „ganz“ zeigt alles, „kurz“ höchstens zwei Zeilen, das Raster bleibt, wie es ist.
   Board, mit gestelltem db und dem echten Hub im Rahmen:
     · Speisekarte: gespeicherter Stand gewählt, ein Tipp ändert die Vorschau, nichts geschrieben, „Speichern“ liest
       frisch und führt zusammen (Fremdes bleibt), Vorgaben stehen nicht in der Spalte, 0 Zeilen → Satz, ungelesen zu;
       Vorschau als Tablet: 768 px Seite im Rahmen der Telefonbreite, gemerkt über Neuladen, Unsinn → Telefon;
     · Projekte: „Was ändert sich?“ je Bereich gegen den Stand, „In der Vorschau ansehen“ zeigt das Projekt im Rahmen
       ohne zu schreiben, „Zurück zum Stand“, „Als Datei sichern“ = JSON mit genau den Projektspalten;
     · Extras: Vorlagen legen eine Gruppe in den Entwurf (nichts geschrieben), Duplizieren direkt darunter ohne
       Schlüssel, Grenze, „Welche Gerichte?“ nennt die Gerichte als Text;
     · 44 px, 16 px, gewählte Knöpfe ≥ 4,5:1 hell und dunkel, 360/1280 px ohne Überlauf.
   ═══════════════════════════════════════════════════════════════════ */
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const { oeffneHub, BETRIEB } = require("./werkzeug/start-hub");
const { gruppeZu } = require("./werkzeug/zentrale");

const OBEN = path.resolve(__dirname, "..");
const ADMIN = process.env.ADMIN_DATEI || path.join(OBEN, "seiten", "admin.html");
const DIST = process.env.HUB_DIST || path.join(OBEN, "dist");
const BASIS = "https://omoteno.test/h/";

let n = 0, f = 0;
function pruef(b, t, d) {
  n++; if (!b) f++;
  console.log((b ? "  ok   " : "  FEHL ") + t + (d !== undefined ? "  → " + (typeof d === "string" ? d : JSON.stringify(d)).slice(0, 260) : ""));
}
const lum = c => { const m = String(c).match(/[\d.]+/g).slice(0, 3).map(Number).map(v => v / 255).map(v => v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4)); return .2126 * m[0] + .7152 * m[1] + .0722 * m[2]; };
const kontrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };

const LANG = "Hausgemacht aus Weizenmehl und frischer Milch, mit reifen Bananen und Erdbeeren aus der Region, dazu eine " +
  "Sauce aus dunkler Schokolade, ein Klecks Sahne und geröstete Mandeln — langsam gebacken, warm serviert und " +
  "mit Puderzucker bestäubt, damit jeder Bissen nach Sonntag schmeckt.";
/* Waffel kostet 8,00 (ganzer Euro), Banane 10,90, Banane bekommt eine lange Beschreibung. */
const zeilen = z => z.map(x => x.id === "g2" ? Object.assign({}, x, { preis: 8 }) : x.id === "g1" ? Object.assign({}, x, { beschreibung: LANG }) : x);

(async () => {
  const browser = await chromium.launch();
  const auf = o => oeffneHub(browser, Object.assign({ dist: DIST, zeilen }, o));
  /* Attribute in fester Reihenfolge: welches zuerst am Foto steht (data-ki vom KI-Beobachter oder class="geladen" vom Laden),
     hängt am Zeitpunkt des Bildes — der rohe Text wich so zufällig ab (13.11., zweimal gleich geladen, einmal verschieden). */
  const karte = p => p.evaluate(() => ({ inhalt: (() => { const k = document.getElementById("inhalt").cloneNode(true);
      k.querySelectorAll("*").forEach(e => { const at = [...e.attributes].map(x => [x.name, x.value]).sort((x, y) => x[0] < y[0] ? -1 : 1);
        at.forEach(([n]) => e.removeAttribute(n)); at.forEach(([n, v]) => e.setAttribute(n, v)); });
      return k.innerHTML; })(),
    body: Object.keys(document.body.dataset).sort().map(x => x + "=" + document.body.dataset[x]).join(" ") }));

  console.log("\n══ 1 · Hub ohne Wahl und mit ungültigen Werten ══");
  for (const haus of ["chocolamour", "blend", "nordstern", "minhkeey", "piugusto"]) {
    const a = await auf({ haus, hash: "#/speisekarte" });
    const s0 = await karte(a.p); await a.ctx.close();
    for (const ung of [{ preisKurz: "true", beschreibung: "lang" }, { preisKurz: 1, beschreibung: "__proto__" }, { preisKurz: [true], beschreibung: '"><img src=x onerror=window.__x=1>' }]) {
      const b = await auf({ haus, hash: "#/speisekarte", hubstil: ung });
      const s1 = await karte(b.p); const x = await b.p.evaluate(() => window.__x); await b.ctx.close();
      pruef(s0.inhalt.length > 300 && s0.inhalt === s1.inhalt && s0.body === s1.body && !x, haus + ": " + JSON.stringify(ung).slice(0, 50) + " ändert nichts",
        s0.inhalt === s1.inhalt ? [s0.body, s1.body] : "inhalt verschieden");
    }
    pruef(!/beschreibung=/.test(s0.body), haus + ": ohne Wahl kein data-beschreibung", s0.body);
  }

  console.log("\n══ 2 · Preise ohne „,00“ ══");
  for (const haus of ["blend", "chocolamour"]) {
    const preise = async st => { const h = await auf({ haus, hash: "#/speisekarte", hubstil: st });
      const r = await h.p.evaluate(() => { const von = n => { const g = [...document.querySelectorAll("#inhalt .gericht")].find(e => e.textContent.indexOf(n) >= 0);
        const p = g && g.querySelector(".p"); return p ? p.textContent.trim() : null; };
        return { waffel: von("Waffel Classic"), banane: von("Banane Erdbeere") }; });
      await h.ctx.close(); return r; };
    const ohne = await preise({}), mit = await preise({ preisKurz: true });
    pruef(ohne.waffel === "8,00 €" && ohne.banane === "10,90 €", haus + ": Voraussetzung ohne Wahl 8,00 € und 10,90 €", ohne);
    pruef(mit.waffel === "8 €" && mit.banane === "10,90 €", haus + ": mit Wahl 8 € — 10,90 € bleibt", mit);
    const k = await auf({ haus, hash: "#/auswahl", hubstil: { preisKurz: true }, korb: ["Waffel Classic"] });
    const ak = await k.p.evaluate(() => document.getElementById("inhalt").textContent);
    await k.ctx.close();
    pruef(/Waffel Classic/.test(ak) && /8,00\s*€/.test(ak) && !/(^|[^,\d])8 €/.test(ak), haus + ": die Auswahl zeigt weiter 8,00 €", ak.replace(/\s+/g, " ").slice(0, 160));
  }

  console.log("\n══ 3 · Beschreibung ganz / zwei Zeilen ══");
  for (const [haus, stil] of [["blend", "liste"], ["blend", "buehne"], ["chocolamour", "liste"], ["blend", "raster"]]) {
    const mess = async w => { const h = await auf({ haus, hash: "#/speisekarte", hubstil: Object.assign({ karte: stil }, w ? { beschreibung: w } : {}) });
      const r = await h.p.evaluate(() => { const g = [...document.querySelectorAll("#inhalt .gericht")].find(e => e.textContent.indexOf("Banane Erdbeere") >= 0);
        const b = g && g.querySelector(".b"); if (!b) return null; const cs = getComputedStyle(b);
        return { h: b.getBoundingClientRect().height, lh: parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.4, voll: b.scrollHeight <= b.clientHeight + 1,
                 ueber: document.documentElement.scrollWidth - document.documentElement.clientWidth }; });
      await h.ctx.close(); return r; };
    const o = await mess(""), g = await mess("ganz"), k = await mess("kurz");
    if (!o) { pruef(false, haus + "/" + stil + ": Voraussetzung: Beschreibung in der Karte gefunden"); continue; }
    if (stil === "raster") { pruef(Math.abs(g.h - o.h) < 1 && Math.abs(k.h - o.h) < 1, haus + "/raster: ganz und kurz ändern nichts", [o.h, g.h, k.h]); continue; }
    /* Die klassische Liste zeigt die Beschreibung schon ganz — dort ist „ganz“ gleich hoch, sonst höher. */
    pruef(g.voll && (o.voll ? Math.abs(g.h - o.h) < 1 : g.h > o.h + 4), haus + "/" + stil + ": „ganz“ zeigt alles" + (o.voll ? " (wie ohne Wahl)" : " und ist höher als ohne Wahl"), [o.h, g.h, o.voll]);
    pruef(k.h <= 2 * k.lh + 2 && k.h > k.lh, haus + "/" + stil + ": „kurz“ höchstens zwei Zeilen", [k.h, k.lh]);
    pruef([o, g, k].every(x => x.ueber <= 0), haus + "/" + stil + ": kein Überlauf");
  }

  console.log("\n══ 4 · Board ══");
  const STIL = { karte: "buehne", beschreibung: "kurz", emoji: true, fremd: { a: 1 } };
  const PROJ = { id: "p1", name: 'Sommer <b>2026</b>', art: "eigen", angelegt: "2026-07-01T10:00:00Z", farben: null, karte: "raster" };
  /* Das Projekt kennt „beschreibung“ nicht, der Stand schon — und umgekehrt „preisKurz“: Beide Seiten müssen ihren
     Schlüssel beim Wechsel wirklich loswerden (der Hub übernimmt nur, was im Entwurf steht). */
  const PDATEN = { hub_stil: { karte: "raster", preisKurz: true, emoji: true, fremd: { a: 1 } }, hub_texte: { gruss: "Hallo Sommer" },
    hub_kacheln: null, hub_banner: null, hub_avatar: null };
  const oeffne = async (breite, zeilenZurueck, vorab) => {
    const ctx = await browser.newContext({ viewport: { width: breite, height: 900 }, acceptDownloads: true });
    const p = await ctx.newPage();
    const fehler = [];
    p.on("pageerror", e => fehler.push(String(e).slice(0, 160)));
    await p.addInitScript(([b, v]) => { window.HUB_VORSCHAU_BASIS = b; Element.prototype.requestFullscreen = function () { return Promise.resolve(); };
      if (v) try { localStorage.setItem("omoteno-hv-breite", v); } catch (e) {} }, [BASIS, vorab || ""]);
    await p.route("**/*", r => {
      const u = r.request().url();
      if (u.startsWith("file://")) return r.continue();
      if (u === BASIS + "blend/") return r.fulfill({ status: 200, contentType: "text/html; charset=utf-8", headers: { "Access-Control-Allow-Origin": "*" },
        body: fs.readFileSync(path.join(DIST, "blend", "index.html"), "utf8") });
      return r.fulfill({ status: 200, contentType: "application/json", headers: { "Access-Control-Allow-Origin": "*" }, body: "[]" });
    });
    await p.goto("file://" + ADMIN);
    await p.waitForTimeout(600);
    await p.evaluate(([bb, z, proj, pdaten]) => {
      window.__updates = []; window.__stil = JSON.parse(JSON.stringify(bb.hub_stil)); window.__lesen = [];
      function kette(tab) {
        const ruf = { schritte: [] };
        const px = new Proxy(function () {}, { get(_, k) {
          if (k === "then") return (res, rej) => {
            const hat = s => ruf.schritte.some(x => x[0] === s);
            let d = { data: [], error: null };
            if (tab === "betrieb_mitglieder") d = { data: [{ rolle: "inhaber", betriebe: Object.assign({}, bb, { hub_stil: JSON.parse(JSON.stringify(window.__stil)) }) }], error: null };
            else if (tab === "betriebe" && hat("update")) {
              const u = ruf.schritte.find(x => x[0] === "update")[1][0];
              window.__updates.push(JSON.parse(JSON.stringify(u)));
              if (z && u.hub_stil) window.__stil = JSON.parse(JSON.stringify(u.hub_stil));
              d = { data: z ? [{ id: bb.id }] : [], error: null };
            } else if (tab === "betriebe" && hat("maybeSingle")) d = { data: { hub_stil: JSON.parse(JSON.stringify(window.__stil)), optionen: null }, error: null };
            else if (tab === "hub_projekte" && hat("maybeSingle")) { window.__lesen.push("daten"); d = { data: { daten: pdaten }, error: null }; }
            else if (tab === "hub_projekte") d = { data: [proj], error: null };
            else if (hat("maybeSingle") || hat("single")) d = { data: null, error: null };
            return Promise.resolve(d).then(res, rej);
          };
          return (...a) => { ruf.schritte.push([k, a]); return px; };
        } });
        return px;
      }
      db = { from: kette, rpc: async () => ({ data: null, error: null }), channel: () => kette("kanal"), removeChannel: async () => {},
        storage: { from: () => ({ upload: async () => ({ error: null }), getPublicUrl: x => ({ data: { publicUrl: x } }) }) },
        functions: { invoke: async () => ({ data: null, error: null }) },
        auth: { getSession: async () => ({ data: { session: null } }), getUser: async () => ({ data: { user: { id: "u1" } } }),
                onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }) } };
      demo = false;
    }, [{ id: BETRIEB, slug: "blend", name: "Blend", rolle: "inhaber", bestell_pause: false, hub_texte: {}, markenblatt: null, hub_stil: STIL }, zeilenZurueck, PROJ, PDATEN]);
    await p.evaluate(async () => { document.getElementById("tor").hidden = true; await betriebWaehlen(); });
    await p.waitForTimeout(300);
    await p.evaluate(() => { const s = document.getElementById("scharf"); if (s) s.hidden = true; document.querySelector('[data-tafel="startseite"]').click(); });
    await p.waitForTimeout(500);
    return { ctx, p, fehler };
  };
  const gewaehlt = (p, id) => p.evaluate(i => { const b = document.querySelector("#" + i + ' [aria-checked="true"]'); return b ? b.dataset.wahl : null; }, id);
  const rahmen = p => p.evaluate(() => { const h = hvAlle().gestalten; const w = h && h.frame && h.frame.contentWindow;
    if (!w || !w.document.body) return null; const d = w.document;
    /* Zustand des Hubs selbst (let-Bindungen sind keine window-Eigenschaften): kartenStil(), hubTexte. */
    const lies = x => { try { return w.eval(x); } catch (e) { return "?"; } };
    return { stil: lies("kartenStil()"), beschr: lies("beschreibungWahl()"), kurz: lies("preisKurzAn()"),
             breite: w.innerWidth, gruss: lies("(hubTexte && hubTexte.gruss) || ''") }; });

  {
    const { ctx, p, fehler } = await oeffne(1280, true);
    pruef(await gruppeZu(p, "#ksGruppe"), "Voraussetzung: Unterseite „Speisekarte“ offen");
    pruef(await gewaehlt(p, "ksBeschr") === "kurz" && await p.evaluate(() => document.getElementById("ksPreisKurz").getAttribute("aria-pressed")) === "false"
      && await p.evaluate(() => document.getElementById("ksSichern").disabled), "gespeicherter Stand gewählt (zwei Zeilen, Preise voll), „Speichern“ zu");
    /* Die Wippe ist optisch 29 px hoch, ihre Tippfläche (::before) 44 px — gemessen wird die Tippfläche. */
    const kn = await p.evaluate(() => [...document.querySelectorAll("#ksBreite [data-wahl], #ksBeschr [data-wahl], #ksPreisKurz")].map(b =>
      Math.round(Math.max(b.getBoundingClientRect().height, parseFloat(getComputedStyle(b, "::before").height) || 0))));
    pruef(kn.length === 6 && kn.every(h => h >= 44), "jeder neue Knopf ≥ 44 px", kn);
    await p.click('#ksBeschr [data-wahl="ganz"]'); await p.click("#ksPreisKurz");
    await p.waitForTimeout(1600);
    const r1 = await rahmen(p);
    pruef(r1 && r1.beschr === "ganz" && r1.kurz === true && r1.stil === "buehne", "ein Tipp ändert die Vorschau (der echte Hub im Rahmen)", r1);
    pruef(await p.evaluate(() => window.__updates.length) === 0, "Wählen allein schreibt nichts");
    await p.evaluate(() => { window.__stil.fremd2 = "anderes Gerät"; });
    await p.click("#ksSichern"); await p.waitForTimeout(400);
    const u1 = await p.evaluate(() => window.__updates.pop() || null);
    pruef(u1 && u1.hub_stil.karte === "buehne" && u1.hub_stil.beschreibung === "ganz" && u1.hub_stil.preisKurz === true,
      "„Speichern“ schreibt Stil, Beschreibung und Preise", u1 && u1.hub_stil);
    pruef(u1 && u1.hub_stil.fremd.a === 1 && u1.hub_stil.fremd2 === "anderes Gerät" && u1.hub_stil.emoji === true,
      "frisch gelesen und zusammengeführt: Fremdes und der Stand eines anderen Geräts bleiben", u1 && Object.keys(u1.hub_stil));
    await p.click('#ksBeschr [data-wahl=""]'); await p.click("#ksPreisKurz"); await p.click("#ksSichern"); await p.waitForTimeout(400);
    const u2 = await p.evaluate(() => (window.__updates.pop() || {}).hub_stil || null);
    pruef(u2 && !("beschreibung" in u2) && !("preisKurz" in u2) && u2.karte === "buehne", "Vorgaben fallen aus der Spalte", u2);
    pruef(await p.evaluate(() => document.getElementById("ksSichern").disabled), "nach dem Speichern ist „Speichern“ wieder zu");
    /* ungelesen: kein Tipp wirkt, nichts lässt sich speichern (§8.1m) */
    const ung = await p.evaluate(() => { KSZ = null; KSZ_GESP = null; ksZeichnen();
      document.querySelector('#ksBeschr [data-wahl="ganz"]').click(); document.getElementById("ksPreisKurz").click();
      return { zu: document.getElementById("ksSichern").disabled, gedr: document.getElementById("ksPreisKurz").getAttribute("aria-pressed"), w: KSZ }; });
    pruef(ung.zu && ung.gedr === "false" && ung.w === null, "ungelesen: kein Entwurf, „Speichern“ bleibt zu", ung);

    /* Tablet */
    const vor = await p.evaluate(() => { const i = document.querySelector('[data-hv="gestalten"] .hvfenster iframe'); return i ? i.getBoundingClientRect().width : 0; });
    await p.click('#ksBreite [data-wahl="tablet"]'); await p.waitForTimeout(500);
    const tab = await p.evaluate(() => { const i = document.querySelector('[data-hv="gestalten"] .hvfenster iframe'), fe = i.closest(".hvfenster");
      return { css: getComputedStyle(i).width, innen: i.contentWindow.innerWidth, aussen: i.getBoundingClientRect().width, fenster: fe.getBoundingClientRect().width,
               merk: localStorage.getItem("omoteno-hv-breite") }; });
    pruef(tab.css === "768px" && tab.innen === 768, "Tablet: die Seite im Rahmen ist 768 px breit", tab);
    pruef(Math.abs(tab.aussen - tab.fenster) <= 2 && Math.abs(tab.aussen - vor) <= 2, "Tablet: verkleinert auf die Breite des Telefonrahmens", [vor, tab.aussen, tab.fenster]);
    pruef(tab.merk === "tablet" && await p.evaluate(() => window.__updates.length) === 0, "Tablet: nur im Gerät gemerkt, nichts geschrieben", tab.merk);
    pruef(!fehler.length, "kein Seitenfehler im Board", fehler);
    await ctx.close();

    const t2 = await oeffne(1280, true, "tablet");
    await gruppeZu(t2.p, "#ksGruppe"); await t2.p.click('#ksBeschr [data-wahl="kurz"]'); await t2.p.waitForTimeout(1600);
    const tw = await t2.p.evaluate(() => ({ w: document.querySelector('[data-hv="gestalten"] .hvfenster iframe').contentWindow.innerWidth }));
    pruef(await gewaehlt(t2.p, "ksBreite") === "tablet" && tw.w === 768, "Neuladen: Tablet ist noch gewählt", tw);
    await t2.p.click('#ksBreite [data-wahl=""]'); await t2.p.waitForTimeout(400);
    pruef(await t2.p.evaluate(() => [localStorage.getItem("omoteno-hv-breite"), document.querySelector('[data-hv="gestalten"] .hvfenster iframe').contentWindow.innerWidth]).then(x => x[0] === null && x[1] === 390),
      "„Telefon“: 390 px, der Eintrag im Gerät ist weg");
    await t2.ctx.close();
    const t3 = await oeffne(1280, true, "riesig");
    pruef(await gewaehlt(t3.p, "ksBreite") === "", "Unsinn im Gerätespeicher → Telefon");
    await t3.ctx.close();

    const z = await oeffne(390, false);
    await gruppeZu(z.p, "#ksGruppe");
    await z.p.click('#ksBeschr [data-wahl="ganz"]'); await z.p.click("#ksSichern"); await z.p.waitForTimeout(400);
    pruef(/Nur der Besitzer/.test(await z.p.evaluate(() => document.getElementById("meldung").textContent)), "0 Zeilen zurück → „Nur der Besitzer …“");
    pruef(!(await z.p.evaluate(() => document.getElementById("ksSichern").disabled)), "nach der Absage bleibt „Speichern“ offen");
    await z.ctx.close();
  }

  console.log("\n══ 5 · Projekte ══");
  {
    const { ctx, p, fehler } = await oeffne(1280, true);
    pruef(await gruppeZu(p, "#pjGruppe"), "Voraussetzung: Unterseite „Projekte“ offen");
    pruef(await p.evaluate(() => { const k = document.querySelector('#pjListe [data-pj="p1"] .pj-name'); return k && k.textContent === "Sommer <b>2026</b>" && !k.querySelector("b"); }),
      "Name nur als Text");
    await p.click('[data-pj-diff="p1"]'); await p.waitForTimeout(300);
    const diff = await p.evaluate(() => [...document.querySelectorAll('[data-pj="p1"] .pj-uzeile')].map(z => [z.firstChild.textContent, z.classList.contains("anders")]));
    const m = Object.fromEntries(diff);
    pruef(diff.length === 8 && m["Stil der Speisekarte"] === true && m["Texte"] === true && m["Farben"] === false && m["Kacheln"] === false && m["Übriges Aussehen (Kopf, Figur, Emojis …)"] === false,
      "„Was ändert sich?“: Stil und Texte ändern sich, Farben, Kacheln und das übrige Aussehen bleiben", diff);
    pruef(await p.evaluate(() => window.__updates.length) === 0, "Vergleichen schreibt nichts");
    await p.click('[data-pj-diff="p1"]');
    await p.click('[data-pj-ansehen="p1"]'); await p.waitForTimeout(1800);
    const r = await rahmen(p);
    pruef(r && r.stil === "raster" && r.gruss === "Hallo Sommer" && r.kurz === true && r.beschr === "", "„In der Vorschau ansehen“: der Rahmen zeigt das Projekt (auch ohne die Beschreibung des Stands)", r);
    pruef(await p.evaluate(() => window.__updates.length) === 0 && await p.evaluate(() => /gespeichert ist nichts/.test(document.getElementById("pjSatz").textContent)),
      "nichts geschrieben, der Satz sagt es");
    await p.click("[data-pj-stand]"); await p.waitForTimeout(1500);
    const r2 = await rahmen(p);
    pruef(r2 && r2.stil === "buehne" && r2.gruss !== "Hallo Sommer" && r2.beschr === "kurz" && r2.kurz === false, "„Zurück zum Stand“: der Rahmen zeigt wieder den Stand (ohne die Preise des Projekts)", r2);
    const [dl] = await Promise.all([p.waitForEvent("download"), p.click('[data-pj-datei="p1"]')]);
    const inhalt = JSON.parse(fs.readFileSync(await dl.path(), "utf8"));
    pruef(/^gaesteseite-projekt-blend-sommer-b-2026-b\.json$/.test(dl.suggestedFilename()) || /\.json$/.test(dl.suggestedFilename()), "Datei: .json", dl.suggestedFilename());
    pruef(inhalt.omoteno_projekt === 1 && inhalt.name === "Sommer <b>2026</b>" && JSON.stringify(Object.keys(inhalt.daten).sort()) === JSON.stringify(Object.keys(PDATEN).sort())
      && inhalt.daten.hub_stil.karte === "raster" && !("id" in inhalt) && !("betrieb_id" in inhalt),
      "Datei: genau die Projektspalten, keine ids", Object.keys(inhalt.daten));
    pruef(await p.evaluate(() => window.__lesen.length) === 1, "die Projektdaten werden einmal gelesen und dann gemerkt", await p.evaluate(() => window.__lesen.length));
    const hoch = await p.evaluate(() => [...document.querySelectorAll('[data-pj="p1"] button')].map(b => Math.round(b.getBoundingClientRect().height)));
    pruef(hoch.every(h => h >= 44), "Projekt-Knöpfe ≥ 44 px", hoch);
    pruef(!fehler.length, "kein Seitenfehler", fehler);
    await ctx.close();
  }

  console.log("\n══ 6 · Extras: Vorlagen, Duplizieren, welche Gerichte ══");
  {
    const { ctx, p, fehler } = await oeffne(390, true);
    pruef(await gruppeZu(p, "#eoGruppe"), "Voraussetzung: Unterseite „Extras & Beläge“ offen");
    await p.evaluate(() => { eoGelesen = { belag: { titel: "Belag", art: "mehrere", zeilen: [{ n: "Käse", auf: 1.5 }] } };
      gerichte.push({ id: "aaaaaaaa-1111-2222-3333-444444444444", name: 'Pizza <img src=x onerror="window.__x=1">', opt: "belag", karte: "speisekarte", kategorie: "Pizza", preis: 9 },
                    { id: "bbbbbbbb-1111-2222-3333-444444444444", name: "Calzone", opt: "belag", karte: "speisekarte", kategorie: "Pizza", preis: 10 });
      eoEntwurf = eoHausListe(eoGelesen); eoZeichnen(); });
    const vorher = await p.evaluate(() => eoEntwurf.length);
    for (const v of ["belaege", "groesse", "dips", "beilagen"]) await p.click('[data-eo-vorlage="' + v + '"]');
    const nach = await p.evaluate(() => eoEntwurf.slice(-4).map(g => ({ t: g.titel, art: g.art, n: g.zeilen.length, k: g.k })));
    pruef(nach.length === 4 && nach.every(g => g.n >= 3 && g.k === "") && nach[1].art === "eine", "vier Vorlagen stehen im Entwurf, ohne Schlüssel", nach);
    const form = await p.evaluate(() => eoNachDb(eoEntwurf, { max: EO_HAUS_MAX }));
    pruef(!form.fehler && Object.keys(form.wert).length === vorher + 4, "jede Vorlage besteht die Prüfung des Boards (keine Klammern, Preise lesbar)", form.fehler || Object.keys(form.wert));
    pruef(await p.evaluate(() => window.__updates.length) === 0 && !(await p.evaluate(() => document.getElementById("eoSichern").disabled)),
      "nichts geschrieben, „Speichern“ offen");
    await p.click('[data-eo="0"] [data-eo-kopie]');
    const kop = await p.evaluate(() => ({ t: eoEntwurf[1].titel, k: eoEntwurf[1].k, z: eoEntwurf[1].zeilen.map(x => x.n), orig: eoEntwurf[0].k, fokus: document.activeElement.dataset.eoFeld,
      fokusKarte: document.activeElement.closest("[data-eo]").dataset.eo }));
    pruef(kop.t === "Belag – Kopie" && kop.k === "" && kop.z.join() === "Käse" && kop.orig === "belag" && kop.fokus === "titel" && kop.fokusKarte === "1",
      "Duplizieren: Kopie direkt darunter, ohne Schlüssel, Fokus im Titel", kop);
    await p.evaluate(() => { eoZeichnen(); });
    const wo = await p.evaluate(() => { const d = document.querySelector('[data-eo="0"] .eo-wo'); if (!d) return null;
      d.open = true; return { namen: [...d.querySelectorAll("li")].map(l => l.textContent), img: !!d.querySelector("img"), h: d.querySelector("summary").getBoundingClientRect().height }; });
    pruef(wo && wo.namen.length === 2 && wo.namen[1] === "Calzone" && /onerror/.test(wo.namen[0]) && !wo.img && !(await p.evaluate(() => window.__x)),
      "„Welche Gerichte?“ nennt beide, Namen nur als Text", wo);
    pruef(wo && wo.h >= 44, "„Welche Gerichte?“ ≥ 44 px", wo && wo.h);
    pruef(await p.evaluate(() => !document.querySelector('[data-eo="' + (eoEntwurf.length - 1) + '"] .eo-wo')), "eine Gruppe an keinem Gericht hat keine Liste");
    /* Grenze */
    const grenze = await p.evaluate(() => { while (eoEntwurf.length < EO_HAUS_MAX) eoEntwurf.push({ k: "", titel: "x" + eoEntwurf.length, art: "mehrere", pflicht: false, hinweis: "", zeilen: [{ n: "a", auf: "", vor: false }] });
      eoZeichnen(); const vor = eoEntwurf.length;
      document.querySelector('[data-eo-vorlage="dips"]').click(); document.querySelector('[data-eo="0"] [data-eo-kopie]').click();
      return { vor, nach: eoEntwurf.length, satz: document.getElementById("eoSatz").textContent }; });
    pruef(grenze.nach === grenze.vor && /Höchstens/.test(grenze.satz), "an der Grenze legen Vorlage und Duplizieren nichts an, ein Satz sagt es", grenze);
    const vk = await p.evaluate(() => [...document.querySelectorAll("#eoVorlagen button, [data-eo-kopie]")].slice(0, 6).map(b => Math.round(b.getBoundingClientRect().height)));
    pruef(vk.every(h => h >= 44), "Vorlagen- und Duplizieren-Knöpfe ≥ 44 px", vk);
    pruef(!fehler.length, "kein Seitenfehler", fehler);
    await ctx.close();
  }

  console.log("\n══ 7 · Breiten, Kontrast ══");
  for (const [breite, hell] of [[360, false], [360, true], [1280, true], [1280, false]]) {
    const o = await oeffne(breite, true);
    if (hell) await o.p.evaluate(() => { document.body.classList.add("hell"); });
    const erg = [];
    for (const g of ["#ksGruppe", "#pjGruppe", "#eoGruppe"]) {
      await gruppeZu(o.p, g);
      erg.push(await o.p.evaluate(g => ({ ueber: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        paare: [...document.querySelectorAll(g + ' [data-wahl][aria-checked="true"]')].filter(e => e.getClientRects().length).map(e => {
          const c = getComputedStyle(e).color; let bg = getComputedStyle(e).backgroundColor;
          if (/rgba\(0, 0, 0, 0\)|transparent/.test(bg)) { const s = e.parentElement.querySelector(".segmentschieber"); bg = s ? getComputedStyle(s).backgroundColor : bg; }
          return [e.textContent.trim(), c, bg]; }) }), g));
    }
    const schlecht = erg.flatMap(e => e.paare).map(([t, c, b]) => [t, kontrast(c, b)]).filter(x => x[1] < 4.5);
    pruef(erg.every(e => e.ueber <= 0), breite + " px " + (hell ? "hell" : "dunkel") + ": kein Überlauf", erg.map(e => e.ueber));
    pruef(erg.flatMap(e => e.paare).length >= 2 && !schlecht.length, breite + " px " + (hell ? "hell" : "dunkel") + ": gewählte Knöpfe ≥ 4,5:1", schlecht);
    await o.ctx.close();
  }

  await browser.close();
  console.log(`\n${n - f} von ${n} ok`);
  if (f) { console.log(f + " Fehler"); process.exit(1); }
})();
