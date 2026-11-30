create table if not exists public.diet_accounts (
  id uuid primary key default gen_random_uuid(),
  code_hash text not null unique,
  records jsonb not null default '[]'::jsonb,
  profile jsonb,
  insight jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists diet_accounts_updated_at_idx on public.diet_accounts (updated_at desc);

alter table public.diet_accounts enable row level security;

-- The browser never talks to this table directly. The Vercel API uses the
-- Supabase service-role key, so no public policy is required here.
