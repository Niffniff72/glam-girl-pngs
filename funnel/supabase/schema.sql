-- Glam Girl PNGs funnel: run once in Supabase -> SQL Editor -> New query -> Run.
-- Safe to run again (everything is "if not exists").

create extension if not exists pgcrypto;

-- Freebie sign-ups (lead magnet)
create table if not exists leads (
  id          uuid primary key default gen_random_uuid(),
  email       text not null unique,
  first_name  text,
  source      text,
  token       text not null unique,          -- private link to the free 3-pack
  created_at  timestamptz not null default now()
);

-- One row per paid Stripe Checkout
create table if not exists orders (
  id                        uuid primary key default gen_random_uuid(),
  token                     text not null unique,     -- private link to /download/<token>
  email                     text not null,
  stripe_session_id         text not null unique,     -- makes fulfillment idempotent
  stripe_customer_id        text,
  stripe_payment_intent_id  text unique,
  amount_total              integer not null,          -- cents, as charged by Stripe
  currency                  text not null default 'usd',
  status                    text not null default 'paid' check (status in ('paid', 'refunded')),
  created_at                timestamptz not null default now()
);
create index if not exists orders_email_idx on orders (lower(email));

-- What each order unlocks. The upsell adds a row here after a one-click charge.
create table if not exists entitlements (
  order_id                  uuid not null references orders(id) on delete cascade,
  product_id                text not null,
  source                    text not null check (source in ('checkout', 'upsell')),
  stripe_payment_intent_id  text,
  downloads                 integer not null default 0,
  created_at                timestamptz not null default now(),
  primary key (order_id, product_id)
);

-- The zip files for each product, written by `npm run package`.
-- A big bundle is split into several parts to stay under Supabase's upload limit.
create table if not exists product_files (
  id          uuid primary key default gen_random_uuid(),
  product_id  text not null,
  path        text not null unique,   -- object path inside the private storage bucket
  label       text not null,          -- e.g. "Retro Glam Mega Bundle (part 1 of 3)"
  bytes       bigint not null,
  sort        integer not null default 0,
  created_at  timestamptz not null default now()
);
create index if not exists product_files_product_idx on product_files (product_id, sort);

-- Lock the tables: only the server (service role key) can read or write them.
alter table leads          enable row level security;
alter table orders         enable row level security;
alter table entitlements   enable row level security;
alter table product_files  enable row level security;

-- Counts a download without a read-modify-write race.
create or replace function increment_download(p_order uuid, p_product text)
returns integer language sql security definer set search_path = public as $$
  update entitlements set downloads = downloads + 1
   where order_id = p_order and product_id = p_product
  returning downloads;
$$;
revoke all on function increment_download(uuid, text) from public, anon, authenticated;

-- Private storage bucket for the zips (files are only reachable through
-- short-lived signed links that the server creates after checking the order).
insert into storage.buckets (id, name, public)
values ('products', 'products', false)
on conflict (id) do nothing;
