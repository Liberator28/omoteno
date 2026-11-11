#!/usr/bin/env bash
# Rechte des Saalplans OHNE Zugriff auf die Live-Datenbank (Stabilisierungsauftrag 24.10.):
# Modell (tische wie live, Vorzustand mit offenen Rechten) + die ECHTEN Funktionen aus den Migrationen
# + migration-saalplan.sql + migration-saal-einstellungen.sql, dann beide Proben.
# Lokales Postgres 16 (§2.7). Ehrliche Grenze: gleicher Code, andere Daten — beweist die Regeln, nicht den Live-Bestand.
set -euo pipefail
cd "$(dirname "$0")/.."
PSQL=${PSQL:-"psql -h /tmp -p 5433 -U postgres -v ON_ERROR_STOP=1 -X -q"}
DB=saal_probe
$PSQL -d postgres -c "drop database if exists $DB" -c "create database $DB" >/dev/null
$PSQL -d $DB -f datenbank/modell-lokal-zahlung.sql >/dev/null
python3 - <<'PY' > /tmp/saal_funktionen.sql
import re,sys
def hol(datei,name):
    s=open('datenbank/'+datei).read()
    m=re.search(r'create or replace function public\.'+name+r'\(.*?\n(?:end )?(?:\$function\$|\$\$);',s,re.S)
    if not m: sys.exit('fehlt: '+name)
    return m.group(0)
for d,n in [('migration-pin.sql','pin_ok'),('migration-rollen.sql','meine_betriebe_inhaber'),('migration-rollen.sql','ist_inhaber'),('migration-rollen.sql','betrieb_rolle_wache')]:
    print(hol(d,n))
