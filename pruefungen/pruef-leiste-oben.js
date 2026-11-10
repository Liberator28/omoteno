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
   10.11. (Foto vom Nutzer: „passt nicht immer dort oben … markanteres Design, dünne Outline“): vorher 44-px-Kreise mit
   −12 px Rand — sie füllten den Kopf bis an seine Unterkante, Speichern war gesperrt eine ausgewaschene Messingfläche.
   Dazu jetzt, in jeder Unterseite, bei 360/1280 px und bei „Große Schrift“ 160 %:
     · sichtbarer Kreis 34–38 px, beide gleich groß und auf einer Höhe, Outline 1–2 px, keine Deckkraft unter 0,6;
     · ≥ 3 px Luft nach oben (Kopf) und unten (Ende der Kopfzeile samt Abstand) — nichts stößt an den Rand;
     · die TIPPFLÄCHE ist ≥ 44 px (::after), und ein Tipp an jedem ihrer vier Ränder trifft den Knopf;
     · nichts überdeckt Betriebsname oder Statuspunkt;
     · Outline und Symbol ≥ 3:1 gegen den gemischten Grund des Kopfs (hell/dunkel, zu und mit Änderung), Speichern mit
       Änderung in Messing, zu nicht.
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
  const oeffne = async (breite, hell, rolle, skala) => {
    const ctx = await browser.newContext({ viewport: { width: breite, height: 900 }, colorScheme: hell ? "light" : "dark" });
    const p = await ctx.newPage();
    const fehler = [];
    p.on("pageerror", e => fehler.push(String(e).slice(0, 160)));
    await p.addInitScript(([b, h, sk]) => { window.HUB_VORSCHAU_BASIS = b; Element.prototype.requestFullscreen = function () { return Promise.resolve(); };
      try { localStorage.setItem("omoteno-einstellungen", JSON.stringify(Object.assign({ licht: h ? "hell" : "dunkel" }, sk ? { skala: sk } : {}))); } catch (e) {} }, [BASIS, !!hell, skala || 0]);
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
    /* Tippfläche: das ::after liegt im Polsterkasten (innerhalb des Rands) und ragt um −inset darüber hinaus. */
    const tipp = el => { const b = el.getBoundingClientRect(), cs = getComputedStyle(el), a = getComputedStyle(el, "::after");
      const rand = parseFloat(cs.borderTopWidth) || 0, ins = a.content && a.content !== "none" && a.position === "absolute" ? -(parseFloat(a.top) || 0) : 0;
      const box = { l: b.left + rand - ins, r: b.right - rand + ins, t: b.top + rand - ins, b: b.bottom - rand + ins };
      box.w = box.r - box.l; box.h = box.b - box.t;
      const trifft = [[box.l + 1, (box.t + box.b) / 2], [box.r - 1, (box.t + box.b) / 2], [(box.l + box.r) / 2, box.t + 1], [(box.l + box.r) / 2, box.b - 1]]
        .every(([x, y]) => { const e = document.elementFromPoint(x, y); return !!e && (e === el || el.contains(e)); });
      return { w: box.w, h: box.h, trifft, rand, deck: Math.min(+cs.opacity, +getComputedStyle(l).opacity) };
    };
    const zr = zeile.getBoundingClientRect(), mb = parseFloat(getComputedStyle(zeile).marginBottom) || 0;
    const nicht = ["betriebName", "punkt"].map(i => document.getElementById(i)).filter(e => e && e.getClientRects().length).map(r);
    return { sichtbar: !l.hidden && l.getClientRects().length > 0, inKopf: kopf.contains(l), z: r(z), s: r(sp), echt: k ? k.id : null,
             zt: tipp(z), st: tipp(sp), kopfOben: kopf.getBoundingClientRect().top, zeileUnten: zr.bottom + mb, nicht,
             sofort: !s.hidden, sofortZu: s.disabled, zuZu: z.disabled, zuTitel: z.title, breite: innerWidth,
             zeileH: zeile.getBoundingClientRect().height, ueber: zeile.scrollWidth - zeile.clientWidth, docUeber: document.documentElement.scrollWidth - innerWidth };
  });
  const ohneLeiste = p => p.evaluate(() => document.querySelector(".kopfzeile").getBoundingClientRect().height);

  console.log("\n══ 1 · Jede Unterseite beider Reiter: Leiste, Platz, Knopf ══");
  for (const [bpx, skala] of [[360], [1280], [390, 1.6]]) {
    /* 390 px mit „Große Schrift“ 160 %: die Kopfzeile wächst mit der Schrift, die Knöpfe nicht. */
    const breite = skala ? bpx + " px · Schrift 160 %" : bpx;
    const { ctx, p, fehler } = await oeffne(bpx, undefined, undefined, skala);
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
        if (L.zt.h < 44 || L.zt.w < 44 || L.st.h < 44 || L.st.w < 44) fehlt.push("Tippfläche unter 44 px " + [L.zt.w, L.st.w].map(Math.round));
        if (!L.zt.trifft || !L.st.trifft) fehlt.push("Rand der Tippfläche trifft den Knopf nicht");
        if (![L.z, L.s].every(b => b.w >= 34 && b.w <= 38 && b.h >= 34 && b.h <= 38)) fehlt.push("Kreis " + Math.round(L.z.w) + "/" + Math.round(L.s.w) + " px (34–38)");
        if (Math.abs(L.z.w - L.s.w) > 1 || Math.abs((L.z.t + L.z.b) - (L.s.t + L.s.b)) > 2) fehlt.push("nicht gleich groß/auf einer Höhe");
        if (![L.zt.rand, L.st.rand].every(w => w >= 1 && w <= 2)) fehlt.push("Outline " + L.zt.rand + "/" + L.st.rand);
        if (L.zt.deck < .6 || L.st.deck < .6) fehlt.push("ausgewaschen (opacity " + L.zt.deck + "/" + L.st.deck + ")");
        const luftO = Math.min(L.z.t, L.s.t) - L.kopfOben, luftU = L.zeileUnten - Math.max(L.z.b, L.s.b);
        if (luftO < 3 || luftU < 3) fehlt.push("stößt an den Rand (oben " + luftO.toFixed(1) + ", unten " + luftU.toFixed(1) + ")");
        if (L.nicht.some(n => [L.z, L.s].some(b => b.l < n.r && b.r > n.l && b.t < n.b && b.b > n.t))) fehlt.push("überdeckt Name/Status");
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

  console.log("\n══ 4 · Outline und Symbol: Kontrast, Messing mit Änderung (hell und dunkel) ══");
  for (const hell of [false, true]) {
    const { ctx, p } = await oeffne(390, hell);
    await reiter(p, "startseite");
    await auf(p, "startseite", "ksGruppe");
    /* Die Knöpfe sind durchsichtig: gemessen wird gegen den GEMISCHTEN Grund unter ihnen (Kopf aus Glas über der Seite). */
    const messen = () => p.evaluate(() => {
      /* color-mix() kommt als „color(srgb r g b / a)“ mit Werten 0–1 — sonst läse die Probe fast Schwarz (gefunden beim ersten Lauf). */
      const rgba = s => { s = String(s); const m = (s.replace(/^color\(srgb/, "").match(/[\d.]+/g) || [0, 0, 0, 0]).map(Number);
        const k = /^color\(srgb/.test(s) ? 255 : 1; return [m[0] * k, m[1] * k, m[2] * k, m[3] === undefined ? 1 : m[3]]; };
      const auf = (o, u) => o.slice(0, 3).map((v, i) => v * o[3] + u[i] * (1 - o[3])).concat(1);
      const grund = el => { const schichten = []; for (let e = el; e; e = e.parentElement) schichten.push(rgba(getComputedStyle(e).backgroundColor));
        let c = [255, 255, 255, 1]; for (let i = schichten.length - 1; i >= 0; i--) if (schichten[i][3] > 0) c = auf(schichten[i], c); return c; };
      const knopf = el => { const cs = getComputedStyle(el), g = grund(el.parentElement), f = rgba(cs.backgroundColor);
        const unter = f[3] > 0 ? auf(f, g) : g;
        return { rand: auf(rgba(cs.borderTopColor), g), zeichen: auf(rgba(cs.color), unter), unter, randStil: cs.borderTopStyle, zu: el.disabled };
      };
      const k = document.getElementById("ksSichern"), z = document.getElementById("ruekZurueck");
      return { s: knopf(k), z: knopf(z), messing: rgba(getComputedStyle(document.body).getPropertyValue("--messing").trim() ? getComputedStyle(k).getPropertyValue("--messing") : ""),
               mText: (() => { const t = document.createElement("i"); t.style.color = "var(--messing)"; document.body.appendChild(t); const c = getComputedStyle(t).color; t.remove(); return c; })() };
    });
    const zahl = c => "rgb(" + c.slice(0, 3).map(Math.round).join(",") + ")";
    const kr = (a, b) => kontrast(zahl(a), zahl(b));
    const name = hell ? "hell" : "dunkel";
    const vor = await messen();
    pruef(vor.s.zu && vor.z.zu, name + ": Voraussetzung — frisch geöffnet sind beide zu", [vor.s.zu, vor.z.zu]);
    const nah = (a, b) => a.slice(0, 3).every((v, i) => Math.abs(v - b[i]) < 6);
    const messing = (() => { const m = String(vor.mText).match(/[\d.]+/g).map(Number); return m; })();
    pruef(kr(vor.s.rand, vor.s.unter) >= 3 && kr(vor.z.rand, vor.z.unter) >= 3 && kr(vor.s.zeichen, vor.s.unter) >= 3 && kr(vor.z.zeichen, vor.z.unter) >= 3,
      name + ", zu: Outline und Symbol ≥ 3:1 auf dem Kopf",
      [kr(vor.s.rand, vor.s.unter), kr(vor.z.rand, vor.z.unter), kr(vor.s.zeichen, vor.s.unter), kr(vor.z.zeichen, vor.z.unter)].map(x => x.toFixed(2)));
    pruef(!nah(vor.s.rand, messing) && !nah(vor.s.zeichen, messing), name + ", zu: Speichern trägt KEIN Messing (es gibt nichts zu speichern)", zahl(vor.s.rand));
    await p.click('#ksBeschr [data-wahl="ganz"]'); await p.waitForTimeout(500);
    const nach = await messen();
    pruef(!nach.s.zu && !nach.z.zu, name + ": Voraussetzung — nach einer Änderung sind beide frei", [nach.s.zu, nach.z.zu]);
    pruef(nah(nach.s.rand, messing) && nah(nach.s.zeichen, messing), name + ", mit Änderung: Speichern in Messing (Outline und Symbol)", [zahl(nach.s.rand), zahl(nach.s.zeichen), zahl(messing)]);
    pruef(kr(nach.s.rand, nach.s.unter) >= 3 && kr(nach.s.zeichen, nach.s.unter) >= 3 && kr(nach.z.rand, nach.z.unter) >= 3 && kr(nach.z.zeichen, nach.z.unter) >= 3,
      name + ", mit Änderung: Outline und Symbol ≥ 3:1",
      [kr(nach.s.rand, nach.s.unter), kr(nach.s.zeichen, nach.s.unter), kr(nach.z.rand, nach.z.unter), kr(nach.z.zeichen, nach.z.unter)].map(x => x.toFixed(2)));
    pruef(nach.z.randStil === "solid" && vor.z.randStil !== "solid", name + ": Rückgängig zu = gestrichelt, frei = durchgezogen", [vor.z.randStil, nach.z.randStil]);
    await ctx.close();
  }

  await browser.close();
  console.log("\n" + (f ? f + " von " + n + " Proben FEHLGESCHLAGEN" : "Alle " + n + " Proben bestanden"));
  process.exit(f ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
