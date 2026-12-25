-- ═══════════════════════════════════════════════════════════════════
--  migration-lieferwagen.sql · Lieferwagen, Aufgaben, Personenzahl vom
--  Gast, Sperre des Saalplans (Wünsche vom 21.10., gebaut 21.12.)
--
--  STAND: SEIT 22.12. LIVE. Danach nachgelesen (Rechte, RLS, je Funktion
--  eine Fassung, Quelltext gleich) und zurückgedreht geprobt:
--  Wagen, Aufträge, Sperre, Personenzahl.
--  Gelesen vor dem Bau (Live-Katalog 21.12.): bestellungen.personen gibt
--  es schon (integer, niemand schreibt sie) · quelle/abholung wie in
--  migration-lieferung.sql · saal_einstellungen(betrieb_id,daten,geaendert).
--
--  1. lieferwagen + lieferauftraege: lesen Mitglieder, schreiben NUR die
--     Funktionen (kein INSERT/UPDATE-Recht, CLAUDE.md §2.3f).
--  2. lieferwagen_speichern (nur Inhaber, höchstens 6 aktive),
--     lieferung_zuteilen (jedes Mitglied: der Service teilt zu).
--  3. bestellung_personen_setzen (anon): Der Gast weist sich mit der
--     Quittungsnummer SEINER Bestellung aus (zufällig, UNIQUE). Nur
--     Tischbestellungen der letzten 2 Stunden, 1..30 Personen. Sie ändert
--     nichts als diese Zahl.
--  4. saal_einstellungen.gesperrt + saal_sperren (nur Inhaber). Die Sperre
--     schützt vor Versehen, sie ist kein Recht: Der Inhaber hebt sie auf.
--  Absagen kommen als grund, nie als Ausnahme (§2.3g).
--  Probe: pruefungen/pruef-lieferwagen-lokal.sh
-- ═══════════════════════════════════════════════════════════════════
create table if not exists public.lieferwagen (
  id         uuid primary key default gen_random_uuid(),
  betrieb_id uuid not null references public.betriebe(id) on delete cascade,
  name       text not null check (char_length(name) between 1 and 24 and name !~ '[<>"''`&\\]'),
  farbe      text not null default '#D89B2B' check (farbe ~ '^#[0-9A-Fa-f]{6}$'),
  fahrer     text check (fahrer is null or (char_length(fahrer) between 1 and 40 and fahrer !~ '[<>"''`&\\]')),
  aktiv      boolean not null default true,
  angelegt   timestamptz not null default now()
);
create index if not exists lieferwagen_betrieb on public.lieferwagen (betrieb_id);
create table if not exists public.lieferauftraege (
  bestellung_id uuid primary key references public.bestellungen(id) on delete cascade,
  betrieb_id    uuid not null references public.betriebe(id) on delete cascade,
  wagen_id      uuid not null references public.lieferwagen(id) on delete cascade,
  stand         text not null default 'zugeteilt' check (stand in ('zugeteilt', 'unterwegs', 'geliefert')),
  geaendert_von uuid,
  geaendert_um  timestamptz not null default now()
);
create index if not exists lieferauftraege_betrieb on public.lieferauftraege (betrieb_id, stand);
create index if not exists lieferauftraege_wagen on public.lieferauftraege (wagen_id);
alter table public.lieferwagen enable row level security;
alter table public.lieferauftraege enable row level security;
revoke all on public.lieferwagen, public.lieferauftraege from public, anon, authenticated;
grant select on public.lieferwagen, public.lieferauftraege to authenticated;
do $$ begin
  if not exists (select 1 from pg_policy where polrelid = 'public.lieferwagen'::regclass and polname = 'wagen mitglieder lesen') then
    create policy "wagen mitglieder lesen" on public.lieferwagen for select to authenticated using (betrieb_id in (select public.meine_betriebe()));
  end if;
  if not exists (select 1 from pg_policy where polrelid = 'public.lieferauftraege'::regclass and polname = 'auftraege mitglieder lesen') then
    create policy "auftraege mitglieder lesen" on public.lieferauftraege for select to authenticated using (betrieb_id in (select public.meine_betriebe()));
  end if;
end $$;

