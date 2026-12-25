-- ═══════════════════════════════════════════════════════════════════
--  migration-kunden-infrastruktur.sql · Kunden aus dem Master anlegen,
--  mit eigener Adresse und eigenem Hub (Wunsch 21.12.)
--
--  STAND: SEIT 22.12. LIVE. Danach nachgelesen (Rechte, RLS, je Funktion
--  eine Fassung, Quelltext gleich) und zurückgedreht geprobt:
--  Kunde, Adressen, Bau-Schlüssel.
--
--  Der Weg: Master legt an → Zeile in betriebe (Testphase) samt
--  Markenblatt und Adresse → der Bau auf Netlify holt diese Kunden über
--  hubs_zum_bauen() und erzeugt ihren Hub wie die Häuser im Verzeichnis
--  → die Serverfunktion master-kunde hängt die Adresse an.
--
--  · Alles prüft ist_master() (samt PIN). anon bekommt nur
--    hubs_zum_bauen, und die antwortet allein auf den Bau-Schlüssel;
--    gespeichert ist nur dessen SHA-256.
--  · Absagen als grund, nie als Ausnahme (§2.3g).
--  Probe: pruefungen/pruef-lieferwagen-lokal.sh
-- ═══════════════════════════════════════════════════════════════════
create table if not exists public.kunden_adressen (
  adresse    text primary key check (adresse = lower(adresse) and char_length(adresse) between 4 and 120
               and adresse ~ '^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$'),
  betrieb_id uuid not null references public.betriebe(id) on delete cascade,
  eigene     boolean not null default false,
  stand      text not null default 'neu' check (stand in ('neu', 'wartet', 'verbunden', 'fehler')),
  meldung    text check (meldung is null or char_length(meldung) <= 300),
  geprueft_um timestamptz,
  angelegt   timestamptz not null default now()
);
create index if not exists kunden_adressen_betrieb on public.kunden_adressen (betrieb_id);
create table if not exists public.bau_schluessel (
  eins boolean primary key default true check (eins), hash text not null, angelegt timestamptz not null default now(), zuletzt timestamptz
);
alter table public.kunden_adressen enable row level security;
alter table public.bau_schluessel enable row level security;
revoke all on public.kunden_adressen, public.bau_schluessel from public, anon, authenticated;

create or replace function public.master_kunde_anlegen(p_name text, p_slug text, p_markenblatt jsonb, p_plan text default null, p_preis numeric default null, p_test_tage integer default 30)
returns jsonb language plpgsql volatile security definer set search_path = public as $function$
declare v_id uuid; v_name text := btrim(coalesce(p_name, '')); v_adresse text;
begin
  if not public.ist_master() then return jsonb_build_object('ok', false, 'grund', 'kein_master'); end if;
  if char_length(v_name) not between 2 and 80 or v_name ~ '[<>\\]' then return jsonb_build_object('ok', false, 'grund', 'name'); end if;
  if p_slug is null or p_slug !~ '^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$' or p_slug = any (array['admin','app','api','www','master','kueche','board','konto','start','demo','test',
       'studio','hilfe','support','omoteno','mail','static','assets','cdn','status','einkauf','agb','avv','impressum','datenschutz','nordstern','choco-lamour']) then
    return jsonb_build_object('ok', false, 'grund', 'adresse');
  end if;
  v_adresse := p_slug || '.omoteno.de';
  if exists (select 1 from public.betriebe where slug = p_slug) or exists (select 1 from public.kunden_adressen where adresse = v_adresse) then
    return jsonb_build_object('ok', false, 'grund', 'vergeben');
  end if;
  if jsonb_typeof(p_markenblatt) is distinct from 'object' or jsonb_typeof(p_markenblatt -> 'farben') is distinct from 'object' or p_markenblatt -> 'betrieb' ->> 'slug' is distinct from p_slug
     or octet_length(p_markenblatt::text) > 60000 then
    return jsonb_build_object('ok', false, 'grund', 'markenblatt');
  end if;
  if p_test_tage is null or p_test_tage not between 1 and 365 or (p_preis is not null and p_preis not between 0 and 10000) then return jsonb_build_object('ok', false, 'grund', 'form'); end if;
  begin
    insert into public.betriebe (slug, name, zustand, test_bis, plan, preis_monat, markenblatt)
    values (p_slug, v_name, 'test', now() + make_interval(days => p_test_tage), p_plan, p_preis, p_markenblatt) returning id into v_id;
    insert into public.kunden_adressen (adresse, betrieb_id) values (v_adresse, v_id);
  exception when check_violation then return jsonb_build_object('ok', false, 'grund', 'schranke', 'text', sqlerrm);
            when unique_violation then return jsonb_build_object('ok', false, 'grund', 'vergeben');
  end;
  return jsonb_build_object('ok', true, 'id', v_id, 'adresse', v_adresse);
end $function$;

