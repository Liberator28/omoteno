-- ═══════════════════════════════════════════════════════════════════
--  kunde-essbar-anlegen.sql · Essbar (Stadtallendorf) anlegen und dem
--  Besitzer zuordnen. Fertig ausgefüllte Kopie von vorlage-kunde-anlegen.sql
--  (21.11.) — nur die E-Mail unten ersetzen. Schritt für Schritt:
--  dokumente/kunde-essbar/Essbar-Einrichtung.pdf, Kapitel 2.
-- ═══════════════════════════════════════════════════════════════════
-- ═══════════════════════════════════════════════════════════════════
--  vorlage-kunde-anlegen.sql · Einen Betrieb anlegen und seinem Besitzer
--  zuordnen — von Omoteno, nicht vom Kunden.
--
--  Wunsch 10.11.: „Ich möchte sie vorher anmelden ohne Konto, mach das
--  Registrieren komplett raus, ich gebe die Zugangsdaten über Supabase
--  Auth frei.“ Seitdem gibt es auf omoteno.de/konto KEIN „Neu hier“,
--  keinen Google-Knopf und kein „Betrieb anlegen“ mehr. Ein Zugang
--  entsteht nur hier:
--
--   1. Supabase → Authentication → Users → „Add user“ → „Create new user“:
--      E-Mail und Passwort des Besitzers, „Auto Confirm User“ an.
--      (Einmalig: Authentication → Sign In / Providers → „Allow new users
--      to sign up“ AUS — sonst könnte sich weiter jeder über die
--      Schnittstelle selbst ein Konto anlegen, auch ohne Knopf.)
--   2. Unten die DREI Werte ersetzen (Slug = Dateiname des Markenblatts,
--      also markenblaetter/<slug>.json) und im SQL-Editor ausführen.
--   3. Den Besitzer anmelden lassen: omoteno.de/admin (Board),
--      omoteno.de/kueche (Küche), omoteno.de/konto (Konto, Team einladen).
--
--  Wiederholbar: Ein zweiter Lauf legt nichts doppelt an (Betrieb über den
--  Slug, Mitgliedschaft über Betrieb + Person). Gehört der Slug schon einem
--  Betrieb mit ANDEREM Namen, bricht sie ab (sonst bekäme der neue Besitzer
--  Zugriff auf einen fremden Betrieb). Fehlt der Zugang in
--  Authentication, bricht die Vorlage laut ab und ändert nichts.
--  Zustand „test“ mit 30 Tagen Frist (die Schranke betriebe_test_hat_frist
--  verlangt eine); auf „aktiv“ stellt der Master im Master-Board.
--  Die Organisation (Einkauf) legt der Trigger betrieb_organisation_anlegen
--  beim Einfügen selbst an.
--
--  Lokal geprüft (zurückgedreht): pruefungen/pruef-kunde-anlegen-lokal.sh
-- ═══════════════════════════════════════════════════════════════════

do $vorlage$
declare
  v_slug  text := 'essbar';                   -- Slug (markenblaetter/essbar.json) — NICHT ändern
  v_name  text := 'Essbar';                   -- Name des Betriebs — NICHT ändern
  v_mail  text := 'besitzer@example.com';     -- ← NUR DAS ersetzen: E-Mail des Besitzers aus Authentication → Users
  v_nutzer uuid; v_betrieb uuid;
begin
  if v_slug !~ '^[a-z0-9]([a-z0-9-]{0,38}[a-z0-9])?$' then
    raise exception 'Slug „%“: nur a–z, 0–9 und Bindestrich, wie der Dateiname des Markenblatts.', v_slug;
  end if;
  select id into v_nutzer from auth.users where lower(email) = lower(btrim(v_mail));
  if v_nutzer is null then
    raise exception 'Kein Zugang mit der E-Mail % — zuerst unter Authentication → Users anlegen.', v_mail;
  end if;

  /* Ein vertippter Slug, der schon einem ANDEREN Betrieb gehört, gäbe dem neuen Besitzer Zugriff auf den fremden
     Betrieb — deshalb: Slug vorhanden UND anderer Name → abbrechen, nichts ändern. */
  if exists (select 1 from public.betriebe where slug = v_slug and name is distinct from v_name) then
    raise exception 'Der Slug „%“ gehört schon zum Betrieb „%“ — anderen Slug wählen oder den Namen genau so schreiben.',
      v_slug, (select name from public.betriebe where slug = v_slug);
  end if;

  insert into public.betriebe (slug, name, zustand, test_bis)
  values (v_slug, v_name, 'test', now() + interval '30 days')
  on conflict (slug) do nothing;
  select id into v_betrieb from public.betriebe where slug = v_slug;

  insert into public.betrieb_mitglieder (betrieb_id, nutzer_id, rolle)
  select v_betrieb, v_nutzer, 'inhaber'
  where not exists (select 1 from public.betrieb_mitglieder m where m.betrieb_id = v_betrieb and m.nutzer_id = v_nutzer);
end
$vorlage$;

-- Nachlesen: genau eine Zeile, Rolle „inhaber“ (Slug und E-Mail wie oben eintragen)
select b.slug, b.name, b.zustand, b.test_bis::date as test_bis, m.rolle, u.email
from public.betriebe b
join public.betrieb_mitglieder m on m.betrieb_id = b.id
join auth.users u on u.id = m.nutzer_id
where b.slug = 'essbar';
