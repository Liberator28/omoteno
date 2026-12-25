#!/usr/bin/env node
/* ═══════════════════════════════════════════════════════════════════
   pruef-kunden.js · Kunden aus dem Master (21.12.)
   1 Master-Oberfläche: Formular → vier Schritte mit genau diesen Aufrufen,
     Fehler bleibt stehen und lässt sich wiederholen, Zugänge verteilen.
   2 Naht: Das Markenblatt, das DIE OBERFLÄCHE schickt, läuft in jedem der
     vier Stile durch den echten Bau (bauen.js mit gestellter Datenbank):
     Hub da, Adresse in _redirects, nichts vom Nachbarn darin.
   3 Schlüssel falsch → der Bau bricht ab (vorige Fassung bleibt online).
   Grenze: Netlify, DNS und Supabase Auth sind gestellt.
   ═══════════════════════════════════════════════════════════════════ */
const fs = require("fs"), path = require("path"), http = require("http"), { execFile } = require("child_process"), { chromium } = require("playwright");
const OBEN = path.join(__dirname, ".."); let f = 0, n = 0;
const pruef = (g, t, z) => { n++; if(!g) f++; console.log((g ? "  ok   " : "  FEHL ") + t + (z === undefined ? "" : "  → " + JSON.stringify(z).slice(0, 260))); };
(async () => {
  const br = await chromium.launch(), c = await br.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }), p = await c.newPage(), rufe = [], pf = []; let bauGeht = false;
  if(process.env.LAUT) p.on("console", m => console.log("    ", m.text())); p.on("pageerror", e => pf.push(String(e))); p.on("dialog", d => d.accept());
  /* Gestellte supabase-js: nur, was der Master benutzt. */
  await p.exposeFunction("__ruf", (art, name, w) => { rufe.push([art, name, w]);
    if(name === "master_kunde_anlegen") return { data: { ok: true, id: "cccccccc-0000-4000-8000-000000000001", adresse: w.p_slug + ".omoteno.de" } };
    if(name === "master-zugang") return { data: { ok: true, nutzer_id: "x", vorhanden: false } };
    if(name === "master-kunde") return { data: w.aktion === "bereit" ? { ok: true, netlify: true, hook: false } : w.aktion === "bauen" && !bauGeht ? { ok: false, grund: "einrichtung" } : { ok: true, stand: "wartet", meldung: "noch nicht erreichbar" } };
    if(name === "master_adressen") return { data: [{ adresse: "probe.omoteno.de", betrieb_id: "b1", slug: "probe", eigene: false, stand: "neu" }] };
    if(name === "master_zugaenge") return { data: [{ nutzer_id: "n1", email: "chef@probe.de", betrieb_id: "b1", betrieb_name: "Probe", rolle: "inhaber", bestaetigt: true, gebannt: false }] };
    if(name === "ist_master") return { data: true };
    return { data: [] }; });
  /* Als Startskript, nicht über die Datei: die trägt eine Integritätsprüfung, und die soll greifen. */
  await p.addInitScript(`(function(){
    function q(t){ var o = {}; ["select","gte","eq","neq","order","limit","in","is","not","lt","lte","insert","update","delete","single","maybeSingle"].forEach(function(k){ o[k] = function(){ return o; }; }); o.then = function(a, b){ return Promise.resolve({ data: t === "betriebe" ? [{ id: "b1", name: "Probe", slug: "probe", zustand: "aktiv" }] : [] }).then(a, b); }; return o; }
    window.supabase = { createClient: function(){ return { auth: { getSession: function(){ return Promise.resolve({ data: { session: { user: { email: "ich@omoteno.de", id: "m" } } } }); }, getUser: function(){ return Promise.resolve({ data: { user: { email: "ich@omoteno.de", id: "m" } } }); }, onAuthStateChange: function(){ return { data: { subscription: { unsubscribe: function(){} } } }; }, signOut: function(){ return Promise.resolve({}); } },
      from: q, rpc: function(x, w){ return window.__ruf("rpc", x, w || {}); }, functions: { invoke: function(x, w){ return window.__ruf("fn", x, w.body); } }, channel: function(){ var k = { on: function(){ return k; }, subscribe: function(){ return k; } }; return k; }, removeChannel: function(){}, storage: { from: function(){ return {}; } } }; } }; })();`);
  await p.route("**/*", r => r.request().url().startsWith("file://") && !/supabase-js/.test(r.request().url()) ? r.continue() : r.abort());
  await p.goto("file://" + path.join(OBEN, "seiten", "master.html")); await p.waitForTimeout(900);
  if(!await p.evaluate(() => !document.getElementById("app").classList.contains("hidden"))) await p.evaluate(() => { const e = document.querySelector("#pin-schirm,.pin-schirm"); console.log(e && e.id); });
  const drin = await p.evaluate(() => !document.getElementById("app").classList.contains("hidden")); pruef(drin, "Voraussetzung: Master ist angemeldet"); if(!drin){ await p.screenshot({ path: "/tmp/master.png" }); process.exit(1); }
  const blaetter = {}, stile = ["Hell & warm", "Holzofen", "Bar bei Nacht", "Gold & Rot"];
  for(let i = 0; i < stile.length; i++){
    rufe.length = 0; bauGeht = i > 0;
    await p.click("#kundeNeuBtn"); await p.fill("#kdName", ["Café Übermut", "Forno Rosso", "Nachtbar 7", "Goldener Löffel"][i]);
    if(i === 0){ pruef(await p.inputValue("#kdSlug") === "cafe-uebermut", "die Adresse entsteht aus dem Namen", await p.inputValue("#kdSlug"));
      const m = await p.evaluate(() => [...document.querySelectorAll(".sheet input,.sheet select,.sheet button")].filter(e => e.getClientRects().length).map(e => ({ h: e.getBoundingClientRect().height, s: parseFloat(getComputedStyle(e).fontSize), t: e.tagName, id: e.id })).filter(x => x.h < 44 || (x.t !== "BUTTON" && x.s < 16))); pruef(!m.length && await p.evaluate(() => document.querySelector(".sheet").scrollWidth <= innerWidth), "Felder ≥ 44 px, Schrift ≥ 16 px, kein Überlauf", m);
      await p.click("#kdLos"); pruef(/E-Mail/.test(await p.textContent("#kdMeldung")) && !rufe.some(x => x[1] === "master_kunde_anlegen"), "ohne E-Mail: Satz, kein Aufruf"); if(process.env.FOTO) await p.screenshot({ path: process.env.FOTO }); }
    await p.click('[data-stil="' + stile[i] + '"]'); await p.fill("#kdMail", "Chef@Haus.de"); await p.fill("#kdOrt", "35037 Marburg"); await p.click("#kdLos"); await p.waitForTimeout(500);
    const an = rufe.find(x => x[1] === "master_kunde_anlegen"); blaetter[an[2].p_slug] = an[2].p_markenblatt;
    if(i === 0){ const s = await p.evaluate(() => [...document.querySelectorAll(".kd-schritt")].map(e => e.dataset.s)); pruef(JSON.stringify(s) === '["ok","ok","fehler","ok"]', "Bau scheitert: nur dieser Schritt steht auf Fehler", s);
      const z = rufe.find(x => x[1] === "master-zugang")[2]; pruef(z.betrieb_id === "cccccccc-0000-4000-8000-000000000001" && z.rolle === "inhaber" && z.email === "chef@haus.de" && z.passwort.length === 14, "Zugang für genau diesen Betrieb");
      pruef((await p.textContent("#kdText")).includes(z.passwort) && (await p.textContent("#kdText")).includes("https://cafe-uebermut.omoteno.de"), "Text für den Kunden mit Adresse und Passwort"); if(process.env.FOTO) await p.screenshot({ path: process.env.FOTO.replace(".png", "2.png") });
      bauGeht = true; rufe.length = 0; await p.click("#kdNochmal"); await p.waitForTimeout(400); const w = rufe.filter(x => x[1] !== "master_adressen" && !/^master_(zug|al|ke|ki)/.test(x[1])).map(x => x[1] + ":" + (x[2].aktion || "")); pruef(w.length === 1 && w[0] === "master-kunde:bauen", "„wiederholen“ macht nur den offenen Schritt", w); }
    await p.click("#kdZu"); }
  rufe.length = 0; await p.click("#zugaengeListe [data-zugang]"); await p.selectOption("#zgR", "kueche"); await p.click('[data-zg="rolle"]'); await p.click('[data-zg="sperren"]'); await p.waitForTimeout(200);
  const zr = rufe.filter(x => x[1] === "master-zugang").map(x => x[2]); pruef(zr.length === 2 && zr[0].rolle === "kueche" && zr[0].nutzer_id === "n1" && zr[1].an === true, "Zugang: Rolle ändern und sperren", zr); await p.click("#zgZu");
  await p.click("#betriebeListe .b-name"); await p.waitForTimeout(300); pruef(/probe\.omoteno\.de/.test(await p.textContent("#kdAdressen")), "Kunde zeigt seine Adressen"); pruef(!pf.length, "kein Fehler im Master", pf); await br.close();

  /* 2 · echter Bau */
  let gut = true; const srv = http.createServer((q, a) => { let b = ""; q.on("data", d => b += d).on("end", () => { a.setHeader("content-type", "application/json"); const k = JSON.parse(b || "{}").p_schluessel;
    a.end(JSON.stringify(gut && k === "richtig" ? { ok: true, kunden: Object.keys(blaetter).map(s => ({ slug: s, markenblatt: blaetter[s], adressen: [s + ".omoteno.de"] })).concat([{ slug: "kaputt", markenblatt: { version: 1, farben: {}, betrieb: { slug: "kaputt" } }, adressen: ["kaputt.omoteno.de"] }]) } : { ok: false, grund: "schluessel" })); }); }).listen(0);
  const bau = key => new Promise(r => execFile(process.execPath, [path.join(OBEN, "erzeuger", "bauen.js")], { env: { ...process.env, OMOTENO_BAU: key, OMOTENO_DB_ADRESSE: "http://127.0.0.1:" + srv.address().port }, maxBuffer: 1e8 }, (e, o, er) => r({ code: e ? e.code : 0, aus: o + er })));
  const b1 = await bau("richtig"); pruef(b1.code === 0, "der Bau läuft durch", b1.code ? b1.aus.slice(-300) : undefined);
  const red = fs.readFileSync(path.join(OBEN, "oeffentlich", "_redirects"), "utf8");
  for(const s of Object.keys(blaetter)){ const d = path.join(OBEN, "oeffentlich", "h", s, "index.html"), da = fs.existsSync(d), t = da ? fs.readFileSync(d, "utf8") : "";
    pruef(da && red.includes("https://" + s + ".omoteno.de/*  /h/" + s + "/:splat  200!") && red.includes("https://" + s + ".omoteno.de/admin*  https://omoteno.de/admin  301!"), s + ": Hub gebaut, Adresse zeigt darauf", da ? undefined : (b1.aus.match(new RegExp("ACHTUNG: " + s + ".*")) || [""])[0]);
    if(da) pruef(t.includes(blaetter[s].betrieb.name) && !/<title>[^<]*Choco/.test(t) && new RegExp("slug[\"']?\\s*:\\s*[\"']" + s + "[\"']").test(t), s + ": eigener Name, Merkmal für master-kunde da"); }
  pruef(/ACHTUNG: kaputt/.test(b1.aus) && !red.includes("kaputt.omoteno.de") && fs.existsSync(path.join(OBEN, "oeffentlich", "h", "chocolamour", "index.html")), "ein ungültiges Markenblatt wird laut übersprungen, die anderen Häuser stehen");
  gut = false; const b2 = await bau("falsch"); pruef(b2.code === 1 && /nichts ausgeliefert/.test(b2.aus), "falscher Schlüssel → Abbruch statt Ausfall der Kunden");
  for(const s of Object.keys(blaetter)) if(process.env.BEHALTEN !== "1") fs.rmSync(path.join(OBEN, "dist", s), { recursive: true, force: true });
  srv.close(); console.log(f ? "\n" + f + " Fehler" : "\nAlle " + n + " Proben grün."); process.exit(f ? 1 : 0);
})();
