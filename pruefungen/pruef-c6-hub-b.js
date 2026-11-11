/* ═══════════════════════════════════════════════════════════════════
   PRÜFUNG · Hub für den Gast · Haus, Reservieren, Mein Tisch, Service, Gerätedaten — Block C6b (08.11.)

     NODE_PATH=$(npm root -g) node pruefungen/pruef-c6-hub-b.js   (braucht dist/; HUB_DIST=… für Gegenbeweise)

   Uhr fest (Samstag, 10.10.2026, §8.1j), Öffnungszeiten setzt das Werkzeug (10:30 – 00:30).
   · Haus: morgen zusätzlich als Wort markiert; „Adresse kopieren“ = Name und Anschrift; „Diese Seite teilen“ (Web Share,
     sonst Zwischenablage) mit der Adresse des Hubs.
   · Reservieren: mögliche Zeiten NUR aus den Öffnungszeiten (14:00 → heute 14:30/15:00/15:30; 23:50 → morgen ab 10:30;
     Ruhetag heute → morgen), ein Tipp füllt Datum und Uhrzeit; Anlass genau einmal in die Anmerkung; Kalender-Knopf erst
     nach dem Senden; die .ics-Datei zurückgelesen (DTSTART = Wahl, zwei Stunden, Komma maskiert).
   · Mein Tisch: Gutscheine nach Ablauf, Gleichstand nach Titel, ohne Datum zuletzt; „Lieblinge in die Auswahl“ legt nur,
     was es noch gibt.
   · Service: zwei neue Gründe (übersetzt), ein Ruf ohne Zusage zeigt „seit n Min“.
   · Datenschutz: „Löschen“ nur an Einträgen, die wirklich im Gerät liegen (zweite Quelle: Storage), ein Tipp löscht genau sie.
   ═══════════════════════════════════════════════════════════════════ */
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const { oeffneHub } = require("./werkzeug/start-hub");

const OBEN = path.resolve(__dirname, "..");
const DIST = process.env.HUB_DIST || path.join(OBEN, "dist");
let n = 0, f = 0;
function pruef(b, t, d) {
  n++; if (!b) f++;
  console.log((b ? "  ok   " : "  FEHL ") + t + (d !== undefined ? "  → " + (typeof d === "string" ? d : JSON.stringify(d)).slice(0, 240) : ""));
}
const TEILEN = `window.__geteilt = []; window.__kopiert = [];
  Object.defineProperty(navigator, "clipboard", { value: { writeText: t => { window.__kopiert.push(t); return Promise.resolve(); } }, configurable: true });`;

