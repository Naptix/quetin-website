-- Testbestellingen van de voorbeeldsite. Ze staan los van de echte seizoenen en verdwijnen uit beeld bij de lancering.
insert into public.pickup_days (season, day, deadline) values
  ('test', '24/12', 'infinity'),
  ('test', '31/12', 'infinity');
