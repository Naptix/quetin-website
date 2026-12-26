-- Feestbestellingen: klanten kunnen enkel een bestelling plaatsen, enkel accounts in `staff` kunnen ze zien.

-- Wie het overzicht mag openen. Toevoegen gebeurt enkel vanuit het Supabase-dashboard (zie README).
create table public.staff (
  user_id uuid primary key references auth.users (id) on delete cascade
);

-- Afhaaldagen per seizoen. Na de deadline weigert de database nieuwe bestellingen.
create table public.pickup_days (
  season text not null,
  day text not null check (day in ('24/12', '31/12')),
  deadline timestamptz not null,
  primary key (season, day)
);
insert into public.pickup_days (season, day, deadline) values
  ('2026-2027', '24/12', '2026-12-14 23:59 Europe/Brussels'),
  ('2026-2027', '31/12', '2026-12-21 23:59 Europe/Brussels');

create table public.orders (
  -- Gekozen door de browser van de klant, zodat dezelfde bestelling nooit dubbel binnenkomt.
  id uuid primary key,
  no bigint generated always as identity (start with 1207) unique,
  created_at timestamptz not null default now(),
  season text not null,
  day text not null,
  location text not null check (location in ('M', 'S')),
  time text not null check (time ~ '^[0-2][0-9]:[0-5][0-9]$'),
  name text not null check (char_length(name) between 1 and 120),
  phone text not null check (char_length(phone) between 9 and 40),
  email text not null default '' check (char_length(email) <= 200),
  note text not null default '' check (char_length(note) <= 2000),
  lines jsonb not null,
  status text not null default 'nieuw' check (status in ('nieuw', 'bevestigd', 'klaargezet', 'afgehaald', 'geannuleerd')),
  foreign key (season, day) references public.pickup_days (season, day)
);

alter table public.staff enable row level security;
alter table public.pickup_days enable row level security;
alter table public.orders enable row level security;

revoke all on public.staff, public.pickup_days, public.orders from anon, authenticated;
grant select on public.staff to authenticated;
grant select on public.orders to authenticated;
grant update (status) on public.orders to authenticated;
grant select, insert, update, delete on public.staff, public.pickup_days, public.orders to service_role;

create policy "eigen toegang nakijken" on public.staff
  for select to authenticated using (user_id = (select auth.uid()));

create policy "zaak leest bestellingen" on public.orders
  for select to authenticated
  using (exists (select 1 from public.staff where user_id = (select auth.uid())));

create policy "zaak past status aan" on public.orders
  for update to authenticated
  using (exists (select 1 from public.staff where user_id = (select auth.uid())))
  with check (exists (select 1 from public.staff where user_id = (select auth.uid())));

-- De enige weg waarlangs een bezoeker iets kan opslaan. Geeft het bestelnummer terug.
create function public.place_order(
  p_id uuid, p_season text, p_day text, p_location text, p_time text,
  p_name text, p_phone text, p_email text, p_note text, p_lines jsonb
) returns bigint
language plpgsql security definer set search_path = ''
as $$
declare
  line jsonb;
  order_no bigint;
begin
  -- Tweede poging van dezelfde bestelling (bijvoorbeeld na een haperende verbinding).
  select o.no into order_no from public.orders o where o.id = p_id;
  if found then return order_no; end if;

  if not exists (
    select 1 from public.pickup_days d where d.season = p_season and d.day = p_day and d.deadline > now()
  ) then
    raise exception 'order_closed';
  end if;

  if p_lines is null or jsonb_typeof(p_lines) <> 'array' or jsonb_array_length(p_lines) not between 1 and 150 then
    raise exception 'invalid_lines';
  end if;
  for line in select value from jsonb_array_elements(p_lines) loop
    if jsonb_typeof(line) <> 'array' or jsonb_array_length(line) <> 2
      or jsonb_typeof(line -> 0) <> 'string' or jsonb_typeof(line -> 1) <> 'number' then
      raise exception 'invalid_lines';
    end if;
    if (line ->> 0) !~ '^[a-z][0-9]{1,3}$' or (line ->> 1)::numeric not between 0.01 and 99 then
      raise exception 'invalid_lines';
    end if;
  end loop;
  if (select count(*) <> count(distinct value ->> 0) from jsonb_array_elements(p_lines)) then
    raise exception 'invalid_lines';
  end if;

  insert into public.orders (id, season, day, location, time, name, phone, email, note, lines)
  values (p_id, p_season, p_day, p_location, p_time, trim(p_name), trim(p_phone), trim(coalesce(p_email, '')), trim(coalesce(p_note, '')), p_lines)
  on conflict (id) do nothing
  returning no into order_no;
  if order_no is null then
    select o.no into order_no from public.orders o where o.id = p_id;
  end if;
  return order_no;
end;
$$;

revoke all on function public.place_order from public, anon, authenticated;
grant execute on function public.place_order to anon, authenticated;
