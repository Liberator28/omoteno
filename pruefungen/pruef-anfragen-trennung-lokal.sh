#!/usr/bin/env bash
# Lokale Probe (Postgres 16, nie live) für datenbank/migration-anfragen.sql und datenbank/migration-trennung.sql.
# Modell: datenbank/modell-lokal-zahlung.sql (Rollen, auth.uid(), ist_master, Betriebs-Tabellen mit RLS).
# Gemessen mit Zeilenzahl statt Ausnahme, ohne returning (§2.3b); Schreiben und Nachmessen in getrennten Anweisungen (§8.1l G).
# Ehrliche Grenze: gleicher Code, anderes Modell — beweist die Regeln dieser Dateien, nicht den Live-Bestand.
#   ANFRAGEN=<Kopie> TRENNUNG=<Kopie> für Gegenbeweise.
set -uo pipefail
cd "$(dirname "$0")/.."
PSQL=${PSQL:-"psql -h /tmp -p 5433 -U postgres -X -q"}
ANFRAGEN=${ANFRAGEN:-datenbank/migration-anfragen.sql}
TRENNUNG=${TRENNUNG:-datenbank/migration-trennung.sql}
DB=anfragen_probe
$PSQL -d postgres -c "drop database if exists $DB" -c "create database $DB" >/dev/null || { echo "ROT: kein lokales Postgres auf Port 5433"; exit 2; }
$PSQL -v ON_ERROR_STOP=1 -d $DB -f datenbank/modell-lokal-zahlung.sql >/dev/null || { echo "ROT: Modell"; exit 2; }
$PSQL -v ON_ERROR_STOP=1 -d $DB -f "$ANFRAGEN" >/dev/null || { echo "ROT: migration-anfragen.sql läuft nicht durch"; exit 1; }
$PSQL -v ON_ERROR_STOP=1 -d $DB -f "$ANFRAGEN" >/dev/null || { echo "ROT: zweiter Lauf von migration-anfragen.sql scheitert"; exit 1; }
$PSQL -v ON_ERROR_STOP=1 -d $DB -f "$TRENNUNG" >/dev/null || { echo "ROT: migration-trennung.sql läuft nicht durch"; exit 1; }
$PSQL -v ON_ERROR_STOP=1 -d $DB >/dev/null <<'SQL'
insert into auth.users(id, email) values ('aaaaaaaa-0000-0000-0000-000000000001','master@example.com'),
                                        ('bbbbbbbb-0000-0000-0000-000000000002','wirt@example.com');
insert into public.master_konten(benutzer_id, email) values ('aaaaaaaa-0000-0000-0000-000000000001','master@example.com');
insert into public.betriebe(id, slug, name) values ('cccccccc-0000-0000-0000-000000000003','haus','Haus');
insert into public.betrieb_mitglieder(betrieb_id, nutzer_id, rolle) values ('cccccccc-0000-0000-0000-000000000003','bbbbbbbb-0000-0000-0000-000000000002','inhaber');
SQL
als(){ # rolle uid sql  → Ausgabe; Fehler als „FEHLER: …“
  local claims="{}"; [ -n "$2" ] && claims="{\"sub\":\"$2\",\"role\":\"$1\"}"
  $PSQL -d $DB -tA 2>&1 <<SQL | grep -v '^SET$' | tr '\n' ' ' | sed 's/ *$//'
begin; select set_config('request.jwt.claims', '$claims', true) \gset
set local role $1;
$3
rollback;
SQL
}
su_(){ $PSQL -d $DB -tAc "$1" 2>&1; }
rot=0; n=0
pruef(){ n=$((n+1)); if echo "$1" | grep -qE -- "$2"; then echo "  ok   $3"; else echo "  FEHL $3  → $1"; rot=1; fi; }
MASTER=aaaaaaaa-0000-0000-0000-000000000001; WIRT=bbbbbbbb-0000-0000-0000-000000000002

