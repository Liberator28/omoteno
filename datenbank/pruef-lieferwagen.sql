-- Probe zu migration-lieferwagen.sql und migration-kunden-infrastruktur.sql (lokal, pruef-lieferwagen-lokal.sh). Jede Zeile „ok …“ oder „FEHL …“.
\set ON_ERROR_STOP 1
create temp table e(nr int, t text); grant all on e to public;
insert into auth.users(id,email) values ('0e000000-0000-0000-0000-00000000000a','chef@x'),('0e000000-0000-0000-0000-00000000000b','team@x'),('0e000000-0000-0000-0000-00000000000c','fremd@x'),('0e000000-0000-0000-0000-00000000000d','master@x');
insert into betriebe(id,name,slug) values ('1e000000-0000-0000-0000-000000000001','Haus A','haus-a'),('1e000000-0000-0000-0000-000000000002','Haus B','haus-b');
insert into betrieb_mitglieder(betrieb_id,nutzer_id,rolle) values ('1e000000-0000-0000-0000-000000000001','0e000000-0000-0000-0000-00000000000a','inhaber'),('1e000000-0000-0000-0000-000000000001','0e000000-0000-0000-0000-00000000000b','team'),('1e000000-0000-0000-0000-000000000002','0e000000-0000-0000-0000-00000000000c','inhaber');
insert into master_konten(benutzer_id,email) values ('0e000000-0000-0000-0000-00000000000d','master@x');
insert into bestellungen(id,betrieb_id,quelle,status,abholung,gast_kennung,zeitpunkt) values
 ('20000000-0000-0000-0000-000000000001','1e000000-0000-0000-0000-000000000001','lieferung','neu',false,'kennung-liefer-1',now()),
 ('20000000-0000-0000-0000-000000000002','1e000000-0000-0000-0000-000000000001','tisch','neu',null,'kennung-tisch-01',now()),
 ('20000000-0000-0000-0000-000000000003','1e000000-0000-0000-0000-000000000001','lieferung','storniert',false,'kennung-liefer-3',now()),
 ('20000000-0000-0000-0000-000000000004','1e000000-0000-0000-0000-000000000001','tisch','neu',null,'kennung-tisch-alt',now()-interval '3 hours'),
 ('20000000-0000-0000-0000-000000000005','1e000000-0000-0000-0000-000000000001','lieferung','neu',true,'kennung-abhol-05',now());
