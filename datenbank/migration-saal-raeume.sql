-- ═══════════════════════════════════════════════════════════════════
--  migration-saal-raeume.sql · Räume in Metern, Theken, Lage im Gebäude
--
--  Wunsch 25.10.: „Bei den Einstellungen der Tische und Räume die Metermaße
--  eintragen … das Programm erstellt den Raum und unterteilt ihn in 1×1-m-
--  Kästchen, so sieht der Raum auf der Grafik aus wie der echte. Dann noch
--  eine Bar/Theke, die Gebäudeumrandung — rauszoomen und das ganze Gebäude
--  sehen.“
--
--  Es gibt KEINE neue Spalte und KEINE neue Tabelle: Die Maße liegen in
--  saal_einstellungen.daten unter dem neuen Schlüssel „raeume“ (parallel zu
--  „zonen“, gleiche Reihenfolge). Die Tische behalten x/y als Anteil 0–100
--  ihres Raumes — ändert der Besitzer die Maße, wandern sie anteilig mit.
--
--  Geändert wird NUR die Funktion saal_einstellungen_setzen: Sie nimmt
--  zusätzlich „raeume“ an und prüft Form und Grenzen. Gleiche Signatur →
--  create or replace ersetzt (§2.1, nachlesen: genau EINE Zeile je Name).
--  Rechte unverändert: nur Inhaber, nur über die Funktion (§2.3f).
--
--  Ohne diese Migration läuft das Board weiter: Speichern ohne Maße geht wie
--  vorher, mit Maßen kommt ein Satz („migration-saal-raeume.sql fehlt“).
--
--  Wunsch 10.11. (Bildschirmfoto: Küche 4 × 3 m mitten im Haupt-Raum): „Die
--  Küche sollte auch außerhalb der Räume platziert werden können als eigener
--  Raum.“ Dazu Türen/Eingang und Wände/Trenner. Additiv, in derselben Spalte:
--    · kuechenraum: { x, y, b, t, name, tueren }  — ein Raum ohne Tische;
--      im Gebäude gibt es entweder ihn ODER einen Küchenblock in einem Raum.
--    · je Raum tueren: [ { wand h|v|l|r, pos, b 0,6–4, art eingang|tuer } ]
--      (höchstens 4, im Küchenraum 2) und waende: [ { x, y, l, a x|y } ]
--      (höchstens 4, gerade, im Raum).
--  Die Schranke wird dafür größer: Funktion 7500 Byte, Tabelle < 8000 Byte
--  (Größtfall gemessen in pruef-saal-raeume.sql, RM32).
--  STAND: SEIT 11.11. LIVE. Probe live zurückgedreht: Größtfall (6169 Byte)
--  ok und zurückgelesen, zwei Küchen → kuechenraum, Tür über das Wandende
--  und schräge Wand → raeume, Name mit < → kuechenraum, fremder Schlüssel
--  → form, alter Weg ohne Räume ok, direktes Schreiben abgewiesen, fremder
--  Betrieb kein_recht, anon abgewiesen; genau eine Fassung der Funktion.
--
--  EINSPIELEN: SQL-Editor. Danach (§2.1):
--    select pg_get_function_identity_arguments(p.oid) from pg_proc p
--     join pg_namespace n on n.oid=p.pronamespace
--     where n.nspname='public' and p.proname='saal_einstellungen_setzen';
-- ═══════════════════════════════════════════════════════════════════

