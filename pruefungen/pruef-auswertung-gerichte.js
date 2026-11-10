/* ═══════════════════════════════════════════════════════════════════
   PRÜFUNG · Auswertung je Gericht, Rezept-Assistent, rechnerische Prüfung, Aufgabe ans Team (10.11.)

     NODE_PATH=$(npm root -g) node pruefungen/pruef-auswertung-gerichte.js
     ADMIN_DATEI=<kopie> … für Gegenbeweise

   Über den echten Weg (§8.1i): ein gestelltes `db` antwortet auf betrieb_mitglieder, meine_rechte, gerichte,
   bestellungen (Zeitfenster wie PostgREST), rezepturen, artikel, artikel_preise, lieferanten und die RPCs; dann läuft
   betriebWaehlen() und der Reiter „Zahlen“ wird über den echten Knopf geöffnet. Jeder Schreibweg wird mitgeschrieben.

   1  Liste: JEDES Gericht der Karte genau einmal (zweite Quelle: die Karte, nicht die Bestellungen, §8.1b), Zahlen
      aus eigener Rechnung über die gestellten Bestellungen (storniert, markiert, Serviceruf zählen nicht), nie bestellte
      mit 0, Gericht nur in Bestellungen „nicht mehr in der Karte“, Zeitraum ändert die Zahlen, Filter und Sortierung,
      Pillen, CSV mit 0-Zeilen, Befund „nie bestellt“ führt in den Filter.
   2  Blatt: Preis „13,90“ → GENAU {preis, geaendert} an dieses Gericht und diesen Betrieb; 0 Zeilen → Satz, Preis
      bleibt; rechnerische Prüfung je Regel mit Gegenfall; Aufgabe ans Team: erster Tipp sendet nichts, zweiter genau
      teamziel_speichern, dann teamziel_freigeben (Parameter = Signatur der Migration).
   3  Assistent: Vorschläge, kein Vorschlag setzt etwas von selbst und nichts wird gesendet, Grundrezept bildet auf
      die eigenen Artikel ab (Vollmilch vor Hafermilch), Fehlendes bleibt markiert und geht nie hinaus, Vorschau =
      Rechnung von gericht_kosten_portion (mit Verlust), Speichern = Signatur, danach neu gelesen, Gründe als Satz.
   4  Rechte: Team und Manager ohne „Einkauf und Kalkulation“ holen keine Rezepte/Artikel/Preise und zeigen keine.
   5  Maße: 360/1280 px hell und dunkel, kein Überlauf, Tapflächen ≥ 44 px, Felder 16 px, Schrift ≥ 4,5:1.
   ═══════════════════════════════════════════════════════════════════ */
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const OBEN = path.join(__dirname, "..");
const ADMIN = process.env.ADMIN_DATEI || path.join(OBEN, "seiten", "admin.html");
const MIG_E3 = path.join(OBEN, "datenbank", "migration-einkauf-e3.sql");
const MIG_ZR = path.join(OBEN, "datenbank", "migration-zugriffsrechte.sql");

let n = 0, f = 0;
const pruef = (gut, text, mehr) => { n++; if(!gut) f++;
  console.log((gut ? "  ok   " : "  FEHL ") + text + (mehr !== undefined ? "  → " + String(mehr).slice(0, 300) : "")); };

const ALLE = { kennzahlen_tag:true, berichte_view:true, berichte_export:true, kosten_view:true, finanz_export:true, ziele_edit:true, ziele_approve:true };
const KEINE = { kennzahlen_tag:false, berichte_view:false, berichte_export:false, kosten_view:false, finanz_export:false, ziele_edit:false, ziele_approve:false };

const GERICHTE = [
  { id:"g1", betrieb_id:"b-a", name:"Cappuccino", kategorie:"Kaffee", karte:"Karte", preis:3.8, verfuegbar:true, veg:true, vegan:false, beschreibung:"" },
  { id:"g2", betrieb_id:"b-a", name:"Burger Classic", kategorie:"Burger", karte:"Karte", preis:12.5, verfuegbar:true, beschreibung:"Rind, Cheddar" },
  { id:"g3", betrieb_id:"b-a", name:"Veggie Bowl", kategorie:"Bowls", karte:"Karte", preis:11.9, verfuegbar:true, veg:true, vegan:true, beschreibung:"Reis, Avocado" },
  { id:"g4", betrieb_id:"b-a", name:"Quinoa Salat", kategorie:"Salate", karte:"Karte", preis:9.5, verfuegbar:true, beschreibung:"" },
  { id:"g5", betrieb_id:"b-a", name:"Matcha Latte", kategorie:"Kaffee", karte:"Karte", preis:4.5, verfuegbar:true, beschreibung:"" }
];
const ARTIKEL = [
  ["a-milch", "Vollmilch 3,5 %", "ml"], ["a-hafer", "Hafermilch", "ml"], ["a-kaffee", "Kaffeebohnen Espresso", "g"],
  ["a-bun", "Burger Bun", "stk"], ["a-hack", "Rinderhack", "g"], ["a-cheddar", "Cheddar", "g"], ["a-reis", "Basmati Reis", "g"],
  ["a-feta", "Feta", "g"], ["a-tomate", "Tomaten", "g"], ["a-mozz", "Mozzarella", "g"]
].map(([id, name, e]) => ({ id, name, kategorie:null, basiseinheit:e, aktiv:true }));
const P = (artikel_id, preis_basis, belegdatum, lieferant_id, i) => ({ artikel_id, preis_basis, belegdatum, lieferant_id: lieferant_id || "l1",
  freigegeben_am: belegdatum + "T10:00:00Z", pos:1, position_id:"p" + i });
