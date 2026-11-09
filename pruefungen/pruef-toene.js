/* ═══════════════════════════════════════════════════════════════════
   PRÜFUNG · Töne in Board, Küche und Master (TONWERK, 09.11.)

     NODE_PATH=$(npm root -g) node pruefungen/pruef-toene.js
     ADMIN_DATEI= / KUECHE_DATEI= / MASTER_DATEI= für Gegenbeweise auf Kopien

   Anlass (Nutzer, Bildschirmfoto „Melden“): „Die Töne hören sich billig an und übersteuern … futuristisch,
   alarmierend, aber nicht nervig, keine zu hohen schrillen Töne.“ Gemessen vorher: Abholton 53 % der Energie
   über 2 kHz (1568/2093 Hz, Dreieck), Storno 10 % (ungefiltertes Rechteck), Dateien des iPhone-Wegs mit
   Spitze 0,65–0,70 bei 100 % Lautstärke, kein Filter, kein Begrenzer.
   Geprüft:
     · der Block ist in admin/kueche/master Zeichen für Zeichen gleich und selbsttragend (kein $, EINST, document)
     · jeder Klang gerendert (OfflineAudioContext): Spitze ≤ −3 dBFS und ≥ 0,25, über 2 kHz ≤ 5 % der Energie,
       kein Grundton über 1000 Hz, weiches Einschwingen (erste 2 ms leise gegen die ersten 60 ms), Noten ≤ 1,6 s, der Ausklang endet
       (Echo schaukelt sich nicht auf)
     · die Klänge sind voneinander verschieden (Abholton teilt keine Note mit den Bestellklängen, Storno fällt)
     · KLAENGE (Dateien für <audio>) = frisch aus dem Block gerendert, je Wahl eine Datei, plus „abholen“
     · Board: fünf Klänge wählbar (≥ 44 px, 360 px ohne Überlauf, Unterzeile nicht abgeschnitten), ein Tipp merkt
       und spielt GENAU diesen Klang, Servicerufe mit eigenem Klang, alter/kaputter gespeicherter Wert → moderat,
       Abholton fällt ohne Web Audio auf die eigene Datei zurück
     · Küche: neue Bestellung spielt „moderat“, Storno „storno“, EIN Tonkontext für mehrere Töne
   ═══════════════════════════════════════════════════════════════════ */
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const { rendern, wav, RATE } = require("./werkzeug/toene-rendern");

const OBEN = path.join(__dirname, "..");
const ADMIN = process.env.ADMIN_DATEI || path.join(OBEN, "seiten", "admin.html");
const KUECHE = process.env.KUECHE_DATEI || path.join(OBEN, "seiten", "kueche.html");
const MASTER = process.env.MASTER_DATEI || path.join(OBEN, "seiten", "master.html");

let n = 0, f = 0;
function pruef(b, t, d) { n++; if (!b) f++; console.log((b ? "  ok   " : "  FEHLER ") + t + (b || d === undefined ? "" : "  → " + (typeof d === "string" ? d : JSON.stringify(d)))); }

function block(html) {
  const a = html.indexOf("/* ╔═══ TONWERK · GETEILTER BLOCK · ANFANG");
  const e = html.indexOf("/* ╚═══ TONWERK · GETEILTER BLOCK · ENDE");
  return a >= 0 && e > a ? html.slice(a, html.indexOf("\n", e) + 1) : "";
}

