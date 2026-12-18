-- Storage buckets and policies. Every object path starts with the wedding id:
--   {wedding_id}/{random-uuid}-{safe-file-name}

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('documents', 'documents', false, 10485760,
    array['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/heic']),
  ('receipts', 'receipts', false, 10485760,
    array['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/heic']),
  ('inspirations', 'inspirations', false, 5242880,
    array['image/jpeg', 'image/png', 'image/webp']),
  -- Gift images are intentionally public: the couple uploads them to show guests.
  ('gift-images', 'gift-images', true, 5242880,
    array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create or replace function private.try_uuid(value text)
returns uuid
language plpgsql
immutable
set search_path = ''
as $$
begin
  return value::uuid;
exception when invalid_text_representation then
  return null;
end;
$$;

create or replace function private.can_access_wedding_object(object_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.is_wedding_member(private.try_uuid((storage.foldername(object_name))[1]));
$$;

revoke all on function private.can_access_wedding_object(text) from public;
grant execute on function private.can_access_wedding_object(text) to authenticated;

create policy "Members read private wedding files" on storage.objects
  for select to authenticated
  using (
    bucket_id in ('documents', 'receipts', 'inspirations', 'gift-images')
    and (select private.can_access_wedding_object(name))
  );

create policy "Members upload wedding files" on storage.objects
  for insert to authenticated
  with check (
    bucket_id in ('documents', 'receipts', 'inspirations', 'gift-images')
    and (select private.can_access_wedding_object(name))
  );

create policy "Members update wedding files" on storage.objects
  for update to authenticated
  using (
    bucket_id in ('documents', 'receipts', 'inspirations', 'gift-images')
    and (select private.can_access_wedding_object(name))
  )
  with check (
    bucket_id in ('documents', 'receipts', 'inspirations', 'gift-images')
    and (select private.can_access_wedding_object(name))
  );

create policy "Members delete wedding files" on storage.objects
  for delete to authenticated
  using (
    bucket_id in ('documents', 'receipts', 'inspirations', 'gift-images')
    and (select private.can_access_wedding_object(name))
  );
