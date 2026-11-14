/* ═══════════════════════════════════════════════════════════════
   pruef-sozial.js — Social-Kanäle unten auf der Startseite (14.11.)
     NODE_PATH=$(npm root -g) node pruefungen/pruef-sozial.js
     (braucht dist/; HUB_DIST=… und ADMIN_DATEI=… für Gegenbeweise)

   Wunsch: „Alle sozialen Netzwerke unten am Ende der Startseite in den
   Farben der Plattform, mit eigener Einstellung im Board — Nutzername
   oder Link, der Knopf zeigt auf die richtige Seite des Betreibers.“
   Gespeichert wird nur der Name (hub_stil.sozial), den Link baut der Hub
   aus einer festen Vorlage. Keine Migration (hub_stil < 2500 Byte).

   Geprüft:
   - Block SOZIAL in Hub und Board Zeichen für Zeichen gleich.
   - Hub, fünf Häuser: ohne Wahl und mit nur Unbrauchbarem (fremde Adresse,
     Auszeichnung, javascript:, fremder Schlüssel, Zahl) ist #inhalt der
     Startseite Zeichen für Zeichen gleich und es steht keine Reihe da.
   - Alle acht: Reihenfolge = SOZIAL, jede Adresse GENAU die Vorlage der
     Plattform (zweite Quelle: Liste in dieser Datei), nur https auf die
     Wirte der Plattform, neuer Tab mit noopener; Knopf ≥ 44 px, Schrift
     ≥ 4,5:1 auf seiner Fläche (am Element gemessen, nicht an der Rechnung);
     Reihe am Ende der Startseite (nach jedem anderen Teil des Inhalts);
     360 px mit 30-Zeichen-Namen ohne Überlauf; Englisch „Follow us“.
   - Eine gespeicherte ADRESSE wird nicht übernommen (gespeichert ist nur ein
     Name; das Board liest den Namen heraus).
   - Board: acht Felder (16 px, ≥ 44 px), ungelesen gesperrt (§8.1m),
     gespeicherter Stand gezeigt, unverändert gesperrt; Link → Name mit
     „Führt zu:“, fremder Link → Satz und gesperrt; „Speichern“ schreibt NUR
     hub_stil, frisch gelesen und zusammengeführt, nur Namen; alles leer →
     Schlüssel weg; 0 Zeilen → „Nur der Besitzer“; Tippen färbt die Vorschau.
   ═══════════════════════════════════════════════════════════════ */
const { chromium } = require("playwright");
const path = require("path");
const fs = require("fs");
const { oeffneHub } = require("./werkzeug/start-hub");
const { gruppeZu } = require("./werkzeug/zentrale");

const OBEN = path.resolve(__dirname, "..");
const DIST = process.env.HUB_DIST || path.join(OBEN, "dist");
const ADMIN = process.env.ADMIN_DATEI || path.join(OBEN, "seiten", "admin.html");
const VORLAGE = process.env.VORLAGE || path.join(OBEN, "vorlagen", "hub.vorlage.html");
const HAEUSER = ["chocolamour", "blend", "minhkeey", "nordstern", "piugusto"];

/* Zweite Quelle: die öffentlichen Profiladressen, hier von Hand hingeschrieben. */
const SOLL = {
  instagram: n => "https://www.instagram.com/" + n + "/",
  tiktok:    n => "https://www.tiktok.com/@" + n,
  facebook:  n => "https://www.facebook.com/" + n,
  youtube:   n => "https://www.youtube.com/@" + n,
  x:         n => "https://x.com/" + n,
  threads:   n => "https://www.threads.net/@" + n,
  pinterest: n => "https://www.pinterest.com/" + n + "/",
  linkedin:  n => "https://www.linkedin.com/company/" + n + "/"
};
const ALLE = { instagram: "haus.test_1", tiktok: "haus.test", facebook: "haus.test", youtube: "haustest", x: "haus_test",
  threads: "haus.test", pinterest: "haustest", linkedin: "haus-test" };

let n = 0, f = 0;
const pruef = (g, t, z) => { n++; if(!g) f++; console.log((g ? "  ok   " : "  FEHL ") + t + (z !== undefined ? "  → " + (typeof z === "string" ? z : JSON.stringify(z)) : "")); };
const lum = c => { const q = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * q(c[0]) + .7152 * q(c[1]) + .0722 * q(c[2]); };
const kontrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
const rgb = s => (s.match(/[\d.]+/g) || []).slice(0, 3).map(Number);

