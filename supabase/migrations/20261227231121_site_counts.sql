-- Cijfers voor het kopje Analyse in het beheer.

-- 1. Bezoek van de site: enkel tellers per dag. Er staat niets in over een bezoeker (geen IP-adres, geen cookie, geen kenmerk),
--    en de tellers zijn niet aan elkaar te koppelen. `test` is het bezoek van voorbeeldversies.
create table public.site_counts (
  test boolean not null,
  day date not null,
  kind text not null check (kind in ('pagina', 'bron', 'toestel', 'uur')),
  value text not null check (char_length(value) between 1 and 80),
  count int not null default 1,
  primary key (test, day, kind, value)
);
alter table public.site_counts enable row level security;
revoke all on public.site_counts from anon, authenticated;
grant select on public.site_counts to authenticated;
grant select, insert, update, delete on public.site_counts to service_role;
create policy "baas leest bezoekcijfers" on public.site_counts
  for select to authenticated
  using (exists (select 1 from public.staff where user_id = (select auth.uid()) and role = 'baas'));

-- Aangeroepen door de Edge Function `count-visit` van Netlify. Elke pagina telt mee; bron, toestel en uur enkel bij het begin van een bezoek.
create function public.count_visit(p_test boolean, p_path text, p_device text, p_source text, p_starts boolean) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  here timestamp := now() at time zone 'Europe/Brussels';
begin
  if p_test is null or p_starts is null or p_path is null or p_path !~ '^/([a-z0-9-]+/){0,3}$' or char_length(p_path) > 80
    or p_device is null or p_device not in ('Gsm', 'Tablet', 'Computer')
    or p_source is null or p_source not in ('Google', 'Andere zoekmachine', 'Facebook', 'Instagram', 'AI-assistent', 'Webshop Quetin', 'Andere website', 'Rechtstreeks of onbekend') then
    raise exception 'invalid_visit';
  end if;
  -- De functie is publiek: verzonnen adressen mogen de tabel niet laten vollopen.
  if (select count(*) from public.site_counts c where c.test = p_test and c.day = here::date and c.kind = 'pagina' and c.value <> p_path) >= 100 then
    return;
  end if;

  insert into public.site_counts as c (test, day, kind, value)
  select p_test, here::date, v.kind, v.value
  from (values ('pagina', p_path, true), ('bron', p_source, p_starts), ('toestel', p_device, p_starts), ('uur', to_char(here, 'HH24'), p_starts)) as v (kind, value, counts)
  where v.counts
  order by v.kind
  on conflict (test, day, kind, value) do update set count = c.count + 1;
end;
$$;
revoke all on function public.count_visit from public, anon, authenticated;
grant execute on function public.count_visit to anon;

-- Alle cijfers van de laatste p_days dagen in één antwoord. De toegangsregel van de tabel geldt ook hier.
create function public.site_summary(p_test boolean, p_days int) returns jsonb
language sql stable security invoker set search_path = ''
as $$
  with period as (
    select (now() at time zone 'Europe/Brussels')::date as today, least(greatest(p_days, 1), 3660) as days
  ), rows as (
    select c.* from public.site_counts c, period p where c.test = p_test and c.day > p.today - p.days
  )
  select jsonb_build_object(
    'today', (select today from period),
    'since', (select min(c.day) from public.site_counts c where c.test = p_test),
    'previous', (select coalesce(sum(c.count), 0) from public.site_counts c, period p
      where c.test = p_test and c.kind = 'toestel' and c.day > p.today - 2 * p.days and c.day <= p.today - p.days),
    'totals', (select coalesce(jsonb_agg(jsonb_build_object('kind', t.kind, 'value', t.value, 'count', t.total) order by t.total desc, t.value), '[]')
      from (select r.kind, r.value, sum(r.count) as total from rows r group by r.kind, r.value) t),
    'days', (select coalesce(jsonb_agg(jsonb_build_object('day', d.day, 'count', d.total) order by d.day), '[]')
      from (select r.day, sum(r.count) as total from rows r where r.kind = 'toestel' group by r.day) d)
  );
$$;
revoke all on function public.site_summary from public, anon, authenticated;
grant execute on function public.site_summary to authenticated;

-- 2. Bestellingen: weten of een klant ze online plaatste of de zaak ze zelf invoerde.
alter table public.orders add column by_shop boolean not null default false;

create or replace function public.place_order(
  p_id uuid, p_season text, p_day text, p_location text, p_time text,
  p_name text, p_phone text, p_email text, p_note text, p_lines jsonb
) returns text
language plpgsql security definer set search_path = ''
as $$
declare
  order_code text;
  is_shop boolean := exists (select 1 from public.staff where user_id = (select auth.uid()));
begin
  -- Vergrendelt de afhaaldag: bestellingen worden één voor één genummerd.
  perform 1 from public.pickup_days d where d.season = p_season and d.day = p_day for update;

  -- Tweede poging van dezelfde bestelling (bijvoorbeeld na een haperende verbinding).
  select o.code into order_code from public.orders o where o.id = p_id;
  if found then return order_code; end if;

  if not exists (
    select 1 from public.pickup_days d where d.season = p_season and d.day = p_day and (is_shop or d.deadline > now())
  ) then
    raise exception 'order_closed';
  end if;
  perform public.check_lines(p_lines);

  insert into public.orders (id, seq, season, day, location, time, name, phone, email, note, lines, status, note_done, by_shop)
  values (
    p_id, public.next_seq(p_season, p_day, p_location),
    p_season, p_day, p_location, p_time, trim(p_name), trim(p_phone), trim(coalesce(p_email, '')), trim(coalesce(p_note, '')), p_lines,
    case when is_shop then 'bevestigd' else 'nieuw' end, is_shop, is_shop
  )
  returning code into order_code;
  return order_code;
end;
$$;
