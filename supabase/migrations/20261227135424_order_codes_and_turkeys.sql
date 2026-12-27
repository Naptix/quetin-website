-- 1. Bestelnummers per afhaalplaats en dag: W24-1 (winkel, 24/12, eerste), A31-2 (afhaalpunt, 31/12, tweede).
-- 2. Kalkoenen staan één voor één in een bestelling, elk met true of false voor vooraf garen: ["k1", 8, true].

alter table public.orders add column seq int;
update public.orders o set seq = n.seq
  from (select id, row_number() over (partition by season, day, location order by no) as seq from public.orders) n
  where n.id = o.id;
alter table public.orders
  alter column seq set not null,
  add column code text not null generated always as (case location when 'M' then 'W' else 'A' end || left(day, 2) || '-' || seq) stored,
  add unique (season, code);

-- Bestaande bestellingen: "vooraf laten garen" (k5) was een los product, nu hoort het bij de kalkoen.
update public.orders o set lines = (
  select jsonb_agg(case when l ->> 0 in ('k1', 'k2') and jsonb_array_length(l) = 2
      then l || to_jsonb(exists (select 1 from jsonb_array_elements(o.lines) x where x ->> 0 = 'k5')) else l end)
  from jsonb_array_elements(o.lines) l where l ->> 0 <> 'k5'
) where exists (select 1 from jsonb_array_elements(o.lines) l where l ->> 0 in ('k1', 'k2'));

drop function public.place_order(uuid, text, text, text, text, text, text, text, text, jsonb);

-- De enige weg waarlangs een bezoeker iets kan opslaan. Geeft het bestelnummer terug.
create function public.place_order(
  p_id uuid, p_season text, p_day text, p_location text, p_time text,
  p_name text, p_phone text, p_email text, p_note text, p_lines jsonb
) returns text
language plpgsql security definer set search_path = ''
as $$
declare
  line jsonb;
  order_code text;
begin
  -- Vergrendelt de afhaaldag: bestellingen worden één voor één genummerd.
  perform 1 from public.pickup_days d where d.season = p_season and d.day = p_day for update;

  -- Tweede poging van dezelfde bestelling (bijvoorbeeld na een haperende verbinding).
  select o.code into order_code from public.orders o where o.id = p_id;
  if found then return order_code; end if;

  if not exists (
    select 1 from public.pickup_days d where d.season = p_season and d.day = p_day and d.deadline > now()
  ) then
    raise exception 'order_closed';
  end if;

  if p_lines is null or jsonb_typeof(p_lines) <> 'array' or jsonb_array_length(p_lines) not between 1 and 150 then
    raise exception 'invalid_lines';
  end if;
  for line in select value from jsonb_array_elements(p_lines) loop
    if jsonb_typeof(line) <> 'array' or jsonb_array_length(line) not in (2, 3)
      or jsonb_typeof(line -> 0) <> 'string' or jsonb_typeof(line -> 1) <> 'number'
      or (jsonb_array_length(line) = 3 and jsonb_typeof(line -> 2) <> 'boolean') then
      raise exception 'invalid_lines';
    end if;
    if (line ->> 0) !~ '^[a-z][0-9]{1,3}$' or (line ->> 1)::numeric not between 0.01 and 99 then
      raise exception 'invalid_lines';
    end if;
  end loop;
  -- Enkel kalkoenen (lijnen van drie) mogen meer dan één keer voorkomen.
  if (select count(*) <> count(distinct value ->> 0) from jsonb_array_elements(p_lines) where jsonb_array_length(value) = 2) then
    raise exception 'invalid_lines';
  end if;

  insert into public.orders (id, seq, season, day, location, time, name, phone, email, note, lines)
  values (
    p_id,
    (select coalesce(max(o.seq), 0) + 1 from public.orders o where o.season = p_season and o.day = p_day and o.location = p_location),
    p_season, p_day, p_location, p_time, trim(p_name), trim(p_phone), trim(coalesce(p_email, '')), trim(coalesce(p_note, '')), p_lines
  )
  returning code into order_code;
  return order_code;
end;
$$;

revoke all on function public.place_order from public, anon, authenticated;
grant execute on function public.place_order to anon, authenticated;