(async () => {
  console.log("\n══ Geteilter Block ══");
  const block = t => { const a = t.indexOf("/* ══ SOZIAL"), b = t.indexOf("/* ══ Ende SOZIAL ══ */"); return a >= 0 && b > a ? t.slice(a, b) : null; };
  const bh = block(fs.readFileSync(VORLAGE, "utf8")), ba = block(fs.readFileSync(ADMIN, "utf8"));
  pruef(bh && ba && bh === ba, "Block SOZIAL in Hub und Board Zeichen für Zeichen gleich", bh && ba ? bh.length + " / " + ba.length + " Zeichen" : "fehlt");

  const browser = await chromium.launch();
  const auf = o => oeffneHub(browser, Object.assign({ dist: DIST, uhr: "2026-10-10T14:00:00" }, o));
  const start = p => p.evaluate(() => document.getElementById("inhalt").innerHTML);

  console.log("\n══ Hub · nichts eingestellt ══");
  const UNSINN = { instagram: "<img src=x onerror=alert(1)>", tiktok: "javascript:alert(1)", facebook: "https://evil.example/haus.test",
    youtube: 12345, x: "zu_lang_fuer_x_1234", threads: 'a"b', pinterest: "ab", linkedin: "https://www.linkedin.com/in/person/", fremd: "haus" };
  for(const haus of HAEUSER){
    const a = await auf({ haus }); const ohne = await start(a.p);
    const b = await auf({ haus, hubstil: { sozial: UNSINN } }); const kaputt = await start(b.p);
    const c = await auf({ haus, hubstil: { sozial: "instagram" } }); const text = await start(c.p);
    pruef(ohne === kaputt && ohne === text && !/class="sozial/.test(ohne), haus + ": ohne Wahl, mit Unbrauchbarem und mit Text statt Objekt dieselbe Startseite, keine Reihe",
      ohne.length + " / " + kaputt.length + " / " + text.length);
    pruef(!b.fehler.length && !(await b.p.evaluate(() => window.__x)), haus + ": nichts läuft", b.fehler.join(" | "));
    await a.ctx.close(); await b.ctx.close(); await c.ctx.close();
  }

  console.log("\n══ Hub · alle acht ══");
  /* Das Vorführhaus nimmt keine Live-Daten (OMOTENO_DEMO) — es zeigt keine Reihe, auch mit Wahl. */
  {
    const h = await auf({ haus: "nordstern", hubstil: { sozial: ALLE } });
    pruef(await h.p.evaluate(() => !document.querySelector(".sozial")), "Vorführhaus: keine Reihe (nimmt keine Live-Daten)");
    await h.ctx.close();
  }
  for(const haus of HAEUSER.filter(h => h !== "nordstern")) for(const farbe of ["hell", "dunkel"]){
    const h = await auf({ haus, farbe, hubstil: { sozial: ALLE } });
    const r = await h.p.evaluate(() => {
      const s = document.querySelector("#inhalt .sozial"); if(!s) return null;
      const inh = document.getElementById("inhalt"), letztes = [...inh.children].filter(e => e.getClientRects().length && !e.classList.contains("sozial")).pop();
      return { reihe: [...s.querySelectorAll("a")].map(a => { const q = a.getBoundingClientRect(), cs = getComputedStyle(a);
        return { k: a.dataset.sozial, href: a.getAttribute("href"), ziel: a.target, rel: a.rel, h: q.height, w: q.width,
          grund: cs.backgroundColor, schrift: cs.color, name: a.querySelector(".sozial-name").textContent, nutzer: a.querySelector(".sozial-nutzer").textContent,
          svgFarbe: getComputedStyle(a.querySelector("svg")).stroke }; }),
        amEnde: !letztes || letztes.getBoundingClientRect().bottom <= s.getBoundingClientRect().top + 1, titel: s.querySelector(".sozial-titel").textContent,
        sozialSoll: SOZIAL.map(p => p.k) };
    });
    if(!r){ pruef(false, haus + " · " + farbe + ": Reihe steht da"); await h.ctx.close(); continue; }
    pruef(JSON.stringify(r.reihe.map(x => x.k)) === JSON.stringify(r.sozialSoll) && r.reihe.length === 8, haus + " · " + farbe + ": acht Knöpfe in der Reihenfolge von SOZIAL", r.reihe.map(x => x.k));
    const falsch = r.reihe.filter(x => x.href !== SOLL[x.k](ALLE[x.k]) || !/^https:\/\//.test(x.href) || x.ziel !== "_blank" || !/noopener/.test(x.rel) || x.nutzer !== "@" + ALLE[x.k]);
    pruef(!falsch.length, haus + " · " + farbe + ": jede Adresse genau die Profilseite der Plattform, neuer Tab mit noopener", falsch.map(x => x.k + " " + x.href));
    const klein = r.reihe.filter(x => x.h < 44 || x.w < 44);
    pruef(!klein.length, haus + " · " + farbe + ": jeder Knopf ≥ 44 px", klein.map(x => x.k + " " + x.h));
    const schwach = r.reihe.map(x => ({ k: x.k, v: +kontrast(rgb(x.grund), rgb(x.schrift)).toFixed(2), z: +kontrast(rgb(x.grund), rgb(x.svgFarbe)).toFixed(2) })).filter(x => x.v < 4.5 || x.z < 3);
    pruef(!schwach.length, haus + " · " + farbe + ": Schrift ≥ 4,5:1 und Zeichen ≥ 3:1 auf der Fläche jedes Knopfs", schwach);
    pruef(r.amEnde && r.titel === "Folgen Sie uns", haus + " · " + farbe + ": Reihe am Ende der Startseite, Titel „Folgen Sie uns“", r);
    pruef(!h.fehler.length, haus + " · " + farbe + ": keine Skriptfehler", h.fehler.join(" | "));
    await h.ctx.close();
  }
  {
    /* Die Farbe der Plattform: am gemalten Knopf eine Fläche nahe der Hausfarbe (Instagram rot-rosa, Facebook blau). */
    const h = await auf({ haus: "blend", hubstil: { sozial: ALLE } });
    const g = await h.p.evaluate(() => Object.fromEntries([...document.querySelectorAll(".sozial-knopf")].map(a => [a.dataset.sozial, getComputedStyle(a).backgroundColor])));
    const ig = rgb(g.instagram), fb = rgb(g.facebook), yt = rgb(g.youtube);
    pruef(ig[0] > 180 && ig[1] < 80 && fb[2] > 200 && fb[0] < 40 && yt[0] > 200 && yt[1] < 20, "Flächen in den Farben der Plattformen (Instagram, Facebook, YouTube)", g);
    await h.ctx.close();
  }
  {
    const h = await auf({ haus: "chocolamour", breite: 360, hubstil: { sozial: Object.assign({}, ALLE, { instagram: "a".repeat(30), facebook: "b".repeat(50) }) } });
    const r = await h.p.evaluate(() => ({ seite: document.documentElement.scrollWidth, breite: innerWidth,
      raus: [...document.querySelectorAll(".sozial-knopf")].filter(a => { const q = a.getBoundingClientRect(); return q.left < 0 || q.right > innerWidth; }).map(a => a.dataset.sozial) }));
    pruef(r.seite <= r.breite && !r.raus.length, "360 px mit 30- und 50-Zeichen-Namen: kein Überlauf", r);
    await h.ctx.close();
  }
  {
    const h = await auf({ haus: "blend", sprache: "en", hubstil: { sozial: { instagram: "haus.test" } } });
    const t = await h.p.evaluate(() => (document.querySelector(".sozial-titel") || {}).textContent);
    pruef(t === "Follow us", "Englisch: „Follow us“", t);
    await h.ctx.close();
  }
  {
    /* Gespeichert ist nur ein Name. Eine Adresse in der Spalte (von Hand, aus einem alten Stand) gilt nicht. */
    const h = await auf({ haus: "blend", hubstil: { sozial: { instagram: "https://www.instagram.com/haus.test/", tiktok: "@haus.test", facebook: "haus.test" } } });
    const r = await h.p.evaluate(() => [...document.querySelectorAll(".sozial-knopf")].map(a => a.dataset.sozial));
    pruef(JSON.stringify(r) === '["facebook"]', "eine gespeicherte Adresse oder ein @ wird nicht übernommen, ein Name schon", r);
    await h.ctx.close();
  }
  {
    const h = await auf({ haus: "blend", reduziert: true, hubstil: { sozial: { instagram: "haus.test" } } });
    const r = await h.p.evaluate(() => getComputedStyle(document.querySelector(".sozial-knopf")).transitionProperty);
    pruef(!/all/.test(r), "kein „transition: all“", r);
    await h.ctx.close();
  }

  console.log("\n══ Board ══");
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 900 } });
    const p = await ctx.newPage();
    const fehler = [];
    p.on("pageerror", e => fehler.push(String(e).slice(0, 160)));
    await p.route("**/*", r => r.request().url().startsWith("file://") ? r.continue() : r.abort());
    await p.goto("file://" + ADMIN);
    await p.waitForTimeout(600);
    await p.evaluate(() => { const sc = document.getElementById("scharf"); if(sc) sc.hidden = true; });
    /* Ungelesen: SZ null → gesperrt, auch nach dem Tippen. */
    await p.evaluate(() => { demo = false; szLaden(null); });
    await p.evaluate(() => { const i = document.querySelector('[data-sz="instagram"]'); i.value = "haus.test"; i.dispatchEvent(new Event("input", { bubbles: true })); });
    pruef(await p.evaluate(() => document.getElementById("szSichern").disabled), "ungelesen: „Speichern“ bleibt gesperrt");

    await p.evaluate(z => {
      window.__stil = z.frisch; window.__schreib = []; window.__nullZeilen = false; window.__vorschau = [];
      function kette(tab){
        const ruf = { schritte: [] };
        const px = new Proxy(function(){}, { get(_, k){
          if(k === "then") return (res, rej) => {
            let d = { data: [], error: null };
            const sel = (ruf.schritte.find(s => s[0] === "select") || [0, [""]])[1][0] || "";
            const upd = ruf.schritte.find(s => s[0] === "update");
            if(tab === "betrieb_mitglieder") d = { data: [{ rolle: "inhaber", betriebe: { id: "b1", slug: "blend", name: "Blend", bestell_pause: false, hub_texte: {},
              hub_stil: JSON.parse(JSON.stringify(z.cache)) } }], error: null };
            else if(tab === "betriebe" && upd){
              window.__schreib.push(JSON.parse(JSON.stringify(upd[1][0])));
              if(window.__nullZeilen) d = { data: [], error: null };
              else { window.__stil = upd[1][0].hub_stil; d = { data: [{ id: "b1" }], error: null }; }
            } else if(tab === "betriebe" && /hub_stil/.test(sel)) d = { data: { hub_stil: JSON.parse(JSON.stringify(window.__stil)) }, error: null };
            return Promise.resolve(d).then(res, rej);
          };
          return (...a) => { ruf.schritte.push([k, a]); return px; };
        } });
        return px;
      }
      db = { from: kette, rpc: async () => ({ data: null, error: null }), channel: () => kette("kanal"), removeChannel: async () => {}, storage: { from: () => kette("speicher") },
        functions: { invoke: async () => ({ data: null, error: null }) },
        auth: { getSession: async () => ({ data: { session: null } }), getUser: async () => ({ data: { user: { id: "u1" } } }),
                onAuthStateChange: () => ({ data: { subscription: { unsubscribe(){} } } }) } };
      demo = false;
      const alt = hvSenden; hvSenden = function(a, b, c){ window.__vorschau.push(JSON.parse(JSON.stringify(b))); return alt.apply(this, arguments); };
    }, { cache: { sozial: { instagram: "haus.test" }, emoji: true }, frisch: { sozial: { instagram: "haus.test" }, emoji: true, fremd: "anderes Gerät" } });
    await p.evaluate(async () => { document.getElementById("tor").hidden = true; await betriebWaehlen(); });
    await p.waitForTimeout(300);
    await p.evaluate(() => document.querySelector('[data-tafel="startseite"]').click());
    await p.waitForTimeout(400);
    pruef(await gruppeZu(p, "#szFelder"), "Voraussetzung: Unterseite „Social-Kanäle“ offen");
    const felder = await p.evaluate(() => [...document.querySelectorAll("[data-sz]")].map(i => ({ k: i.dataset.sz, h: i.getBoundingClientRect().height,
      fs: parseFloat(getComputedStyle(i).fontSize), v: i.value, label: !!document.querySelector('label[for="' + i.id + '"]') })));
    pruef(felder.length === 8 && felder.every(x => x.h >= 44 && x.fs >= 16 && x.label), "acht Felder mit Beschriftung, ≥ 44 px, 16 px", felder.map(x => x.k + " " + x.h + "/" + x.fs));
    pruef((felder.find(x => x.k === "instagram") || {}).v === "haus.test" && await p.evaluate(() => document.getElementById("szSichern").disabled),
      "gespeicherter Stand im Feld, unverändert gesperrt");

    await p.fill('[data-sz="tiktok"]', "https://www.tiktok.com/@haus.neu?lang=de");
    const hilfe = await p.evaluate(() => document.querySelector('[data-sz-hilfe="tiktok"]').textContent);
    pruef(hilfe === "Führt zu: https://www.tiktok.com/@haus.neu" && !(await p.evaluate(() => document.getElementById("szSichern").disabled)),
      "Link → Name: „Führt zu: …“ mit der Profilseite, „Speichern“ frei", hilfe);
    const vs = await p.evaluate(() => window.__vorschau[window.__vorschau.length - 1]);
    pruef(vs && vs.hub_stil && vs.hub_stil.sozial && vs.hub_stil.sozial.tiktok === "haus.neu", "Tippen schickt den Entwurf an die Vorschau", vs);

    await p.fill('[data-sz="facebook"]', "https://evil.example/haus.test");
    const kaputt = await p.evaluate(() => ({ h: document.querySelector('[data-sz-hilfe="facebook"]').textContent, warn: document.querySelector('[data-sz-hilfe="facebook"]').classList.contains("warn"),
      satz: document.getElementById("szSatz").textContent, zu: document.getElementById("szSichern").disabled }));
    pruef(kaputt.warn && /Facebook/.test(kaputt.h) && /Facebook/.test(kaputt.satz) && kaputt.zu, "fremder Link: Satz unter dem Feld und oben, „Speichern“ gesperrt", kaputt);
    await p.click("#szSichern", { force: true }).catch(() => {}); await p.waitForTimeout(200);
    pruef(await p.evaluate(() => window.__schreib.length === 0), "gesperrt: nichts geschrieben");

    await p.fill('[data-sz="facebook"]', "facebook.com/haus.seite");
    await p.fill('[data-sz="linkedin"]', "https://de.linkedin.com/company/haus-test/about/");
    await p.click("#szSichern"); await p.waitForTimeout(400);
    const w1 = await p.evaluate(() => window.__schreib[window.__schreib.length - 1]);
    pruef(w1 && Object.keys(w1).join() === "hub_stil" && JSON.stringify(w1.hub_stil.sozial) === JSON.stringify({ instagram: "haus.test", tiktok: "haus.neu", facebook: "haus.seite", linkedin: "haus-test" })
      && w1.hub_stil.fremd === "anderes Gerät" && w1.hub_stil.emoji === true,
      "„Speichern“: nur hub_stil, frisch gelesen und zusammengeführt, nur Namen", w1 && w1.hub_stil);
    const satz = await p.evaluate(() => document.getElementById("szSatz").textContent);
    pruef(/Übernommen/.test(satz) && await p.evaluate(() => document.getElementById("szSichern").disabled), "Satz „Übernommen“, danach wieder gesperrt", satz);

    for(const k of ["instagram", "tiktok", "facebook", "linkedin"]) await p.fill('[data-sz="' + k + '"]', "");
    await p.click("#szSichern"); await p.waitForTimeout(400);
    const w2 = await p.evaluate(() => window.__schreib[window.__schreib.length - 1]);
    pruef(w2 && !("sozial" in w2.hub_stil) && w2.hub_stil.fremd === "anderes Gerät", "alles leer: Schlüssel weg, der Rest bleibt", w2 && w2.hub_stil);

    await p.evaluate(() => { window.__nullZeilen = true; });
    await p.fill('[data-sz="x"]', "haus_x");
    await p.click("#szSichern"); await p.waitForTimeout(400);
    const satz2 = await p.evaluate(() => document.getElementById("szSatz").textContent);
    pruef(/Nur der Besitzer/.test(satz2), "0 Zeilen → „Nur der Besitzer …“", satz2);
    const raus = await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
    pruef(raus, "390 px: kein Überlauf");
    pruef(!fehler.length, "keine Skriptfehler", fehler.join(" | "));
    await ctx.close();
  }

  await browser.close();
  console.log("\n" + (f ? f + " von " + n + " Proben rot." : "Alle " + n + " Proben grün."));
  process.exit(f ? 1 : 0);
})();
