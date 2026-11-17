-- ═══════════════════════════════════════════════════════════════════
--  migration-hub-stil-groesser.sql — ENTWURF, NICHT EINGESPIELT (17.11.)
--
--  Anlass: Der Gestalter im Board (Schnellzugriff frei belegen, Layouts je Seite) schreibt in hub_stil
--  (Schlüssel „schnell“ und „seiten“). Acht volle Blöcke mit langen Titeln brauchen rund 800 Byte; zusammen
--  mit Schrift, Farben, Kopfbild, Sozial-Kanälen, Bestellzeiten … kann die Spalte an ihre Grenze
--  (pg_column_size < 2500, migration-schriftrollen.sql) stoßen. Das Board misst vorher und sagt es
--  („Zu viel für den Speicherplatz der Gestaltung“), die Datenbank lehnt ohnehin ab. Diese Datei hebt die
--  Grenze auf 6000 Byte — gleiche Schranke, gleicher Name, nur der Wert.
--
--  LESEFRAGEN VORHER (im SQL-Editor, nur lesen):
--    select conname, pg_get_constraintdef(oid) from pg_constraint
--      where conrelid = 'public.betriebe'::regclass and conname = 'betriebe_hub_stil_form';
--    -- erwartet: … pg_column_size(hub_stil) < 2500 … und die emoji-Regel. Weicht sie ab: NICHT einspielen,
--    -- sondern die Abweichung übernehmen (CLAUDE.md §2.3c — kein alter Teil darf verloren gehen).
--    select max(pg_column_size(hub_stil)) from public.betriebe;   -- heutiger Höchstwert
--
--  NACHHER: die Schranke selbst lesen (nicht success: true), dann im Board GWK_BYTES (seiten/admin.html)
--  auf 5900 setzen — sonst sagt das Board weiter „zu groß“, obwohl die Datenbank mehr nähme.
-- ═══════════════════════════════════════════════════════════════════

begin;

alter table public.betriebe
  drop constraint if exists betriebe_hub_stil_form;

alter table public.betriebe
  add constraint betriebe_hub_stil_form check (
    hub_stil is null or (
      jsonb_typeof(hub_stil) = 'object'
      and pg_column_size(hub_stil) < 6000
      and (not hub_stil ? 'emoji' or jsonb_typeof(hub_stil->'emoji') = 'boolean')
    ));

commit;

-- ── PROBE (vor dem Anwenden in einer zurückgedrehten Transaktion, Muster CLAUDE.md §2.2) ──
--   {"emoji":false}                                         → angenommen (unverändert)
--   {"emoji":"false"}                                        → check_violation (unverändert)
--   ein Text mit 3000 Bytes in hub_stil                      → angenommen (vorher abgelehnt)
--   ein Text mit 7000 Bytes in hub_stil                      → check_violation
