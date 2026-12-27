-- 1. Wie de extra code (MFA) aanzet, kan enkel nog met die code bij de gegevens.
-- 2. Een rem op het aantal bestellingen per internetverbinding.
-- 3. Een geschiedenis van gewijzigde en verwijderde bestellingen, 30 dagen lang.

-- Niet bereikbaar via de API: die toont enkel het schema `public`.
create schema private;
grant usage on schema private to authenticated;

-- Hoort de aangemelde gebruiker bij de zaak? Met een ingestelde extra code telt enkel een login waarbij die ook ingevuld is (aal2).
create function private.is_staff(p_role text default null) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.staff s where s.user_id = auth.uid() and (p_role is null or s.role = p_role))
    and (coalesce(auth.jwt() ->> 'aal', '') = 'aal2'
      or not exists (select 1 from auth.mfa_factors f where f.user_id = auth.uid() and f.status = 'verified'));
$$;
revoke all on function private.is_staff from public, anon;
grant execute on function private.is_staff to authenticated;

alter policy "zaak leest bestellingen" on public.orders using ((select private.is_staff()));
alter policy "zaak past bestellingen aan" on public.orders using ((select private.is_staff())) with check ((select private.is_staff()));
alter policy "baas verwijdert bestellingen" on public.orders using ((select private.is_staff('baas')));
alter policy "eigen foto aanpassen" on public.staff
  using (user_id = (select auth.uid()) and (select private.is_staff()))
  with check (user_id = (select auth.uid()) and (select private.is_staff()));

alter policy "baas leest bezoekcijfers" on public.site_counts using ((select private.is_staff('baas')));

create table private.order_attempts (visitor text not null, at timestamptz not null default now());
create index on private.order_attempts (visitor, at);
alter table private.order_attempts enable row level security;

-- Het internetadres van de bezoeker. Cloudflare, dat voor Supabase staat, vult cf-connecting-ip zelf in: een bezoeker kan dat niet vervalsen.
-- Bij IPv6 telt het netwerk (/64), want één toestel kan daarbinnen van adres wisselen.
create function private.visitor() returns text
language plpgsql stable set search_path = ''
as $$
declare
  headers json := nullif(current_setting('request.headers', true), '')::json;
  ip inet := trim(coalesce(headers ->> 'cf-connecting-ip', split_part(headers ->> 'x-forwarded-for', ',', 1)))::inet;
begin
  return case when family(ip) = 6 then text(network(set_masklen(ip, 64))) else host(ip) end;
exception when others then
  return null;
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
  is_shop boolean := private.is_staff();
  sender text := private.visitor();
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

  if not is_shop then
    if regexp_count(p_phone, '[0-9]') < 9 then raise exception 'invalid_phone'; end if;
    -- Ruim genoeg voor een gezin of een kantoor achter één verbinding, te weinig voor een programma dat het overzicht wil volspammen.
    if (select count(*) from private.order_attempts a where a.visitor = sender and a.at > now() - interval '1 hour') >= 20 then
      raise exception 'too_many_orders';
    end if;
    if sender is not null then insert into private.order_attempts (visitor) values (sender); end if;
  end if;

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

-- De bestelling zoals ze was vóór elke wijziging of verwijdering, en wie het deed.
create table private.order_history (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  by_user uuid,
  action text not null,
  old_order jsonb not null
);
create index on private.order_history (at);
alter table private.order_history enable row level security;

create function private.keep_order() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into private.order_history (by_user, action, old_order) values (auth.uid(), lower(tg_op), to_jsonb(old));
  return null;
end;
$$;
create trigger keep_changed_order after update on public.orders
  for each row when (old.* is distinct from new.*) execute function private.keep_order();
create trigger keep_removed_order after delete on public.orders
  for each row execute function private.keep_order();

revoke all on function private.visitor, private.keep_order from public, anon, authenticated;

-- Opruimen: internetadressen na een uur, de geschiedenis na 30 dagen.
create extension if not exists pg_cron;
select cron.schedule('internetadressen wissen', '7 * * * *', $$delete from private.order_attempts where at < now() - interval '1 hour'$$);
select cron.schedule('geschiedenis wissen', '17 3 * * *', $$delete from private.order_history where at < now() - interval '30 days'$$);
