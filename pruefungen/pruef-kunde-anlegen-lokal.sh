#!/usr/bin/env bash
# Prüfung der Vorlage datenbank/vorlage-kunde-anlegen.sql gegen ein lokales Postgres 16 (§2.7), nie gegen live.
# Die Vorlage wird so benutzt, wie der Master es tut: drei Werte per Text ersetzt, ganze Datei ausgeführt.
# Modell: modell-lokal-zahlung.sql + was live an betriebe hängt (zustand, test_bis, Schranke betriebe_test_hat_frist,
# eindeutiger Slug) — so gelesen aus daten-piugusto.sql („erster Lauf scheiterte an der Frist“).
# Ehrliche Grenze: gleicher Code, anderes Modell — beweist die Logik der Vorlage, nicht den Live-Bestand.
#   VORLAGE=<Kopie> für Gegenbeweise.
set -uo pipefail
cd "$(dirname "$0")/.."
PSQL=${PSQL:-"psql -h /tmp -p 5433 -U postgres -X -q"}
VORLAGE=${VORLAGE:-datenbank/vorlage-kunde-anlegen.sql}
DB=kunde_probe
$PSQL -d postgres -c "drop database if exists $DB" -c "create database $DB" >/dev/null
$PSQL -v ON_ERROR_STOP=1 -d $DB -f datenbank/modell-lokal-zahlung.sql >/dev/null
$PSQL -v ON_ERROR_STOP=1 -d $DB >/dev/null <<'SQL'
alter table public.betriebe add column zustand text not null default 'aktiv', add column test_bis timestamptz;
alter table public.betriebe add constraint betriebe_test_hat_frist check (zustand <> 'test' or test_bis is not null);
create unique index betriebe_slug_u on public.betriebe(slug);
insert into auth.users(id, email) values ('11111111-1111-1111-1111-111111111111', 'besitzer@example.com'),
                                        ('22222222-2222-2222-2222-222222222222', 'fremd@example.com');
insert into public.betriebe(slug, name, zustand, test_bis) values ('piugusto', 'Più Gusto', 'test', now() + interval '30 days');
SQL
lauf(){ # slug name mail
  sed -e "s/'bellasia';                 -- ←/'$1'; --/" -e "s/'Bellasia';                 -- ←/'$2'; --/" \
      -e "s/'besitzer@example.com';     -- ←/'$3'; --/" -e "s/where b.slug = 'bellasia'/where b.slug = '$1'/" "$VORLAGE" > /tmp/vorlage_lauf.sql
  grep -c "'$1'; --" /tmp/vorlage_lauf.sql >/dev/null || { echo "ROT: Platzhalter nicht gefunden (Vorlage geändert?)"; exit 1; }
  $PSQL -tA -d $DB -f /tmp/vorlage_lauf.sql 2>&1
}
zahl(){ $PSQL -d $DB -tAc "$1"; }
rot=0; pruef(){ if [ "$1" = "$2" ]; then echo "  ok   $3"; else echo "  FEHL $3  → $1 (erwartet $2)"; rot=1; fi; }

aus=$(lauf bellasia Bellasia unbekannt@example.com)
pruef "$(echo "$aus" | grep -c 'Kein Zugang')" 1 "Zugang fehlt in Authentication → laut abgebrochen"
pruef "$(zahl "select count(*) from betriebe where slug='bellasia'")" 0 "… und nichts angelegt"
aus=$(lauf 'Bella Sia' Bellasia besitzer@example.com)
pruef "$(echo "$aus" | grep -c 'nur a–z')" 1 "ungültiger Slug → abgebrochen"
aus=$(lauf bellasia Bellasia BESITZER@example.com)
pruef "$(zahl "select count(*) from betriebe where slug='bellasia'")" 1 "Betrieb angelegt (E-Mail groß geschrieben gefunden)"
pruef "$(zahl "select zustand || '/' || (test_bis::date - now()::date) from betriebe where slug='bellasia'")" "test/30" "Zustand test, Frist 30 Tage"
pruef "$(zahl "select count(*) || '/' || min(rolle) from betrieb_mitglieder m join betriebe b on b.id=m.betrieb_id where b.slug='bellasia'")" "1/inhaber" "genau ein Mitglied, Rolle inhaber"
pruef "$(zahl "select count(*) from betrieb_mitglieder m join betriebe b on b.id=m.betrieb_id where b.slug='bellasia' and m.nutzer_id='11111111-1111-1111-1111-111111111111'")" 1 "… und zwar der Zugang dieser E-Mail"
pruef "$(echo "$aus" | grep -c 'bellasia|Bellasia|test|.*|inhaber|besitzer@example.com')" 1 "die Nachlese-Zeile nennt Slug, Name, Zustand, Rolle, E-Mail"
lauf bellasia Bellasia besitzer@example.com >/dev/null
pruef "$(zahl "select (select count(*) from betriebe where slug='bellasia') || '/' || (select count(*) from betrieb_mitglieder m join betriebe b on b.id=m.betrieb_id where b.slug='bellasia')")" "1/1" "zweiter Lauf legt nichts doppelt an"
aus=$(lauf piugusto Bellasia fremd@example.com)
pruef "$(echo "$aus" | grep -c 'gehört schon zum Betrieb')" 1 "vertippter Slug eines FREMDEN Betriebs → abgebrochen"
pruef "$(zahl "select count(*) from betrieb_mitglieder m join betriebe b on b.id=m.betrieb_id where b.slug='piugusto'")" 0 "… der Fremde bekommt KEINEN Zugriff auf Più Gusto"
aus=$(lauf piugusto 'Più Gusto' fremd@example.com)
pruef "$(zahl "select count(*) || '/' || min(rolle) from betrieb_mitglieder m join betriebe b on b.id=m.betrieb_id where b.slug='piugusto'")" "1/inhaber" "vorhandener Betrieb mit gleichem Namen (Più Gusto aus daten-piugusto.sql) bekommt seinen Besitzer"
pruef "$(grep -ciE '^[[:space:]]*(drop|delete|truncate)' "$VORLAGE")" 0 "die Vorlage löscht nichts (§2.8)"
$PSQL -d postgres -c "drop database if exists $DB" >/dev/null
[ $rot = 0 ] && echo "Vorlage: alles grün" || { echo "Vorlage: ROT"; exit 1; }
