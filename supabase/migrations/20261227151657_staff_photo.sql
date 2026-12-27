-- Een kleine profielfoto (de browser verkleint ze) bij het eigen profiel. Naam en rol wijzigen kan enkel via de functie `accounts`.
alter table public.staff add column photo text not null default ''
  check (char_length(photo) <= 60000 and (photo = '' or photo ~ '^data:image/jpeg;base64,[A-Za-z0-9+/=]+$'));

grant update (photo) on public.staff to authenticated;
create policy "eigen foto aanpassen" on public.staff
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
