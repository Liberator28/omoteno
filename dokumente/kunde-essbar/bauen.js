// Erzeugt die Einrichtungs-Anleitung für Essbar: node dokumente/kunde-essbar/bauen.js [--png]
// HTML -> PDF (A4) über das vorinstallierte Chromium von Playwright.
// Prüft vorher (§0, §8.1ae): Schriften geladen, nichts läuft seitlich über, jede Board-/Konto-Beschriftung,
// die in der Anleitung in „…“ steht und als Bedienelement gemeint ist, steht wirklich in seiten/*.html,
// und es steht kein Schlüssel (pk_…) und keine echte E-Mail darin.
const path = require("path");
const fs = require("fs");
const { chromium } = require("playwright");

const ORDNER = __dirname;
const OBEN = path.resolve(ORDNER, "..", "..");
const QUELLE = path.join(ORDNER, "anleitung.html");
const ZIEL = path.join(ORDNER, "Essbar-Einrichtung.pdf");
const MIT_PNG = process.argv.includes("--png");
const PNG_ORDNER = process.env.ANLEITUNG_PNG || path.join(ORDNER, "vorschau");

/* Beschriftungen aus Board und Konto, auf die sich die Anleitung beruft — zweite Quelle sind die Seiten selbst. */
const BESCHRIFTUNGEN = {
  "seiten/admin.html": ["Bestellungen", "Karte", "Tische", "Zahlen", "Gästeseite", "Einstellungen", "Zugriffsrechte",
    "Was Personal und Manager sehen", "Bestellzeiten", "Karte einlesen", "Gericht hinzufügen", "Kopf &amp; Logo", "Farben",
    "Ihre Worte", "Melden", "Betrieb", "Gäste-Newsletter", "Newsletter aktiv", "Codes für den Newsletter", "20 Codes nachfüllen",
    "Gäste &amp; Newsletter", "Aussehen der E-Mail", "HTML kopieren", "Speichern", "Schichtleitung", "Einkauf", "Alles",
    "Tageszahlen", "Berichte exportieren", "Einkauf und Kalkulation", "Finanzexport", "Teamziele bearbeiten", "Teamziele freigeben",
    "Passwort vergessen?", "PIN"],
  "seiten/konto.html": ["Dein Team", "Jemanden einladen", "E-Mail", "Name (für dich)", "Rolle", "Einladen", "Kopieren",
    "Manager — sieht die Tageszahlen, mehr nach deiner Freigabe", "Team — führt den Betrieb, ohne Finanzzahlen", "Küche — sieht nur die Bons"]
};

(async () => {
  const fehler = [];
  for (const [datei, namen] of Object.entries(BESCHRIFTUNGEN)) {
    const text = fs.readFileSync(path.join(OBEN, datei), "utf8");
    for (const n of namen) if (!text.includes(n)) fehler.push("Beschriftung fehlt in " + datei + ": " + n);
  }
  const quelle = fs.readFileSync(QUELLE, "utf8");
  if (/pk_[A-Za-z0-9]{6,}/.test(quelle)) fehler.push("Ein Klaviyo-Schlüssel steht in der Anleitung");
  const mails = (quelle.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[a-z]{2,}/g) || []).filter(m => !/example\.com$/.test(m));
  if (mails.length) fehler.push("Echte E-Mail-Adresse in der Anleitung: " + mails.join(", "));
  for (const d of ["datenbank/kunde-essbar-anlegen.sql", "datenbank/kunde-essbar-klaviyo.sql", "markenblaetter/essbar.json"])
    if (!fs.existsSync(path.join(OBEN, d))) fehler.push("Die Anleitung nennt " + d + ", die Datei fehlt");

  const browser = await chromium.launch();
  const seite = await browser.newPage();
  seite.on("pageerror", e => fehler.push("pageerror: " + e.message));
  seite.on("requestfailed", r => fehler.push("Anfrage fehlgeschlagen: " + r.url()));
  await seite.goto("file://" + QUELLE, { waitUntil: "load" });
  await seite.evaluate(() => document.fonts.ready);
  const schriften = await seite.evaluate(() =>
    ["Instrument Sans", "Instrument Serif", "JetBrains Mono"].map(f => [f, document.fonts.check(`12px "${f}"`)]));
  for (const [f, ok] of schriften) if (!ok) fehler.push("Schrift nicht geladen: " + f);

  /* Seitlicher Überlauf in der Druckbreite (A4 minus Ränder = 178 mm). */
  await seite.emulateMedia({ media: "print" });
  await seite.setViewportSize({ width: Math.round(178 / 25.4 * 96), height: 1200 });
  const ueber = await seite.evaluate(() => {
    const breit = document.documentElement.clientWidth, aus = [];
    document.querySelectorAll(".kapitel *").forEach(e => {
      const r = e.getBoundingClientRect();
      if (r.width && r.right > breit + 1) aus.push(e.tagName + "." + e.className + " " + Math.round(r.right - breit) + " px");
    });
    return aus.slice(0, 8);
  });
  ueber.forEach(u => fehler.push("Läuft seitlich über: " + u));

  if (fehler.length) { console.error(fehler.join("\n")); await browser.close(); process.exit(1); }

  await seite.pdf({
    path: ZIEL, format: "A4", printBackground: true, preferCSSPageSize: true,
    displayHeaderFooter: true, headerTemplate: "<span></span>",
    footerTemplate: '<div style="width:100%;font:7px monospace;letter-spacing:.14em;color:#5F5B4B;padding:0 16mm;display:flex;justify-content:space-between">' +
      '<span>ESSBAR · EINRICHTUNG · OMOTENO</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>'
  });
  console.log("geschrieben: " + path.relative(OBEN, ZIEL) + " (" + Math.round(fs.statSync(ZIEL).size / 1024) + " KB)");

  if (MIT_PNG) {
    fs.mkdirSync(PNG_ORDNER, { recursive: true });
    const pdfSeite = await browser.newPage({ viewport: { width: 794, height: 1123 } });
    await pdfSeite.goto("file://" + QUELLE, { waitUntil: "load" });
    await pdfSeite.evaluate(() => document.fonts.ready);
    await pdfSeite.emulateMedia({ media: "print" });
    await pdfSeite.screenshot({ path: path.join(PNG_ORDNER, "gesamt.png"), fullPage: true });
    console.log("Vorschau: " + PNG_ORDNER);
  }
  await browser.close();
})();
