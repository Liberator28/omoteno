#!/usr/bin/env node
/* ═══════════════════════════════════════════════════════════════
   KUNDEN HOLEN · Häuser, die im Master angelegt wurden

   node erzeuger/kunden-holen.js <zielordner>
   Schreibt je Kunde <slug>.json (Markenblatt) und adressen.json.
   Braucht OMOTENO_BAU (Bau-Schlüssel, im Master erzeugt, bei Netlify
   als Umgebungsvariable eingetragen). Ohne ihn: Ausgang 0, nichts zu
   tun — die Häuser im Verzeichnis werden gebaut wie immer.
   Mit Schlüssel und OHNE Antwort: Ausgang 1. Der Bau bricht dann ab und
   Netlify behält die vorige Fassung — sonst wären die Kunden aus dem
   Master nach einem Netzfehler offline.
   ═══════════════════════════════════════════════════════════════ */
"use strict";
const fs = require("fs"), path = require("path");
const ziel = process.argv[2], bau = process.env.OMOTENO_BAU || "";
const vorlage = fs.readFileSync(path.join(__dirname, "..", "vorlagen", "hub.vorlage.html"), "utf8");
/* Adresse und öffentlicher Schlüssel stehen im Gerüst — eine Quelle, nicht zwei. */
const basis = process.env.OMOTENO_DB_ADRESSE || (/https:\/\/[a-z0-9]{20}\.supabase\.co/.exec(vorlage) || [""])[0];
const anon = (/["'](eyJ[\w-]+\.[\w-]+\.[\w-]+|sb_publishable_[\w-]+)["']/.exec(vorlage) || [])[1] || "";
(async () => {
  fs.mkdirSync(ziel, { recursive: true });
  if(!bau){ console.log("   (kein OMOTENO_BAU — nur die Häuser aus dem Verzeichnis)"); return; }
  if(!basis || !anon) throw new Error("Datenbank-Adresse im Gerüst nicht gefunden");
  let r, versuch = 0;
  for(;;){ try{ r = await fetch(basis + "/rest/v1/rpc/hubs_zum_bauen", { method: "POST", headers: { apikey: anon, Authorization: "Bearer " + anon, "Content-Type": "application/json" }, body: JSON.stringify({ p_schluessel: bau }), signal: AbortSignal.timeout(15000) }); if(r.ok) break; throw new Error("Antwort " + r.status); }
    catch(e){ if(++versuch >= 3) throw e; await new Promise(x => setTimeout(x, 1500 * versuch)); } }
  const j = await r.json();
  if(!j || j.ok !== true || !Array.isArray(j.kunden)) throw new Error("Bau-Schlüssel abgelehnt (" + (j && j.grund) + ")");
  const adressen = {};
  for(const k of j.kunden){
    if(!/^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/.test(k.slug)) continue;
    adressen[k.slug] = (k.adressen || []).filter(a => /^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/.test(a));
    if(k.markenblatt && !fs.existsSync(path.join(__dirname, "..", "markenblaetter", k.slug + ".json"))) fs.writeFileSync(path.join(ziel, k.slug + ".json"), JSON.stringify(k.markenblatt));
  }
  fs.writeFileSync(path.join(ziel, "adressen.json"), JSON.stringify(adressen));
  console.log("   " + j.kunden.length + " Kunden aus dem Master");
})().catch(e => { console.error("   Kunden aus dem Master nicht geholt: " + e.message); process.exit(1); });
