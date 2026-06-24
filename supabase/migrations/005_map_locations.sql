-- Map coordinates for clients, quotes, and jobs

alter table public.clients
  add column if not exists latitude double precision,
  add column if not exists longitude double precision;

alter table public.quotes
  add column if not exists latitude double precision,
  add column if not exists longitude double precision;

alter table public.jobs
  add column if not exists latitude double precision,
  add column if not exists longitude double precision;

create index if not exists clients_coords_idx
  on public.clients (latitude, longitude)
  where latitude is not null and longitude is not null;

create index if not exists quotes_coords_idx
  on public.quotes (latitude, longitude)
  where latitude is not null and longitude is not null;

create index if not exists jobs_coords_idx
  on public.jobs (latitude, longitude)
  where latitude is not null and longitude is not null;
