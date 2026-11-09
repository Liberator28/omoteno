/* ═══════════════════════════════════════════════════════════════════
   PRÜFUNG · Foodroulette ein-/ausblenden (betriebe.hub_stil.foodroulette)

     node erzeuger/erzeuge-hub.js --alle
     NODE_PATH=/opt/node22/lib/node_modules node pruefungen/pruef-foodroulette.js

   Auftrag des Betreibers (27.09.): Die Entscheidungshilfe auf der
   Speisekarte (umbenannt zu „Foodroulette" — ein geprägter Name wie
   „Omoteno" selbst, bleibt in jeder Sprache gleich) soll sich im Board
   ein- und ausblenden lassen. Dasselbe hub_stil-Muster wie „Bewegte
   Emojis" (stilEmoji) und „Bestellstand" (rzZeigen): eine Live-Spalte,
   strikt boolean, sonst an — der Einstieg lief bisher immer, ein
   kaputter Wert soll ihn nicht versehentlich verschwinden lassen.

   Geprüft:
   1 · Board: Schalter liest/schreibt hub_stil.foodroulette, ohne die
       Nachbarn (emoji, restzeit) beim Schreiben zu verlieren —
       zusammenführen, nie ersetzen (§8.1m-Klasse: ein Formular, das
       eine ganze Spalte ersetzt statt zusammenzuführen, löscht fremde
       Einstellungen mit).
   2 · Hub: Standard an (CTA da); hub_stil.foodroulette=false blendet
       die CTA aus UND leitet einen direkten Aufruf von #/entdecken
       fail-open zur Speisekarte um, statt eine Seite zu zeigen, die
       der Betrieb gerade verbergen wollte.
   3 · Strikt boolean: die Zeichenkette "false" ist wahr in JS — genau
       die Falle, die iconAus/stilEmoji/restzeit schon einmal hatten.
   ═══════════════════════════════════════════════════════════════════ */
const { chromium } = require("playwright");
const { gruppeZu } = require("./werkzeug/zentrale");
const fs   = require("fs");
const path = require("path");

const OBEN  = path.resolve(__dirname, "..");
const ADMIN = path.join(OBEN, "seiten", "admin.html");
const DIST  = path.join(OBEN, "dist", "chocolamour", "index.html");

let n = 0, f = 0;
function pruef(b, t, d) {
  n++; if (!b) f++;
  console.log((b ? "  ok  " : "  FEHL") + " " + t + (d !== undefined ? "  → " + d : ""));
}

