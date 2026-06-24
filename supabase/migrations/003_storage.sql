-- Storage buckets for job and quote photos

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('job-photos', 'job-photos', false, 10485760, array['image/jpeg', 'image/png', 'image/webp']),
  ('quote-photos', 'quote-photos', false, 10485760, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

-- Job photos: owner can read/write
create policy "job_photos_storage_owner_select"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'job-photos');

create policy "job_photos_storage_owner_insert"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'job-photos');

create policy "job_photos_storage_owner_update"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'job-photos')
  with check (bucket_id = 'job-photos');

create policy "job_photos_storage_owner_delete"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'job-photos');

-- Quote photos: public upload (web form), owner read
create policy "quote_photos_storage_public_insert"
  on storage.objects for insert
  to anon, authenticated
  with check (bucket_id = 'quote-photos');

create policy "quote_photos_storage_owner_select"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'quote-photos');

create policy "quote_photos_storage_owner_delete"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'quote-photos');
