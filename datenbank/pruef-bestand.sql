-- ═══════════════════════════════════════════════════════════════════
--  BESTANDSAUFNAHME · Was steht wirklich in dieser Datenbank?
--
--  Im SQL-Editor von Supabase ausführen. Ändert NICHTS — reines Lesen.
--
--  ── WOZU ──────────────────────────────────────────────────────
--  Die Vermerke „NOCH NICHT ANGEWENDET" in den Migrationsköpfen sind
--  Notizen, keine Messungen. Wer sie als Wahrheit nimmt, spielt eine
--  Migration zweimal ein oder gar nicht — beides schon passiert.
--
--  Diese Abfrage beantwortet in einem Rutsch: Welche Funktionen gibt
--  es, in wie vielen Fassungen, und welche Spalten sind da. Daraus
--  ergibt sich ohne Raten, welche Datei noch fehlt.
--
--  Und sie beantwortet die Frage, die einen ganzen Block blockiert:
--  Trägt bestellungen.quelle eine CHECK-Bedingung, die einen neuen
--  Wert wie 'lieferung' verbieten würde?
-- ═══════════════════════════════════════════════════════════════════

-- ── 1 · Welche Funktionen gibt es, und in WIE VIELEN Fassungen? ───
--
--  Mehr als eine Zeile je Name heißt: „create or replace" hat einmal
--  danebengelegt statt zu ersetzen (§2.1). Welche PostgREST dann
--  trifft, hängt davon ab, welche Parameter der Aufrufer schickt —
--  das ist die Sorte Fehler, die nur manchmal auftritt.
select
  p.proname                                     as funktion,
  pg_get_function_identity_arguments(p.oid)     as parameter,
  count(*) over (partition by p.proname)        as fassungen
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname in (
    'bestellung_aufgeben', 'bestellung_status', 'bestellung_gefunden',
    'bestellung_stornieren', 'bestellung_restzeit', 'bestellung_telefon',
    'bestellung_liefern', 'admin_anmelden', 'gericht_uebersetzen',
    'reservierungen_aufraeumen', 'tisch_sitzung_start')
order by p.proname, parameter;


-- ── 2 · Welche Spalten sind schon da? ────────────────────────────
--
--  „da" heißt: Die zugehörige Migration ist eingespielt. Fehlt eine
--  Zeile, fehlt die Datei.
select
  c.relname   as tabelle,
  a.attname   as spalte,
  format_type(a.atttypid, a.atttypmod) as typ
from pg_attribute a
join pg_class c     on c.oid = a.attrelid
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and not a.attisdropped and a.attnum > 0
  and (
    (c.relname = 'betriebe'    and a.attname in
      ('hub_texte','hub_kacheln','hub_woerter','liefer','telefon_nummer'))
 or (c.relname = 'bestellungen' and a.attname in
      ('storno','wartezeit_min','bestaetigt_um','liefer_adresse',
       'liefergebuehr','abholung','wunschzeit','transkript','tagesnummer'))
 or (c.relname = 'gerichte'    and a.attname in
      ('uebersetzungen','name_uebersetzungen'))
 or (c.relname = 'admin_login_schutz')
  )
order by c.relname, a.attname;


-- ── 3 · Die Frage, die den Liefer-Block blockiert ────────────────
--
--  Kommt KEINE Zeile mit „quelle" darin: alles gut,
--  migration-lieferung.sql kann eingespielt werden.
--
--  Steht dort etwas wie
--      check (quelle = any (array['tisch','service','telefon']))
--  dann muss 'lieferung' ZUERST in diese Liste. Schick mir die Zeile,
--  dann schreibe ich das passende alter table dazu — blind eine
--  Bedingung neu zu bauen, die man nicht gelesen hat, wäre genau der
--  Fehler, den die Migration sonst vermeidet.
select
  conname                        as bedingung,
  pg_get_constraintdef(oid)      as definition
from pg_constraint
where conrelid = 'public.bestellungen'::regclass
  and contype = 'c'
order by conname;


-- ── 4 · Welche quelle-Werte kommen heute wirklich vor? ───────────
--
--  Zeigt, ob 'lieferung' schon Zeilen hat (dann ist die Migration
--  eingespielt und es wird bereits geliefert) — und deckt nebenbei
--  auf, wenn ein Wert auftaucht, den niemand erwartet hat.
select quelle, count(*) as zeilen
from public.bestellungen
group by quelle
order by zeilen desc;


-- ═══════════════════════════════════════════════════════════════════
--  NACHTRAG 29.11. · Teile 5–9: was der Stand vom 12.09. nicht sah.
--  Weiter reines Lesen. Jede Abfrage nennt nur Objektnamen und Zahlen,
--  keine Gastdaten. Die Ergebnisse vom 29.11. stehen in
--  dokumente/omni/OMOTENO_AKTUELLER_IST_BERICHT.md.
-- ═══════════════════════════════════════════════════════════════════

