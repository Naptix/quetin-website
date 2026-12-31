-- 1. De zaak kan een eigen bericht zetten bij een bevestiging die ze zelf mailt.
-- 2. Vertrekt de bevestiging, dan staat de bestelling op bevestigd. Op nieuw blijft enkel wat de zaak zelf nog moet bevestigen.

alter table public.order_mails add column message text not null default '' check (char_length(message) <= 1000);

drop function public.send_confirmation(text, text);
drop function private.queue_mail(uuid, text);

-- Zoals in de migratie `confirmation_mail`, met het bericht erbij.
create function private.queue_mail(p_id uuid, p_email text, p_message text default '') returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  if coalesce(p_email, '') !~ '^[^\s@,;:<>()"\\]+@[^\s@,;:<>()"\\]+\.[^\s@,;:<>()"\\]+$' then return false; end if;
  insert into public.order_mails (order_id, message) values (p_id, p_message)
  on conflict (order_id) do update set state = 'wacht', asked_at = now(), attempts = 0, tried_at = null, error = '', message = excluded.message;
  perform private.push_mail(p_id);
  return true;
end;
$$;

create function public.send_confirmation(p_season text, p_code text, p_message text default '') returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  o public.orders;
begin
  if not private.is_staff() then raise exception 'forbidden'; end if;
  select * into o from public.orders where season = p_season and code = p_code and status <> 'geannuleerd';
  return found and private.queue_mail(o.id, o.email, trim(coalesce(p_message, '')));
end;
$$;

create or replace function public.claim_mail(p_id uuid) returns jsonb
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
    'phone', o.phone, 'email', o.email, 'note', o.note, 'lines', o.lines, 'again', m.sent_at is not null, 'message', m.message
  );
end;
$$;

create or replace function public.report_mail(p_id uuid, p_error text default null) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  update public.order_mails set
    state = case when p_error is null then 'verzonden' when attempts >= 8 then 'mislukt' else 'wacht' end,
    sent_at = case when p_error is null then now() else sent_at end,
    error = left(coalesce(p_error, ''), 300)
  where order_id = p_id and state = 'wacht' and tried_at is not null;
  if found and p_error is null then
    update public.orders set status = 'bevestigd' where id = p_id and status = 'nieuw';
  end if;
end;
$$;

revoke all on function private.queue_mail from public, anon, authenticated;
revoke all on function public.send_confirmation from public, anon, authenticated;
grant execute on function public.send_confirmation to authenticated;

update public.orders o set status = 'bevestigd'
from public.order_mails m where m.order_id = o.id and m.sent_at is not null and o.status = 'nieuw';
