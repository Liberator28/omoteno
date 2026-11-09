/* ═══════════════════════════════════════════════════════════════════
   WERKZEUG · Klangdateien aus dem TONWERK-Block rendern (09.11.)

     NODE_PATH=$(npm root -g) node pruefungen/werkzeug/toene-rendern.js [--schreiben]

   Die Datei-Fassungen in KLAENGE (seiten/admin.html) spielt das Board, wenn Web Audio schläft
   (iPhone im Hintergrund, über <audio>). Sie müssen klingen wie der Live-Weg — deshalb werden sie
   aus DEMSELBEN Block gerendert (OfflineAudioContext in Chromium), nicht von Hand gebaut.
   Ohne --schreiben gibt es nur Länge und Spitze je Klang aus.
   ═══════════════════════════════════════════════════════════════════ */
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

const ADMIN = process.env.ADMIN_DATEI || path.join(__dirname, "..", "..", "seiten", "admin.html");
const RATE = 11025;               /* Tiefpass ≤ 3 kHz — 11 kHz reichen und halten das Dokument klein */
const NAMEN = ["ruhig", "moderat", "stark", "puls", "orbit", "abholen"];

function tonBlock(html) {
  const a = html.indexOf("/* ╔═══ TONWERK · GETEILTER BLOCK · ANFANG");
  const e = html.indexOf("/* ╚═══ TONWERK · GETEILTER BLOCK · ENDE");
  if (a < 0 || e < a) throw new Error("TONWERK-Block nicht gefunden in " + ADMIN);
  return html.slice(a, html.indexOf("\n", e) + 1);
}
/* Leiser Ausklang am Ende (< −56 dBFS) wird abgeschnitten, die letzten 30 ms blenden aus — sonst knackt es. */
function kuerzen(proben) {
  let n = proben.length;
  while (n > 0 && Math.abs(proben[n - 1]) < 0.0016) n--;
  const s = proben.slice(0, n), f = Math.min(n, Math.round(RATE * 0.03));
  for (let i = 0; i < f; i++) s[n - 1 - i] *= i / f;
  return s;
}
function wav(roh) {
  const proben = kuerzen(roh), n = proben.length, buf = Buffer.alloc(44 + n * 2);
  buf.write("RIFF", 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write("WAVE", 8);
  buf.write("fmt ", 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(RATE, 24); buf.writeUInt32LE(RATE * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34);
  buf.write("data", 36); buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) buf.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(proben[i] * 32767))), 44 + i * 2);
  return buf;
}
async function rendern(block) {
  const b = await chromium.launch();
  const p = await b.newPage();
  await p.setContent("<html><body></body></html>");
  await p.addScriptTag({ content: block });
  const r = await p.evaluate(async ({ namen, rate }) => {
    const aus = {};
    for (const n of namen) {
      const c = new OfflineAudioContext(1, Math.ceil(rate * tonDauer(n)), rate);
      tonSpielen(c, n, 1);
      aus[n] = Array.from((await c.startRendering()).getChannelData(0));
    }
    return aus;
  }, { namen: NAMEN, rate: RATE });
  await b.close();
  return r;
}
module.exports = { tonBlock, rendern, wav, kuerzen, RATE, NAMEN };

if (require.main === module) (async () => {
  const html = fs.readFileSync(ADMIN, "utf8");
  const r = await rendern(tonBlock(html));
  const zeilen = NAMEN.map(n => {
    const s = r[n], spitze = s.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
    console.log(n.padEnd(8), (kuerzen(s).length / RATE).toFixed(2) + " s", "Spitze " + spitze.toFixed(3));
    return "  " + (n + ":").padEnd(9) + '"data:audio/wav;base64,' + wav(s).toString("base64") + '"';
  });
  if (!process.argv.includes("--schreiben")) return;
  const a = html.indexOf("const KLAENGE = {"), e = html.indexOf("\n};", a);
  if (a < 0 || e < a) throw new Error("KLAENGE nicht gefunden");
  fs.writeFileSync(ADMIN, html.slice(0, a) + "const KLAENGE = {\n" + zeilen.join(",\n") + html.slice(e));
  console.log("KLAENGE in " + path.relative(process.cwd(), ADMIN) + " neu geschrieben.");
})();
