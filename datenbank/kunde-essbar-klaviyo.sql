-- ═══════════════════════════════════════════════════════════════════
--  kunde-essbar-klaviyo.sql · Klaviyo mit Essbar verbinden (21.11.)
--
--  Keine Migration, nur DATEN: die IDs gibt es nur im Klaviyo-Konto.
--  Erst ausführen, wenn in Klaviyo die Liste „Essbar“ und die beiden
--  Abläufe angelegt sind (dokumente/kunde-essbar/Essbar-Einrichtung.pdf,
--  Kapitel 8 und 9). Dann die VIER Platzhalter unten durch die IDs aus
--  Klaviyo ersetzen und im SQL-Editor von Supabase ausführen.
--
--  Wo die IDs stehen:
--    Liste     → Klaviyo: Audience → Lists & Segments → „Essbar“ →
--                Settings → „List ID“ (6 Zeichen, z. B. „UvPrnH“)
--    Ablauf    → Flows → den Ablauf öffnen → die Adresse im Browser
--                endet auf /flow/<ID>/ …
--    Vorlage   → im Ablauf die Mail öffnen → „Edit“ → die Adresse endet
--                auf /template/<ID>/ … (Content → Templates zeigt sie auch)
--
--  Wiederholbar: ein zweiter Lauf ersetzt nur die IDs. Bricht laut ab,
--  wenn noch ein Platzhalter drinsteht oder der Betrieb fehlt.
-- ═══════════════════════════════════════════════════════════════════

do $kl$
declare
  v_liste        text := 'LISTE-ID';            -- ← List ID der Liste „Essbar“
  v_willkommen   text := 'FLOW-WILLKOMMEN';     -- ← Flow ID „Essbar · Willkommen“
  v_w_vorlage    text := 'VORLAGE-WILLKOMMEN';  -- ← Template ID der Willkommens-Mail
  v_rueck        text := 'FLOW-RUECKHOLUNG';    -- ← Flow ID „Essbar · Rückholung“
  v_r_vorlage    text := 'VORLAGE-RUECKHOLUNG'; -- ← Template ID der Mail „Wir vermissen Sie“
  v_betrieb uuid;
begin
  if 'LISTE-ID' in (v_liste) or v_willkommen like 'FLOW-%' or v_rueck like 'FLOW-%' or v_w_vorlage like 'VORLAGE-%' or v_r_vorlage like 'VORLAGE-%' then
    raise exception 'Bitte zuerst die Platzhalter durch die IDs aus Klaviyo ersetzen.';
  end if;
  if v_liste !~ '^[A-Za-z0-9]{4,12}$' then
    raise exception 'List ID „%“ sieht nicht wie eine Klaviyo-ID aus (nur Buchstaben und Ziffern).', v_liste;
  end if;
  select id into v_betrieb from public.betriebe where slug = 'essbar';
  if v_betrieb is null then
    raise exception 'Essbar gibt es noch nicht — zuerst kunde-essbar-anlegen.sql ausführen.';
  end if;

  update public.betriebe set klaviyo_liste_id = v_liste where id = v_betrieb;

  insert into public.klaviyo_flows (betrieb_id, art, flow_id, vorlage_id)
  values (v_betrieb, 'willkommen',  v_willkommen, v_w_vorlage),
         (v_betrieb, 'rueckholung', v_rueck,      v_r_vorlage)
  on conflict (betrieb_id, art) do update
    set flow_id = excluded.flow_id, vorlage_id = excluded.vorlage_id;
end
$kl$;

-- Nachlesen: eine Liste, zwei Abläufe
select b.slug, b.klaviyo_liste_id, f.art, f.flow_id, f.vorlage_id
from public.betriebe b
left join public.klaviyo_flows f on f.betrieb_id = b.id
where b.slug = 'essbar'
order by f.art;