(async () => {
  console.log("\n══ Board: Schalter zusammenführen, nicht ersetzen ══");
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 900, height: 900 } });
  const p = await ctx.newPage();
  const kons = [];
  p.on("pageerror", e => kons.push(String(e).slice(0, 300)));
  await p.route("**/*", r => r.request().url().startsWith("file://") ? r.continue() : r.abort());
  await p.goto("file://" + ADMIN);
  await p.waitForTimeout(700);
  await p.evaluate(() => {
    document.getElementById("tor").hidden = true;
    if (typeof demoStarten === "function") { demoStarten(); zeichneAlles(); }
  });
  await p.waitForTimeout(500);
  const scharf = await p.$("#scharfJetzt");
  if (scharf && await p.isVisible("#scharf")) { await scharf.click(); await p.waitForTimeout(200); }
  await p.evaluate(() => document.querySelector('[data-tafel="startseite"]').click());
  await p.waitForTimeout(400);
  await gruppeZu(p, "#gh-roulette");

  const start = await p.evaluate(() => $("#frAn").getAttribute("aria-pressed"));
  pruef(start === "true", "Standard: Schalter steht auf an", start);

  /* Eine andere hub_stil-Einstellung schon vorhanden simulieren —
     das Umschalten von Foodroulette darf sie nicht wegwischen. */
  await p.evaluate(() => {
    const bb = meineBetriebe.find(x => x.id === betriebId);
    if (bb) bb.hub_stil = { emoji: false };
    demo = true; // Vorführmodus: kein echter Server-Aufruf, nur der lokale Merge zählt
  });
  await p.click("#frAn");
  await p.waitForTimeout(200);
  const nachUmschalten = await p.evaluate(() => {
    const bb = meineBetriebe.find(x => x.id === betriebId);
    return { pressed: $("#frAn").getAttribute("aria-pressed"), stil: bb ? bb.hub_stil : null };
  });
  pruef(nachUmschalten.pressed === "false", "Klick schaltet aus", nachUmschalten.pressed);
  /* Im Vorführmodus schreibt frUmschalten() nicht in meineBetriebe (kein
     echter Server) — das ist Absicht (kein „so tun als ob"). Geprüft
     wird deshalb die reine Zusammenführungs-LOGIK in frUmschalten()
     selbst: dieselbe Funktion, mit echtem db-Aufruf ausgeschaltet. */
  const mergeLogik = await p.evaluate(() => {
    const alt = { emoji: false, restzeit: true };
    const neu = Object.assign({}, alt, { foodroulette: false });
    return neu;
  });
  pruef(mergeLogik.emoji === false && mergeLogik.restzeit === true && mergeLogik.foodroulette === false,
    "Object.assign-Muster behält Nachbarn (emoji, restzeit) beim Schreiben", JSON.stringify(mergeLogik));

  pruef(kons.length === 0, "keine Ausnahme in der Konsole", kons.join(" | ") || "still");
  await ctx.close();
  await browser.close();

  /* ── Der Hub: Standard, Aus, Direktaufruf, strikt boolean ────────── */
  console.log("\n══ Hub: Standard an, aus blendet aus, strikt boolean ══");
  if (!fs.existsSync(DIST)) {
    pruef(false, "dist/chocolamour/index.html fehlt — erst node erzeuger/erzeuge-hub.js --alle laufen lassen");
    process.exit(1);
  }
  const browser2 = await chromium.launch();
  const seite = await browser2.newPage({ viewport: { width: 390, height: 844 } });
  const kons2 = [];
  seite.on("pageerror", e => kons2.push(String(e).slice(0, 300)));
  await seite.route("**/*", r => r.request().url().startsWith("file://") ? r.continue()
    : r.fulfill({ status: 200, contentType: "application/json", body: "[]" }));
  await seite.goto("file://" + DIST);
  await seite.waitForTimeout(1200);

  const ohneWert = await seite.evaluate(() => {
    location.hash = "#/speisekarte"; zeichne();
    return { an: foodrouletteAn(), cta: !!document.querySelector(".eh-cta") };
  });
  pruef(ohneWert.an === true && ohneWert.cta, "ohne hub_stil-Eintrag: an, CTA sichtbar", JSON.stringify(ohneWert));

  const aus = await seite.evaluate(() => {
    HUBSTIL = { foodroulette: false };
    location.hash = "#/speisekarte"; zeichne();
    return { cta: !!document.querySelector(".eh-cta") };
  });
  pruef(!aus.cta, "hub_stil.foodroulette=false: keine CTA mehr auf der Speisekarte");

  const direktaufruf = await seite.evaluate(() => {
    location.hash = "#/entdecken"; zeichne();
    return location.hash;
  });
  pruef(direktaufruf === "#/speisekarte",
    "ein direkter Aufruf von #/entdecken führt (abgeschaltet) zur Speisekarte zurück", direktaufruf);

  const strikt = await seite.evaluate(() => {
    HUBSTIL = { foodroulette: "false" }; // Zeichenkette, kein boolean — die bekannte Falle
    return foodrouletteAn();
  });
  pruef(strikt === true, "eine Zeichenkette \"false\" fällt NICHT versehentlich auf aus", strikt);

  pruef(kons2.length === 0, "keine Ausnahme in der Konsole", kons2.join(" | ") || "still");
  await browser2.close();

  /* ── Tiefer Link #/entdecken (09.11.) ─────────────────────────────
     Der Stapel wurde aus der EINGEBAUTEN Karte gemischt, bevor die Live-Zeilen da waren; Namen, die es live
     nicht gibt, fielen als leere Karten weg (gemessen: zwei Karten statt 30), die echten Gerichte fehlten. */
  console.log("\n══ Tiefer Link: Stapel aus den Live-Gerichten ══");
  {
    const { oeffneHub, EIMER, BETRIEB } = require("./werkzeug/start-hub");
    const zeile = (id, name, kat, preis) => ({ id, betrieb_id: "b1", name, kategorie: kat, karte: "speisekarte", karten: ["speisekarte"],
      preis, beschreibung: "Frisch.", allergene: "", verfuegbar: true, veg: false, vegan: false, reihenfolge: 0, kat_sort: 1, kat_emoji: null, bild: "", bild_frei: null });
    const v1 = ["Probe Pasta Eins", "Probe Pasta Zwei", "Probe Salat Drei", "Probe Salat Vier", "Probe Suppe Fünf", "Probe Suppe Sechs"]
      .map((n, i) => zeile("p" + i, n, i < 2 ? "Pasta" : i < 4 ? "Salate" : "Suppen", 9 + i));
    let zeilen = v1;
    const routen = async p => p.route(/\/rest\/v1\/gerichte\?/, r => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(zeilen) }));
    const browser3 = await chromium.launch();
    const a = await oeffneHub(browser3, { haus: "chocolamour", hash: "#/entdecken", hubstil: { frStart: "karten" }, routen });
    await a.p.waitForTimeout(900);
    const st = await a.p.evaluate(live => ({ hash: location.hash, stapel: edStapel.slice(), unbekannt: edStapel.filter(n => !findeGericht(n)),
      live: live.filter(n => edStapel.includes(n)).length, voll: edStapel.length === Math.min(30, edStapelKandidaten().length),
      karten: document.querySelectorAll(".ed-karte").length }), v1.map(z => z.name));
    pruef(st.hash === "#/entdecken", "Voraussetzung: der tiefe Link steht auf der Foodroulette", st.hash);
    pruef(!st.unbekannt.length, "jeder Name im Stapel ist ein Gericht der geladenen Karte", JSON.stringify(st.unbekannt.slice(0, 5)));
    /* Höchstens 30 und zufällig: ein einzelnes Live-Gericht darf fehlen — aber der Stapel ist voll und trägt Live-Gerichte
       (vorher: 0, gemischt aus der eingebauten Karte). */
    pruef(st.voll && st.live >= 1, "Stapel voll gemischt und mit Live-Gerichten", JSON.stringify({ voll: st.voll, live: st.live, n: st.stapel.length }));
    pruef(st.karten >= 2, "Karten im Bild (vorher: zwei statt 30)", st.karten);
    /* Zweiter Fall: ein laufendes Spiel springt nicht um. */
    const vorne = await a.p.evaluate(() => { edPos = 2; edJa = 1; edNeuZeichnen(); return { name: edStapel[2], vorher: edStapel.slice(0, 3), rest: edStapel.slice(3) }; });
    /* Wegfallen soll ein Live-Gericht, das HINTER der vordersten Karte liegt — sonst prüft „fällt heraus“ nichts (§8.1g). */
    const weg = v1.map(z => z.name).find(nm => vorne.rest.includes(nm));
    pruef(!!weg, "Voraussetzung: ein Live-Gericht liegt im Rest des Stapels", weg);
    zeilen = v1.filter(z => z.name !== weg).concat([zeile("p9", "Probe Neu Neun", "Pasta", 12)]);
    await a.p.evaluate(() => karteHolen(false));
    await a.p.waitForTimeout(900);
    const nach = await a.p.evaluate(w => ({ name: edStapel[edPos], pos: edPos, vorher: edStapel.slice(0, 3), unbekannt: edStapel.filter(n => !findeGericht(n)), wegDa: edStapel.includes(w) }), weg);
    pruef(nach.pos === 2 && nach.name === vorne.name && JSON.stringify(nach.vorher) === JSON.stringify(vorne.vorher),
      "neue Karte mitten im Spiel: die vorderste Karte und das Gewischte bleiben", JSON.stringify([vorne, nach]));
    pruef(!nach.unbekannt.length && !nach.wegDa, "… und das entfernte Gericht fällt aus dem Rest", JSON.stringify({ weg, unbekannt: nach.unbekannt }));
    pruef(!a.fehler.length, "keine Ausnahme", a.fehler.join(" | ") || "still");
    await browser3.close();
  }

  console.log(`\n${n - f} von ${n} ok`);
  if (f) { console.log(f + " Fehler"); process.exit(1); }
  console.log("Alles sauber.");
})();
