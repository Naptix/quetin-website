-- Opmerking per gerecht: een lijn mag een vierde deel hebben, bijvoorbeeld ["k1", 6, true, "niet ontbeend"] of ["b9", 4, null, "zonder zout"].
-- `note_done`: de zaak heeft de algemene opmerking bekeken en over de gerechten verdeeld waar nodig.
alter table public.orders add column note_done boolean not null default false;
grant update (note_done) on public.orders to authenticated;

create or replace function public.check_lines(p_lines jsonb) returns void
language plpgsql immutable set search_path = ''
as $$
declare
  line jsonb;
begin
  if p_lines is null or jsonb_typeof(p_lines) <> 'array' or jsonb_array_length(p_lines) not between 1 and 150 then
    raise exception 'invalid_lines';
  end if;
  for line in select value from jsonb_array_elements(p_lines) loop
    if jsonb_typeof(line) <> 'array' or jsonb_array_length(line) not in (2, 3, 4)
      or jsonb_typeof(line -> 0) <> 'string' or jsonb_typeof(line -> 1) <> 'number'
      or (jsonb_array_length(line) = 3 and jsonb_typeof(line -> 2) <> 'boolean')
      or (jsonb_array_length(line) = 4 and (jsonb_typeof(line -> 2) not in ('boolean', 'null')
        or jsonb_typeof(line -> 3) <> 'string' or char_length(line ->> 3) not between 1 and 200)) then
      raise exception 'invalid_lines';
    end if;
    if (line ->> 0) !~ '^[a-z][0-9]{1,3}$' or (line ->> 1)::numeric not between 0.01 and 99 then
      raise exception 'invalid_lines';
    end if;
  end loop;
  -- Enkel kalkoenen en rollades (true of false als derde deel) mogen meer dan één keer voorkomen.
  if (select count(*) <> count(distinct value ->> 0) from jsonb_array_elements(p_lines) where jsonb_typeof(value -> 2) is distinct from 'boolean') then
    raise exception 'invalid_lines';
  end if;
end;
$$;
