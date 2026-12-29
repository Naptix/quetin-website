-- 1000 verzonnen bestellingen in het seizoen `test`, om te zien hoe het beheer zich gedraagt als het druk is.
-- Ze zijn herkenbaar aan "(proef)" achter de naam en aan hun e-mailadres. Echte bestellingen staan in een ander seizoen.
-- Wissen: delete from public.orders where season = 'test' and email like 'proef-%@example.com';
do $$
declare
  dishes jsonb := '[
    ["h1",1,1,3],["h2",1,1,3],["h3",1,1,3],["h4",1,1,2],["h5",1,1,3],["h6",1,1,4],["h7",1,1,3],["h8",2,1,8],["h9",1,1,2],
    ["a1",4,1,12],["a2",4,1,12],["a3",4,1,12],["s1",0.5,0.5,3],["s2",0.5,0.5,3],["s3",0.5,0.5,3],["s4",0.5,0.5,4],
    ["v1",1,1,6],["v2",1,1,5],["v3",2,1,8],["v4",1,1,2],["v5",2,1,8],
    ["k1",4,1,12],["k1",4,1,12],["k1",4,1,12],["k1",4,1,12],["k2",3,0.5,10],["k3",0.75,0.25,2.5],["k3",0.75,0.25,2.5],["k3",0.75,0.25,2.5],["k4",0.5,0.25,2],
    ["m1",2,1,10],["m2",2,1,10],["m3",2,1,12],["m4",2,1,10],["m5",1,1,4],
    ["z1",1,1,3],["z2",1,1,3],["z3",1,1,4],["z4",1,1,3],["z5",1,1,3],["z6",1,1,3],["z7",1,1,3],["z8",1,1,2],["z9",1,1,2],["z10",0.25,0.25,1],
    ["b1",2,1,10],["b1",2,1,10],["b2",2,1,8],["b3",1,1,6],["b4",2,1,10],["b4",2,1,10],["b5",1,1,6],["b6",1,1,6],["b7",2,1,10],["b8",4,1,16],["b9",2,1,12],["b9",2,1,12],
    ["w1",1,1,2],["w2",0.25,0.25,1.5],["w3",0.5,0.25,2],["w4",0.5,0.25,1.5],["w5",1,1,3],["w7",0.5,0.25,2],["w8",1,1,3],["w9",2,1,8],["w10",0.5,0.25,2],
    ["w11",0.5,0.25,2],["w13",0.5,0.25,2],["w14",0.5,0.25,2.5],["w16",0.5,0.25,2],["w17",0.5,0.25,2],
    ["d1",0.5,0.1,1.5],["d2",0.8,0.1,2],["d4",0.8,0.1,2],["d6",0.8,0.1,2],["d8",0.8,0.1,2],["d13",0.2,0.1,0.6],
    ["e1",1,1,3],["e2",1,1,3],["e3",2,1,8],["e4",2,1,8]]';
  first_names text[] := '{An,Bart,Carine,Dirk,Els,Frank,Greet,Hilde,Ivo,Jan,Karin,Luc,Marie,Nadia,Omer,Patrick,Rita,Stefan,Tine,Walter,Yasmine,Emma,Louis,Fatima,Mehmet}';
  last_names text[] := '{Janssen,Peeters,Maes,Claes,Vandebroek,Nijs,Geraerts,Vrancken,Knevels,Bosmans,Thijs,Reynders,Schreurs,Hermans,Ceulemans,Yilmaz,Poelmans,Vanherk,Beckers,Lemmens}';
  notes text[] := '{Graag bellen als iets niet meer kan,Allergie voor noten,Mijn broer komt de bestelling halen,Kalkoen niet ontbeend,Saus graag apart verpakken}';
  dish_notes text[] := '{niet ontbeend,zonder noten,in twee porties verpakken,goed doorbakken,dun gesneden}';
  shop_slots text[] := '{09:00,09:30,10:00,10:30,11:00,11:30,12:00,12:30,13:00,13:30,14:00,14:30}';
  point_slots text[] := '{11:00,11:30,12:00,12:30}';
  o record; the_lines jsonb; place text; pickup text; by_shop boolean; the_note text;
begin
  perform setseed(0.24);
  for o in
    -- Overdag besteld, het drukst in de dagen voor elke deadline.
    select row_number() over (order by at) as n, at
    from (
      select timestamptz '2026-12-01 08:00+01' + interval '1 day' * floor(power(random(), 0.6) * case when random() < 0.6 then 14 else 21 end) + interval '14 hours' * random() as at
      from generate_series(1, 1000)
    ) t
    order by at
  loop
    pickup := case when o.at > '2026-12-14 23:59+01' or random() < 0.2 then '31/12' else '24/12' end;
    place := case when random() < 0.78 then 'M' else 'S' end;
    by_shop := random() < 0.2;
    the_note := case when random() < 0.06 then notes[1 + floor(random() * 5)::int] else '' end;
    select jsonb_agg(
        jsonb_build_array(id, qty)
        || case when note is not null then jsonb_build_array(roast, note) when roast is not null then jsonb_build_array(roast) else '[]' end)
      into the_lines
      from (
        select distinct on (d ->> 0) d ->> 0 as id,
          (d ->> 1)::numeric + (d ->> 2)::numeric * floor(random() * (((d ->> 3)::numeric - (d ->> 1)::numeric) / (d ->> 2)::numeric + 1))::int as qty,
          case when d ->> 0 in ('k1', 'k2', 'k3') then random() < 0.4 end as roast,
          case when random() < 0.02 then dish_notes[1 + floor(random() * 5)::int] end as note
        from (select d from jsonb_array_elements(dishes) d order by random() limit 3 + floor(random() * 7)::int) picked
      ) line;
    perform public.check_lines(the_lines);
    insert into public.orders (id, seq, created_at, season, day, location, time, name, phone, email, note, note_done, by_shop, lines, status)
    values (
      gen_random_uuid(), public.next_seq('test', pickup, place), o.at, 'test', pickup, place,
      case place when 'M' then shop_slots[1 + floor(random() * 12)::int] else point_slots[1 + floor(random() * 4)::int] end,
      first_names[1 + floor(random() * 25)::int] || ' ' || last_names[1 + floor(random() * 20)::int] || ' (proef)',
      '0470 00 ' || lpad((o.n / 100)::text, 2, '0') || ' ' || lpad((o.n % 100)::text, 2, '0'),
      'proef-' || o.n || '@example.com', the_note, by_shop, by_shop, the_lines,
      case when by_shop then 'bevestigd' when random() < 0.03 then 'geannuleerd' when random() < 0.6 then 'bevestigd' else 'nieuw' end
    );
  end loop;
end;
$$;
