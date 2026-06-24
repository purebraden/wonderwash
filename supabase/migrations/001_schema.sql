-- PowerWash Pro schema

create extension if not exists "pgcrypto";

-- Services catalog
create table public.services (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  base_price_cents integer,
  created_at timestamptz not null default now()
);

-- Clients (leads and customers)
create table public.clients (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null,
  email text not null default '',
  address text not null,
  notes text,
  status text not null default 'lead' check (status in ('lead', 'active', 'completed')),
  quote_id uuid,
  created_at timestamptz not null default now()
);

-- Inbound quote requests from web form
create table public.quotes (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null,
  email text not null,
  address text not null,
  service_ids uuid[] not null default '{}',
  notes text,
  preferred_timeframe text,
  status text not null default 'pending' check (status in ('pending', 'contacted', 'converted', 'declined')),
  client_id uuid references public.clients(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.clients
  add constraint clients_quote_id_fkey
  foreign key (quote_id) references public.quotes(id) on delete set null;

-- Scheduled jobs
create table public.jobs (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  scheduled_at timestamptz not null,
  service_ids uuid[] not null default '{}',
  address text not null,
  status text not null default 'scheduled' check (status in ('scheduled', 'in_progress', 'completed', 'cancelled')),
  notes text,
  created_at timestamptz not null default now()
);

-- Before/after job photos
create table public.job_photos (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs(id) on delete cascade,
  storage_path text not null,
  type text not null check (type in ('before', 'after')),
  taken_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- Indexes
create index quotes_status_idx on public.quotes(status);
create index quotes_created_at_idx on public.quotes(created_at desc);
create index clients_status_idx on public.clients(status);
create index jobs_client_id_idx on public.jobs(client_id);
create index jobs_scheduled_at_idx on public.jobs(scheduled_at);
create index job_photos_job_id_idx on public.job_photos(job_id);

-- Seed common powerwashing services
insert into public.services (name, description) values
  ('Driveway', 'Concrete and asphalt driveway cleaning'),
  ('House Siding', 'Vinyl, wood, and fiber cement siding wash'),
  ('Deck / Patio', 'Wood and composite deck cleaning'),
  ('Fence', 'Wood and vinyl fence washing'),
  ('Roof', 'Soft wash roof cleaning'),
  ('Gutters', 'Gutter exterior cleaning and brightening'),
  ('Commercial', 'Storefronts, parking lots, and commercial buildings');
