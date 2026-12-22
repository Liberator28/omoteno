#!/usr/bin/env bash
# Wagen, Personenzahl, Sperre und Kunden-Infrastruktur gegen ein lokales Postgres 16 (§2.7), ohne Live-Zugriff.
# Gezählt wird, nicht nur angesehen: Eine Probe mit NULL druckt sonst nichts (§8.1x).
set -euo pipefail
cd "$(dirname "$0")/.."
PSQL=${PSQL:-"psql -h /tmp -p 5433 -U postgres -v ON_ERROR_STOP=1 -X -q"}; DB=wg_probe
$PSQL -d postgres -c "drop database if exists $DB" -c "create database $DB" >/dev/null 2>&1
$PSQL -d $DB -f datenbank/modell-lokal-zahlung.sql >/dev/null
python3 - <<'PY' > /tmp/wg_funktionen.sql
import re,sys
def hol(datei,name):
    s=open('datenbank/'+datei).read()
    m=re.search(r'create or replace function public\.'+name+r'\(.*?\n(?:end )?(?:\$function\$|\$\$);',s,re.S)
    if not m: sys.exit('fehlt: '+name)
    return m.group(0)
for d,n in [('migration-pin.sql','pin_ok'),('migration-rollen.sql','meine_betriebe_inhaber'),('migration-rollen.sql','ist_inhaber'),('migration-rollen.sql','betrieb_rolle_wache')]:
    print(hol(d,n))
PY
$PSQL -d $DB -f /tmp/wg_funktionen.sql
$PSQL -d $DB -f datenbank/modell-lokal-saal.sql >/dev/null
$PSQL -d $DB -f datenbank/migration-saal-einstellungen.sql >/dev/null 2>&1
$PSQL -d $DB -f datenbank/modell-lokal-kunden.sql >/dev/null
$PSQL -d $DB -f "${MIG_WAGEN:-datenbank/migration-lieferwagen.sql}" >/dev/null 2>&1
$PSQL -d $DB -f "${MIG_KUNDEN:-datenbank/migration-kunden-infrastruktur.sql}" >/dev/null 2>&1
AUS=$($PSQL -d $DB -tA -f datenbank/pruef-lieferwagen.sql | grep -E '^(ok|FEHL|ZAHL)')
echo "$AUS"
[ "$(echo "$AUS" | grep -c '^ok')" = 40 ] || { echo "ROT"; exit 1; }
echo "grün: 40 Proben"
