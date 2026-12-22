/* ═══════════════════════════════════════════════════════════════════
   MASTER-KUNDE · Adresse anhängen, Hub bauen lassen, Stand prüfen

   Ausrollen (MIT Token-Prüfung): supabase functions deploy master-kunde
   Geheimnisse (Supabase → Edge Functions → Secrets), nie im Browser:
     NETLIFY_TOKEN     persönlicher Zugriffsschlüssel von Netlify
     NETLIFY_SITE_ID   das Projekt, das omoteno.de ausliefert
     NETLIFY_BAU_HOOK  Adresse des Build Hooks (https://api.netlify.com/build_hooks/…)

   Die erste Frage jeder Anfrage geht MIT DEM TOKEN DES AUFRUFERS an
   ist_master() (samt PIN). Angehängt und geprüft wird nur eine Adresse,
   die in kunden_adressen steht — eine frei getippte erreicht nie das Netz.
   aktion: verbinden | loesen | pruefen (adresse) · bauen · bereit
   ═══════════════════════════════════════════════════════════════════ */
import { createClient } from "npm:@supabase/supabase-js@2";

const antwort = (koerper: unknown, status = 200) =>
  new Response(JSON.stringify(koerper), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      /* Liste aus @supabase/supabase-js/cors (pruefungen/stand-supabase-cors.mjs). */
      "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-retry-count, traceparent, tracestate, baggage",
    },
  });
const fehler = (grund: string, mehr?: Record<string, unknown>) => antwort({ ok: false, grund, ...(mehr ?? {}) });
type Zeile = { adresse: string; slug: string; stand: string };

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return antwort({}, 200);
  if (req.method !== "POST") return antwort({ ok: false, grund: "nur_post" }, 405);
  const basis = Deno.env.get("SUPABASE_URL") ?? "", anon = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
  const token = Deno.env.get("NETLIFY_TOKEN") ?? "", projekt = Deno.env.get("NETLIFY_SITE_ID") ?? "", hook = Deno.env.get("NETLIFY_BAU_HOOK") ?? "";
  const db = createClient(basis, anon, { global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } }, auth: { persistSession: false } });
  const { data: istMaster, error: rolleFehler } = await db.rpc("ist_master");
  if (rolleFehler || istMaster !== true) return fehler("kein_master");

  let a: { aktion?: string; adresse?: string };
  try { a = await req.json(); } catch { return fehler("kein_json"); }
  const aktion = String(a.aktion ?? "");
  const netlifyDa = !!token && /^[0-9a-f-]{36}$/i.test(projekt), hookDa = /^https:\/\/api\.netlify\.com\/build_hooks\/[0-9a-z]+$/i.test(hook);

  try {
    if (aktion === "bereit") return antwort({ ok: true, netlify: netlifyDa, hook: hookDa });
    if (aktion === "bauen") {
      if (!hookDa) return fehler("einrichtung");
      const r = await fetch(hook, { method: "POST", signal: AbortSignal.timeout(15000) });
      return r.ok ? antwort({ ok: true }) : fehler("netlify", { code: r.status });
    }
    if (!["verbinden", "loesen", "pruefen"].includes(aktion)) return fehler("aktion");

    const { data: liste, error } = await db.rpc("master_adressen");
    if (error) return fehler("datenbank");
    const z = ((liste ?? []) as Zeile[]).find((x) => x.adresse === String(a.adresse ?? ""));
    if (!z) return fehler("adresse");
    const merken = (stand: string, meldung: string | null) => db.rpc("master_adresse_stand", { p_adresse: z.adresse, p_stand: stand, p_meldung: meldung });

    if (aktion !== "pruefen") {
      if (!netlifyDa) return fehler("einrichtung");
      const ziel = "https://api.netlify.com/api/v1/sites/" + projekt, kopf = { Authorization: "Bearer " + token, "Content-Type": "application/json" };
      const site = await fetch(ziel, { headers: kopf, signal: AbortSignal.timeout(15000) });
      if (!site.ok) return fehler("netlify", { code: site.status });
      /* Die Liste wird als Ganzes ersetzt: erst lesen, dann genau EINE Adresse ändern — sonst fielen die anderen Kunden heraus. */
      const stand = await site.json() as { domain_aliases?: unknown };
      if (!Array.isArray(stand.domain_aliases)) return fehler("netlify", { code: 0 });
      const alt = stand.domain_aliases.map(String), neu = aktion === "loesen" ? alt.filter((x) => x !== z.adresse) : alt.includes(z.adresse) ? alt : [...alt, z.adresse];
      if (neu.length !== alt.length) {
        const r = await fetch(ziel, { method: "PATCH", headers: kopf, body: JSON.stringify({ domain_aliases: neu }), signal: AbortSignal.timeout(20000) });
        if (!r.ok) { await merken("fehler", "Netlify hat die Adresse abgelehnt (" + r.status + ")"); return fehler("netlify", { code: r.status }); }
      }
      if (aktion === "loesen") return antwort({ ok: true });
    }
    /* Steht der richtige Hub unter der Adresse? Der Hub trägt seinen Slug im Markenblatt. */
    let da = false, warum = "noch nicht erreichbar";
    try {
      const r = await fetch("https://" + z.adresse + "/", { redirect: "manual", signal: AbortSignal.timeout(12000) });
      const text = r.status === 200 ? await r.text() : "";
      da = new RegExp("slug[\"']?\\s*:\\s*[\"']" + z.slug + "[\"']").test(text);
      if (!da) warum = r.status === 200 ? "zeigt noch eine andere Seite" : "antwortet mit " + r.status;
    } catch { /* DNS oder Zertifikat fehlt noch */ }
    await merken(da ? "verbunden" : "wartet", da ? null : warum);
    return antwort({ ok: true, stand: da ? "verbunden" : "wartet", meldung: da ? null : warum });
  } catch (e) {
    return fehler("ausnahme", { text: String((e as Error)?.message ?? e).slice(0, 200) });
  }
});