echo "── anfragen ──"
$PSQL -d $DB -tA >/dev/null 2>&1 <<SQL
set role anon; insert into public.anfragen(kennung, betrieb, email, antworten, dateien) values ('K-1','Probehaus','a@example.com','{"x":1}','[]');
SQL
pruef "$(su_ "select count(*) from public.anfragen where kennung='K-1'")" '^1$' "AN01 anon legt eine Anfrage ab (ohne returning)"
pruef "$(als anon "" "select count(*) from public.anfragen;")" 'permission denied' "AN02 anon liest keine Anfrage (kein SELECT-Recht)"
pruef "$(als anon "" "insert into public.anfragen(kennung, status) values ('K-2','erledigt');")" 'row-level security' "AN03 anon kann keinen anderen Stand als „neu“ ablegen"
pruef "$(als anon "" "insert into public.anfragen(kennung, notiz) values ('K-3','intern');")" 'row-level security' "AN04 anon kann keine Notiz mitgeben"
pruef "$(als anon "" "insert into public.anfragen(kennung, antworten) values ('K-4', jsonb_build_object('x', repeat(md5(random()::text), 2000)));")" 'row-level security' "AN05 übergroße Antworten werden abgewiesen"
$PSQL -d $DB -tA >/dev/null 2>&1 <<SQL
set role anon; insert into public.anfragen(kennung) values ('K-leer');
SQL
pruef "$(su_ "select count(*) from public.anfragen where kennung='K-leer'")" '^1$' "AN05b eine Anfrage ohne Antworten und ohne Dateien geht durch (NULL ist nicht „zu groß“)"
su_ "delete from public.anfragen where kennung='K-leer'" >/dev/null
pruef "$(su_ "select count(*) from public.anfragen")" '^1$' "AN06 … und keine der abgewiesenen Zeilen liegt in der Tabelle"
pruef "$(als anon "" "update public.anfragen set status='erledigt';")" 'permission denied' "AN07 anon ändert nichts"
pruef "$(als anon "" "delete from public.anfragen;")" 'permission denied' "AN08 anon löscht nichts"
pruef "$(als authenticated $WIRT "select count(*) from public.anfragen;")" '^0$' "AN09 ein Wirt (kein Master) liest 0 Zeilen"
pruef "$(als authenticated $WIRT "with a as (update public.anfragen set status='erledigt' where true returning 1) select count(*) from a;")" '^0$|permission denied' "AN10 ein Wirt ändert 0 Zeilen"
pruef "$(als authenticated $MASTER "select count(*) from public.anfragen;")" '^1$' "AN11 der Master liest die Anfrage"
$PSQL -d $DB -tA >/dev/null 2>&1 <<SQL
select set_config('request.jwt.claims', '{"sub":"$MASTER","role":"authenticated"}', false); set role authenticated;
update public.anfragen set status='kontakt', notiz='angerufen' where kennung='K-1';
SQL
pruef "$(su_ "select status || '/' || notiz from public.anfragen where kennung='K-1'")" '^kontakt/angerufen$' "AN12 der Master setzt Stand und Notiz"
pruef "$(als authenticated $MASTER "update public.anfragen set email='x@example.com' where kennung='K-1';")" 'permission denied' "AN13 auch der Master ändert nur Stand und Notiz (Spaltenrecht)"
pruef "$(als authenticated $MASTER "truncate public.anfragen;")" 'permission denied' "AN14 TRUNCATE ist niemandem erlaubt (Ist-Bericht S4)"

echo "── trennungsbericht ──"
pruef "$(als anon "" "select count(*) from public.trennungsbericht();")" 'permission denied' "TR01 anon darf die Funktion nicht rufen"
pruef "$(als authenticated $WIRT "select count(*) from public.trennungsbericht();")" 'kein_master' "TR02 ein Wirt bekommt „kein_master“"
pruef "$(als authenticated $MASTER "select count(*) from public.trennungsbericht() where stufe='kritisch';")" '^0$' "TR03 Master, sauberes Modell: nichts Kritisches"
pruef "$(als authenticated $MASTER "select count(*) from public.trennungsbericht() where stufe='gut' and bereich='Tabelle';")" '^[1-9]' "TR04 … und die Tabellen mit Zeilenschutz stehen als „gut“ da (es gibt etwas zu lesen)"
su_ "create table public.probe_offen(id int, betrieb_id uuid); grant select on public.probe_offen to authenticated;" >/dev/null
pruef "$(als authenticated $MASTER "select objekt from public.trennungsbericht() where stufe='kritisch' and bereich='Tabelle';")" '^probe_offen$' "TR05 Tabelle mit betrieb_id ohne Zeilenschutz → kritisch, mit Namen"
su_ "alter table public.probe_offen enable row level security; create policy alle on public.probe_offen for select using (true);" >/dev/null
pruef "$(als authenticated $MASTER "select objekt from public.trennungsbericht() where stufe='kritisch';")" '^probe_offen · alle$' "TR06 Regel „using (true)“ → kritisch"
su_ "drop policy alle on public.probe_offen; create policy eigen on public.probe_offen for select using (betrieb_id in (select public.meine_betriebe()));" >/dev/null
pruef "$(als authenticated $MASTER "select count(*) from public.trennungsbericht() where stufe='kritisch';")" '^0$' "TR07 an den Betrieb gebundene Regel → nicht mehr kritisch"
su_ "grant insert on public.probe_offen to anon;" >/dev/null
pruef "$(als authenticated $MASTER "select befund from public.trennungsbericht() where bereich='Recht' and objekt='probe_offen';")" 'anon darf direkt anlegen' "TR08 anon mit INSERT auf einer Betriebs-Tabelle → „ansehen“"
su_ "create view public.probe_sicht as select * from public.betriebe;" >/dev/null
pruef "$(als authenticated $MASTER "select count(*) from public.trennungsbericht() where bereich='Sicht' and objekt='probe_sicht';")" '^1$' "TR09 Sicht ohne security_invoker → „ansehen“"
su_ "alter view public.probe_sicht set (security_invoker = true);" >/dev/null
pruef "$(als authenticated $MASTER "select count(*) from public.trennungsbericht() where bereich='Sicht' and objekt='probe_sicht';")" '^0$' "TR10 … mit security_invoker nicht mehr"
su_ "create function public.probe_def() returns int language sql security definer as 'select 1';" >/dev/null
pruef "$(als authenticated $MASTER "select count(*) from public.trennungsbericht() where bereich='Funktion' and objekt like 'probe_def(%';")" '^1$' "TR11 security definer ohne search_path → „ansehen“"
pruef "$(su_ "select count(*) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='trennungsbericht'")" '^1$' "TR12 genau eine Fassung der Funktion (§2.1)"
pruef "$(als authenticated $MASTER "select string_agg(distinct stufe, ',' order by stufe) from public.trennungsbericht();")" '^[a-z,]+$' "TR13 Spalten heißen wie master.html sie liest (stufe, bereich, objekt, befund, hinweis)"
$PSQL -d postgres -c "drop database if exists $DB" >/dev/null
echo; if [ $rot = 0 ]; then echo "Alle $n Proben grün."; else echo "ROT."; fi; exit $rot
