-- Ta bort mitt konto. Körs av den inloggade och gäller bara det egna kontot.
-- Appen tar bort skärmbilderna först. Finns någon kvar avbryts allt, så att inget blir hängande.
create policy "se egna skärmbilder" on storage.objects for select to authenticated
  using (bucket_id = 'feedback' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "ta bort egna skärmbilder" on storage.objects for delete to authenticated
  using (bucket_id = 'feedback' and (storage.foldername(name))[1] = (select auth.uid())::text);

create function public.delete_account() returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'Logga in först'; end if;
  if exists (select 1 from storage.objects o where o.bucket_id = 'feedback' and split_part(o.name, '/', 1) = me::text) then
    raise exception 'Skärmbilder kvar';
  end if;
  -- Ansvarig för något i någon annans resa? Då blir raden utan ansvarig.
  update public.trip_rows r set data = r.data - 'who'
    where r.data->>'who' = me::text and r.trip_id in (select m.trip_id from public.trip_members m where m.user_id = me);
  delete from public.feedback f where f.user_id = me;
  -- Resten följer med: profil, egna resor, medlemskap, hjärtan och inbjudningar
  delete from auth.users u where u.id = me;
end $$;
revoke execute on function public.delete_account() from public, anon, authenticated;
grant execute on function public.delete_account() to authenticated;