-- Türen eines Raumes: wand h (hinten) · v (vorn) · l (links) · r (rechts), pos ab der linken bzw. hinteren Ecke,
-- Breite 0,6 bis 4 m, ganz auf der Wand. Nur von saal_einstellungen_setzen gerufen — kein rpc-Endpunkt (§2.3a).
create or replace function public.saal_tueren_ok(p jsonb, p_b numeric, p_t numeric, p_max int)
returns boolean language plpgsql immutable set search_path = public as $function$
declare j int; v_t text; v_lang numeric;
begin
  if p is null or jsonb_typeof(p) = 'null' then return true; end if;
  if jsonb_typeof(p) <> 'array' or jsonb_array_length(p) > p_max then return false; end if;
  for j in 0 .. jsonb_array_length(p) - 1 loop
    if jsonb_typeof(p -> j) <> 'object'
       or exists (select 1 from jsonb_object_keys(p -> j) k where k <> all (array['wand','pos','b','art'])) then return false; end if;
    if jsonb_typeof(p -> j -> 'wand') is distinct from 'string' or (p -> j ->> 'wand') <> all (array['h','v','l','r']) then return false; end if;
    if jsonb_typeof(p -> j -> 'art') is distinct from 'string' or (p -> j ->> 'art') <> all (array['eingang','tuer']) then return false; end if;
    foreach v_t in array array['pos','b'] loop
      if jsonb_typeof(p -> j -> v_t) is distinct from 'number' or (p -> j ->> v_t) !~ '^[0-9]{1,2}(\.[0-9])?$' then return false; end if;
    end loop;
    v_lang := case when (p -> j ->> 'wand') in ('h','v') then p_b else p_t end;
    if (p -> j ->> 'b')::numeric not between 0.6 and 4 or (p -> j ->> 'pos')::numeric + (p -> j ->> 'b')::numeric > v_lang then return false; end if;
  end loop;
  return true;
end $function$;
revoke execute on function public.saal_tueren_ok(jsonb, numeric, numeric, int) from public, anon, authenticated;

-- Wände/Trenner eines Raumes: Start x/y, Länge l 0,3 bis 60 m, Achse a x (waagerecht) oder y (senkrecht), ganz im Raum.
create or replace function public.saal_waende_ok(p jsonb, p_b numeric, p_t numeric)
returns boolean language plpgsql immutable set search_path = public as $function$
declare j int; v_t text; x numeric; y numeric; l numeric;
begin
  if p is null or jsonb_typeof(p) = 'null' then return true; end if;
  if jsonb_typeof(p) <> 'array' or jsonb_array_length(p) > 4 then return false; end if;
  for j in 0 .. jsonb_array_length(p) - 1 loop
    if jsonb_typeof(p -> j) <> 'object'
       or exists (select 1 from jsonb_object_keys(p -> j) k where k <> all (array['x','y','l','a'])) then return false; end if;
    if jsonb_typeof(p -> j -> 'a') is distinct from 'string' or (p -> j ->> 'a') <> all (array['x','y']) then return false; end if;
    foreach v_t in array array['x','y','l'] loop
      if jsonb_typeof(p -> j -> v_t) is distinct from 'number' or (p -> j ->> v_t) !~ '^[0-9]{1,2}(\.[0-9])?$' then return false; end if;
    end loop;
    x := (p -> j ->> 'x')::numeric; y := (p -> j ->> 'y')::numeric; l := (p -> j ->> 'l')::numeric;
    if l not between 0.3 and 60 or x > p_b or y > p_t then return false; end if;
    if (p -> j ->> 'a') = 'x' and x + l > p_b then return false; end if;
    if (p -> j ->> 'a') = 'y' and y + l > p_t then return false; end if;
  end loop;
  return true;
end $function$;
revoke execute on function public.saal_waende_ok(jsonb, numeric, numeric) from public, anon, authenticated;

-- Die Schranke der Tabelle wächst mit (Küchenraum, Türen, Wände). „alter … add“ nach dem Entfernen der alten im selben Satz:
-- die Tabelle ist keinen Augenblick ohne Schranke (§2.8).
alter table public.saal_einstellungen drop constraint if exists saal_einstellungen_masse,
  add constraint saal_einstellungen_masse check (pg_column_size(daten) < 8000);

create or replace function public.saal_einstellungen_setzen(p_betrieb uuid, p_daten jsonb)
returns jsonb language plpgsql volatile security definer set search_path = public as $function$
declare
  z jsonb; a text; s jsonb; i int;
  v_namen text[] := '{}'; v_name text;
  v_arten text[] := array['ruf','servieren','neu','pruefen','arbeit'];
  v_mit_zeit text[] := array['ruf','servieren','neu','pruefen'];
  v_m2 text; v_m3 text;
  r jsonb; th jsonb; j int; k2 int; v_t text; kr jsonb; v_kname text;
