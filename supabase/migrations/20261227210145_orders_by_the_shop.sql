-- De zaak voegt zelf bestellingen toe, bijvoorbeeld na een telefoontje. Dat kan ook na de deadline.
-- Zo'n bestelling is meteen bevestigd en haar algemene opmerking geldt als verwerkt.
create or replace function public.place_order(
  p_id uuid, p_season text, p_day text, p_location text, p_time text,
  p_name text, p_phone text, p_email text, p_note text, p_lines jsonb
) returns text
language plpgsql security definer set search_path = ''
as $$
declare
  order_code text;
  by_shop boolean := exists (select 1 from public.staff where user_id = (select auth.uid()));
begin
  -- Vergrendelt de afhaaldag: bestellingen worden één voor één genummerd.
  perform 1 from public.pickup_days d where d.season = p_season and d.day = p_day for update;

  -- Tweede poging van dezelfde bestelling (bijvoorbeeld na een haperende verbinding).
  select o.code into order_code from public.orders o where o.id = p_id;
  if found then return order_code; end if;

  if not exists (
    select 1 from public.pickup_days d where d.season = p_season and d.day = p_day and (by_shop or d.deadline > now())
  ) then
    raise exception 'order_closed';
  end if;
  perform public.check_lines(p_lines);

  insert into public.orders (id, seq, season, day, location, time, name, phone, email, note, lines, status, note_done)
  values (
    p_id, public.next_seq(p_season, p_day, p_location),
    p_season, p_day, p_location, p_time, trim(p_name), trim(p_phone), trim(coalesce(p_email, '')), trim(coalesce(p_note, '')), p_lines,
    case when by_shop then 'bevestigd' else 'nieuw' end, by_shop
  )
  returning code into order_code;
  return order_code;
end;
$$;