const PREISE = [  // neu → alt, wie die Abfrage sortiert
  P("a-hack", 0.0132, "2026-11-05", "l2", 1), P("a-cheddar", 0.0120, "2026-11-05", "l1", 2), P("a-mozz", 0.009, "2026-11-04", "l1", 3),
  P("a-tomate", 0.003, "2026-11-04", "l1", 4), P("a-milch", 0.0011, "2026-11-03", "l1", 5), P("a-kaffee", 0.025, "2026-11-03", "l1", 6),
  P("a-mozz", 0.009, "2026-10-28", "l1", 7), P("a-tomate", 0.003, "2026-10-28", "l1", 8), P("a-bun", 0.45, "2026-10-25", "l1", 9),
  P("a-reis", 0.004, "2026-10-25", "l1", 10), P("a-hafer", 0.0019, "2026-10-25", "l1", 11), P("a-hack", 0.0110, "2026-10-20", "l2", 12),
  P("a-cheddar", 0.0118, "2026-10-20", "l1", 13), P("a-mozz", 0.009, "2026-10-12", "l1", 14), P("a-tomate", 0.003, "2026-10-12", "l1", 15),
  P("a-mozz", 0.009, "2026-10-01", "l1", 16)
];
const REZ = [
  { id:"r1", gericht_id:"g1", gueltig_ab:"2026-10-01T00:00:00Z", portionen:1, mwst:7, notiz:null,
    rezepturpositionen:[{ artikel_id:"a-milch", menge_basis:150, verlust_prozent:0 }, { artikel_id:"a-kaffee", menge_basis:9, verlust_prozent:0 }] },
  { id:"r2", gericht_id:"g2", gueltig_ab:"2026-10-01T00:00:00Z", portionen:1, mwst:7, notiz:null,
    rezepturpositionen:[{ artikel_id:"a-bun", menge_basis:1, verlust_prozent:0 }, { artikel_id:"a-hack", menge_basis:180, verlust_prozent:0 }, { artikel_id:"a-cheddar", menge_basis:25, verlust_prozent:0 }] },
  { id:"r3", gericht_id:"g3", gueltig_ab:"2026-10-01T00:00:00Z", portionen:1, mwst:7, notiz:null,
    rezepturpositionen:[{ artikel_id:"a-reis", menge_basis:120, verlust_prozent:0 }, { artikel_id:"a-hafer", menge_basis:50, verlust_prozent:0 }, { artikel_id:"a-feta", menge_basis:30, verlust_prozent:0 }] }
];
const KALK = [
  { gericht_id:"g1", name:"Cappuccino", kategorie:"Kaffee", karte:"Karte", preis:3.8, aktionspreis:null, rezeptur_id:"r1", gueltig_ab:"2026-10-01", mwst:7, portionen:1, kosten:0.39, positionen:2, ohne_preis:0, wareneinsatz:0.1098, wareneinsatz_aktion:null },
  { gericht_id:"g2", name:"Burger Classic", kategorie:"Burger", karte:"Karte", preis:12.5, aktionspreis:null, rezeptur_id:"r2", gueltig_ab:"2026-10-01", mwst:7, portionen:1, kosten:3.1260, positionen:3, ohne_preis:0, wareneinsatz:0.4111, wareneinsatz_aktion:null },
  { gericht_id:"g3", name:"Veggie Bowl", kategorie:"Bowls", karte:"Karte", preis:11.9, aktionspreis:null, rezeptur_id:"r3", gueltig_ab:"2026-10-01", mwst:7, portionen:1, kosten:0.575, positionen:3, ohne_preis:1, wareneinsatz:0.0517, wareneinsatz_aktion:null },
  { gericht_id:"g4", name:"Quinoa Salat", kategorie:"Salate", karte:"Karte", preis:9.5, aktionspreis:null, rezeptur_id:null, gueltig_ab:null, mwst:null, portionen:null, kosten:null, positionen:0, ohne_preis:0, wareneinsatz:null, wareneinsatz_aktion:null },
  { gericht_id:"g5", name:"Matcha Latte", kategorie:"Kaffee", karte:"Karte", preis:4.5, aktionspreis:null, rezeptur_id:null, gueltig_ab:null, mwst:null, portionen:null, kosten:null, positionen:0, ohne_preis:0, wareneinsatz:null, wareneinsatz_aktion:null }
];

/* Gestelltes Supabase — läuft IM Browser. Filter (eq/gte/lt) werden mitgeschrieben und, wo es zählt, angewandt. */
function stelleDb(cfg){
  window.__rpc = []; window.__abfragen = []; window.__schreib = [];
  window.__cfg = cfg;
  const jetzt = Date.now(), heute0 = new Date(); heute0.setHours(0, 0, 0, 0);
  const heute = h => new Date(Math.max(jetzt - 60000 * h, heute0.getTime() + 1000 * h)).toISOString();
  const tageVor = t => new Date(heute0.getTime() - t * 864e5 + 12 * 3600e3).toISOString();
  const B = (id, zeit, quelle, status, pos, pruefen) => ({ id, betrieb_id:"b-a", quelle, status, summe:pos.reduce((a, p) => a + p.menge * p.preis, 0),
    liefergebuehr:0, rabatt_betrag:0, zeitpunkt:zeit, positionen:pos, pruefen:!!pruefen });
  window.__BEST = [
    B("o1", heute(1), "tisch", "fertig", [{ name:"Cappuccino", menge:3, preis:3.8 }, { name:"Burger Classic", menge:1, preis:12.5 }]),
    B("o2", heute(2), "tisch", "neu", [{ name:"Burger Classic", menge:2, preis:12.5 }, { name:"Alte Waffel (Sahne)", menge:1, preis:5 }]),
    B("o3", heute(3), "tisch", "storniert", [{ name:"Quinoa Salat", menge:5, preis:9.5 }]),
    B("o4", heute(4), "service", "neu", [{ name:"Quinoa Salat", menge:1, preis:0 }]),
    B("o5", tageVor(10), "tisch", "fertig", [{ name:"Veggie Bowl", menge:2, preis:11.9 }]),
    B("o6", heute(5), "tisch", "neu", [{ name:"Matcha Latte", menge:1, preis:4.5 }], true)
  ];
  function rpcAntwort(name, args){
    window.__rpc.push({ name, args: JSON.parse(JSON.stringify(args || {})) });
    const c = window.__cfg;
    if(c.rpcFehler && c.rpcFehler.includes(name)) return { data:null, error:{ message:"Could not find the function public." + name, code:"PGRST202" } };
    if(c.queue && c.queue[name] && c.queue[name].length) return { data:c.queue[name].shift(), error:null };
    if(name === "meine_rechte") return { data:{ rolle:c.rolle, rechte:c.rechte }, error:null };
    if(name === "gericht_kalkulation") return { data:window.__KALK, error:null };
    if(name === "rezeptur_speichern") return { data:{ ok:true, id:"r-neu" }, error:null };
    if(name === "teamziel_speichern") return { data:{ ok:true, id:"z1" }, error:null };
    if(name === "teamziel_freigeben") return { data:{ ok:true }, error:null };
    if(name === "teamziele_stand") return { data:{ ok:true, darf:{ edit:true, approve:true }, ziele:[], erfolge:[] }, error:null };
    return { data:null, error:null };
  }
  function kette(tab){
    const z = { tab, op:"select", daten:null, einzeln:false, select:null, eq:[], gte:[], lt:[] };
    const p = new Proxy(function(){}, {
      get(_, k){
        if(k === "then") return (res, rej) => {
          if(z.op !== "select"){
            window.__schreib.push({ tab:z.tab, op:z.op, daten:JSON.parse(JSON.stringify(z.daten)), eq:z.eq.slice(), select:z.select });
            if(z.tab === "gerichte" && z.op === "update")
              return res({ data: window.__cfg.nullZeilen ? [] : [{ id:(z.eq.find(e => e[0] === "id") || [])[1] }], error:null });
            return res({ data:null, error:null });
          }
          window.__abfragen.push({ tab:z.tab, select:z.select, eq:z.eq.slice() });
          const c = window.__cfg;
          if(c.tabFehler && c.tabFehler.includes(z.tab)) return res({ data:null, error:{ message:'relation "public.' + z.tab + '" does not exist', code:"42P01" } });
          if(z.tab === "betrieb_mitglieder")
            return res({ data:[{ rolle:c.rolle, betriebe:{ id:"b-a", slug:"b-a", name:"Probehaus", bestell_pause:false, hub_texte:{} } }], error:null });
          if(z.tab === "gerichte") return res({ data:JSON.parse(JSON.stringify(window.__GERICHTE)), error:null });
          if(z.tab === "bestellungen"){
            const von = z.gte.find(x => x[0] === "zeitpunkt"), bis = z.lt.find(x => x[0] === "zeitpunkt");
            return res({ data:window.__BEST.filter(b => (!von || b.zeitpunkt >= von[1]) && (!bis || b.zeitpunkt < bis[1])), error:null });
          }
          if(z.tab === "betriebe"){
            const zeile = { ziele:{}, organisation_id:"org-1" };
            return res({ data: z.einzeln ? zeile : [zeile], error:null });
          }
          if(z.tab === "rezepturen") return res({ data:JSON.parse(JSON.stringify(window.__REZ)), error:null });
          if(z.tab === "artikel") return res({ data:JSON.parse(JSON.stringify(window.__ARTIKEL)), error:null });
          if(z.tab === "artikel_preise") return res({ data:JSON.parse(JSON.stringify(window.__PREISE)), error:null });
          if(z.tab === "lieferanten") return res({ data:[{ id:"l1", name:"Großhandel Probe" }, { id:"l2", name:"Metzgerei Probe" }], error:null });
          return res({ data: z.einzeln ? null : [], error:null });
        };
        return (...a) => {
          if(["update", "insert", "upsert", "delete"].includes(k)){ z.op = k; z.daten = a[0]; }
          if(k === "select") z.select = a[0];
          if(k === "eq") z.eq.push([a[0], a[1]]);
          if(k === "gte") z.gte.push([a[0], a[1]]);
          if(k === "lt") z.lt.push([a[0], a[1]]);
          if(k === "maybeSingle" || k === "single") z.einzeln = true;
          return p;
        };
      },
      apply(){ return p; }
    });
    return p;
  }
  db = {
    from:kette, rpc:(name, args) => Promise.resolve(rpcAntwort(name, args)),
    channel:() => kette("kanal"), removeChannel:async () => {},
    storage:{ from:() => kette("speicher") }, functions:{ invoke:async () => ({ data:null, error:null }) },
    auth:{ getSession:async () => ({ data:{ session:null } }), getUser:async () => ({ data:{ user:{ id:"u1", email:"probe@example.org" } } }),
      onAuthStateChange:() => ({ data:{ subscription:{ unsubscribe(){} } } }) }
  };
  demo = false;
}

