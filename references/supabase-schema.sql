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

-- Supabase REST 使用 service_role 呼叫這張表。部分新版專案不會
-- 自動授予新資料表的 API 權限，因此明確補上 schema/table 權限。
grant usage on schema public to service_role;
grant select, insert, update on table public.diet_accounts to service_role;
grant usage, select on all sequences in schema public to service_role;

-- The browser never talks to this table directly. The Vercel API uses the
-- Supabase service-role key, so no public policy is required here.
