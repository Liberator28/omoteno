-- ═══════════════════════════════════════════════════════════════════
--  migration-trennung.sql — trennungsbericht(): sind die Betriebe wirklich getrennt?
--
--  STAND 29.11. (Katalog gelesen): trennungsbericht() ist LIVE vorhanden, Rückgabe
--  TABLE(bereich, objekt, befund, stufe, hinweis) — der Körper ist NICHT mit dieser Datei verglichen.
--  NACHTRAG FÜRS VERZEICHNIS (16.11.). master.html ruft rpc('trennungsbericht') und verweist auf
--  „supabase-trennung.sql“ — die Datei lag nie im Repository. Ob live eine Fassung existiert, ist von hier
--  nicht geprüft. Lesefrage zuerst:
--      select pg_get_functiondef(p.oid) from pg_proc p join pg_namespace n on n.oid=p.pronamespace
--       where n.nspname='public' and p.proname='trennungsbericht';
--  Gibt es sie schon: vergleichen, nicht blind ersetzen (die Rückgabespalten müssen stufe, bereich, objekt,
--  befund, hinweis heißen — so liest master.html sie).
--
--  Die Funktion LIEST nur den Katalog. Sie prüft, was in den Regeln steht — nicht, wie sich ein echtes Konto
--  verhält (dafür: datenbank/pruef-rechte.sql im SQL-Editor). Nur der Master darf sie rufen.
--  STAND: NICHT EINGESPIELT. Lokale Probe: pruefungen/pruef-anfragen-trennung-lokal.sh
-- ═══════════════════════════════════════════════════════════════════
create or replace function public.trennungsbericht()
returns table (stufe text, bereich text, objekt text, befund text, hinweis text)
language plpgsql stable security definer
set search_path to 'public'
as $$
begin
  if not public.ist_master() then
    raise exception 'kein_master' using errcode = '42501';
  end if;

  -- 1 · Jede Tabelle mit betrieb_id braucht RLS
  return query
  select case when c.relrowsecurity then 'gut' else 'kritisch' end,
         'Tabelle'::text, c.relname::text,
         case when c.relrowsecurity then 'Zeilenschutz ist eingeschaltet.' else 'Zeilenschutz (RLS) ist AUS — jede Rolle mit Recht liest alle Betriebe.' end,
         case when c.relrowsecurity then null else 'alter table public.' || c.relname || ' enable row level security;' end
  from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind = 'r'
    and exists (select 1 from pg_attribute a where a.attrelid = c.oid and a.attname = 'betrieb_id' and not a.attisdropped);

  -- 2 · Regeln, die immer wahr sind (verknüpft mit ODER machen sie jede andere Regel zu Zierrat, §2.3)
  return query
  select 'kritisch'::text, 'Regel'::text, (c.relname || ' · ' || p.polname)::text,
         ('Die Regel lässt jede Zeile durch (' || case p.polcmd when 'r' then 'Lesen' when 'a' then 'Anlegen' when 'w' then 'Ändern' when 'd' then 'Löschen' else 'alles' end || ').')::text,
         'Regelbestand der Tabelle ansehen; die offene Regel entfernen oder an den Betrieb binden.'::text
  from pg_policy p join pg_class c on c.oid = p.polrelid join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public'
    and exists (select 1 from pg_attribute a where a.attrelid = c.oid and a.attname = 'betrieb_id' and not a.attisdropped)
    and p.polcmd <> 'a'
    and coalesce(lower(regexp_replace(pg_get_expr(p.polqual, p.polrelid), '\s', '', 'g')), 'true') in ('true', '(true)');

  -- 3 · anon darf in eine Betriebs-Tabelle schreiben (die Regel ist die zweite Linie, nicht die erste, §2.3a)
  return query
  select 'pruefen'::text, 'Recht'::text, c.relname::text,
         ('anon darf direkt ' || concat_ws(', ',
            case when has_table_privilege('anon', c.oid, 'INSERT') then 'anlegen' end,
            case when has_table_privilege('anon', c.oid, 'UPDATE') then 'ändern' end,
            case when has_table_privilege('anon', c.oid, 'DELETE') then 'löschen' end) || '.')::text,
         'Schreibt der Gast hier wirklich direkt, oder über eine Funktion? Dann das Recht entziehen.'::text
  from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind = 'r'
    and exists (select 1 from pg_attribute a where a.attrelid = c.oid and a.attname = 'betrieb_id' and not a.attisdropped)
    and (has_table_privilege('anon', c.oid, 'INSERT') or has_table_privilege('anon', c.oid, 'UPDATE') or has_table_privilege('anon', c.oid, 'DELETE'));

  -- 4 · Sichten, die mit den Rechten ihres Eigentümers laufen (umgehen die Regeln)
  return query
  select 'pruefen'::text, 'Sicht'::text, c.relname::text,
         'Die Sicht läuft mit den Rechten ihres Eigentümers (security_invoker ist aus).'::text,
         'alter view public.' || c.relname || ' set (security_invoker = true); — vorher prüfen, wer sie liest.'
  from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind = 'v'
    and not coalesce((select option_value = 'true' from pg_options_to_table(c.reloptions) where option_name = 'security_invoker'), false);

  -- 5 · security-definer-Funktionen ohne festen Suchpfad
  return query
  select 'pruefen'::text, 'Funktion'::text, (p.proname || '(' || pg_get_function_identity_arguments(p.oid) || ')')::text,
         'Läuft mit Eigentümerrechten, aber ohne festen search_path.'::text,
         'In der Migration „set search_path to ''public''“ ergänzen.'::text
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public' and p.prosecdef
    and not exists (select 1 from unnest(coalesce(p.proconfig, '{}')) k where k like 'search_path=%');
end $$;

revoke all on function public.trennungsbericht() from public, anon;
grant execute on function public.trennungsbericht() to authenticated;