create function pg_temp.als(p text) returns void language sql as $$ select set_config('request.jwt.claims', case when p='' then '' else json_build_object('sub','0e000000-0000-0000-0000-00000000000'||p,'role','authenticated')::text end, false) $$;
create function pg_temp.p(nr int, gut boolean, t text) returns void language sql as $$ insert into e values (nr, case when gut then 'ok   ' else 'FEHL ' end || t) $$;
\set A '\'1e000000-0000-0000-0000-000000000001\''
\set B '\'1e000000-0000-0000-0000-000000000002\''
\set L '\'20000000-0000-0000-0000-000000000001\''
set role authenticated;
select pg_temp.als('b'); select pg_temp.p(1,(lieferwagen_speichern(:A,null,'W','#112233',null))->>'grund'='kein_recht','Team legt keinen Wagen an');
select pg_temp.als('c'); select pg_temp.p(2,(lieferwagen_speichern(:A,null,'W','#112233',null))->>'grund'='kein_recht','Fremder Inhaber legt keinen Wagen an');
select pg_temp.als('a'); select pg_temp.p(3,(lieferwagen_speichern(:A,null,'Wagen 1','#112233','Mira'))->>'ok'='true','Inhaber legt an');
select pg_temp.p(4,(lieferwagen_speichern(:A,null,'<b>','#112233',null))->>'grund'='name','spitze Klammern abgewiesen');
select pg_temp.p(5,(lieferwagen_speichern(:A,null,'W','rot',null))->>'grund'='farbe','Farbe nur als Hex');
select count(lieferwagen_speichern(:A,null,'W'||i,'#112233',null)) from generate_series(2,6) i;
select pg_temp.p(6,(lieferwagen_speichern(:A,null,'W7','#112233',null))->>'grund'='zu_viele','siebter Wagen abgewiesen');
select id as w from lieferwagen where name='Wagen 1' \gset
select pg_temp.als('c'); select pg_temp.p(7,(select count(*) from lieferwagen)=0,'Fremder sieht keinen Wagen');
select pg_temp.p(8,(lieferung_zuteilen(:L,:'w'))->>'grund'='kein_recht','Fremder teilt nichts zu');
select pg_temp.als('b'); select pg_temp.p(9,(lieferung_zuteilen(:L,:'w'))->>'ok'='true','Team teilt zu');
select pg_temp.p(10,(lieferung_zuteilen(:L,:'w','unterwegs'))->>'ok'='true','zweiter Aufruf ändert den Stand');
select pg_temp.p(11,(select stand from lieferauftraege)='unterwegs' and (select count(*) from lieferauftraege)=1,'eine Zeile, Stand unterwegs');
select pg_temp.p(12,(lieferung_zuteilen('20000000-0000-0000-0000-000000000002',:'w'))->>'grund'='keine_lieferung','Tischbestellung ist keine Lieferung');
select pg_temp.p(13,(lieferung_zuteilen('20000000-0000-0000-0000-000000000005',:'w'))->>'grund'='keine_lieferung','Abholung ist keine Lieferung');
select pg_temp.p(14,(lieferung_zuteilen('20000000-0000-0000-0000-000000000003',:'w'))->>'grund'='vorbei','stornierte Lieferung abgewiesen');
select pg_temp.p(15,(lieferung_zuteilen(:L,:'w','egal'))->>'grund'='stand','unbekannter Stand abgewiesen');
select pg_temp.p(16,(lieferung_zuteilen(:L,gen_random_uuid()))->>'grund'='wagen','fremder Wagen abgewiesen');
do $$ begin insert into lieferauftraege(bestellung_id,betrieb_id,wagen_id) select gen_random_uuid(),gen_random_uuid(),gen_random_uuid(); perform pg_temp.p(17,false,'direktes Schreiben'); exception when insufficient_privilege then perform pg_temp.p(17,true,'direktes Schreiben abgewiesen'); end $$;
select pg_temp.p(18,(saal_sperren(:A,true))->>'grund'='kein_recht','Team sperrt nicht');
select pg_temp.als('a'); select pg_temp.p(19,(saal_sperren(:A,true))->>'ok'='true','Inhaber sperrt'); select pg_temp.p(20,(select gesperrt from saal_einstellungen where betrieb_id=:A),'Sperre steht');
select lieferwagen_speichern(:A,:'w','Wagen 1','#112233',null,false); select pg_temp.p(21,(select count(*) from lieferauftraege)=0,'entfernter Wagen gibt offene Lieferungen zurück');
reset role; set role anon; select pg_temp.als('');
select pg_temp.p(30,(bestellung_personen_setzen(:A,'kennung-tisch-01',4))->>'ok'='true','Gast setzt Personen mit seiner Nummer');
select pg_temp.p(31,(bestellung_personen_setzen(:B,'kennung-tisch-01',5))->>'ok'='false','anderer Betrieb: nichts');
select pg_temp.p(32,(bestellung_personen_setzen(:A,'kennung-liefer-1',5))->>'ok'='false','Lieferung: nichts');
select pg_temp.p(33,(bestellung_personen_setzen(:A,'kennung-tisch-alt',5))->>'ok'='false','ältere Bestellung: nichts');
select pg_temp.p(34,(bestellung_personen_setzen(:A,'kennung-tisch-01',31))->>'ok'='false' and (bestellung_personen_setzen(:A,'kennung-tisch-01',0))->>'ok'='false','0 und 31 abgewiesen');
do $$ begin perform saal_sperren(gen_random_uuid(),true); perform pg_temp.p(35,false,'anon ruft saal_sperren'); exception when insufficient_privilege then perform pg_temp.p(35,true,'anon ruft saal_sperren nicht'); end $$;
reset role; select pg_temp.p(36,(select personen from bestellungen where gast_kennung='kennung-tisch-01')=4,'die Zahl steht in der Bestellung');
-- Kunden-Infrastruktur
set role authenticated; select pg_temp.als('a');
\set MB '\'{"version":1,"farben":{},"betrieb":{"slug":"neues-haus"}}\''
select pg_temp.p(40,(master_kunde_anlegen('Neu','neues-haus',:MB))->>'grund'='kein_master','Inhaber legt keine Kunden an');
select pg_temp.p(41,(select count(*) from master_adressen())=0 and (master_bau_schluessel_neu())->>'grund'='kein_master','Inhaber sieht keine Adressen, bekommt keinen Schlüssel');
select pg_temp.als('d'); select pg_temp.p(42,(master_kunde_anlegen('Neu','neues-haus',:MB,'basic',79,30))->>'adresse'='neues-haus.omoteno.de','Master legt an');
select pg_temp.p(43,(master_kunde_anlegen('Neu','neues-haus',:MB))->>'grund'='vergeben','zweites Mal: vergeben');
select pg_temp.p(44,(master_kunde_anlegen('Neu','admin',:MB))->>'grund'='adresse' and (master_kunde_anlegen('Neu','A b',:MB))->>'grund'='adresse','gesperrte und falsche Adresse');
select pg_temp.p(45,(master_kunde_anlegen('Neu','anderes',:MB))->>'grund'='markenblatt','Markenblatt eines anderen Hauses abgewiesen');
select betrieb_id as nb from master_adressen() \gset
select pg_temp.p(46,(master_adresse_setzen(:'nb','Bestellen.Mein-Haus.de'))->>'adresse'='bestellen.mein-haus.de','eigene Domain, klein geschrieben');
select pg_temp.p(47,(master_adresse_setzen(:'nb','omoteno.de'))->>'grund'='adresse' and (master_adresse_setzen(:'nb','x y'))->>'grund'='adresse','Hauptadresse und Unsinn abgewiesen');
select (master_bau_schluessel_neu())->>'schluessel' as bs \gset
do $$ begin perform count(*) from bau_schluessel; perform pg_temp.p(48,false,'Hash lesbar'); exception when insufficient_privilege then perform pg_temp.p(48,true,'Hash nicht lesbar'); end $$;
reset role; set role anon; select pg_temp.als('');
select pg_temp.p(49,(hubs_zum_bauen('falsch'))->>'grund'='schluessel' and (hubs_zum_bauen(null))->>'grund'='schluessel','falscher Schlüssel: nichts');
select pg_temp.p(50,jsonb_array_length((hubs_zum_bauen(:'bs'))->'kunden')=1 and jsonb_array_length((hubs_zum_bauen(:'bs'))->'kunden'->0->'adressen')=2,'richtiger Schlüssel: ein Kunde, zwei Adressen');
do $$ begin perform master_kunde_anlegen('a','b-c-d','{}'); perform pg_temp.p(51,false,'anon legt an'); exception when insufficient_privilege then perform pg_temp.p(51,true,'anon legt nichts an'); end $$;
reset role; select t from e order by nr;
select 'ZAHL ' || count(*) from e;