(async () => {
  const html = { admin: fs.readFileSync(ADMIN, "utf8"), kueche: fs.readFileSync(KUECHE, "utf8"), master: fs.readFileSync(MASTER, "utf8") };
  const B = block(html.admin);

  console.log("\n══ 1 · Geteilter Block ══");
  pruef(B.length > 1000, "Voraussetzung: TONWERK-Block im Board gefunden", B.length);
  pruef(block(html.kueche) === B && block(html.master) === B, "Block in Board, Küche und Master Zeichen für Zeichen gleich",
    { kueche: block(html.kueche) === B, master: block(html.master) === B });
  const roh = B.replace(/\/\*[\s\S]*?\*\//g, "");
  pruef(!/\$\(|\bEINST\b|\bdocument\b|\bwindow\b/.test(roh), "Block selbsttragend (kein $, EINST, document, window)");
  const T = new Function(B + "; return { TOENE, TON_WAHL, TON_PEGEL };")();
  pruef(T.TON_WAHL.length === 5 && T.TON_WAHL.every(k => T.TOENE[k]), "fünf wählbare Klänge, jeder definiert", T.TON_WAHL);

  console.log("\n══ 2 · Klangbild (gerendert) ══");
  const browser = await chromium.launch();
  {
    const p = await browser.newPage();
    await p.setContent("<html><body></body></html>");
    await p.addScriptTag({ content: B });
    const m = await p.evaluate(async () => {
      const SR = 44100, aus = {};
      for (const name of Object.keys(TOENE)) {
        const lang = 6;   /* bewusst länger als tonDauer: der Ausklang muss von selbst enden */
        const c = new OfflineAudioContext(1, SR * lang, SR);
        tonSpielen(c, name, 1);
        const x = (await c.startRendering()).getChannelData(0);
        let spitze = 0, frueh = 0, anfang = 0;
        const t0 = Math.round(0.02 * SR);
        for (let i = 0; i < x.length; i++) spitze = Math.max(spitze, Math.abs(x[i]));
        /* Einschwingen relativ messen: der Begrenzer drückt jede absolute Spitze — ein harter Einsatz zeigt sich daran,
           dass die ersten 2 ms schon fast so laut sind wie die ersten 60 ms (Knacken). */
        /* Ab dem ersten hörbaren Wert (> −54 dBFS) — der Begrenzer schaut 6 ms voraus und verzögert das ganze Signal. */
        let ab = t0; while (ab < x.length && Math.abs(x[ab]) < 0.002) ab++;
        for (let i = ab; i < ab + Math.round(0.002 * SR); i++) frueh = Math.max(frueh, Math.abs(x[i]));
        for (let i = ab; i < ab + Math.round(0.06 * SR); i++) anfang = Math.max(anfang, Math.abs(x[i]));
        const ein = anfang ? frueh / anfang : 1;
        /* Rest nach tonDauer: muss still sein (das Echo darf sich nicht aufschaukeln) */
        let rest = 0;
        for (let i = Math.round(tonDauer(name) * SR); i < x.length; i++) rest = Math.max(rest, Math.abs(x[i]));
        /* Energie über 2 kHz: Goertzel auf 1-kHz-Bändern genügt nicht — einfache DFT je Fenster, jedes 2. Band */
        const N = 1024; let hoch = 0, ges = 0;
        for (let s = 0; s + N < Math.min(x.length, SR * 2); s += N * 2) {
          for (let k = 2; k < N / 2; k += 2) {
            let re = 0, im = 0; const w = 2 * Math.PI * k / N;
            for (let j = 0; j < N; j++) { re += x[s + j] * Math.cos(w * j); im -= x[s + j] * Math.sin(w * j); }
            const e = re * re + im * im; ges += e; if (k * SR / N > 2000) hoch += e;
          }
        }
        aus[name] = { spitze, ein, rest, hoch: hoch / ges, noten: TOENE[name].noten.map(n => n[0]), ende: Math.max(...TOENE[name].noten.map(n => n[1] + n[2])) };
      }
      return aus;
    });
    for (const [name, v] of Object.entries(m)) {
      pruef(v.spitze <= 0.708 && v.spitze >= 0.25, `${name}: Spitze ${v.spitze.toFixed(3)} (≤ −3 dBFS, hörbar)`, v.spitze);
      pruef(v.hoch <= 0.05, `${name}: über 2 kHz ${(v.hoch * 100).toFixed(1)} % der Energie (≤ 5 %)`, v.hoch);
      pruef(Math.max(...v.noten) <= 1000, `${name}: höchster Grundton ${Math.max(...v.noten)} Hz (≤ 1000)`);
      pruef(v.ein < 0.3, `${name}: weiches Einschwingen (erste 2 ms < 30 % der ersten 60 ms: ${(v.ein * 100).toFixed(0)} %)`, v.ein);
      pruef(v.ende <= 1.6 && v.rest < 0.003, `${name}: Noten ≤ 1,6 s, danach klingt es aus`, { ende: v.ende, rest: v.rest });
    }
    const abh = m.abholen.noten, bestell = T.TON_WAHL.flatMap(k => m[k].noten);
    pruef(abh.every(x => !bestell.includes(x)), "Abholton teilt keine Note mit den Bestellklängen", { abh, bestell: [...new Set(bestell)] });
    const st = m.storno.noten;
    pruef(st[0] > st[1] && st[2] > st[3], "Storno fällt (hoch → tief, zweimal)", st);
    const sig = T.TON_WAHL.map(k => JSON.stringify(T.TOENE[k].noten.map(n => [n[0], n[1]])));
    pruef(new Set(sig).size === sig.length, "jeder wählbare Klang hat eine eigene Tonfolge");
    await p.close();
  }

  console.log("\n══ 3 · Dateien für <audio> ══");
  {
    const a = html.admin.indexOf("const KLAENGE = {"), e = html.admin.indexOf("\n};", a);
    const k = {};
    for (const z of html.admin.slice(a, e).matchAll(/^\s*(\w+):\s*"data:audio\/wav;base64,([A-Za-z0-9+/=]+)"/gm)) k[z[1]] = z[2];
    const soll = [...T.TON_WAHL, "abholen"];
    pruef(JSON.stringify(Object.keys(k).sort()) === JSON.stringify(soll.slice().sort()), "KLAENGE: je wählbarem Klang eine Datei, dazu „abholen“", Object.keys(k));
    /* Das Rendern ist nicht bitgenau wiederholbar (Rundung im Begrenzer) — verglichen wird Probe für Probe mit Toleranz. */
    const r = await rendern(B);
    const proben = b64 => { const buf = Buffer.from(b64, "base64"), a = []; for (let i = 44; i + 1 < buf.length; i += 2) a.push(buf.readInt16LE(i)); return a; };
    const abw = soll.filter(nm => {
      if (!k[nm]) return true;
      const x = proben(k[nm]), y = proben(wav(r[nm]).toString("base64"));
      if (Math.abs(x.length - y.length) > RATE * 0.02) return true;
      let m = 0; for (let i = 0; i < Math.min(x.length, y.length); i++) m = Math.max(m, Math.abs(x[i] - y[i]));
      return m > 64;   /* ≈ −54 dBFS */
    });
    pruef(abw.length === 0, "jede Datei = frisch aus dem Block gerendert (klingt wie der Testknopf)", abw.join(", ") + " — pruefungen/werkzeug/toene-rendern.js --schreiben");
    for (const nm of soll) {
      if (!k[nm]) continue;
      const buf = Buffer.from(k[nm], "base64"), daten = buf.length - 44;
      let spitze = 0; for (let i = 44; i + 1 < buf.length; i += 2) spitze = Math.max(spitze, Math.abs(buf.readInt16LE(i)) / 32767);
      pruef(buf.readUInt32LE(24) === RATE && spitze <= 0.708 && daten / 2 / RATE <= 2.2, `Datei ${nm}: ${(daten / 2 / RATE).toFixed(2)} s, Spitze ${spitze.toFixed(3)}`);
    }
  }

  console.log("\n══ 4 · Board ══");
  {
    const ctx = await browser.newContext({ viewport: { width: 360, height: 800 }, colorScheme: "dark" });
    await ctx.addInitScript(() => {
      Element.prototype.requestFullscreen = () => Promise.resolve();
      try { localStorage.setItem("omoteno-einstellungen", JSON.stringify({ klang: "laut", klangRuf: "piep" })); } catch (e) {}
    });
    const p = await ctx.newPage();
    const pf = []; p.on("pageerror", e => pf.push(e.message));
    await p.route("**/*", r => r.request().url().startsWith("file://") ? r.continue() : r.abort());
    await p.goto("file://" + ADMIN); await p.waitForTimeout(700);
    await p.evaluate(() => { document.getElementById("tor").hidden = true; demoStarten(); const sc = document.getElementById("scharf"); if (sc) sc.hidden = true; });
    await p.waitForTimeout(300);
    const start = await p.evaluate(() => ({ klang: EINST.klang, ruf: EINST.klangRuf }));
    pruef(start.klang === "moderat" && start.ruf === "gleich", "kaputter gespeicherter Klang fällt auf die Vorgabe", start);
    await p.evaluate(() => {
      window.__gespielt = [];
      const echt = tonSpielen;
      window.tonSpielen = function(c, name, laut){ window.__gespielt.push(name); return echt.apply(this, arguments); };
    });
    await p.evaluate(() => tafelZeigen("einstellungen")); await p.waitForTimeout(200);
    const { gruppeZu } = require("./werkzeug/zentrale.js");
    pruef(await gruppeZu(p, "#klangWahl"), "Voraussetzung: Unterseite „Melden“ per Tipp geöffnet");
    for (const k of T.TON_WAHL) {
      await p.click(`#klangWahl [data-klang="${k}"]`);
      await p.waitForTimeout(80);
      const w = await p.evaluate(kk => ({ e: EINST.klang, gedr: document.querySelector(`#klangWahl [data-klang="${kk}"]`).getAttribute("aria-checked"),
        gemerkt: JSON.parse(localStorage.getItem("omoteno-einstellungen")).klang, ton: window.__gespielt.slice(-1)[0], weg: !!tonWerk && tonWerk.state }), k);
      pruef(w.e === k && w.gedr === "true" && w.gemerkt === k, `Tipp auf „${k}“: gewählt und gemerkt`, w);
      pruef(w.ton === k || w.weg !== "running", `… und genau dieser Klang erklingt`, w);
    }
    const masse = await p.evaluate(() => [...document.querySelectorAll("#klangWahl .klang, #klangRufWahl .klang")].map(b => {
      const r = b.getBoundingClientRect(), i = b.querySelector("i"), bb = b.querySelector("b");
      return { h: Math.round(r.height), r: Math.round(r.right), ab: (i && i.scrollWidth > i.clientWidth + 1) || (bb && bb.scrollWidth > bb.clientWidth + 1) };
    }));
    pruef(masse.length === 11 && masse.every(x => x.h >= 44 && x.r <= 360 && !x.ab), "elf Knöpfe (5 + 6) bei 360 px: ≥ 44 px, im Bild, Schrift nicht abgeschnitten", masse);
    pruef(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "kein seitlicher Überlauf bei 360 px");
    /* Servicerufe mit eigenem Klang */
    await p.click('#klangRufWahl [data-klangruf="orbit"]'); await p.waitForTimeout(80);
    const ruf = await p.evaluate(() => {
      window.__gespielt.length = 0; EINST.ruheAn = false; EINST.ton = true; letzterTon = 0;
      if (tonWerk && tonWerk.state !== "running") tonWerk = { state: "running", currentTime: 0, destination: { }, createGain(){ return { gain: {}, connect(){}, disconnect(){} }; },
        createOscillator(){ return { frequency: {}, connect(){}, start(){}, stop(){} }; } };
      meldenGebuendelt({ quelle: "service", tisch: "4" });
      letzterTon = 0; meldenGebuendelt({ quelle: "tisch", tisch: "4" });
      return window.__gespielt.slice();
    });
    pruef(JSON.stringify(ruf) === '["orbit","orbit"]' || ruf[0] === "orbit", "Serviceruf spielt „Orbit“, Bestellung den gewählten Klang", ruf);
    pruef(ruf[1] === T.TON_WAHL[T.TON_WAHL.length - 1] || ruf[1] === "orbit", "… die Bestellung danach den zuletzt gewählten (orbit)", ruf);
    /* Ohne Web Audio: Abholton nimmt seine eigene Datei */
    const datei = await p.evaluate(() => {
      tonWerk = null; if (!tonElement) tonElement = new Audio(); tonElement.play = () => Promise.resolve();
      abholTon(); return tonElement.src === KLAENGE.abholen;
    });
    pruef(datei, "ohne Web Audio spielt der Abholton seine eigene Datei, nicht den Bestellklang");
    pruef(pf.length === 0, "keine Seitenfehler im Board", pf.join(" | "));
    await ctx.close();
  }

  console.log("\n══ 5 · Küche ══");
  {
    const ctx = await browser.newContext();
    await ctx.addInitScript(() => {
      window.__ktx = 0; window.__noten = [];
      const Echt = window.AudioContext;
      window.AudioContext = window.webkitAudioContext = function(){
        window.__ktx++; const c = new Echt(); const alt = c.createOscillator.bind(c);
        c.createOscillator = function(){ const o = alt(); const st = o.start.bind(o); o.start = t => { window.__noten.push({ hz: Math.round(o.frequency.value), art: o.type }); return st(t); }; return o; };
        return c;
      };
    });
    await ctx.addInitScript(() => {
      localStorage.setItem("omoteno-kueche-sitzung", JSON.stringify({ access_token: "t", refresh_token: "r", expires_at: Math.floor(Date.now() / 1000) + 3600 }));
      localStorage.setItem("omoteno-kueche-einstellungen", JSON.stringify({ ton: false }));
    });
    const p = await ctx.newPage();
    const pf = []; p.on("pageerror", e => pf.push(e.message));
    /* Gestellte Gegenstelle wie in pruef-storno.js: angemeldet, ein Betrieb, keine Bons. */
    await p.route("**/*", r => {
      const u = r.request().url(), j = b => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(b) });
      if (u.startsWith("file://")) return r.continue();
      if (u.includes("/auth/")) return j({ access_token: "t", refresh_token: "r", expires_in: 3600, token_type: "bearer", user: { id: "u1" } });
      if (u.includes("/rest/v1/betrieb_mitglieder")) return j([{ betrieb_id: "B1", nutzer_id: "u1", rolle: "inhaber" }]);
      if (u.includes("/rest/v1/betriebe")) return j([{ id: "B1", name: "Prüfhaus", slug: "pruefhaus", bestell_pause: false, bestell_pause_text: "", hub_texte: {} }]);
      return j([]);
    });
    await p.goto("file://" + KUECHE);
    await p.waitForTimeout(1500);
    /* Das Küchenskript ist gekapselt — der Ton wird über den echten Schalter ausgelöst und an der Tonausgabe gemessen. */
    await p.evaluate(() => { window.__noten = []; window.__ktx = 0; });
    await p.click("#einstKnopf"); await p.waitForTimeout(300);
    const da = await p.evaluate(() => !!document.getElementById("eTon"));
    pruef(da, "Voraussetzung: Schalter „Ton bei neuem Bon“ ist da");
    if (da) {
      for (const _ of [1, 2, 3]) { await p.click("#eTon"); await p.waitForTimeout(120); }   /* an, aus, an → zwei Töne */
      const r = await p.evaluate(() => ({ neu: window.__noten.filter(n => n.art === "sine").map(n => n.hz), alle: window.__noten.length, ktx: window.__ktx }));
      pruef([523, 659, 784].every(h => r.neu.includes(h)), "neue Bestellung (Schalter an) spielt „moderat“ (523/659/784 Hz)", r);
      pruef(r.alle === 2 * 9, "zweimal eingeschaltet → zweimal der Klang (je 3 Noten × 3 Stimmen)", r.alle);
      pruef(r.ktx === 1, "EIN Tonkontext für alle Töne der Sitzung (vorher je Ton ein neuer)", r.ktx);
    }
    pruef(pf.length === 0, "keine Seitenfehler in der Küche", pf.join(" | "));
    await ctx.close();
  }

  await browser.close();
  console.log(`\n${n - f} von ${n} Proben grün.`);
  process.exit(f ? 1 : 0);
})();
