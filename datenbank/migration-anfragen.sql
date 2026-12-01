-- ═══════════════════════════════════════════════════════════════════
--  migration-anfragen.sql — Tabelle „anfragen“ (Anfrageformular start.html → Master-Board)
--
--  STAND 29.11. (Katalog gelesen): Tabelle live vorhanden; authenticated hat weiter INSERT/UPDATE/DELETE/TRUNCATE
--  → TEIL 2 ist NICHT eingespielt.
--  NACHTRAG FÜRS VERZEICHNIS (16.11.). master.html verweist seit Monaten auf „supabase-anfragen.sql“ — die Datei
--  lag nie im Repository (CLAUDE.md §2.3d: was ausgerollt ist, aber nicht im Verzeichnis steht, prüft niemand).
--  Laut Ist-Bericht (dokumente/omni/OMOTENO_IST_BERICHT.md, 31.10.) GIBT ES DIE TABELLE LIVE SCHON, samt Eimer
--  „anfragen“. Diese Datei ist deshalb in zwei Teile getrennt:
--
--    TEIL 0  Lesefragen — ZUERST ausführen und mit Teil 1 vergleichen. Ändert nichts.
--    TEIL 1  Anlegen, falls die Tabelle fehlt (neues Projekt). „if not exists“ fasst eine vorhandene Tabelle nicht an.
--    TEIL 2  Rechte enger ziehen (Ist-Bericht S4: authenticated hat auf anfragen ALLE Rechte inkl. TRUNCATE).
--            Erst einspielen, wenn Teil 0 zeigt, dass kein anderer Schreibweg existiert (§2.3f).
--
--  Spalten: gelesen aus seiten/start.html (zeileSchreiben) und seiten/master.html (status, notiz, erstellt_am).
--  STAND: NICHT EINGESPIELT, nicht gegen live geprüft (Supabase-Werkzeug am 16.11. nicht erreichbar).
--  Lokale Probe: pruefungen/pruef-anfragen-trennung-lokal.sh
-- ═══════════════════════════════════════════════════════════════════

-- ── TEIL 0 · Lesefragen (nur lesen) ─────────────────────────────────
-- select column_name, data_type, is_nullable, column_default from information_schema.columns
--   where table_schema='public' and table_name='anfragen' order by ordinal_position;
-- select polname, polcmd, pg_get_expr(polqual, polrelid) as bedingung, pg_get_expr(polwithcheck, polrelid) as pruefung,
--        (select array_agg(rolname) from pg_roles where oid = any(polroles)) as rollen
--   from pg_policy where polrelid = 'public.anfragen'::regclass;
-- select r as rolle, p as recht, has_table_privilege(r, 'public.anfragen', p) as hat
--   from unnest(array['anon','authenticated']) r, unnest(array['SELECT','INSERT','UPDATE','DELETE','TRUNCATE']) p;
-- select relrowsecurity from pg_class where oid = 'public.anfragen'::regclass;

-- ── TEIL 1 · Anlegen, falls sie fehlt ───────────────────────────────
create table if not exists public.anfragen (
  id              uuid primary key default gen_random_uuid(),
  erstellt_am     timestamptz not null default now(),
  kennung         text,
  betrieb         text,
  ort             text,
  ansprechpartner text,
  email           text,
  telefon         text,
  kasse           text,
  tische          integer,
  start_wann      text,
  kontaktweg      text,
  antworten       jsonb,
  dateien         jsonb,
  hinweise        text,
  quelle          text,
  status          text not null default 'neu',
  notiz           text
);
alter table public.anfragen enable row level security;

do $$ begin
  -- Der Gast des Formulars (anon) darf NUR eine neue Zeile ablegen: Stand „neu“, keine Notiz, begrenzte Größe.
  if not exists (select 1 from pg_policy where polrelid = 'public.anfragen'::regclass and polname = 'anfragen_ablegen') then
    create policy anfragen_ablegen on public.anfragen for insert to anon, authenticated
      with check (status = 'neu' and notiz is null
                  -- coalesce: ein leeres Feld ist NULL, und „NULL < 20000“ ist unbekannt — die Regel wiese dann JEDE Zeile ohne
                  -- Antworten oder Dateien ab (gefunden im Gegenbeweis der lokalen Probe, 16.11.).
                  and coalesce(pg_column_size(antworten), 0) < 20000 and coalesce(pg_column_size(dateien), 0) < 8000);
  end if;
  if not exists (select 1 from pg_policy where polrelid = 'public.anfragen'::regclass and polname = 'anfragen_master_lesen') then
    create policy anfragen_master_lesen on public.anfragen for select to authenticated using (public.ist_master());
  end if;
  if not exists (select 1 from pg_policy where polrelid = 'public.anfragen'::regclass and polname = 'anfragen_master_aendern') then
    create policy anfragen_master_aendern on public.anfragen for update to authenticated
      using (public.ist_master()) with check (public.ist_master());
  end if;
end $$;

-- ── TEIL 2 · Rechte auf das Nötige (erst nach Teil 0!) ──────────────
-- Das Formular schreibt mit „Prefer: return=minimal“ — es braucht kein SELECT (§2.3b).
revoke all on public.anfragen from anon, authenticated;
grant insert on public.anfragen to anon, authenticated;
grant select on public.anfragen to authenticated;
grant update (status, notiz) on public.anfragen to authenticated;
