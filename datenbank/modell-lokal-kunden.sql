-- Nachbau des Bestands für pruef-lieferwagen-lokal.sh: Spalten von betriebe/bestellungen, wie am 21.12. live gelesen.
create type public.betrieb_zustand as enum ('test', 'aktiv', 'gekuendigt', 'gesperrt');
alter table public.betriebe add column zustand public.betrieb_zustand not null default 'test', add column test_bis timestamptz default now(), add column plan text
  check (plan is null or plan = any (array['starter','pro','enterprise','basic','assistent','alessia'])), add column preis_monat numeric, add column markenblatt jsonb,
  add constraint betriebe_slug_key unique (slug), add constraint betriebe_slug_form check (slug ~ '^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$'),
  add constraint betriebe_markenblatt_form check (markenblatt is null or (jsonb_typeof(markenblatt) = 'object' and markenblatt ? 'version' and markenblatt ? 'farben' and jsonb_typeof(markenblatt -> 'farben') = 'object')),
  add constraint betriebe_test_hat_frist check (zustand <> 'test' or test_bis is not null);
alter table public.bestellungen add column if not exists abholung boolean, add column if not exists personen integer, add column if not exists tisch text;