(async () => {
  const browser = await chromium.launch();
  const auf = o => oeffneHub(browser, Object.assign({ dist: DIST, initSkript: TEILEN, uhr: "2026-10-10T14:00:00" }, o));

  console.log("\n══ 1 · Haus ══");
  {
    const h = await auf({ haus: "blend", hash: "#/haus" });
    const r = await h.p.evaluate(() => ({ heute: [...document.querySelectorAll(".zeile.heute .l")].map(e => e.textContent),
      morgen: [...document.querySelectorAll(".zeile.morgen .l")].map(e => e.textContent), tag: new Date().getDay() }));
    pruef(r.tag === 6 && r.heute.length === 1 && /Samstag/.test(r.heute[0]), "Voraussetzung: heute ist Samstag", r);
    pruef(r.morgen.length === 1 && /Sonntag/.test(r.morgen[0]) && /morgen/.test(r.morgen[0]), "morgen (Sonntag) ist als Wort markiert", r.morgen);
    await h.p.click('[data-aktion="adresseKopieren"]'); await h.p.waitForTimeout(150);
    const k = await h.p.evaluate(() => ({ k: window.__kopiert.slice(), satz: document.getElementById("hpMelde").textContent, b: [BETRIEB.name, BETRIEB.strasse, BETRIEB.ort] }));
    pruef(k.k.length === 1 && k.k[0] === k.b.filter(Boolean).join("\n") && k.satz === "Kopiert.", "„Adresse kopieren“: Name und Anschrift, mit Satz", k);
    await h.p.click('[data-aktion="seiteTeilen"]'); await h.p.waitForTimeout(150);
    const u = await h.p.evaluate(() => ({ k: window.__kopiert[1], soll: location.origin + location.pathname }));
    pruef(u.k === u.soll, "ohne Web Share: die Adresse des Hubs in der Zwischenablage", u);
    const hoch = await h.p.evaluate(() => [...document.querySelectorAll(".hp-teilen button")].map(b => Math.round(b.getBoundingClientRect().height)));
    pruef(hoch.length === 2 && hoch.every(x => x >= 44), "beide Knöpfe ≥ 44 px", hoch);
    await h.ctx.close();
    const s = await auf({ haus: "blend", hash: "#/haus", initSkript: TEILEN + "navigator.share = d => { window.__geteilt.push(d); return Promise.resolve(); };" });
    await s.p.click('[data-aktion="seiteTeilen"]'); await s.p.waitForTimeout(150);
    const g = await s.p.evaluate(() => ({ g: window.__geteilt[0], soll: location.origin + location.pathname, name: BETRIEB.name }));
    pruef(g.g && g.g.url === g.soll && g.g.title === g.name, "mit Web Share: Name und Adresse", g);
    await s.ctx.close();
  }

  console.log("\n══ 2 · Reservieren ══");
  {
    const chips = async (uhr, vorher) => { const h = await auf({ haus: "blend", hash: "#/reservieren", uhr });
      if (vorher) await h.p.evaluate(vorher);
      const r = await h.p.evaluate(() => { $("inhalt").innerHTML = SEITEN.reservieren(); return [...document.querySelectorAll("[data-reszeit]")].map(b => [b.dataset.reszeit, b.textContent]); });
      return { h, r }; };
    const a = await chips("2026-10-10T14:00:00");
    pruef(JSON.stringify(a.r.map(x => x[0])) === '["2026-10-10|14:30","2026-10-10|15:00","2026-10-10|15:30"]' && a.r[0][1] === "Heute 14:30", "14:00: heute 14:30, 15:00, 15:30", a.r);
    await a.h.p.click('[data-reszeit="2026-10-10|15:00"]');
    const w = await a.h.p.evaluate(() => [$("rTag").value, $("rZeit").value, document.querySelector('[data-reszeit="2026-10-10|15:00"]').getAttribute("aria-pressed")]);
    pruef(w.join() === "2026-10-10,15:00,true", "ein Tipp füllt Datum und Uhrzeit", w);
    await a.h.p.click('[data-anlass="Geburtstag"]'); await a.h.p.click('[data-anlass="Geburtstag"]'); await a.h.p.click('[data-anlass="Jahrestag"]');
    pruef(await a.h.p.evaluate(() => $("rNotiz").value) === "Geburtstag, Jahrestag", "Anlass genau einmal in der Anmerkung", await a.h.p.evaluate(() => $("rNotiz").value));
    pruef(await a.h.p.evaluate(() => $("resIcs").hidden), "vor dem Senden kein Kalender-Knopf");
    const hoch = await a.h.p.evaluate(() => [...document.querySelectorAll(".rchip")].map(b => Math.round(b.getBoundingClientRect().height)));
    pruef(hoch.length === 6 && hoch.every(x => x >= 44), "Chips ≥ 44 px", hoch);
    /* Kalender: der Stand, den der Erfolgsweg setzt, dann ein echter Tipp. */
    await a.h.p.evaluate(() => { BETRIEB.name = "Blend, Bar"; resIcsStand = { tag: "2026-10-10", zeit: "15:00" }; $("resIcs").hidden = false; });
    const [dl] = await Promise.all([a.h.p.waitForEvent("download"), a.h.p.click('[data-aktion="resIcs"]')]);
    const ics = fs.readFileSync(await dl.path(), "utf8");
    pruef(/DTSTART:20261010T150000\r\n/.test(ics) && /DTEND:20261010T170000\r\n/.test(ics) && /SUMMARY:Tisch bei Blend\\, Bar\r\n/.test(ics) && /^BEGIN:VCALENDAR/.test(ics),
      ".ics: Beginn = Wahl, zwei Stunden, Komma maskiert", ics.slice(0, 200));
    pruef(/SPEICHER|setItem/.test(String(await a.h.p.evaluate(() => Object.keys(localStorage).filter(k => /res|ics/.test(k)).join()))) === false, "die Kalender-Datei legt nichts im Gerät ab");
    await a.h.ctx.close();
    const b = await chips("2026-10-10T23:50:00");
    pruef(b.r.length === 3 && b.r[0][0] === "2026-10-11|10:30" && b.r[0][1] === "Morgen 10:30", "23:50: morgen ab 10:30", b.r);
    await b.h.ctx.close();
    const c = await chips("2026-10-10T14:00:00", () => { ZEITEN[6] = "Ruhetag"; });
    pruef(c.r.length === 3 && c.r.every(x => /^2026-10-11\|/.test(x[0])), "Ruhetag heute: Zeiten von morgen", c.r);
    await c.h.ctx.close();
    const d = await chips("2026-10-10T14:00:00", () => { for (let i = 0; i < 7; i++) ZEITEN[i] = "Ruhetag"; });
    pruef(!d.r.length && !(await d.h.p.evaluate(() => /MÖGLICHE ZEITEN/.test(document.getElementById("inhalt").textContent))), "ohne Öffnungszeiten keine Zeit-Chips und keine Überschrift");
    await d.h.ctx.close();
  }

  console.log("\n══ 3 · Mein Tisch ══");
  {
    const h = await auf({ haus: "blend", hash: "#/" });
    const r = await h.p.evaluate(() => {
      stammgastAn = () => true;
      gastStand = { geladen: true, ok: true, besuche: 4, lieblinge: [{ name: "Waffel Classic", mal: 3 }, { name: "Gibt es nicht mehr", mal: 2 }],
        gutscheine: [{ titel: "B", code: "X1", bis: "2026-12-01" }, { titel: "A", code: "X2", bis: null }, { titel: "C", code: "X4", bis: "2026-11-01" }, { titel: "A", code: "X3", bis: "2026-11-01" }] };
      location.hash = "#/meintisch";
      return true; });
    await h.p.waitForTimeout(400);
    const codes = await h.p.evaluate(() => [...document.querySelectorAll(".gutschein .code")].map(e => e.textContent));
    pruef(codes.join() === "X3,X4,X1,X2", "Gutscheine nach Ablauf, Gleichstand nach Titel, ohne Datum zuletzt", codes);
    await h.p.click('[data-aktion="lieblingeAuswahl"]'); await h.p.waitForTimeout(300);
    const m = await h.p.evaluate(() => ({ hash: location.hash, merk: Object.keys(merk), m: merk["Waffel Classic"] && merk["Waffel Classic"].m }));
    pruef(m.hash === "#/auswahl" && m.merk.join() === "Waffel Classic" && m.m === 1, "„Lieblinge in die Auswahl“: nur, was es noch gibt", m);
    pruef(!h.fehler.length, "kein Seitenfehler", h.fehler);
    await h.ctx.close();
  }

  console.log("\n══ 4 · Service ══");
  {
    const h = await auf({ haus: "blend", hash: "#/service", sprache: "en" });
    /* Sichtbare Gründe (11.11.: „rest“ steht in SERVICE.rufe, erscheint aber nur mit hub_stil.restMitnehmen — pruef-rest-mitnehmen). */
    const r = await h.p.evaluate(() => ({ ids: [...document.querySelectorAll("[data-ruf]")].map(b => b.dataset.ruf), texte: [...document.querySelectorAll("[data-ruf]")].map(b => b.textContent.trim()) }));
    pruef(r.ids.join() === "zahlen,runde,kommen,wasser,besteck" && r.texte.some(x => /Some water, please/.test(x)) && r.texte.some(x => /Cutlery or napkins, please/.test(x)),
      "zwei neue Gründe, übersetzt", r);
    await h.ctx.close();
    const s = await auf({ haus: "blend", hash: "#/" });
    const st = await s.p.evaluate(() => { vorgaenge = [{ art: "service", nummer: "r1", status: "neu", zeit: Date.now() - 3 * 60000 - 5000, ruftext: "Etwas Wasser, bitte" }];
      vorgangStreifenZeichnen(); const el = document.querySelector(".vstreifen"); return el ? el.textContent : null; });
    pruef(st && /seit 3 Min/.test(st), "ein Ruf ohne Zusage: „seit 3 Min“", st);
    const st2 = await s.p.evaluate(() => { vorgaenge = [{ art: "service", nummer: "r1", status: "neu", zeit: Date.now() - 20000 }]; vorgangStreifenZeichnen();
      const el = document.querySelector(".vstreifen"); return el ? el.textContent : null; });
    pruef(st2 !== null && !/seit/.test(st2), "unter einer Minute: keine Angabe", st2);
    await s.ctx.close();
  }

  console.log("\n══ 5 · Datenschutz: Daten auf diesem Gerät ══");
  {
    const h = await auf({ haus: "blend", hash: "#/datenschutz", initSkript: TEILEN + "localStorage.setItem('omoteno-licht-blend','dunkel'); sessionStorage.setItem('omoteno-gesehen-blend','[\"Waffel Classic\"]');" });
    await h.p.evaluate(() => { location.hash = "#/"; }); await h.p.waitForTimeout(200);
    await h.p.evaluate(() => { location.hash = "#/datenschutz"; }); await h.p.waitForTimeout(400);
    const r = await h.p.evaluate(() => {
      const da = SPEICHER_EINTRAEGE.filter(e => speicherDa(e.m).length).map(e => e.m).sort();
      const knoepfe = [...document.querySelectorAll("[data-speicher-weg]")].map(b => b.dataset.speicherWeg).sort();
      return { da, knoepfe, h: [...document.querySelectorAll("[data-speicher-weg]")].map(b => Math.round(b.getBoundingClientRect().height)) }; });
    pruef(r.knoepfe.length >= 2 && JSON.stringify(r.da) === JSON.stringify(r.knoepfe) && r.knoepfe.includes("omoteno-licht-") && r.knoepfe.includes("omoteno-gesehen-"),
      "„Löschen“ genau an den Einträgen, die im Gerät liegen", r);
    pruef(r.h.every(x => x >= 44), "≥ 44 px", r.h);
    await h.p.click('[data-speicher-weg="omoteno-licht-"]'); await h.p.waitForTimeout(150);
    const w = await h.p.evaluate(() => ({ licht: localStorage.getItem("omoteno-licht-blend"), gesehen: sessionStorage.getItem("omoteno-gesehen-blend"),
      knopf: !!document.querySelector('[data-speicher-weg="omoteno-licht-"]'), satz: document.getElementById("rsMelde").textContent }));
    pruef(w.licht === null && w.gesehen !== null && !w.knopf && w.satz === "Gelöscht.", "ein Tipp löscht genau diesen Eintrag", w);
    await h.ctx.close();
  }

  console.log("\n══ 6 · Breite und Sprache ══");
  for (const [sp, seite] of [["ar", "#/reservieren"], ["de", "#/haus"], ["en", "#/haus"]]) {
    const h = await auf({ haus: "blend", hash: seite, sprache: sp, breite: 360 });
    const r = await h.p.evaluate(() => ({ ueber: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      text: (document.querySelector("[data-reszeit], [data-aktion=seiteTeilen]") || {}).textContent || "" }));
    pruef(r.ueber <= 0, sp + " " + seite + " 360 px: kein Überlauf", r.ueber);
    if (sp === "en" && seite === "#/haus") pruef(r.text === "Share this page", "Englisch übersetzt", r.text);
    await h.ctx.close();
  }

  await browser.close();
  console.log(`\n${n - f} von ${n} ok`);
  if (f) { console.log(f + " Fehler"); process.exit(1); }
})();