-- Eine Adresse dazunehmen (Betrieb bekommt höchstens 5) oder wieder lösen.
create or replace function public.master_adresse_setzen(p_betrieb uuid, p_adresse text, p_weg boolean default false)
returns jsonb language plpgsql volatile security definer set search_path = public as $function$
declare v text := lower(btrim(coalesce(p_adresse, ''))); n integer;
begin
  if not public.ist_master() then return jsonb_build_object('ok', false, 'grund', 'kein_master'); end if;
  if p_weg then
    delete from public.kunden_adressen where adresse = v and betrieb_id = p_betrieb; get diagnostics n = row_count;
    return jsonb_build_object('ok', n = 1, 'grund', case when n = 1 then null else 'unbekannt' end);
  end if;
  if not exists (select 1 from public.betriebe where id = p_betrieb) then return jsonb_build_object('ok', false, 'grund', 'unbekannt'); end if;
  if v !~ '^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$' or char_length(v) > 120 or v in ('omoteno.de', 'www.omoteno.de', 'admin.omoteno.de', 'demo.omoteno.de', 'master.omoteno.de') or v like '%.netlify.app' then
    return jsonb_build_object('ok', false, 'grund', 'adresse');
  end if;
  if exists (select 1 from public.kunden_adressen where adresse = v) then return jsonb_build_object('ok', false, 'grund', 'vergeben'); end if;
  if (select count(*) from public.kunden_adressen where betrieb_id = p_betrieb) >= 5 then return jsonb_build_object('ok', false, 'grund', 'zu_viele'); end if;
  insert into public.kunden_adressen (adresse, betrieb_id, eigene) values (v, p_betrieb, v not like '%.omoteno.de');
  return jsonb_build_object('ok', true, 'adresse', v);
end $function$;

create or replace function public.master_adresse_stand(p_adresse text, p_stand text, p_meldung text default null)
returns jsonb language plpgsql volatile security definer set search_path = public as $function$
declare n integer;
begin
  if not public.ist_master() then return jsonb_build_object('ok', false, 'grund', 'kein_master'); end if;
  if p_stand is null or p_stand not in ('neu', 'wartet', 'verbunden', 'fehler') then return jsonb_build_object('ok', false, 'grund', 'form'); end if;
  update public.kunden_adressen set stand = p_stand, meldung = left(p_meldung, 300), geprueft_um = now() where adresse = p_adresse; get diagnostics n = row_count;
  return jsonb_build_object('ok', n = 1);
end $function$;

create or replace function public.master_adressen()
returns table (adresse text, betrieb_id uuid, slug text, eigene boolean, stand text, meldung text, geprueft_um timestamptz)
language sql stable security definer set search_path = public as $function$
  select k.adresse, k.betrieb_id, b.slug, k.eigene, k.stand, k.meldung, k.geprueft_um from public.kunden_adressen k join public.betriebe b on b.id = k.betrieb_id
   where public.ist_master() order by k.angelegt, k.adresse;
$function$;

-- Der Schlüssel für den Bau: einmal gezeigt, danach nur noch als Hash da. Ein neuer macht den alten ungültig.
create or replace function public.master_bau_schluessel_neu()
returns jsonb language plpgsql volatile security definer set search_path = public as $function$
declare v text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  if not public.ist_master() then return jsonb_build_object('ok', false, 'grund', 'kein_master'); end if;
  insert into public.bau_schluessel (eins, hash) values (true, encode(sha256(convert_to(v, 'UTF8')), 'hex'))
  on conflict (eins) do update set hash = excluded.hash, angelegt = now(), zuletzt = null;
  return jsonb_build_object('ok', true, 'schluessel', v);
end $function$;

create or replace function public.hubs_zum_bauen(p_schluessel text)
returns jsonb language plpgsql volatile security definer set search_path = public as $function$
declare v jsonb;
begin
  perform public.schutz_bremsen('bau', 60);
  update public.bau_schluessel set zuletzt = now() where hash = encode(sha256(convert_to(coalesce(p_schluessel, ''), 'UTF8')), 'hex');
  if not found then return jsonb_build_object('ok', false, 'grund', 'schluessel'); end if;
  select coalesce(jsonb_agg(jsonb_build_object('slug', b.slug, 'markenblatt', b.markenblatt,
           'adressen', (select coalesce(jsonb_agg(k.adresse order by k.adresse), '[]'::jsonb) from public.kunden_adressen k where k.betrieb_id = b.id)) order by b.slug), '[]'::jsonb)
    into v from public.betriebe b where exists (select 1 from public.kunden_adressen k where k.betrieb_id = b.id);
  return jsonb_build_object('ok', true, 'kunden', v);
end $function$;

revoke execute on function public.master_kunde_anlegen(text, text, jsonb, text, numeric, integer), public.master_adresse_setzen(uuid, text, boolean), public.master_adresse_stand(text, text, text),
  public.master_adressen(), public.master_bau_schluessel_neu(), public.hubs_zum_bauen(text) from public, anon, authenticated;
grant execute on function public.master_kunde_anlegen(text, text, jsonb, text, numeric, integer), public.master_adresse_setzen(uuid, text, boolean), public.master_adresse_stand(text, text, text),
  public.master_adressen(), public.master_bau_schluessel_neu() to authenticated;
grant execute on function public.hubs_zum_bauen(text) to anon;