create or replace function public.lieferwagen_speichern(p_betrieb uuid, p_id uuid, p_name text, p_farbe text, p_fahrer text, p_aktiv boolean default true)
returns jsonb language plpgsql volatile security definer set search_path = public as $function$
declare v_id uuid; v_fahrer text := nullif(btrim(coalesce(p_fahrer, '')), '');
begin
  if auth.uid() is null or p_betrieb is null or public.ist_inhaber(p_betrieb) is not true then return jsonb_build_object('ok', false, 'grund', 'kein_recht'); end if;
  if p_name is null or char_length(btrim(p_name)) not between 1 and 24 or p_name ~ '[<>"''`&\\]' then return jsonb_build_object('ok', false, 'grund', 'name'); end if;
  if v_fahrer is not null and (char_length(v_fahrer) > 40 or v_fahrer ~ '[<>"''`&\\]') then return jsonb_build_object('ok', false, 'grund', 'name'); end if;
  if p_farbe is null or p_farbe !~ '^#[0-9A-Fa-f]{6}$' then return jsonb_build_object('ok', false, 'grund', 'farbe'); end if;
  -- Zwei gleichzeitige „+“ zählen nacheinander, nicht beide „noch 5“.
  perform pg_advisory_xact_lock(hashtext('lieferwagen'), hashtext(p_betrieb::text));
  if p_id is null then
    if (select count(*) from public.lieferwagen where betrieb_id = p_betrieb and aktiv) >= 6 then return jsonb_build_object('ok', false, 'grund', 'zu_viele'); end if;
    insert into public.lieferwagen (betrieb_id, name, farbe, fahrer) values (p_betrieb, btrim(p_name), p_farbe, v_fahrer) returning id into v_id;
  else
    update public.lieferwagen set name = btrim(p_name), farbe = p_farbe, fahrer = v_fahrer, aktiv = coalesce(p_aktiv, true)
     where id = p_id and betrieb_id = p_betrieb and aktiv returning id into v_id;
    if v_id is null then return jsonb_build_object('ok', false, 'grund', 'unbekannt'); end if;
    -- Ein entfernter Wagen gibt seine offenen Lieferungen zurück; Erledigtes bleibt stehen.
    if p_aktiv is false then delete from public.lieferauftraege where wagen_id = v_id and stand <> 'geliefert'; end if;
  end if;
  return jsonb_build_object('ok', true, 'id', v_id);
end $function$;

create or replace function public.lieferung_zuteilen(p_bestellung uuid, p_wagen uuid, p_stand text default 'zugeteilt')
returns jsonb language plpgsql volatile security definer set search_path = public as $function$
declare b public.bestellungen%rowtype;
begin
  if auth.uid() is null then return jsonb_build_object('ok', false, 'grund', 'kein_recht'); end if;
  select * into b from public.bestellungen where id = p_bestellung for update;
  if not found or not exists (select 1 from public.meine_betriebe() m where m = b.betrieb_id) then return jsonb_build_object('ok', false, 'grund', 'kein_recht'); end if;
  if b.quelle is distinct from 'lieferung' or b.abholung is true then return jsonb_build_object('ok', false, 'grund', 'keine_lieferung'); end if;
  if coalesce(b.status, 'neu') in ('storniert', 'abgelehnt', 'fertig') then return jsonb_build_object('ok', false, 'grund', 'vorbei'); end if;
  if p_wagen is null then
    delete from public.lieferauftraege where bestellung_id = b.id;
    return jsonb_build_object('ok', true);
  end if;
  if p_stand is null or p_stand not in ('zugeteilt', 'unterwegs', 'geliefert') then return jsonb_build_object('ok', false, 'grund', 'stand'); end if;
  if not exists (select 1 from public.lieferwagen w where w.id = p_wagen and w.betrieb_id = b.betrieb_id and w.aktiv) then return jsonb_build_object('ok', false, 'grund', 'wagen'); end if;
  insert into public.lieferauftraege as a (bestellung_id, betrieb_id, wagen_id, stand, geaendert_von) values (b.id, b.betrieb_id, p_wagen, p_stand, auth.uid())
  on conflict (bestellung_id) do update set wagen_id = excluded.wagen_id, stand = excluded.stand, geaendert_von = auth.uid(), geaendert_um = now();
  return jsonb_build_object('ok', true);
end $function$;

create or replace function public.bestellung_personen_setzen(p_betrieb_id uuid, p_gast_kennung text, p_personen integer)
returns jsonb language plpgsql volatile security definer set search_path = public as $function$
declare n integer;
begin
  perform public.schutz_bremsen('personen', 120);
  if p_personen is null or p_personen not between 1 and 30 or p_betrieb_id is null or coalesce(char_length(p_gast_kennung), 0) < 8 then
    return jsonb_build_object('ok', false);
  end if;
  update public.bestellungen set personen = p_personen
   where betrieb_id = p_betrieb_id and gast_kennung = p_gast_kennung and quelle = 'tisch' and zeitpunkt > now() - interval '2 hours';
  get diagnostics n = row_count;
  return jsonb_build_object('ok', n = 1);
end $function$;

alter table public.saal_einstellungen add column if not exists gesperrt boolean not null default false;
create or replace function public.saal_sperren(p_betrieb uuid, p_an boolean)
returns jsonb language plpgsql volatile security definer set search_path = public as $function$
begin
  if auth.uid() is null or p_betrieb is null or public.ist_inhaber(p_betrieb) is not true then return jsonb_build_object('ok', false, 'grund', 'kein_recht'); end if;
  insert into public.saal_einstellungen (betrieb_id, daten, gesperrt) values (p_betrieb, '{}'::jsonb, coalesce(p_an, false))
  on conflict (betrieb_id) do update set gesperrt = coalesce(p_an, false);
  return jsonb_build_object('ok', true);
end $function$;

revoke execute on function public.lieferwagen_speichern(uuid, uuid, text, text, text, boolean), public.lieferung_zuteilen(uuid, uuid, text),
  public.bestellung_personen_setzen(uuid, text, integer), public.saal_sperren(uuid, boolean) from public, anon, authenticated;
grant execute on function public.lieferwagen_speichern(uuid, uuid, text, text, text, boolean), public.lieferung_zuteilen(uuid, uuid, text),
  public.saal_sperren(uuid, boolean) to authenticated;
grant execute on function public.bestellung_personen_setzen(uuid, text, integer) to anon, authenticated;
