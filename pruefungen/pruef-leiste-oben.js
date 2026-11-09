/* ═══════════════════════════════════════════════════════════════════
   PRÜFUNG · Rückgängig und Speichern oben in jeder Unterseite (09.11.)

     NODE_PATH=$(npm root -g) node pruefungen/pruef-leiste-oben.js   (braucht dist/)
     ADMIN_DATEI=… für Gegenbeweise auf Kopien

   Anlass: Foto vom Board (Gästeseite → Kacheln), Wunsch „Speichern immer oben als kleiner Knopf mit Speicher-Symbol
   rechts, daneben ein kleiner Knopf, der die letzte Änderung aufhebt — bei allen Einstellungen“.
   Geprüft, je Unterseite BEIDER Reiter (zweite Quelle: die Kacheln, keine Liste in dieser Datei):
     · die Leiste steht in der Kopfzeile, ganz im Bild, Speichern rechts von Rückgängig, beide ≥ 44 px, die Kopfzeile
       wird nicht höher und läuft bei 360 px nicht über;
     · eine Gruppe mit eigenem „Speichern“ zeigt GENAU diesen Knopf oben (dieselbe id, gleiche Sperre), unten steht er
       nicht mehr; nach dem Zugehen ist er wieder an seinem alten Platz; ohne eigenen Knopf: gesperrtes Symbol;
     · Rückgängig mit echten Gesten: Segment, Schalter, Tippen in ein Feld (EIN Schritt), Liste (neue Kachel), Farbstufe,
       Liefertag, Regler — jeweils zurück auf den Stand davor, mehrere Schritte in umgekehrter Reihenfolge;
     · Laden ohne Geste ist kein Schritt; Handlungen (Projekte, Zugriffsrechte …) haben kein Rückgängig;
     · Speichern oben schreibt wirklich und zeigt den Satz der Gruppe oben;
     · Symbol ≥ 3:1, Schrift im Knopf ≥ 4,5:1 hell und dunkel.
   ═══════════════════════════════════════════════════════════════════ */
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const { BETRIEB } = require("./werkzeug/start-hub");

const OBEN = path.resolve(__dirname, "..");
const ADMIN = process.env.ADMIN_DATEI || path.join(OBEN, "seiten", "admin.html");
const DIST = process.env.HUB_DIST || path.join(OBEN, "dist");
const BASIS = "https://omoteno.test/h/";

let n = 0, f = 0;
function pruef(b, t, d) {
  n++; if (!b) f++;
  console.log((b ? "  ok   " : "  FEHL ") + t + (d !== undefined ? "  → " + (typeof d === "string" ? d : JSON.stringify(d)).slice(0, 300) : ""));
}
const lum = c => { const m = String(c).match(/[\d.]+/g).slice(0, 3).map(Number).map(v => v / 255).map(v => v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4)); return .2126 * m[0] + .7152 * m[1] + .0722 * m[2]; };
const kontrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };

