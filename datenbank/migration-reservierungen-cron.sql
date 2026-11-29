-- ═══════════════════════════════════════════════════════════════════
--  migration-reservierungen-cron.sql — alte Reservierungen nachts aufräumen
--
--  ENTWURF 16.11. — NICHT EINGESPIELT. NACHTRAG 29.11. (Katalog gelesen): live läuft BEREITS ein Job
--  5 „omoteno-reservierungen-aufraeumen“ STÜNDLICH ('7 * * * *', select public.reservierungen_aufraeumen()) —
--  nicht aus dieser Datei, Herkunft unbekannt. Diese Datei NICHT einspielen, sonst laufen zwei Jobs.
--  Die Funktion LÖSCHT: offen/abgelehnt 2 h nach dem Wunschtermin, bestätigt nach 30 h. Bisher ruft das Board reservierungen_aufraeumen() beim Öffnen des Reiters
--  (admin.html) und schluckt einen Fehlschlag still; ohne geöffnetes Board räumt niemand auf.
--
--  ZUERST LESEN (ändert nichts):
--      select pg_get_functiondef(p.oid) from pg_proc p join pg_namespace n on n.oid=p.pronamespace
--       where n.nspname='public' and p.proname='reservierungen_aufraeumen';   -- was löscht sie, ab wann?
--      select jobid, jobname, schedule, command, active from cron.job order by jobid;   -- läuft schon etwas?
--  Im Ist-Bericht (S1) steht ein Lösch-Job für Bestellungen (03:30) und zwei doppelte Ereignis-Jobs, die NICHT
--  im Verzeichnis stehen — vor jedem neuen Job den Bestand ansehen und entscheiden (Plan P0.1).
--
--  Der Job ruft die Funktion als Eigentümer des Jobs (postgres). Prüft die Funktion auth.uid() oder
--  meine_betriebe(), räumt sie im Job NICHTS auf — dann braucht sie eine Fassung ohne Anmeldung (eigene Migration).
-- ═══════════════════════════════════════════════════════════════════
do $$ begin
  if not exists (select 1 from pg_extension where extname = 'pg_cron') then
    raise exception 'pg_cron fehlt — im Dashboard unter Database → Extensions einschalten.';
  end if;
  if not exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                 where n.nspname = 'public' and p.proname = 'reservierungen_aufraeumen') then
    raise exception 'reservierungen_aufraeumen() gibt es nicht — nichts eingerichtet.';
  end if;
  if exists (select 1 from cron.job where jobname = 'reservierungen-aufraeumen') then
    raise notice 'Der Job besteht schon — nichts geändert.';
  else
    perform cron.schedule('reservierungen-aufraeumen', '15 4 * * *', 'select public.reservierungen_aufraeumen()');
  end if;
end $$;
