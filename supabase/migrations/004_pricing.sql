-- Pricing fields and Wonder Wash service catalog

alter table public.services
  add column if not exists minimum_price_cents integer not null default 25000,
  add column if not exists price_per_sqft_cents integer not null default 0;

alter table public.quotes
  add column if not exists square_feet integer,
  add column if not exists estimated_price_cents integer;

-- Replace catalog with Wonder Wash services
delete from public.services;

insert into public.services (name, description, minimum_price_cents, price_per_sqft_cents) values
  (
    'Pressure Washing',
    'Concrete, brick, driveway, sidewalk, and patio revitalization',
    25000,
    20
  ),
  (
    'Soft Wash',
    'Gentle roof, siding, deck, fence, and wood cleaning',
    25000,
    0
  ),
  (
    'Window & Screen Cleaning',
    'Screens, frames, sills, and spot-free window cleaning',
    25000,
    0
  ),
  (
    'Gutters',
    'Debris removal, gutter flushing, and downspout clearing',
    25000,
    0
  ),
  (
    'Sealing, Staining & Painting',
    'Seal, stain, and protect exterior wood surfaces',
    25000,
    0
  ),
  (
    'Hood Cleaning',
    'Commercial kitchen hood, duct, and exhaust fan degreasing',
    25000,
    0
  ),
  (
    'Commercial Building Cleaning',
    'Storefronts, parking lots, and commercial exterior cleaning',
    25000,
    0
  );
