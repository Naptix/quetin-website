-- 1. Profielen: iedereen in `staff` heeft een naam en een rol. Enkel de baas beheert profielen (functie `accounts`) en verwijdert bestellingen.
-- 2. De zaak kan bestellingen aanpassen. Bij een andere dag of plaats krijgt de bestelling een nieuw nummer.

-- Wie al toegang had, wordt baas.
alter table public.staff
  add column name text not null default '' check (char_length(name) <= 80),
  add column role text not null default 'baas' check (role in ('baas', 'medewerker'));
alter table public.staff alter column role set default 'medewerker';

-- Het laatst gebruikte nummer per dag en plaats, zodat een nummer na het verwijderen van een bestelling nooit opnieuw uitgedeeld wordt.
alter table public.pickup_days add column last_m int not null default 0, add column last_s int not null default 0;
update public.pickup_days d set
  last_m = coalesce((select max(o.seq) from public.orders o where o.season = d.season and o.day = d.day and o.location = 'M'), 0),
  last_s = coalesce((select max(o.seq) from public.orders o where o.season = d.season and o.day = d.day and o.location = 'S'), 0);

create function public.next_seq(p_season text, p_day text, p_location text) returns int
language sql security definer set search_path = ''
as $$
  update public.pickup_days d set last_m = d.last_m + (p_location = 'M')::int, last_s = d.last_s + (p_location = 'S')::int
  where d.season = p_season and d.day = p_day
  returning case p_location when 'M' then d.last_m else d.last_s end;
$$;

create function public.check_lines(p_lines jsonb) returns void
language plpgsql immutable set search_path = ''
as $$
declare
  line jsonb;
begin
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
end;
$$;

create or replace function public.place_order(
  p_id uuid, p_season text, p_day text, p_location text, p_time text,
  p_name text, p_phone text, p_email text, p_note text, p_lines jsonb
) returns text
language plpgsql security definer set search_path = ''
as $$
declare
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
  perform public.check_lines(p_lines);

  insert into public.orders (id, seq, season, day, location, time, name, phone, email, note, lines)
  values (
    p_id, public.next_seq(p_season, p_day, p_location),
    p_season, p_day, p_location, p_time, trim(p_name), trim(p_phone), trim(coalesce(p_email, '')), trim(coalesce(p_note, '')), p_lines
  )
  returning code into order_code;
  return order_code;
end;
$$;

create function public.before_order_update() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.lines is distinct from old.lines then
    perform public.check_lines(new.lines);
  end if;
  if (new.day, new.location) is distinct from (old.day, old.location) then
    new.seq := public.next_seq(new.season, new.day, new.location);
  end if;
  return new;
end;
$$;
create trigger before_order_update before update on public.orders
  for each row execute function public.before_order_update();

revoke all on function public.next_seq, public.check_lines, public.before_order_update from public, anon, authenticated;

grant update (day, location, time, name, phone, email, note, lines), delete on public.orders to authenticated;
alter policy "zaak past status aan" on public.orders rename to "zaak past bestellingen aan";

create policy "baas verwijdert bestellingen" on public.orders
  for delete to authenticated
  using (exists (select 1 from public.staff where user_id = (select auth.uid()) and role = 'baas'));