async function oeffnen(br, cfg, opt){
  opt = opt || {};
  const ctx = await br.newContext({ viewport:{ width:opt.breite || 390, height:900 }, acceptDownloads:true, colorScheme:opt.dunkel ? "dark" : "light" });
  const seite = await ctx.newPage();
  const fehler = [];
  seite.on("pageerror", e => fehler.push(String(e).slice(0, 200)));
  await seite.route("**/*", r => r.request().url().startsWith("file://") ? r.continue() : r.abort());
  await seite.goto("file://" + ADMIN);
  await seite.waitForTimeout(600);
  const scharf = await seite.$("#scharfJetzt");
  if(scharf && await seite.isVisible("#scharf")){ await scharf.click(); await seite.waitForTimeout(150); }
  await seite.evaluate(([G, A, PR, R, K]) => { window.__GERICHTE = G; window.__ARTIKEL = A; window.__PREISE = PR; window.__REZ = R; window.__KALK = K; },
    [GERICHTE, ARTIKEL, PREISE, REZ, KALK]);
  await seite.evaluate(stelleDb, cfg);
  await seite.evaluate(async hell => {
    document.getElementById("tor").hidden = true;
    try{ localStorage.setItem(merkSchluessel(), "b-a"); }catch(e){}
    if(typeof hell === "boolean") document.body.classList.toggle("hell", hell);
    await betriebWaehlen();
  }, opt.hell);
  await seite.waitForTimeout(400);
  await seite.evaluate(() => { const k = document.querySelector('[data-tafel="auswertung"]'); if(k) k.click(); });
  await seite.waitForTimeout(700);
  return { ctx, seite, fehler };
}
const zeit = async (s, z) => { await s.click('[data-zeitraum="' + z + '"]'); await s.waitForTimeout(700); };
const liste = s => s.evaluate(() => [...document.querySelectorAll("#awRenner .aw-gericht")].map(b => ({
  name:b.dataset.awGericht, zahl:parseInt(b.querySelector(".aw-zahl").textContent, 10), text:b.textContent.replace(/\s+/g, " ").trim(),
  pille:(b.querySelector(".aw-pille") || {}).textContent || "" })));
const alleZeigen = async s => { if(await s.evaluate(() => { const a = document.getElementById("awAlle"); return a && !a.hidden && /Alle/.test(a.textContent); })) { await s.click("#awAlle"); await s.waitForTimeout(200); } };
async function filter(s, k){ await s.click('#awFilter [data-aw-filter="' + k + '"]'); await s.waitForTimeout(250); await alleZeigen(s); return liste(s); }
async function blatt(s, name){
  if(await s.evaluate(() => !document.getElementById("awBlatt").hidden)){ await s.evaluate(() => awBlattZu()); await s.waitForTimeout(500); }
  await s.evaluate(n => { const b = [...document.querySelectorAll("#awRenner .aw-gericht")].find(x => x.dataset.awGericht === n); if(b) b.scrollIntoView({ block:"center" }); }, name);
  await s.click('#awRenner .aw-gericht[data-aw-gericht="' + name + '"]');
  await s.waitForTimeout(450);
}
const blattText = s => s.evaluate(() => document.getElementById("awBlattInhalt").textContent.replace(/\s+/g, " "));
const klick = async (s, sel) => { await s.evaluate(q => { const e = document.querySelector(q); if(e) e.scrollIntoView({ block:"center" }); }, sel); await s.click(sel); await s.waitForTimeout(300); };

