-- Ook een kalkoenrollade (k3) kan afgebakken worden: ze staat nu, zoals een kalkoen, met true of false in de bestelling.
update public.orders o set lines = (
  select jsonb_agg(case when l ->> 0 = 'k3' and jsonb_array_length(l) = 2 then l || 'false'::jsonb else l end)
  from jsonb_array_elements(o.lines) l
) where exists (select 1 from jsonb_array_elements(o.lines) l where l ->> 0 = 'k3' and jsonb_array_length(l) = 2);