-- ── 5 · Zeitgesteuerte Jobs (pg_cron) ────────────────────────────
--
--  Jobs stehen in KEINER Datei dieses Verzeichnisses — wer sie nicht
--  liest, weiß nicht, was nachts gelöscht wird (Ist-Bericht S1).
--  Fehlt pg_cron, bricht nur diese Abfrage ab; dann einzeln fahren.
select jobid, jobname, schedule, active, left(command, 160) as befehl
from cron.job
order by jobid;


-- ── 6 · Was dürfen anon und authenticated an Tabellen? (§2.3a) ───
--
--  Nur Zeilen, die auffallen: TRUNCATE für authenticated, Schreiben
--  für anon oder eine Tabelle ohne RLS. Die Regel entscheidet,
--  welche Zeilen — das Recht, ob überhaupt.
select c.relname as tabelle,
       has_table_privilege('authenticated', c.oid, 'INSERT')   as auth_insert,
       has_table_privilege('authenticated', c.oid, 'UPDATE')   as auth_update,
       has_table_privilege('authenticated', c.oid, 'DELETE')   as auth_delete,
       has_table_privilege('authenticated', c.oid, 'TRUNCATE') as auth_truncate,
       has_table_privilege('anon', c.oid, 'INSERT')            as anon_insert,
       has_table_privilege('anon', c.oid, 'UPDATE')            as anon_update,
       c.relrowsecurity                                        as rls_an
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'r'
  and (has_table_privilege('authenticated', c.oid, 'TRUNCATE')
       or has_table_privilege('anon', c.oid, 'INSERT')
       or has_table_privilege('anon', c.oid, 'UPDATE')
       or not c.relrowsecurity)
order by 1;


-- ── 7 · Funktionen: doppelt, definer ohne search_path, für anon ──
--
--  Jede Zeile hier ist ein Befund (§2.1, §2.2, §2.3a). Die Liste
--  „anon“ wird mit datenbank/stand-anon-funktionen.sql verglichen.
with f as (
  select p.oid, p.proname, p.prosecdef, p.proconfig
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public'
)
select 'doppelt' as art, proname, count(*)::text as info
from f group by proname having count(*) > 1
union all
select 'definer ohne search_path', proname, ''
from f where prosecdef
  and not exists (select 1 from unnest(coalesce(proconfig, '{}')) c where c like 'search_path=%')
union all
select 'anon darf ausführen', proname, case when prosecdef then 'definer' else 'invoker' end
from f where has_function_privilege('anon', f.oid, 'EXECUTE')
order by 1, 2;


-- ── 8 · Regeln, die nichts prüfen, und Sichten am RLS vorbei ─────
select 'regel mit true' as art,
       tablename || ' · ' || policyname || ' · ' || cmd || ' · ' || array_to_string(roles, ',') as objekt
from pg_policies
where schemaname = 'public' and (qual = 'true' or with_check = 'true')
union all
select 'sicht ohne security_invoker', c.relname
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'v'
  and not coalesce((select bool_or(o in ('security_invoker=true', 'security_invoker=on'))
                    from unnest(c.reloptions) o), false)
union all
select 'löschen kaskadiert von bestellungen', conrelid::regclass::text || ' · ' || conname
from pg_constraint
where contype = 'f' and confrelid = 'public.bestellungen'::regclass and confdeltype = 'c'
order by 1, 2;


-- ── 9 · Stand der neueren Migrationen (da / fehlt) ───────────────
select objekt, da from (values
  ('tabelle anfragen (migration-anfragen.sql)',                 to_regclass('public.anfragen') is not null),
  ('tabelle vertrag_annahmen (migration-vertraege.sql)',        to_regclass('public.vertrag_annahmen') is not null),
  ('funktion trennungsbericht (migration-trennung.sql)',        exists (select 1 from pg_proc where proname = 'trennungsbericht')),
  ('funktion aufraeumen_personendaten (migration-loeschfristen.sql)', exists (select 1 from pg_proc where proname = 'aufraeumen_personendaten')),
  ('funktion gericht_fertig_setzen (migration-gericht-fertig.sql)',   exists (select 1 from pg_proc where proname = 'gericht_fertig_setzen')),
  ('spalte gerichte.vegan (migration-gerichte-vegan.sql)',      exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'gerichte' and column_name = 'vegan')),
  ('spalte gerichte.bild_ki (migration-bild-ki-marke.sql)',     exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'gerichte' and column_name = 'bild_ki')),
  ('spalte betriebe.art (migration-foodtruck.sql)',             exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'betriebe' and column_name = 'art'))
) as t(objekt, da)
order by 1;
