-- Enkel lokaal: laat testbestellingen toe, ook buiten het seizoen.
update public.pickup_days set deadline = '2099-01-01';
