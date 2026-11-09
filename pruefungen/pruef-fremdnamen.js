/* ═══════════════════════════════════════════════════════════════════
   PRÜFUNG · Keine fremden Betriebe und Vorbilder im Verzeichnis (09.11.)

     node pruefungen/pruef-fremdnamen.js
     FREMD_WURZEL=… für Gegenbeweise auf einer Kopie

   Anlass (Nutzer, 09.11.): Omoteno soll als eigenes Produkt verkauft werden; Wettbewerber
   und gestalterische Vorbilder sollen aus Code und Dokumenten verschwinden. Bis dahin
   standen Lieferportale, Ketten, QR-Kartenanbieter und Gestalter als „Muster“, „wie bei“
   und „Vorbild“ in Kommentaren, im Handout, in der Wettbewerbsnotiz und in einem Satz,
   den der Wirt im Board liest.

   Diese Datei ist die EINZIGE Stelle, an der die Namen stehen. Eine namentliche Liste
   (§8.1g D) — ein Muster würde verstecken, was es durchlässt.
   Durchsucht wird jede Textdatei, die git verwaltet (zweite Quelle: `git ls-files`,
   nicht eine Liste von Ordnern), dazu die Texte in PDF-Dateien (pdftotext, falls da).
   Ausgenommen, namentlich und mit Grund:
     · gelieferte Bibliotheken (fremder Code, unverändert),
     · diese Datei selbst.
   Bleiben dürfen (stehen NICHT in der Liste): Dienste, die Omoteno wirklich benutzt und
   in der Datenschutzerklärung nennen muss (Stripe, Klaviyo, Supabase, Anthropic, fal.ai,
   Netlify, Vapi, IONOS, Figma), technische Namen (`-apple-system`, Push-Hosts, Google-
   Fonts-Sperre), die Social-Links eines Betriebs und die Kassensysteme in der Frage
   „Welche Kasse nutzen Sie?“ auf der Anfrageseite (sachlich nötige Nennung).
   Grenze: Die Versionsgeschichte behält ältere Fassungen; diese Prüfung sieht nur den
   aktuellen Stand.
   ═══════════════════════════════════════════════════════════════════ */
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const WURZEL = process.env.FREMD_WURZEL || path.join(__dirname, "..");

/* Wettbewerber, Ketten, Gestalter — klein geschrieben, als Wort gesucht. */
const NAMEN = [
  /* Lieferportale */
  "lieferando", "uber eats", "ubereats", "wolt", "deliveroo", "doordash", "just eat", "justeat", "foodora", "flipdish",
  /* Ketten */
  "mcdonald", "burger king", "kfc", "starbucks", "burgerme", "freddy fresh", "call a pizza", "yoko sushi", "vapiano",
  /* QR-Karten, Bestell- und Kassensuiten, Reservierung (Wettbewerb) */
  "menury", "dinelabs", "simplydelivery", "menutiger", "qwick order", "speiso", "gloriafood", "restolabs", "menubly",
  "opentable", "quandoo", "resmio", "thefork",
  /* Gestalter und Gestaltungsvorbilder */
  "kowalski", "animations.dev", "subframe", "framer", "tinder", "apple-art", "wie bei apple"
];
/* SIDES ist auch ein englisches Wort („sides“) — nur in Großbuchstaben ein Name. */
const NAMEN_GROSS = ["SIDES"];

/* Fremder Code, unverändert geliefert. */
const AUSNAHMEN = [
  /^auslieferung\/lib\//,
  /^auslieferung\/emoji\/lottie-[\d.]+\.min\.js$/,
  /^pruefungen\/werkzeug\/jsQR-[\d.]+\.js$/,
  /^pruefungen\/pruef-fremdnamen\.js$/
];
const TEXT = /\.(html|js|mjs|cjs|ts|json|sql|css|md|txt|toml|py|sh|svg|csv|yml|yaml)$|^_|(^|\/)_[a-z]+$/i;

let n = 0, f = 0;
function pruef(b, t, d) { n++; if (!b) f++; console.log((b ? "  ok   " : "  FEHLER ") + t + (b || d === undefined ? "" : "  → " + d)); }

const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const KLEIN = new RegExp("(^|[^a-z0-9äöüß])(" + NAMEN.map(esc).join("|") + ")(?![a-z0-9äöüß])", "i");
const GROSS = new RegExp("\\b(" + NAMEN_GROSS.map(esc).join("|") + ")\\b");

function finde(txt) {
  const out = [];
  txt.split("\n").forEach((z, i) => {
    if (z.length > 4000 && /data:audio|base64,/.test(z)) return;   /* eingebettete Klänge/Bilder */
    const a = z.match(KLEIN), b = z.match(GROSS);
    if (a) out.push((i + 1) + ": " + a[2].toLowerCase());
    if (b) out.push((i + 1) + ": " + b[1]);
  });
  return out;
}

const dateien = execFileSync("git", ["ls-files", "-z"], { cwd: WURZEL }).toString().split("\0").filter(Boolean);
pruef(dateien.length > 200, `Voraussetzung: git kennt die Dateien (${dateien.length})`);

const treffer = [];
let gelesen = 0, pdfs = 0, pdfOhne = false;
for (const d of dateien) {
  if (AUSNAHMEN.some(r => r.test(d))) continue;
  const voll = path.join(WURZEL, d);
  if (!fs.existsSync(voll)) continue;
  if (/\.pdf$/i.test(d)) {
    try { const t = execFileSync("pdftotext", [voll, "-"], { stdio: ["ignore", "pipe", "ignore"] }).toString();
      pdfs++; for (const x of finde(t)) treffer.push(d + " (PDF) " + x); }
    catch (e) { pdfOhne = true; }
    continue;
  }
  if (!TEXT.test(d)) continue;
  gelesen++;
  for (const x of finde(fs.readFileSync(voll, "utf8"))) treffer.push(d + ":" + x);
}
pruef(gelesen > 200, `Voraussetzung: ${gelesen} Textdateien gelesen`);
if (pdfOhne) console.log("  Hinweis: pdftotext fehlt — PDF-Texte nicht geprüft");
else pruef(pdfs >= 1, `Voraussetzung: ${pdfs} PDF-Dateien als Text gelesen`);

/* Die Prüfung muss ihren Fall treffen können (§8.1g): jeder Name auf einer Probezeile. */
const blind = NAMEN.filter(m => finde("Muster " + m + " hier").length !== 1)
  .concat(NAMEN_GROSS.filter(m => finde("wie " + m + " zeigt").length !== 1));
pruef(!blind.length, "jeder Name der Liste wird auf einer Probezeile gefunden", blind.join(", "));
pruef(finde("Beilagen (sides) dazu, Tinderbox").length === 0, "Wortteile und das englische „sides“ sind keine Treffer");

pruef(!treffer.length, `kein fremder Betrieb und kein Gestaltungsvorbild im Verzeichnis (${treffer.length})`, treffer.slice(0, 20).join(" | "));

console.log(`\n${n - f} von ${n} Proben grün.`);
process.exit(f ? 1 : 0);