(async () => {
  const browser = await chromium.launch();
  const STIL = { karte: "buehne", emoji: true, fremd: { a: 1 } };
  const oeffne = async (breite, hell, rolle) => {
    const ctx = await browser.newContext({ viewport: { width: breite, height: 900 }, colorScheme: hell ? "light" : "dark" });
    const p = await ctx.newPage();
    const fehler = [];
    p.on("pageerror", e => fehler.push(String(e).slice(0, 160)));
    await p.addInitScript(([b, h]) => { window.HUB_VORSCHAU_BASIS = b; Element.prototype.requestFullscreen = function () { return Promise.resolve(); };
      try { localStorage.setItem("omoteno-einstellungen", JSON.stringify({ licht: h ? "hell" : "dunkel" })); } catch (e) {} }, [BASIS, !!hell]);
    await p.route("**/*", r => {
      const u = r.request().url();
      if (u.startsWith("file://")) return r.continue();
      if (u === BASIS + "blend/") return r.fulfill({ status: 200, contentType: "text/html; charset=utf-8", headers: { "Access-Control-Allow-Origin": "*" },
        body: fs.readFileSync(path.join(DIST, "blend", "index.html"), "utf8") });
      return r.fulfill({ status: 200, contentType: "application/json", headers: { "Access-Control-Allow-Origin": "*" }, body: "[]" });
    });
    await p.goto("file://" + ADMIN);
    await p.waitForTimeout(600);
    await p.evaluate(bb => {
      window.__updates = []; window.__stil = JSON.parse(JSON.stringify(bb.hub_stil));
      function kette(tab) {
        const ruf = { schritte: [] };
        const px = new Proxy(function () {}, { get(_, k) {
          if (k === "then") return (res, rej) => {
            const hat = s => ruf.schritte.some(x => x[0] === s);
            let d = { data: [], error: null };
            if (tab === "betrieb_mitglieder") d = { data: [{ rolle: bb.rolle, betriebe: Object.assign({}, bb, { hub_stil: JSON.parse(JSON.stringify(window.__stil)) }) }], error: null };
            else if (tab === "betriebe" && hat("update")) {
              const u = ruf.schritte.find(x => x[0] === "update")[1][0];
              window.__updates.push(JSON.parse(JSON.stringify(u)));
              if (u.hub_stil) window.__stil = JSON.parse(JSON.stringify(u.hub_stil));
              d = { data: [{ id: bb.id }], error: null };
            } else if (tab === "betriebe" && hat("maybeSingle")) d = { data: { hub_stil: JSON.parse(JSON.stringify(window.__stil)), hub_bloecke: [], optionen: null }, error: null };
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
    }, { id: BETRIEB, slug: "blend", name: "Blend", rolle: rolle || "inhaber", bestell_pause: false, hub_texte: { claim: "Alt" }, markenblatt: null, hub_stil: STIL,
         hub_kacheln: null, hub_banner: [], liefer: { an: false } });
    await p.evaluate(async () => { document.getElementById("tor").hidden = true; await betriebWaehlen(); });
    await p.waitForTimeout(400);
    await p.evaluate(() => { const s = document.getElementById("scharf"); if (s) s.hidden = true; });
    return { ctx, p, fehler };
  };
  const reiter = async (p, t) => { await p.evaluate(t => document.querySelector('[data-tafel="' + t + '"]').click(), t); await p.waitForTimeout(250); };
  const zu = async (p, tafel) => { await p.evaluate(t => { const z = document.querySelector("#t-" + t + " > .eu-zurueck"); if (z && z.offsetParent) z.click(); }, tafel); await p.waitForTimeout(120); };
  const auf = async (p, tafel, id) => { await zu(p, tafel); await p.click("#t-" + tafel + ' [data-eu-seite="' + id + '"]'); await p.waitForTimeout(250); };
  const leiste = p => p.evaluate(() => {
    const l = document.getElementById("ruekLeiste"), z = document.getElementById("ruekZurueck");
    const ort = document.getElementById("ruekOrt"), k = ort.querySelector("button"), s = document.getElementById("ruekSofort");
    const sp = k || s, kopf = document.querySelector("header"), zeile = document.querySelector(".kopfzeile");
    const r = el => { const b = el.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom, w: b.width, h: b.height }; };
    return { sichtbar: !l.hidden && l.getClientRects().length > 0, inKopf: kopf.contains(l), z: r(z), s: r(sp), echt: k ? k.id : null,
             sofort: !s.hidden, sofortZu: s.disabled, zuZu: z.disabled, zuTitel: z.title, breite: innerWidth,
             zeileH: zeile.getBoundingClientRect().height, ueber: zeile.scrollWidth - zeile.clientWidth, docUeber: document.documentElement.scrollWidth - innerWidth };
  });
  const ohneLeiste = p => p.evaluate(() => document.querySelector(".kopfzeile").getBoundingClientRect().height);

  console.log("\n══ 1 · Jede Unterseite beider Reiter: Leiste, Platz, Knopf ══");
  for (const breite of [360, 1280]) {
    const { ctx, p, fehler } = await oeffne(breite);
    for (const tafel of ["einstellungen", "startseite"]) {
      await reiter(p, tafel);
      const h0 = await ohneLeiste(p);
      const ids = await p.evaluate(t => [...document.querySelectorAll("#t-" + t + " .eu-uebersicht [data-eu-seite]")].map(k => k.dataset.euSeite), tafel);
      pruef(ids.length >= (tafel === "startseite" ? 14 : 8), breite + " " + tafel + ": Voraussetzung — Kacheln gefunden", ids.length);
      const ohne = await p.evaluate(() => document.getElementById("ruekLeiste").hidden);
      pruef(ohne, breite + " " + tafel + ": ohne offene Unterseite keine Leiste");
      let schlecht = [], echtGezaehlt = 0;
      for (const id of ids) {
        await auf(p, tafel, id);
        const L = await leiste(p);
        const titel = await p.evaluate(i => (document.getElementById(i).querySelector("h2.etitel") || {}).textContent, id);
        const unten = await p.evaluate(i => !!document.getElementById(i).querySelector('button.knopf') && [...document.getElementById(i).querySelectorAll("button.knopf")].some(b => b.textContent.trim() === "Speichern" && !b.closest(".blatt")), id);
        const fehlt = [];
        if (!L.sichtbar || !L.inKopf) fehlt.push("nicht sichtbar/in Kopfzeile");
        if (L.z.h < 44 || L.z.w < 44 || L.s.h < 44 || L.s.w < 44) fehlt.push("unter 44 px");
        if (!(L.s.l >= L.z.r)) fehlt.push("Speichern nicht rechts");
        if (L.z.t < 0 || L.s.r > L.breite || L.z.l < 0) fehlt.push("nicht ganz im Bild");
        if (Math.abs(L.zeileH - h0) > 1) fehlt.push("Kopfzeile " + h0 + "→" + L.zeileH);
        if (L.ueber > 0 || L.docUeber > 0) fehlt.push("Überlauf " + L.ueber + "/" + L.docUeber);
        if (unten) fehlt.push("Speichern steht noch unten");
        if (L.echt) echtGezaehlt++; else if (!L.sofort || !L.sofortZu) fehlt.push("ohne eigenen Knopf kein gesperrtes Symbol");
        if (fehlt.length) schlecht.push(titel + ": " + fehlt.join(", "));
      }
      pruef(!schlecht.length, breite + " " + tafel + ": jede Unterseite hat die Leiste oben (" + ids.length + ")", schlecht);
      pruef(echtGezaehlt >= (tafel === "startseite" ? 13 : 1), breite + " " + tafel + ": Gruppen mit eigenem Speichern zeigen ihn oben", echtGezaehlt);
      await zu(p, tafel);
      const heim = await p.evaluate(() => ["kbSichern", "lfSichern", "ksSichern"].map(i => { const b = document.getElementById(i);
        return b && !document.getElementById("ruekLeiste").contains(b) && !!b.closest(".egruppe") && !b.classList.contains("ruek-speichern"); }));
      pruef(heim.every(Boolean) && await p.evaluate(() => document.getElementById("ruekLeiste").hidden),
        breite + " " + tafel + ": nach dem Zugehen steht jeder Knopf wieder an seinem Platz, die Leiste ist weg", heim);
    }
    pruef(!fehler.length, breite + ": keine Seitenfehler", fehler);
    await ctx.close();
  }

  console.log("\n══ 2 · Rückgängig mit echten Gesten ══");
  {
    const { ctx, p, fehler } = await oeffne(390);
    await reiter(p, "startseite");
    /* Speisekarte: Segment, dann Schalter — zwei Schritte, umgekehrt zurück. */
    await auf(p, "startseite", "ksGruppe");
    const z0 = await p.evaluate(() => ({ b: KSZ.beschreibung, k: KSZ.preisKurz, zu: document.getElementById("ruekZurueck").disabled }));
    pruef(z0.zu, "Speisekarte: frisch geöffnet ist Rückgängig zu", z0);
    await p.click('#ksBeschr [data-wahl="ganz"]'); await p.waitForTimeout(500);
    await p.click("#ksPreisKurz"); await p.waitForTimeout(500);
    const z1 = await p.evaluate(() => ({ b: KSZ.beschreibung, k: KSZ.preisKurz, zu: document.getElementById("ruekZurueck").disabled, n: RUEK.stapel.get("ksGruppe").length }));
    pruef(z1.b === "ganz" && z1.k === true && !z1.zu && z1.n === 2, "zwei Änderungen = zwei Schritte, Rückgängig frei", z1);
    await p.click("#ruekZurueck"); await p.waitForTimeout(500);
    const z2 = await p.evaluate(() => ({ b: KSZ.beschreibung, k: KSZ.preisKurz, gedr: document.getElementById("ksPreisKurz").getAttribute("aria-pressed") }));
    pruef(z2.b === "ganz" && z2.k === false && z2.gedr === "false", "erster Tipp nimmt die LETZTE Änderung zurück (Preise wieder voll)", z2);
    await p.click("#ruekZurueck"); await p.waitForTimeout(500);
    const z3 = await p.evaluate(() => ({ b: KSZ.beschreibung, wahl: (document.querySelector('#ksBeschr [aria-checked="true"]') || {}).dataset, zu: document.getElementById("ruekZurueck").disabled,
      sichern: document.getElementById("ksSichern").disabled }));
    pruef(z3.b === "" && z3.zu && z3.sichern, "zweiter Tipp nimmt die erste zurück; Stapel leer, Speichern wieder zu (nichts geändert)", z3);
    /* Laden ohne Geste ist kein Schritt. */
    await p.waitForTimeout(2700);
    await p.evaluate(() => { KSZ = { beschreibung: "kurz", preisKurz: true }; ksZeichnen(); });
    await p.waitForTimeout(800);
    pruef(await p.evaluate(() => document.getElementById("ruekZurueck").disabled && !(RUEK.stapel.get("ksGruppe") || []).length),
      "eine Änderung ohne Geste des Wirts (Laden, Abgleich) legt keinen Schritt an");

    /* Ihre Worte: Tippen in ein Feld ist EIN Schritt, Rückgängig stellt den alten Text her. */
    await auf(p, "startseite", "gh-worte");
    const alt = await p.evaluate(() => document.getElementById("hubClaim").value);
    await p.click("#hubClaim"); await p.keyboard.type(" und mehr Schokolade", { delay: 60 });
    await p.waitForTimeout(700);
    const w1 = await p.evaluate(() => ({ v: document.getElementById("hubClaim").value, n: (RUEK.stapel.get("gh-worte") || []).length }));
    pruef(w1.v === alt + " und mehr Schokolade" && w1.n === 1, "Tippen eines Satzes = ein Schritt", w1);
    await p.click("#ruekZurueck"); await p.waitForTimeout(500);
    pruef(await p.evaluate(() => document.getElementById("hubClaim").value) === alt, "Rückgängig stellt den Text von vorher her", alt);

    /* Kacheln: eine neue Kachel (Liste) — und wieder weg. */
    await auf(p, "startseite", "gh-kacheln");
    const k0 = await p.evaluate(() => KACHELSTAND.length);
    await p.click("#kbNeuLink"); await p.waitForTimeout(600);
    const k1 = await p.evaluate(() => KACHELSTAND.length);
    await p.click("#ruekZurueck"); await p.waitForTimeout(600);
    const k2 = await p.evaluate(() => ({ n: KACHELSTAND.length, dom: document.querySelectorAll("#kbListe [data-kb]").length || document.querySelectorAll("#kbListe .kbzeile").length }));
    pruef(k1 === k0 + 1 && k2.n === k0, "Kacheln: neue Kachel und Rückgängig — die Liste ist wie vorher", [k0, k1, k2]);

    /* Farben: Stufe, zurück auf die alten sechs Farben. */
    await auf(p, "startseite", "fbGruppe");
    const f0 = await p.evaluate(() => JSON.stringify(FB));
    await p.click('[data-fb-stufe="schwarz"]'); await p.waitForTimeout(500);
    const f1 = await p.evaluate(() => JSON.stringify(FB));
    await p.click("#ruekZurueck"); await p.waitForTimeout(500);
    pruef(f1 !== f0 && await p.evaluate(() => JSON.stringify(FB)) === f0, "Farben: Stufe „Schwarz“ und Rückgängig — die Farben sind wie vorher");

    /* Projekte: eine Handlung, kein Rückgängig. */
    await auf(p, "startseite", "pjGruppe");
    const pj = await p.evaluate(() => ({ zu: document.getElementById("ruekZurueck").disabled, t: document.getElementById("ruekZurueck").title }));
    pruef(pj.zu && /nichts zurückzunehmen/.test(pj.t), "Projekte: Rückgängig zu, mit Satz", pj);

    /* Speichern oben schreibt wirklich und zeigt den Satz der Gruppe oben. */
    await auf(p, "startseite", "gh-emojis");
    await p.click('#emTempo [data-wahl="ruhig"]'); await p.waitForTimeout(300);
    const vorher = await p.evaluate(() => window.__updates.length);
    const lage = await p.evaluate(() => { const b = document.getElementById("emSichern"); return { inKopf: document.querySelector("header").contains(b), frei: !b.disabled }; });
    await p.click("#emSichern"); await p.waitForTimeout(600);
    const nach = await p.evaluate(() => ({ n: window.__updates.length, u: window.__updates[window.__updates.length - 1], satz: document.getElementById("ruekSatz").hidden ? "" : document.getElementById("ruekSatz").textContent }));
    pruef(lage.inKopf && lage.frei && nach.n === vorher + 1 && nach.u && nach.u.hub_stil && nach.u.hub_stil.emojiTempo === "ruhig",
      "Speichern oben (derselbe Knopf, emSichern) schreibt die Wahl", { lage, u: nach.u && nach.u.hub_stil });
    pruef(/Übernommen|gespeichert/i.test(nach.satz), "der Satz der Gruppe steht oben", nach.satz);
    pruef(!fehler.length, "keine Seitenfehler", fehler);
    await ctx.close();
  }

  console.log("\n══ 3 · Einstellungen: Liefertag, Regler (gilt sofort), Zugriffsrechte ══");
  {
    const { ctx, p, fehler } = await oeffne(390);
    await reiter(p, "einstellungen");
    const lf = await p.evaluate(() => document.getElementById("lfTage").closest(".egruppe").id);
    await auf(p, "einstellungen", lf);
    const t0 = await p.evaluate(() => LFTAGE.slice());
    await p.click('#lfTage .tagknopf[data-tag="3"]'); await p.waitForTimeout(500);
    const t1 = await p.evaluate(() => LFTAGE.slice());
    await p.click("#ruekZurueck"); await p.waitForTimeout(500);
    const t2 = await p.evaluate(() => ({ t: LFTAGE.slice(), gedr: document.querySelector('#lfTage .tagknopf[data-tag="3"]').getAttribute("aria-pressed") }));
    pruef(JSON.stringify(t1) !== JSON.stringify(t0) && JSON.stringify(t2.t) === JSON.stringify(t0) && t2.gedr === String(t0.includes(3)),
      "Lieferung: Liefertag antippen und Rückgängig — Tage wie vorher, auch der Knopf", [t0, t1, t2]);
    const me = await p.evaluate(() => document.getElementById("lautRegler").closest(".egruppe").id);
    await auf(p, "einstellungen", me);
    const l0 = await p.evaluate(() => EINST.lautstaerke);
    await p.focus("#lautRegler"); await p.keyboard.press("ArrowLeft"); await p.keyboard.press("ArrowLeft"); await p.waitForTimeout(600);
    const l1 = await p.evaluate(() => ({ e: EINST.lautstaerke, m: JSON.parse(localStorage.getItem("omoteno-einstellungen") || "{}").lautstaerke }));
    await p.click("#ruekZurueck"); await p.waitForTimeout(600);
    const l2 = await p.evaluate(() => ({ e: EINST.lautstaerke, m: JSON.parse(localStorage.getItem("omoteno-einstellungen") || "{}").lautstaerke, w: document.getElementById("lautWert").textContent }));
    pruef(l1.e === l0 - 10 && l2.e === l0 && l2.m === l0 && l2.w === l0 + " %",
      "Melden: Lautstärke (gilt sofort) — Rückgängig stellt sie her UND speichert sie wieder", [l0, l1, l2]);
    const zr = await p.evaluate(() => { const k = [...document.querySelectorAll("#t-einstellungen .eu-uebersicht [data-eu-seite]")].find(x => /Zugriffsrechte/.test(x.textContent)); return k ? k.dataset.euSeite : null; });
    if (zr) { await auf(p, "einstellungen", zr);
      pruef(await p.evaluate(() => document.getElementById("ruekZurueck").disabled), "Zugriffsrechte: kein Rückgängig (Handlungen am Server)"); }
    pruef(!fehler.length, "keine Seitenfehler", fehler);
    await ctx.close();
  }

  console.log("\n══ 4a · Team (nicht Besitzer): nichts oben, das die Sperre umgeht ══");
  {
    /* Anlass (Regression 09.11., pruef-farben): Der Knopf wanderte aus der gesperrten Gruppe (inert) in die Kopfzeile und
       war dort antippbar. */
    const { ctx, p, fehler } = await oeffne(390, false, "team");
    await reiter(p, "startseite");
    const vor = await p.evaluate(() => document.body.dataset.rolle);
    pruef(vor === "team", "Voraussetzung: Board als Team geladen", vor);
    let schlecht = [];
    for (const id of ["fbGruppe", "gh-kacheln", "ksGruppe", "gh-worte"]) {
      await auf(p, "startseite", id);
      const t = await p.evaluate(i => { const g = document.getElementById(i), ort = document.getElementById("ruekOrt");
        const s = document.getElementById("ruekSofort"), z = document.getElementById("ruekZurueck");
        const unten = [...g.querySelectorAll("button.knopf")].find(b => b.textContent.trim() === "Speichern");
        return { obenEcht: !!ort.querySelector("button"), sofortZu: !s.hidden && s.disabled, satz: s.title, zuZu: z.disabled,
                 untenGesperrt: !!(unten && unten.closest("[inert]")) }; }, id);
      if (t.obenEcht || !t.sofortZu || !/Nur der Besitzer/.test(t.satz) || !t.zuZu || !t.untenGesperrt) schlecht.push(id + " " + JSON.stringify(t));
    }
    pruef(!schlecht.length, "Team: oben kein echter Speichern-Knopf, beide gesperrt mit Satz, der Knopf bleibt in der Sperre", schlecht);
    pruef(!fehler.length, "keine Seitenfehler", fehler);
    await ctx.close();
  }

  console.log("\n══ 4 · Kontrast hell und dunkel ══");
  for (const hell of [false, true]) {
    const { ctx, p } = await oeffne(390, hell);
    await reiter(p, "startseite");
    await auf(p, "startseite", "gh-kacheln");
    const c = await p.evaluate(() => {
      const g = el => getComputedStyle(el);
      const k = document.getElementById("kbSichern"), z = document.getElementById("ruekZurueck");
      return { ks: g(k).color, kb: g(k).backgroundColor, zs: g(z).color, zb: g(z).backgroundColor, licht: document.body.className };
    });
    pruef(kontrast(c.ks, c.kb) >= 4.5 && kontrast(c.zs, c.zb) >= 4.5, (hell ? "hell" : "dunkel") + ": Symbol und Schrift ≥ 4,5:1",
      [kontrast(c.ks, c.kb).toFixed(2), kontrast(c.zs, c.zb).toFixed(2), c.licht]);
    await ctx.close();
  }

  await browser.close();
  console.log("\n" + (f ? f + " von " + n + " Proben FEHLGESCHLAGEN" : "Alle " + n + " Proben bestanden"));
  process.exit(f ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