begin
  if p_betrieb is null or not public.ist_inhaber(p_betrieb) then
    return jsonb_build_object('ok', false, 'grund', 'kein_recht');
  end if;
  if p_daten is null or jsonb_typeof(p_daten) <> 'object' or pg_column_size(p_daten) > 7500 then
    return jsonb_build_object('ok', false, 'grund', 'form');
  end if;
  -- nur bekannte Schlüssel
  if exists (select 1 from jsonb_object_keys(p_daten) k where k not in ('zonen', 'stufen', 'raeume', 'kuechenraum')) then
    return jsonb_build_object('ok', false, 'grund', 'form');
  end if;

  -- Bereiche: 0 bis 6 Namen, je 1 bis 24 Zeichen, ohne Sonderzeichen, nicht doppelt
  z := coalesce(p_daten -> 'zonen', '[]'::jsonb);
  if jsonb_typeof(z) <> 'array' or jsonb_array_length(z) > 6 then
    return jsonb_build_object('ok', false, 'grund', 'zonen');
  end if;
  for i in 0 .. jsonb_array_length(z) - 1 loop
    if jsonb_typeof(z -> i) <> 'string' then return jsonb_build_object('ok', false, 'grund', 'zonen'); end if;
    v_name := z ->> i;
    if char_length(v_name) not between 1 and 24 or v_name ~ '[<>"''`&\\]' or v_name <> btrim(v_name)
       or lower(v_name) = any (v_namen) then
      return jsonb_build_object('ok', false, 'grund', 'zonen');
    end if;
    v_namen := v_namen || lower(v_name);
  end loop;

  -- Leuchtstufen: je Art Farbe #RRGGBB; die vier mit Zeit: 1 <= min2 <= 120, min2 < min3 <= 240
  s := coalesce(p_daten -> 'stufen', '{}'::jsonb);
  if jsonb_typeof(s) <> 'object' then return jsonb_build_object('ok', false, 'grund', 'stufen'); end if;
  if exists (select 1 from jsonb_object_keys(s) k where k <> all (v_arten)) then
    return jsonb_build_object('ok', false, 'grund', 'stufen');
  end if;
  foreach a in array v_arten loop
    if s ? a then
      if jsonb_typeof(s -> a) <> 'object' then return jsonb_build_object('ok', false, 'grund', 'stufen'); end if;
      if exists (select 1 from jsonb_object_keys(s -> a) k where k <> all (array['farbe','min2','min3'])) then
        return jsonb_build_object('ok', false, 'grund', 'stufen');
      end if;
      if (s -> a ->> 'farbe') is null or (s -> a ->> 'farbe') !~ '^#[0-9a-fA-F]{6}$' then
        return jsonb_build_object('ok', false, 'grund', 'stufen');
      end if;
      if a = any (v_mit_zeit) then
        v_m2 := s -> a ->> 'min2'; v_m3 := s -> a ->> 'min3';
        -- erst die Form, dann die Zahl (die Auswertung von OR ist nicht in Reihenfolge garantiert)
        if v_m2 is null or v_m3 is null or v_m2 !~ '^[0-9]{1,3}$' or v_m3 !~ '^[0-9]{1,3}$'
           or jsonb_typeof(s -> a -> 'min2') <> 'number' or jsonb_typeof(s -> a -> 'min3') <> 'number' then
          return jsonb_build_object('ok', false, 'grund', 'stufen');
        end if;
        if v_m2::int not between 1 and 120 or v_m3::int not between 2 and 240 or v_m3::int <= v_m2::int then
          return jsonb_build_object('ok', false, 'grund', 'stufen');
        end if;
      elsif (s -> a) ? 'min2' or (s -> a) ? 'min3' then
        return jsonb_build_object('ok', false, 'grund', 'stufen');
      end if;
    end if;
  end loop;


  -- Räume (Wunsch 25.10.): parallel zu den Bereichen, in Metern mit höchstens einer Nachkommastelle.
  --   [ { b, t, x, y, theken: [ { x, y, b, t } ], kueche: { x, y, b, t } | fehlt } ]
  --   b,t 2..60 · x,y leer oder 0..300 · Theken 0..3 · Küche höchstens EINE im ganzen Gebäude, 1..30 m (Wunsch 25.10.)
  if p_daten ? 'raeume' then
    r := p_daten -> 'raeume';
    if jsonb_typeof(r) <> 'array' or jsonb_array_length(r) > 6 then
      return jsonb_build_object('ok', false, 'grund', 'raeume');
    end if;
    for i in 0 .. jsonb_array_length(r) - 1 loop
      if jsonb_typeof(r -> i) <> 'object' then return jsonb_build_object('ok', false, 'grund', 'raeume'); end if;
      if exists (select 1 from jsonb_object_keys(r -> i) k where k <> all (array['b','t','x','y','theken','kueche','tueren','waende'])) then
        return jsonb_build_object('ok', false, 'grund', 'raeume');
      end if;
      -- Breite und Tiefe: Pflicht, Zahl, 2 bis 60
      foreach v_t in array array['b','t'] loop
        if jsonb_typeof(r -> i -> v_t) is distinct from 'number' or (r -> i ->> v_t) !~ '^[0-9]{1,2}(\.[0-9])?$'
           or (r -> i ->> v_t)::numeric not between 2 and 60 then
          return jsonb_build_object('ok', false, 'grund', 'raeume');
        end if;
      end loop;
      -- Lage im Gebäude: leer (selbst anordnen) oder Zahl 0 bis 300
      foreach v_t in array array['x','y'] loop
        if r -> i ? v_t and jsonb_typeof(r -> i -> v_t) <> 'null' then
          if jsonb_typeof(r -> i -> v_t) <> 'number' or (r -> i ->> v_t) !~ '^[0-9]{1,3}(\.[0-9])?$'
             or (r -> i ->> v_t)::numeric not between 0 and 300 then
            return jsonb_build_object('ok', false, 'grund', 'raeume');
          end if;
        end if;
      end loop;
      -- Theken
      th := coalesce(r -> i -> 'theken', '[]'::jsonb);
      if jsonb_typeof(th) <> 'array' or jsonb_array_length(th) > 3 then
        return jsonb_build_object('ok', false, 'grund', 'raeume');
      end if;
      for j in 0 .. jsonb_array_length(th) - 1 loop
        if jsonb_typeof(th -> j) <> 'object'
           or exists (select 1 from jsonb_object_keys(th -> j) k where k <> all (array['x','y','b','t'])) then
          return jsonb_build_object('ok', false, 'grund', 'raeume');
        end if;
        foreach v_t in array array['x','y','b','t'] loop
          if jsonb_typeof(th -> j -> v_t) is distinct from 'number' or (th -> j ->> v_t) !~ '^[0-9]{1,2}(\.[0-9])?$' then
            return jsonb_build_object('ok', false, 'grund', 'raeume');
          end if;
        end loop;
        if (th -> j ->> 'x')::numeric > 60 or (th -> j ->> 'y')::numeric > 60
           or (th -> j ->> 'b')::numeric not between 0.4 and 30 or (th -> j ->> 't')::numeric not between 0.4 and 30 then
          return jsonb_build_object('ok', false, 'grund', 'raeume');
        end if;
      end loop;
      -- Türen und Wände (Wunsch 10.11.)
      if not public.saal_tueren_ok(r -> i -> 'tueren', (r -> i ->> 'b')::numeric, (r -> i ->> 't')::numeric, 4)
         or not public.saal_waende_ok(r -> i -> 'waende', (r -> i ->> 'b')::numeric, (r -> i ->> 't')::numeric) then
        return jsonb_build_object('ok', false, 'grund', 'raeume');
      end if;
      -- Küche (Wunsch 25.10.): ein Rechteck wie eine Theke, damit der Koch auf dem Plan seinen Platz hat
      if r -> i ? 'kueche' and jsonb_typeof(r -> i -> 'kueche') <> 'null' then
        if jsonb_typeof(r -> i -> 'kueche') <> 'object'
           or exists (select 1 from jsonb_object_keys(r -> i -> 'kueche') k where k <> all (array['x','y','b','t'])) then
          return jsonb_build_object('ok', false, 'grund', 'raeume');
        end if;
        foreach v_t in array array['x','y','b','t'] loop
          if jsonb_typeof(r -> i -> 'kueche' -> v_t) is distinct from 'number'
             or (r -> i -> 'kueche' ->> v_t) !~ '^[0-9]{1,2}(\.[0-9])?$' then
            return jsonb_build_object('ok', false, 'grund', 'raeume');
          end if;
        end loop;
        if (r -> i -> 'kueche' ->> 'x')::numeric > 60 or (r -> i -> 'kueche' ->> 'y')::numeric > 60
           or (r -> i -> 'kueche' ->> 'b')::numeric not between 1 and 30 or (r -> i -> 'kueche' ->> 't')::numeric not between 1 and 30 then
          return jsonb_build_object('ok', false, 'grund', 'raeume');
        end if;
      end if;
    end loop;
    -- Ein Gebäude hat eine Küche: in höchstens einem Raum
    if (select count(*) from jsonb_array_elements(r) e where jsonb_typeof(e -> 'kueche') = 'object') > 1 then
      return jsonb_build_object('ok', false, 'grund', 'raeume');
    end if;
  end if;

  -- Küche als eigener Raum (Wunsch 10.11.): Lage leer oder 0..300, Größe 2..30, Name wie ein Bereich, höchstens 2 Türen.
  if p_daten ? 'kuechenraum' and jsonb_typeof(p_daten -> 'kuechenraum') <> 'null' then
    kr := p_daten -> 'kuechenraum';
    if jsonb_typeof(kr) <> 'object'
       or exists (select 1 from jsonb_object_keys(kr) k where k <> all (array['x','y','b','t','name','tueren'])) then
      return jsonb_build_object('ok', false, 'grund', 'kuechenraum');
    end if;
    foreach v_t in array array['b','t'] loop
      if jsonb_typeof(kr -> v_t) is distinct from 'number' or (kr ->> v_t) !~ '^[0-9]{1,2}(\.[0-9])?$'
         or (kr ->> v_t)::numeric not between 2 and 30 then
        return jsonb_build_object('ok', false, 'grund', 'kuechenraum');
      end if;
    end loop;
    foreach v_t in array array['x','y'] loop
      if kr ? v_t and jsonb_typeof(kr -> v_t) <> 'null' then
        if jsonb_typeof(kr -> v_t) <> 'number' or (kr ->> v_t) !~ '^[0-9]{1,3}(\.[0-9])?$' or (kr ->> v_t)::numeric not between 0 and 300 then
          return jsonb_build_object('ok', false, 'grund', 'kuechenraum');
        end if;
      end if;
    end loop;
    if kr ? 'name' then
      v_kname := kr ->> 'name';
      if jsonb_typeof(kr -> 'name') <> 'string' or char_length(v_kname) not between 1 and 24
         or v_kname ~ '[<>"''`&\\]' or v_kname <> btrim(v_kname) then
        return jsonb_build_object('ok', false, 'grund', 'kuechenraum');
      end if;
    end if;
    if not public.saal_tueren_ok(kr -> 'tueren', (kr ->> 'b')::numeric, (kr ->> 't')::numeric, 2) then
      return jsonb_build_object('ok', false, 'grund', 'kuechenraum');
    end if;
    -- … und dann gibt es keinen Küchenblock in einem Raum mehr
    if p_daten ? 'raeume' and jsonb_typeof(p_daten -> 'raeume') = 'array'
       and exists (select 1 from jsonb_array_elements(p_daten -> 'raeume') e where jsonb_typeof(e -> 'kueche') = 'object') then
      return jsonb_build_object('ok', false, 'grund', 'kuechenraum');
    end if;
  end if;

  insert into public.saal_einstellungen (betrieb_id, daten, geaendert)
  values (p_betrieb, p_daten, now())
  on conflict (betrieb_id) do update set daten = excluded.daten, geaendert = now();
  return jsonb_build_object('ok', true);
end $function$;
revoke execute on function public.saal_einstellungen_setzen(uuid, jsonb) from public, anon;
grant execute on function public.saal_einstellungen_setzen(uuid, jsonb) to authenticated;