PY
$PSQL -d $DB -f /tmp/saal_funktionen.sql
$PSQL -d $DB -f datenbank/modell-lokal-saal.sql
$PSQL -d $DB -f datenbank/migration-saalplan.sql
$PSQL -d $DB -f datenbank/migration-saal-einstellungen.sql
$PSQL -d $DB -f "${RAEUME_SQL:-datenbank/migration-saal-raeume.sql}"
$PSQL -d $DB -f "${BELEGUNG_SQL:-datenbank/migration-tisch-belegung.sql}"
ERWARTET=(
 "Inhaber legt Lage (erwartet 1)|1"
 "Inhaber ändert nummer|abgewiesen" "Inhaber ändert schluessel|abgewiesen"
 "x = 101|abgewiesen" "nur x ohne y|abgewiesen" "Form dreieck|abgewiesen"
 "Inhaber legt Tisch an|abgewiesen" "Inhaber löscht Tisch|abgewiesen"
 "Team sieht Tische des Betriebs (Voraussetzung, > 0)|20" "TEAM legt Lage (erwartet 0 Zeilen)|0"
 "00 Voraussetzung|true" "01 gültig → ok|{\"ok\": true}"
 "03 doppelter Name|{\"ok\": false, \"grund\": \"zonen\"}" "04 Spitzklammer|{\"ok\": false, \"grund\": \"zonen\"}"
 "06 sieben Bereiche|{\"ok\": false, \"grund\": \"zonen\"}" "10 Farbname|{\"ok\": false, \"grund\": \"stufen\"}"
 "11 min3 = min2|{\"ok\": false, \"grund\": \"stufen\"}" "14 Zahl als Text|{\"ok\": false, \"grund\": \"stufen\"}"
 "16 Zeiten fehlen|{\"ok\": false, \"grund\": \"stufen\"}" "17 Zeit bei In Arbeit|{\"ok\": false, \"grund\": \"stufen\"}"
 "19 unbekannter Schlüssel|{\"ok\": false, \"grund\": \"form\"}"
 "22 direkt einfügen|abgewiesen" "23 direkt ändern|abgewiesen" "24 Inhaber setzt Bereich (erwartet 1)|1"
 "25 Bereich mit <|abgewiesen" "31 TEAM setzt (erwartet kein_recht)|{\"ok\": false, \"grund\": \"kein_recht\"}"
 "32 TEAM setzt Bereich (erwartet 0 Zeilen)|0" "40 anon ruft|abgewiesen"
 "R1 Inhaber ändert Rubriken (erwartet 1)|1" "R2 Inhaber ändert slug|abgewiesen"
 "R3 Voraussetzung: Team sieht den Betrieb (erwartet 1)|1" "R4 TEAM ändert Rubriken|abgewiesen"
 "R5 TEAM pausiert Bestellungen (legitim, erwartet 1)|1"
 "R6 Voraussetzung: Fremder sieht den Betrieb NICHT (erwartet 0)|0" "R7 FREMDER ändert Rubriken (erwartet 0 Zeilen)|0"
 "R8 Fremder legt Betrieb an|abgewiesen" "R9 anon ändert Rubriken|abgewiesen"
 "R10 Stand nach allen Versuchen|[{\"gruppe\": \"Meine Rubrik\"}]"
 "RM00 Voraussetzung|true" "RM01 gültig mit Theke → ok|{\"ok\": true}" "RM02 gespeichert: Breite 12.5|12.5"
 "RM03 alter Stand ohne Räume bleibt gültig|{\"ok\": true}"
 "RM10 Breite 1.9|{\"ok\": false, \"grund\": \"raeume\"}" "RM11 Breite 61|{\"ok\": false, \"grund\": \"raeume\"}"
 "RM12 Breite als Text|{\"ok\": false, \"grund\": \"raeume\"}" "RM13 zwei Nachkommastellen|{\"ok\": false, \"grund\": \"raeume\"}"
 "RM14 Tiefe fehlt|{\"ok\": false, \"grund\": \"raeume\"}" "RM15 fremder Schlüssel im Raum|{\"ok\": false, \"grund\": \"raeume\"}"
 "RM16 Räume kein Array|{\"ok\": false, \"grund\": \"raeume\"}" "RM17 sieben Räume|{\"ok\": false, \"grund\": \"raeume\"}"
 "RM18 Lage x 301|{\"ok\": false, \"grund\": \"raeume\"}" "RM19 Lage x negativ|{\"ok\": false, \"grund\": \"raeume\"}"
 "RM20 Theke 0.3 m lang|{\"ok\": false, \"grund\": \"raeume\"}" "RM21 Theke 31 m lang|{\"ok\": false, \"grund\": \"raeume\"}"
 "RM22 Theke x 61|{\"ok\": false, \"grund\": \"raeume\"}" "RM23 fremder Schlüssel an der Theke|{\"ok\": false, \"grund\": \"raeume\"}"
 "RM24 Theke ohne y|{\"ok\": false, \"grund\": \"raeume\"}" "RM25 vier Theken|{\"ok\": false, \"grund\": \"raeume\"}"
 "RM26 Theken kein Array|{\"ok\": false, \"grund\": \"raeume\"}" "RM27 gültig mit Küche → ok|{\"ok\": true}" "RM28 Küche gespeichert: Breite 4|4"
 "RM29 Küche null = keine Küche → ok|{\"ok\": true}" "RM33 Küche 0.9 m breit|{\"ok\": false, \"grund\": \"raeume\"}" "RM34 Küche 31 m breit|{\"ok\": false, \"grund\": \"raeume\"}" "RM35 Küche x 61|{\"ok\": false, \"grund\": \"raeume\"}" "RM36 fremder Schlüssel an der Küche|{\"ok\": false, \"grund\": \"raeume\"}" "RM37 Küche Breite als Text|{\"ok\": false, \"grund\": \"raeume\"}" "RM38 Küche kein Objekt|{\"ok\": false, \"grund\": \"raeume\"}" "RM39 zwei Küchen im Gebäude|{\"ok\": false, \"grund\": \"raeume\"}"
 "RM30 Stand nach Abweisungen = RM03|{\"zonen\": [\"Nur\"]}"
 "RM31 Höchstmaß passt in die Schranke|{\"ok\": true}" "RM32 Größe des Höchstmaßes unter 7500|true" "RM32b Schranke der Tabelle|CHECK ((pg_column_size(daten) < 8000))"
 "RM40 direkt ändern|abgewiesen" "RM50 TEAM setzt Räume (erwartet kein_recht)|{\"ok\": false, \"grund\": \"kein_recht\"}"
 "RM60 anon ruft|abgewiesen" "RM70 genau eine Fassung|1"
 "RK01 gültig mit Küchenraum, Türen, Wänden → ok|{\"ok\": true}" "RK02 gespeichert: Küchenraum-Name|Küche" "RK03 gespeichert: zweite Wand senkrecht|y" "RK04 Küchenraum ohne Lage, ohne Name → ok|{\"ok\": true}" "RK10 Küchenraum 1.9 m|{\"ok\": false, \"grund\": \"kuechenraum\"}" "RK11 Küchenraum 31 m|{\"ok\": false, \"grund\": \"kuechenraum\"}" "RK12 Küchenraum x 301|{\"ok\": false, \"grund\": \"kuechenraum\"}" "RK13 Name mit Spitzklammer|{\"ok\": false, \"grund\": \"kuechenraum\"}" "RK14 leerer Name|{\"ok\": false, \"grund\": \"kuechenraum\"}" "RK15 Name 33 Zeichen|{\"ok\": false, \"grund\": \"kuechenraum\"}" "RK16 fremder Schlüssel am Küchenraum|{\"ok\": false, \"grund\": \"kuechenraum\"}" "RK17 Küchenraum kein Objekt|{\"ok\": false, \"grund\": \"kuechenraum\"}" "RK18 drei Türen am Küchenraum|{\"ok\": false, \"grund\": \"kuechenraum\"}" "RK19 Küchenraum UND Küchenblock|{\"ok\": false, \"grund\": \"kuechenraum\"}" "RK20 Tür an unbekannter Wand|{\"ok\": false, \"grund\": \"raeume\"}" "RK21 Tür über das Wandende (links ist 8 m)|{\"ok\": false, \"grund\": \"raeume\"}" "RK22 Tür 0.5 m|{\"ok\": false, \"grund\": \"raeume\"}" "RK23 Tür 4.1 m|{\"ok\": false, \"grund\": \"raeume\"}" "RK24 Tür unbekannte Art|{\"ok\": false, \"grund\": \"raeume\"}" "RK25 fremder Schlüssel an der Tür|{\"ok\": false, \"grund\": \"raeume\"}" "RK26 fünf Türen|{\"ok\": false, \"grund\": \"raeume\"}" "RK27 Türlage als Text|{\"ok\": false, \"grund\": \"raeume\"}" "RK30 Wand schräg (Achse z)|{\"ok\": false, \"grund\": \"raeume\"}" "RK31 Wand ragt aus dem Raum|{\"ok\": false, \"grund\": \"raeume\"}" "RK32 Wand 0.2 m|{\"ok\": false, \"grund\": \"raeume\"}" "RK33 Wand hinter der Raumtiefe|{\"ok\": false, \"grund\": \"raeume\"}" "RK34 fünf Wände|{\"ok\": false, \"grund\": \"raeume\"}" "RK35 fremder Schlüssel an der Wand|{\"ok\": false, \"grund\": \"raeume\"}" "RK36 Wände kein Array|{\"ok\": false, \"grund\": \"raeume\"}" "RK70 Hilfsfunktionen ohne EXECUTE für authenticated|true"
 "TB00 Voraussetzung|true" "TB01 Inhaber setzt 4 an Tisch 1|true/4" "TB02 zweiter Durchgang: 3, zahlt|true/3/zahlt"
 "TB03 eine Zeile je Tisch (zweiter Durchgang überschreibt)|1" "TB04 gespeichert: 3 Personen|3" "TB05 seit bleibt beim zweiten Durchgang|true"
 "TB06 frei setzt Personen auf 0|0" "TB07 wieder besetzt: seit beginnt neu|true"
 "TB10 unbekannter Tisch|{\"ok\": false, \"grund\": \"tisch\"}" "TB10b Tisch null|{\"ok\": false, \"grund\": \"tisch\"}"
 "TB11 Tisch im fremden Betrieb|{\"ok\": false, \"grund\": \"kein_recht\"}"
 "TB12 41 Personen|{\"ok\": false, \"grund\": \"personen\"}" "TB13 -1 Personen|{\"ok\": false, \"grund\": \"personen\"}"
 "TB14 Personen null|{\"ok\": false, \"grund\": \"personen\"}" "TB15 Stand weg|{\"ok\": false, \"grund\": \"stand\"}"
 "TB16 Stand null|{\"ok\": false, \"grund\": \"stand\"}" "TB17 Tisch mit Anführungszeichen|{\"ok\": false, \"grund\": \"tisch\"}"
 "TB18 Stand nach allen Abweisungen unverändert|2/da" "TB21 direkt einfügen|abgewiesen" "TB22 direkt ändern|abgewiesen"
 "TB50 Anwesenheit Tisch 1 offen|true" "TB51 Anwesenheit Tisch 2 abgelaufen|false" "TB52 Anwesenheit nur Tische mit Sitzung|2"
 "TB53 Anwesenheit eines fremden Betriebs|0" "TB20 Team trägt Personen ein|true" "TB23 Team liest die Belegung|2"
 "TB31 Fremder liest Belegung (erwartet 0)|0" "TB32 Fremder setzt|{\"ok\": false, \"grund\": \"kein_recht\"}"
 "TB33 Fremder liest Anwesenheit (erwartet 0)|0" "TB40 anon setzt|abgewiesen" "TB41 anon liest|abgewiesen" "TB42 anon Anwesenheit|abgewiesen"
 "TB60 genau eine Fassung tisch_belegung_setzen|1" "TB61 genau eine Fassung saal_anwesenheit|1" "TB62 Rückgabe ohne Token|true"
 "TB63 authenticated darf nicht schreiben|true")