/* eigene Rechnung über die gestellten Bestellungen — zweite Quelle, unabhängig von awAuswerten */
function erwartet(best, vonMs){
  const z = {};
  best.filter(b => new Date(b.zeitpunkt).getTime() >= vonMs && !["storniert", "abgelehnt"].includes(b.status) && !b.pruefen && b.quelle !== "service")
    .forEach(b => b.positionen.forEach(p => { const nm = p.name.replace(/\s*\(.*\)$/, "").trim(); z[nm] = (z[nm] || 0) + p.menge; }));
  return z;
}

(async () => {
  const br = await chromium.launch();
  const mig = fs.readFileSync(MIG_E3, "utf8"), migZr = fs.readFileSync(MIG_ZR, "utf8"), admin = fs.readFileSync(ADMIN, "utf8");

  /* ══ 0 · Nähte als Quelltext ══ */
  console.log("\n══ Nähte ══");
  const sig = (q, name) => { const m = q.match(new RegExp("function public\\." + name + "\\(([^)]*)\\)")); return m ? m[1].split(",").map(x => x.trim().split(/\s+/)[0]) : []; };
  const sigRez = sig(mig, "rezeptur_speichern"), sigZiel = sig(migZr, "teamziel_speichern"), sigFrei = sig(migZr, "teamziel_freigeben");
  pruef(sigRez.join() === "p_gericht,p_positionen,p_portionen,p_mwst,p_notiz", "Signatur rezeptur_speichern gelesen", sigRez.join());
  const felder = [...new Set([...mig.slice(mig.indexOf("function public.rezeptur_speichern"), mig.indexOf("function public.gericht_kosten_portion"))
    .matchAll(/'feld', '([a-z_]+)'/g)].map(m => m[1]))];
  const gruende = [...new Set([...mig.slice(mig.indexOf("function public.rezeptur_speichern"), mig.indexOf("function public.gericht_kosten_portion"))
    .matchAll(/'grund', '([a-z_]+)'/g)].map(m => m[1]))];
  const feldSaetze = await (async () => { const m = admin.match(/const AW_REZ_FELD = \{([\s\S]*?)\};/); return m ? [...m[1].matchAll(/(\w+):"/g)].map(x => x[1]) : []; })();
  const grundSaetze = (() => { const m = admin.match(/const AW_REZ_GRUENDE = \{([\s\S]*?)\};/); return m ? [...m[1].matchAll(/(\w+):\s*"/g)].map(x => x[1]) : []; })();
  pruef(felder.length >= 4 && felder.every(x => feldSaetze.includes(x)), "jedes 'feld' von rezeptur_speichern hat im Board einen Satz", felder.join(",") + " / " + feldSaetze.join(","));
  pruef(gruende.length >= 4 && gruende.every(x => x === "position" || grundSaetze.includes(x)), "jeder 'grund' von rezeptur_speichern hat einen Satz", gruende.join(",") + " / " + grundSaetze.join(","));

  /* ══ 1 · Liste ══ */
  console.log("\n══ Liste ══");
  let x = await oeffnen(br, { rolle:"inhaber", rechte:ALLE });
  let s = x.seite;
  const best = await s.evaluate(() => window.__BEST);
  await alleZeigen(s);
  let l = await liste(s);
  const heute0 = new Date(); heute0.setHours(0, 0, 0, 0);
  let soll = erwartet(best, heute0.getTime());
  const namenKarte = GERICHTE.map(g => g.name);
  pruef(namenKarte.every(nm => l.filter(z => z.name === nm).length === 1), "Heute: jedes Gericht der Karte genau einmal in der Liste", l.map(z => z.name).join(", "));
  pruef(l.every(z => z.zahl === (soll[z.name] || 0)), "Heute: Zahlen = eigene Rechnung (storniert, markiert, Serviceruf zählen nicht)",
    l.map(z => z.name + " " + z.zahl + "/" + (soll[z.name] || 0)).join(", "));
  pruef((l.find(z => z.name === "Quinoa Salat") || {}).zahl === 0, "Voraussetzung: der stornierte Quinoa Salat (5×) zählt 0");
  const waffel = l.find(z => z.name === "Alte Waffel");
  pruef(!!waffel && /nicht mehr in der Karte/.test(waffel.text), "Gericht nur in Bestellungen: „nicht mehr in der Karte“", waffel && waffel.text);
  pruef(l[0].name === "Burger Classic" || l[0].name === "Cappuccino", "Sortierung Stück: meistbestelltes zuerst", l.map(z => z.zahl).join(","));
  pruef(l.map(z => z.zahl).every((v, i, a) => !i || a[i - 1] >= v), "Sortierung Stück fallend", l.map(z => z.zahl).join(","));
  const pille = nm => (l.find(z => z.name === nm) || { pille:"" }).pille;
  pruef(/Einsatz 41,1 %/.test(pille("Burger Classic")) && /Kein Rezept/.test(pille("Quinoa Salat")),
    "Pillen: Wareneinsatz aus gericht_kalkulation, „Kein Rezept“ ohne Rezept", l.map(z => z.name + ":" + z.pille).join(" | "));
  pruef(!!waffel && !/Einsatz|Kein Rezept/.test(waffel.pille), "Gericht außerhalb der Karte trägt keine Pille");

  const nie = await filter(s, "nie");
  pruef(nie.map(z => z.name).sort().join() === ["Matcha Latte", "Quinoa Salat", "Veggie Bowl"].join(), "Filter „Nie bestellt“ (heute): genau die Karten-Gerichte mit 0", nie.map(z => z.name).join());
  const ohne = await filter(s, "ohne");
  pruef(ohne.map(z => z.name).sort().join() === "Matcha Latte,Quinoa Salat", "Filter „Ohne Rezept“", ohne.map(z => z.name).join());
  const hoch = await filter(s, "hoch");
  pruef(hoch.map(z => z.name).join() === "Burger Classic", "Filter „Einsatz über 35 %“", hoch.map(z => z.name).join());
  const renner = await filter(s, "renner");
  pruef(renner.length >= 1 && renner.every(z => z.zahl === Math.max(...l.map(y => y.zahl))), "Filter „Renner“: das obere Viertel", renner.map(z => z.name + z.zahl).join());
  const wenig = await filter(s, "wenig");
  pruef(wenig.length >= 1 && wenig.every(z => z.zahl > 0 && z.zahl === Math.min(...l.filter(y => y.zahl > 0).map(y => y.zahl))), "Filter „Wenig bestellt“: das untere Viertel, ohne Nullen", wenig.map(z => z.name + z.zahl).join());
  const zahlen = await s.evaluate(() => Object.fromEntries([...document.querySelectorAll("#awFilter [data-aw-filter]")].map(b => [b.dataset.awFilter, +b.querySelector("small").textContent])));
  pruef(zahlen.nie === 3 && zahlen.ohne === 2 && zahlen.alle === 6, "Chips nennen ihre Anzahl", JSON.stringify(zahlen));
  await filter(s, "alle");
  await s.click('#awNach [data-nach="name"]'); await s.waitForTimeout(200);
  l = await liste(s);
  const sortiert = l.map(z => z.name).slice().sort((a, b) => a.localeCompare(b, "de"));
  pruef(l.map(z => z.name).join() === sortiert.join(), "Sortierung A–Z", l.map(z => z.name).join());
  await s.click('#awNach [data-nach="we"]'); await s.waitForTimeout(200);
  l = await liste(s);
  pruef(l[0].name === "Burger Classic" && l[1].name === "Cappuccino", "Sortierung Einsatz: höchster Wareneinsatz zuerst", l.map(z => z.name).join());
  await s.click('#awNach [data-nach="stueck"]'); await s.waitForTimeout(200);

  await zeit(s, "monat"); await alleZeigen(s);
  l = await liste(s);
  soll = erwartet(best, heute0.getTime() - 29 * 864e5);
  pruef((l.find(z => z.name === "Veggie Bowl") || {}).zahl === 2 && l.every(z => z.zahl === (soll[z.name] || 0)), "30 Tage: Zahlen = eigene Rechnung (Veggie Bowl vor 10 Tagen zählt)",
    l.map(z => z.name + " " + z.zahl).join(", "));
  const befundNie = await s.evaluate(() => { const b = document.querySelector('#awBefunde [data-aw-tun="liste-nie"]'); return b ? b.textContent : null; });
  /* Der Befund verlangt ≥ AW_NIE_MIN Bestellungen — mit 4 echten nicht; die Liste trägt die Aussage trotzdem. */
  pruef(befundNie === null || /zeigen/.test(befundNie), "Befund „nie bestellt“ führt (wenn da) in den Filter", befundNie);
  const csv = await s.evaluate(() => awCsv("gerichte"));
  const zeilenCsv = csv.trim().split(/\r\n/);
  pruef(/In der Karte/.test(zeilenCsv[0]) && zeilenCsv.some(z => /^Quinoa Salat;0;0,00;/.test(z)) && zeilenCsv.some(z => /^Alte Waffel;1;.*;nein$/.test(z)),
    "CSV „Gerichte“ enthält nie bestellte (0) und markiert, was nicht mehr in der Karte steht", zeilenCsv.slice(0, 3).join(" | "));
  pruef(!x.fehler.length, "keine Laufzeitfehler (Liste)", x.fehler.join(" | "));

  /* ══ 2 · Blatt ══ */
  console.log("\n══ Blatt ══");
  await zeit(s, "woche"); await alleZeigen(s);
  await blatt(s, "Burger Classic");
  let t = await blattText(s);
  pruef(/Wareneinsatz 41,1 % — über 35 %/.test(t), "Prüfung: Wareneinsatz über 35 % genannt", t.slice(0, 200));
  pruef(/Rinderhack: Einkaufspreis \+20 % seit der Rechnung davor \(Rechnung vom 5\.11\.2026, Metzgerei Probe\)/.test(t), "Prüfung: Preissprung +20 % mit Datum und Lieferant");
  pruef(!/Cheddar: Einkaufspreis/.test(t), "Gegenfall: Cheddar +1,7 % ist kein Preissprung");
  pruef(/Kosten je Portion/.test(t) && /Burger Bun/.test(t) && /180 g/.test(t), "Rezept mit Zutaten und Menge im Blatt");
  /* Preis */
  await s.fill("#awPreisFeld", "13,90"); await s.waitForTimeout(150);
  const wirkung = await s.textContent("#awPreisWirkung");
  pruef(/Wareneinsatz 24,1 %/.test(wirkung), "Tippen zeigt den Wareneinsatz zum neuen Preis (3,126 € / 13,90 € netto)", wirkung);
  const schreibVor = await s.evaluate(() => window.__schreib.length);
  await klick(s, '#awBlatt [data-aw-tun="preis"]'); await s.waitForTimeout(400);
  const w = await s.evaluate(() => window.__schreib.filter(z => z.tab === "gerichte"));
  const w1 = w[w.length - 1];
  pruef(w.length === 1 && w1 && w1.op === "update" && Object.keys(w1.daten).sort().join() === "geaendert,preis" && w1.daten.preis === 13.9,
    "Preis schreibt GENAU {preis, geaendert} mit 13.9", w1 && JSON.stringify(w1.daten));
  pruef(w1 && JSON.stringify(w1.eq) === JSON.stringify([["id", "g2"], ["betrieb_id", "b-a"]]) && w1.select === "id", "… nur an dieses Gericht und diesen Betrieb, mit Zeilenzahl", w1 && JSON.stringify(w1.eq));
  pruef(await s.evaluate(() => gerichte.find(g => g.id === "g2").preis === 13.9), "Preis im Board übernommen");
  pruef(schreibVor === 0, "Voraussetzung: vorher wurde nichts geschrieben", schreibVor);
  /* 0 Zeilen */
  await s.evaluate(() => { window.__cfg.nullZeilen = true; });
  await s.fill("#awPreisFeld", "14,50"); await klick(s, '#awBlatt [data-aw-tun="preis"]'); await s.waitForTimeout(300);
  pruef(await s.evaluate(() => gerichte.find(g => g.id === "g2").preis === 13.9 && /Nur der Besitzer/.test(document.getElementById("awPreisWirkung").textContent)),
    "0 Zeilen (RLS) → Satz, Preis bleibt");
  await s.evaluate(() => { window.__cfg.nullZeilen = false; });
  await s.fill("#awPreisFeld", "zwölf"); await klick(s, '#awBlatt [data-aw-tun="preis"]');
  pruef(await s.evaluate(() => window.__schreib.filter(z => z.tab === "gerichte").length === 2), "Unlesbarer Preis schreibt nichts");
  /* Aufgabe ans Team */
  await klick(s, '#awBlatt [data-aw-tun="aufgabe"]');
  const rpcVor = await s.evaluate(() => window.__rpc.filter(r => /teamziel/.test(r.name)).length);
  await klick(s, '#awBlatt [data-aw-tun="aufgabe-senden"]');
  const nachErst = await s.evaluate(() => ({ rpc:window.__rpc.filter(r => /teamziel/.test(r.name)).length, vorschau:(document.querySelector("#awAufgabe .aw-vorschau") || {}).textContent || "" }));
  pruef(nachErst.rpc === rpcVor && /Entsteht: Ziel „Burger Classic prüfen“ mit 2 Aufgaben/.test(nachErst.vorschau), "Erster Tipp sendet nichts und zeigt, was entsteht", nachErst.vorschau);
  if(await s.$('#awBlatt [data-aw-tun="aufgabe-senden"]')){ await klick(s, '#awBlatt [data-aw-tun="aufgabe-senden"]'); await s.waitForTimeout(300); }
  const tz = await s.evaluate(() => window.__rpc.filter(r => /teamziel/.test(r.name)));
  const a0 = tz[0] || {};
  pruef(tz.length === 2 && tz[0].name === "teamziel_speichern" && tz[1].name === "teamziel_freigeben", "Zweiter Tipp: teamziel_speichern, dann teamziel_freigeben", tz.map(r => r.name).join());
  pruef(a0.args && Object.keys(a0.args).sort().join() === sigZiel.slice().sort().join(), "Parameter = Signatur von teamziel_speichern", a0.args && Object.keys(a0.args).join());
  pruef(a0.args && a0.args.p_betrieb === "b-a" && a0.args.p_ziel === null && a0.args.p_titel === "Burger Classic prüfen" &&
    JSON.stringify(a0.args.p_aufgaben) === JSON.stringify([{ titel:"Warenqualität von „Burger Classic“ prüfen" }, { titel:"Portion von „Burger Classic“ nachwiegen und mit dem Rezept vergleichen" }]) &&
    /^\d{4}-\d{2}-\d{2}$/.test(a0.args.p_frist) && /Rinderhack/.test(a0.args.p_beschreibung || ""), "Nutzlast: Betrieb, neues Ziel, Titel, zwei Aufgaben, Frist, Befunde als Beschreibung", JSON.stringify(a0.args));
  pruef(tz[1] && Object.keys(tz[1].args).sort().join() === sigFrei.slice().sort().join() && tz[1].args.p_ziel === "z1" && tz[1].args.p_an === true, "Freigabe genau dieses Ziels", tz[1] && JSON.stringify(tz[1].args));
  /* Vegan, ohne Preis, Gegenfall */
  await blatt(s, "Veggie Bowl"); t = await blattText(s);
  pruef(/Als vegan markiert, aber im Rezept steht „Feta“/.test(t) && !/„Hafermilch“|„Basmati Reis“/.test(t), "Vegan: Feta gemeldet, Hafermilch und Reis nicht („Reis“ ist kein Ei)", t.match(/Als vegan[^.]*\./));
  pruef(/Ohne Einkaufspreis: Feta/.test(t), "Zutat ohne Einkaufspreis genannt");
  await blatt(s, "Cappuccino"); t = await blattText(s);
  pruef(/Im Rahmen: Wareneinsatz 11 %/.test(t) && !/Als vegetarisch markiert/.test(t), "Gegenfall: Cappuccino (vegetarisch, Vollmilch) ist im Rahmen", t.match(/Im Rahmen[^.]*\./));
  await blatt(s, "Quinoa Salat"); t = await blattText(s);
  pruef(/Kein Rezept hinterlegt/.test(t) && /In diesen 7 Tagen kein einziges Mal bestellt/.test(t), "Kein Rezept und „nie bestellt“ im Blatt");
  pruef(!x.fehler.length, "keine Laufzeitfehler (Blatt)", x.fehler.join(" | "));

  /* ══ 3 · Assistent ══ */
  console.log("\n══ Assistent ══");
  await klick(s, '#awBlatt [data-aw-tun="rezept"]');
  t = await blattText(s);
  const rpcAnfang = await s.evaluate(() => window.__rpc.filter(r => r.name === "rezeptur_speichern").length);
  pruef(/Rezept: Quinoa Salat/.test(t) && /Grundrezept Salat/.test(t), "Assistent öffnet mit Grundrezept „Salat“ als Vorschlag", t.slice(0, 160));
  pruef(await s.evaluate(() => RZ.pos.length === 1 && !RZ.pos[0].artikel_id), "Kein Vorschlag setzt etwas von selbst (eine leere Zeile)");
  await klick(s, '#awBlatt [data-aw-tun="rz-vorlage"]');
  const nachVorlage = await s.evaluate(() => RZ.pos.map(p => (p.artikel_id || "") + ":" + p.menge + ":" + p.fehlt));
  pruef(nachVorlage.join("|") === ":0:Blattsalat|a-tomate:50:|:0:Gurke|:0:Dressing".replace(/:0:/g, "::"), "Grundrezept: Tomaten → eigener Artikel mit 50 g, Fehlendes markiert", nachVorlage.join(" | "));
  pruef(await s.evaluate(() => /Blattsalat fehlt im Einkauf/.test(document.getElementById("awBlattInhalt").textContent)), "„fehlt im Einkauf“ steht an der Zeile");
  await klick(s, '#awBlatt [data-aw-tun="rz-sichern"]');
  const meldung = await s.evaluate(() => (document.getElementById("rzMeldung") || {}).textContent || "");
  pruef(/„Blattsalat“ gibt es im Einkauf noch nicht/.test(meldung) && await s.evaluate(n => window.__rpc.filter(r => r.name === "rezeptur_speichern").length === n, rpcAnfang),
    "Fehlende Zutat wird nie gesendet — Satz statt Aufruf", meldung);
  if(await s.evaluate(() => !RZ)){                     // nur im Gegenbeweis: gespeichert statt angehalten — neu öffnen, weiter prüfen
    await blatt(s, "Quinoa Salat"); await klick(s, '#awBlatt [data-aw-tun="rezept"]'); await klick(s, '#awBlatt [data-aw-tun="rz-vorlage"]');
    await s.evaluate(() => { window.__rpc = window.__rpc.filter(r => r.name !== "rezeptur_speichern"); });
  }
  for(let i = 0; i < 3; i++){
    const idx = await s.evaluate(() => RZ.pos.findIndex(p => p.fehlt && !p.artikel_id));
    if(idx < 0) break;
    await klick(s, '#awBlatt [data-aw-tun="rz-weg"][data-i="' + idx + '"]');
  }
  await klick(s, '#awBlatt [data-aw-tun="rz-sichern"]'); await s.waitForTimeout(400);
  let rz = await s.evaluate(() => window.__rpc.filter(r => r.name === "rezeptur_speichern"));
  pruef(rz.length === 1 && Object.keys(rz[0].args).join() === sigRez.join() &&
    JSON.stringify(rz[0].args) === JSON.stringify({ p_gericht:"g4", p_positionen:[{ artikel_id:"a-tomate", menge_basis:50, verlust_prozent:0 }], p_portionen:1, p_mwst:7, p_notiz:null }),
    "Speichern: genau die Signatur und die übrig gebliebene Zeile", rz[0] && JSON.stringify(rz[0].args));
  const kalkRufe = await s.evaluate(() => window.__rpc.filter(r => r.name === "gericht_kalkulation").length);
  pruef(kalkRufe >= 2 && await s.evaluate(() => !RZ && /Quinoa Salat/.test(document.querySelector("#awBlattInhalt .blatttitel").textContent)), "Danach neu gelesen (gericht_kalkulation erneut) und zurück im Gericht", kalkRufe);
  /* Matcha Latte: „Wie Cappuccino“, Vorlage Latte (Vollmilch vor Hafermilch), Vorschau mit Verlust */
  await s.evaluate(() => awBlattZu()); await s.waitForTimeout(400);
  await blatt(s, "Matcha Latte");
  await klick(s, '#awBlatt [data-aw-tun="rezept"]');
  const chips = await s.evaluate(() => [...document.querySelectorAll('#awBlattInhalt .aw-filter .aw-chip')].map(c => c.textContent.replace(/\s+/g, " ").trim()));
  pruef(/^Wie „Cappuccino“/.test(chips[0] || "") && chips.some(c => /Grundrezept Latte macchiato/.test(c)), "Vorschläge in Reihenfolge: zuerst „Wie Cappuccino“, dann Grundrezept", chips.join(" | "));
  pruef(chips.some(c => /Mozzarella/.test(c)), "„Oft eingekauft“: Mozzarella (4 Rechnungen)", chips.join(" | "));
  await klick(s, '#awBlatt [data-aw-tun="rz-vorlage"]');
  const latte = await s.evaluate(() => RZ.pos.filter(p => p.artikel_id).map(p => p.artikel_id + ":" + p.menge));
  pruef(latte.join() === "a-kaffee:9,a-milch:220", "Grundrezept Latte: Kaffeebohnen 9 g, Vollmilch (nicht Hafermilch) 220 ml", latte.join());
  await s.evaluate(() => { RZ.pos = [{ artikel_id:"", menge:"", verlust:"", fehlt:"" }]; awRezeptZeichnen(); });
  await klick(s, '#awBlatt [data-aw-tun="rz-wie"]');
  const wie = await s.evaluate(() => RZ.pos.map(p => p.artikel_id + ":" + p.menge));
  pruef(wie.join() === "a-milch:150,a-kaffee:9", "„Wie Cappuccino“ übernimmt dessen Zeilen", wie.join());
  let zahl = await s.evaluate(() => document.querySelector("#rzZahlen .aw-wert").textContent);
  pruef(/0,39/.test(zahl), "Vorschau = gericht_kosten_portion: 150 ml × 0,0011 + 9 g × 0,025 = 0,39 €", zahl);
  await s.fill('#rzListe [data-rz="0"] [data-rf="verlust"]', "10"); await s.waitForTimeout(150);
  zahl = await s.evaluate(() => document.querySelector("#rzZahlen .aw-wert").textContent);
  pruef(/0,41/.test(zahl), "Mit 10 % Verlust: 150 × 1,1 × 0,0011 + 0,225 = 0,41 €", zahl);
  pruef(await s.evaluate(() => document.activeElement && document.activeElement.dataset.rf === "verlust"), "Fokus bleibt beim Tippen im Feld");
  const rzVor = await s.evaluate(() => window.__rpc.filter(r => r.name === "rezeptur_speichern").length);
  pruef(rzVor === 1, "Vorschläge und Tippen senden nichts", rzVor);
  /* Server-Gründe */
  await s.evaluate(() => { window.__cfg.queue = { rezeptur_speichern:[{ ok:false, grund:"position", pos:2, feld:"artikel" }] }; });
  await klick(s, '#awBlatt [data-aw-tun="rz-sichern"]'); await s.waitForTimeout(300);
  pruef(/Zutat 2: Der Artikel gehört nicht zu Ihrem Betrieb\./.test(await s.textContent("#rzMeldung")), "Server-Grund „position/artikel“ als Satz an der richtigen Zeile");
  await s.evaluate(() => { window.__cfg.queue = { rezeptur_speichern:[{ ok:false, grund:"kein_recht" }] }; });
  await klick(s, '#awBlatt [data-aw-tun="rz-sichern"]'); await s.waitForTimeout(300);
  pruef(/Nur der Besitzer kann Rezepte ändern/.test(await s.textContent("#rzMeldung")), "Server-Grund „kein_recht“ als Satz");
  pruef(!x.fehler.length, "keine Laufzeitfehler (Assistent)", x.fehler.join(" | "));
  await x.ctx.close();

  /* ══ 4 · Rechte ══ */
  console.log("\n══ Rechte ══");
  const KOSTEN = ["rezepturen", "artikel", "artikel_preise", "lieferanten"];
  for(const [titel, cfg] of [["Manager ohne „Einkauf und Kalkulation“", { rolle:"manager", rechte:Object.assign({}, KEINE, { kennzahlen_tag:true, berichte_view:true }) }],
                             ["Team", { rolle:"team", rechte:Object.assign({}, KEINE) }]]){
    x = await oeffnen(br, cfg); s = x.seite;
    await s.waitForTimeout(300);
    const r = await s.evaluate(K => ({ tabs:window.__abfragen.filter(a => K.includes(a.tab)).map(a => a.tab), rpc:window.__rpc.filter(a => a.name === "gericht_kalkulation").length,
      text:document.getElementById("t-auswertung").textContent }), KOSTEN);
    pruef(!r.tabs.length && !r.rpc, titel + ": keine Abfrage von Rezepten, Artikeln, Preisen, Kalkulation", r.tabs.join(",") + " rpc " + r.rpc);
    pruef(!/Einsatz \d|Kein Rezept|Kosten je Portion/.test(r.text), titel + ": kein Kostenwert im Dokument");
    if(cfg.rolle === "manager"){
      await alleZeigen(s);
      const lm = await liste(s);
      const kostenTeile = await s.evaluate(() => !!document.querySelector('#awFilter [data-aw-filter="ohne"],#awNach [data-nach="we"]'));
      pruef(lm.length === 6 && !kostenTeile,
        titel + ": Liste mit allen Gerichten, ohne Kosten-Filter und -Sortierung", lm.length);
      await blatt(s, "Burger Classic");
      const bt = await blattText(s);
      pruef(!/Preis in der Karte|Rezept anlegen|Rezept ändern|Kosten je Portion|Aufgabe ans Team/.test(bt), titel + ": Blatt ohne Preis, Rezept und Aufgabe");
    }
    await x.ctx.close();
  }
  x = await oeffnen(br, { rolle:"inhaber", rechte:ALLE, rpcFehler:["gericht_kalkulation"] }); s = x.seite;
  await blatt(s, "Burger Classic");
  pruef(/migration-einkauf-e3\.sql/.test(await blattText(s)) && (await liste(s)).length >= 5, "Fehlende Funktion → Satz mit Dateiname, die Liste steht trotzdem");
  await x.ctx.close();

  /* ══ 5 · Maße ══ */
  console.log("\n══ Maße ══");
  const messen = s => s.evaluate(() => {
    const farbe = c => { const m = c.match(/rgba?\(([^)]+)\)/); if(m){ const v = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return [v[0], v[1], v[2], v.length > 3 ? v[3] : 1]; }
      const k = c.match(/color\(srgb ([^)]+)\)/); if(k){ const v = k[1].split(/[ /]+/).filter(Boolean).map(Number); return [v[0] * 255, v[1] * 255, v[2] * 255, v.length > 3 ? v[3] : 1]; } return [0, 0, 0, 0]; };
    const grund = e => { let schicht = []; for(let x = e; x; x = x.parentElement){ const b = farbe(getComputedStyle(x).backgroundColor); if(b[3] > 0) schicht.push(b); if(b[3] >= 1) break; }
      let r = [255, 255, 255]; if(!schicht.length || schicht[schicht.length - 1][3] < 1) r = getComputedStyle(document.body).backgroundColor ? farbe(getComputedStyle(document.body).backgroundColor).slice(0, 3) : r;
      for(let i = schicht.length - 1; i >= 0; i--){ const b = schicht[i]; r = [0, 1, 2].map(j => b[j] * b[3] + r[j] * (1 - b[3])); } return r; };
    const lum = c => { const v = c.map(x => { x /= 255; return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
    const kontrast = (a, b) => { const l1 = lum(a), l2 = lum(b); return (Math.max(l1, l2) + .05) / (Math.min(l1, l2) + .05); };
    const sichtbar = e => e.getClientRects().length && getComputedStyle(e).visibility !== "hidden";
    const knoepfe = [...document.querySelectorAll("#awFilter .aw-chip, #awNach button, #awRenner .aw-gericht, #awBlatt:not([hidden]) .aw-knopf, #awBlatt:not([hidden]) .aw-chip, #awBlatt:not([hidden]) .aw-wahl, #awBlatt:not([hidden]) .aw-rz-weg")]
      .filter(sichtbar).map(e => ({ t:(e.textContent || e.getAttribute("aria-label") || "").trim().slice(0, 24), h:Math.round(e.getBoundingClientRect().height) })).filter(z => z.h < 44);
    const felder = [...document.querySelectorAll("#awBlatt:not([hidden]) input, #awBlatt:not([hidden]) select")].filter(sichtbar)
      .map(e => ({ id:e.id || e.dataset.rf, px:parseFloat(getComputedStyle(e).fontSize), h:e.getBoundingClientRect().height })).filter(z => z.px < 16 || z.h < 44);
    const gemessen = [...document.querySelectorAll("#awFilter .aw-chip, #awRenner .aw-pille, #awBlatt:not([hidden]) .aw-pruefliste li > span:last-child, #awBlatt:not([hidden]) .aw-chip, #awBlatt:not([hidden]) .aw-rz-erg, #awBlatt:not([hidden]) .aw-hinweis, #awBlatt:not([hidden]) .lname")]
      .filter(e => sichtbar(e) && e.textContent.trim()).map(e => ({ t:e.textContent.trim().slice(0, 30), k:kontrast(farbe(getComputedStyle(e).color).slice(0, 3), grund(e)) }));
    const texte = gemessen.filter(z => z.k < 4.5), zahl = gemessen.length, hell = document.body.classList.contains("hell");
    const d = document.documentElement, bi = document.querySelector("#awBlatt .blattinhalt");
    return { ueber:d.scrollWidth - d.clientWidth, blattUeber:bi && !document.getElementById("awBlatt").hidden ? bi.scrollWidth - bi.clientWidth : 0, knoepfe, felder, texte, zahl, hell };
  });
  for(const breite of [360, 1280]) for(const hell of [false, true]){
    x = await oeffnen(br, { rolle:"inhaber", rechte:ALLE }, { breite, hell }); s = x.seite;
    await zeit(s, "woche"); await alleZeigen(s);
    const wo = breite + " px " + (hell ? "hell" : "dunkel");
    let m = await messen(s);
    pruef(m.zahl >= 6 && m.hell === hell, wo + ": Voraussetzung — Licht angekommen und genug Schrift gemessen", m.zahl + " Stellen, hell=" + m.hell);
    pruef(m.ueber <= 0 && !m.knoepfe.length && !m.texte.length, wo + ": Liste ohne Überlauf, Tapflächen ≥ 44, Schrift ≥ 4,5:1", JSON.stringify(m));
    const OUT = path.join(require("os").tmpdir(), "aw-gerichte"), foto = breite === 360 && !hell;
    if(foto){ fs.mkdirSync(OUT, { recursive:true }); await s.evaluate(() => document.getElementById("awFilter").scrollIntoView({ block:"start" }));
      await s.evaluate(() => window.scrollBy(0, -80)); await s.waitForTimeout(300); await s.screenshot({ path:path.join(OUT, "liste-360.png") }); }
    await blatt(s, "Burger Classic");
    if(foto){ await s.evaluate(() => { const t = document.querySelector("#awBlattInhalt .aw-pruefliste"); if(t) t.scrollIntoView({ block:"center" }); }); await s.waitForTimeout(300);
      await s.screenshot({ path:path.join(OUT, "blatt-360.png") }); }
    await klick(s, '#awBlatt [data-aw-tun="aufgabe"]');
    m = await messen(s);
    pruef(m.ueber <= 0 && m.blattUeber <= 0 && !m.knoepfe.length && !m.felder.length && !m.texte.length, wo + ": Gericht-Blatt (mit Aufgabe)", JSON.stringify(m));
    await klick(s, '#awBlatt [data-aw-tun="rezept"]');
    await klick(s, '#awBlatt [data-aw-tun="rz-vorlage"]');
    m = await messen(s);
    pruef(m.zahl >= 10, wo + ": Voraussetzung — im Assistenten genug Schrift gemessen", m.zahl);
    pruef(m.ueber <= 0 && m.blattUeber <= 0 && !m.knoepfe.length && !m.felder.length && !m.texte.length, wo + ": Rezept-Assistent", JSON.stringify(m));
    const eigenerRoll = await s.evaluate(() => [...document.querySelectorAll("#awBlattInhalt *")].filter(e => /auto|scroll/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 2).length);
    pruef(!eigenerRoll, wo + ": kein eigener Scrollbereich im Blatt (§3.8)", eigenerRoll);
    if(foto) await s.screenshot({ path:path.join(OUT, "assistent-360.png") });
    pruef(!x.fehler.length, wo + ": keine Laufzeitfehler", x.fehler.join(" | "));
    await x.ctx.close();
  }

  await br.close();
  console.log("\n" + (n - f) + " von " + n + " Proben grün." + (f ? " (" + f + " rot)" : ""));
  process.exit(f ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
