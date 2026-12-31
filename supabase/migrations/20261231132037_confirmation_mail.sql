-- Bevestigingsmail bij elke bestelling met een e-mailadres.
-- De database houdt bij welke mail nog weg moet en roept de functie `bestelmail` op Netlify op, die de mail maakt en verzendt.
-- Lukt dat niet, dan probeert de database het later opnieuw. Een bestelling mislukt nooit door een probleem met de mail.

create extension if not exists pg_net;

create table public.order_mails (
  order_id uuid primary key references public.orders (id) on delete cascade,
  state text not null default 'wacht' check (state in ('wacht', 'verzonden', 'mislukt')),
  asked_at timestamptz not null default now(),
  attempts int not null default 0,
  tried_at timestamptz,
  -- Blijft staan als de zaak de mail opnieuw stuurt: dan weten we dat de klant al een vorige versie heeft.
  sent_at timestamptz,
  error text not null default ''
);
create index on public.order_mails (sent_at);
create index on public.order_mails (asked_at) where state = 'wacht';
alter table public.order_mails enable row level security;
revoke all on public.order_mails from anon, authenticated;
grant select on public.order_mails to authenticated;
grant select, insert, update, delete on public.order_mails to service_role;
create policy "zaak ziet of de mail vertrokken is" on public.order_mails
  for select to authenticated using ((select private.is_staff()));

-- Vraagt Netlify om deze mail te verzenden. Het verzoek vertrekt pas als de bestelling echt bewaard is.
-- Het adres van de site staat in de Vault onder `site_url`; zonder dat adres (lokaal) gebeurt er niets.
create function private.push_mail(p_id uuid) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  site text;
begin
  select decrypted_secret into site from vault.decrypted_secrets where name = 'site_url';
  if site is not null then
    perform net.http_post(url := site || '/.netlify/functions/bestelmail', body := jsonb_build_object('id', p_id), timeout_milliseconds := 25000);
  end if;
exception when others then
  raise warning 'bevestigingsmail: %', sqlerrm;
end;
$$;

-- Zet de mail van een bestelling klaar. Enkel één gewoon adres: geen lijst van adressen die iemand via ons formulier wil bereiken.
create function private.queue_mail(p_id uuid, p_email text) returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  if coalesce(p_email, '') !~ '^[^\s@,;:<>()"\\]+@[^\s@,;:<>()"\\]+\.[^\s@,;:<>()"\\]+$' then return false; end if;
  insert into public.order_mails (order_id) values (p_id)
  on conflict (order_id) do update set state = 'wacht', asked_at = now(), attempts = 0, tried_at = null, error = '';
  perform private.push_mail(p_id);
  return true;
end;
$$;

-- Voor de functie op Netlify: geeft de bestelling één keer, om te verzenden. Wie de id van een bestelling kent, is de klant zelf,
-- de zaak of de database; daarom is er geen geheime sleutel nodig. Verzenden kan enkel naar het adres in de bestelling.
create function public.claim_mail(p_id uuid) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  o public.orders;
  m public.order_mails;
begin
  select * into m from public.order_mails where order_id = p_id for update;
  if not found or m.state <> 'wacht' or m.tried_at > now() - interval '2 minutes' then return null; end if;
  select * into o from public.orders where id = p_id;
  if o.status = 'geannuleerd' then return null; end if;

  -- Gmail verstuurt hoogstens 500 mails per dag. De rest wacht tot er weer plaats is.
  if (select count(*) from public.order_mails where sent_at > now() - interval '1 day') >= 400 then return null; end if;
  -- Niemand krijgt meer dan 5 mails per dag, ook niet als iemand anders zijn adres invult.
  if (select count(*) from public.order_mails x join public.orders y on y.id = x.order_id
      where x.sent_at > now() - interval '1 day' and x.order_id <> p_id and lower(y.email) = lower(o.email)) >= 5 then return null; end if;

  update public.order_mails set attempts = attempts + 1, tried_at = now() where order_id = p_id;
  return jsonb_build_object(
    'code', o.code, 'season', o.season, 'day', o.day, 'location', o.location, 'time', o.time, 'name', o.name,
    'phone', o.phone, 'email', o.email, 'note', o.note, 'lines', o.lines, 'again', m.sent_at is not null
  );
end;
$$;

-- Hoe het verzenden afliep. Na 8 pogingen stopt de database en ziet de zaak "mislukt" in het overzicht.
create function public.report_mail(p_id uuid, p_error text default null) returns void
language sql security definer set search_path = ''
as $$
  update public.order_mails set
    state = case when p_error is null then 'verzonden' when attempts >= 8 then 'mislukt' else 'wacht' end,
    sent_at = case when p_error is null then now() else sent_at end,
    error = left(coalesce(p_error, ''), 300)
  where order_id = p_id and state = 'wacht' and tried_at is not null;
$$;

-- De zaak stuurt de bevestiging opnieuw, bijvoorbeeld na een wijziging.
create function public.send_confirmation(p_season text, p_code text) returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  o public.orders;
begin
  if not private.is_staff() then raise exception 'forbidden'; end if;
  select * into o from public.orders where season = p_season and code = p_code and status <> 'geannuleerd';
  return found and private.queue_mail(o.id, o.email);
end;
$$;

revoke all on function private.push_mail, private.queue_mail from public, anon, authenticated;
revoke all on function public.claim_mail, public.report_mail, public.send_confirmation from public, anon, authenticated;
grant execute on function public.claim_mail, public.report_mail to anon;
grant execute on function public.send_confirmation to authenticated;

-- Wat nog niet vertrokken is, opnieuw proberen: telkens wat later, twee dagen lang. Daarna is het aan de zaak.
select cron.schedule('bevestigingsmails opnieuw proberen', '*/5 * * * *', $$
  update public.order_mails set state = 'mislukt' where state = 'wacht' and asked_at < now() - interval '2 days';
  select private.push_mail(order_id) from (
    select order_id from public.order_mails
    where state = 'wacht' and asked_at between now() - interval '2 days' and now() - interval '2 minutes'
      and (tried_at is null or tried_at < now() - interval '5 minutes' * attempts)
    order by asked_at limit 20
  ) waiting
$$);

-- Zoals in de migratie `security`, met de bevestigingsmail erbij.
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
  perform private.queue_mail(p_id, trim(p_email));
  return order_code;
end;
$$;