$PSQL -d $DB -tA -f datenbank/pruef-saalplan.sql > /tmp/saal_ergebnis.txt
$PSQL -d $DB -tA -f datenbank/pruef-saal-einstellungen.sql >> /tmp/saal_ergebnis.txt
$PSQL -d $DB -tA -f datenbank/pruef-rubriken-lokal.sql >> /tmp/saal_ergebnis.txt
$PSQL -d $DB -tA -f datenbank/pruef-saal-raeume.sql >> /tmp/saal_ergebnis.txt
$PSQL -d $DB -tA -f datenbank/pruef-tisch-belegung.sql >> /tmp/saal_ergebnis.txt
rot=0
for e in "${ERWARTET[@]}"; do
  if ! grep -qxF -- "$e" /tmp/saal_ergebnis.txt; then echo "ROT, Zeile fehlt oder weicht ab: $e"; rot=1; fi
done
# Zeilen, die keine Erwartung haben (Probe hat mehr gemessen als hier geprüft wird), werden gezeigt, nicht verschwiegen
grep -vE '^\{|^Voraussetzung Inhaber|^Voraussetzung Fremder' /tmp/saal_ergebnis.txt | while IFS= read -r z; do
  gefunden=0; for e in "${ERWARTET[@]}"; do [ "$z" = "$e" ] && gefunden=1; done
  [ $gefunden = 0 ] && echo "OHNE ERWARTUNG: $z"; true
done
[ $rot = 0 ] && echo "alle ${#ERWARTET[@]} erwarteten Zeilen genau so da" || exit 1
