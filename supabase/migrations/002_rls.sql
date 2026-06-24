-- Row Level Security policies

alter table public.services enable row level security;
alter table public.quotes enable row level security;
alter table public.clients enable row level security;
alter table public.jobs enable row level security;
alter table public.job_photos enable row level security;

-- Services: public read (for quote form), owner write
create policy "services_public_read"
  on public.services for select
  to anon, authenticated
  using (true);

create policy "services_owner_write"
  on public.services for all
  to authenticated
  using (true)
  with check (true);

-- Quotes: public insert (web form), owner full access
create policy "quotes_public_insert"
  on public.quotes for insert
  to anon, authenticated
  with check (true);

create policy "quotes_owner_select"
  on public.quotes for select
  to authenticated
  using (true);

create policy "quotes_owner_update"
  on public.quotes for update
  to authenticated
  using (true)
  with check (true);

create policy "quotes_owner_delete"
  on public.quotes for delete
  to authenticated
  using (true);

-- Clients: owner only
create policy "clients_owner_all"
  on public.clients for all
  to authenticated
  using (true)
  with check (true);

-- Jobs: owner only
create policy "jobs_owner_all"
  on public.jobs for all
  to authenticated
  using (true)
  with check (true);

-- Job photos: owner only
create policy "job_photos_owner_all"
  on public.job_photos for all
  to authenticated
  using (true)
  with check (true);
