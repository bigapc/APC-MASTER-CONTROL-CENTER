-- APC authorization Stage 1: isolated authorization foundation schema.
-- Do not run against production until reviewed and verified in an isolated test database.

do $$
begin
  if not exists (
    select 1 from pg_catalog.pg_roles where rolname = current_user and (rolsuper or rolbypassrls)
  ) then
    raise exception 'This migration must be created by a role that bypasses row-level security.';
  end if;
end;
$$;

create table if not exists public.apc_principals (
  id uuid primary key default gen_random_uuid(),
  supabase_uid uuid not null unique references auth.users(id) on delete cascade,
  email text not null unique,
  account_status text not null default 'active' check (account_status in ('active', 'suspended', 'revoked')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.apc_entities (
  id uuid primary key default gen_random_uuid(),
  canonical_key text not null unique,
  display_name text not null,
  entity_type text not null,
  classification text not null,
  classification_status text not null default 'draft' check (classification_status in ('draft', 'approved', 'deprecated')),
  classification_approved_by uuid null references public.apc_principals(id),
  classification_approved_at timestamptz null,
  lifecycle text not null default 'draft' check (lifecycle in ('draft', 'active', 'retired')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.apc_grants (
  id uuid primary key default gen_random_uuid(),
  principal_id uuid not null references public.apc_principals(id) on delete cascade,
  entity_id uuid not null references public.apc_entities(id) on delete cascade,
  permission text not null,
  status text not null default 'active' check (status in ('active', 'revoked', 'expired')),
  effective_at timestamptz not null default now(),
  expires_at timestamptz null,
  issued_by uuid not null references public.apc_principals(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_apc_grants_principal_entity on public.apc_grants (principal_id, entity_id, permission);

alter table public.apc_principals enable row level security;
alter table public.apc_principals force row level security;

alter table public.apc_entities enable row level security;
alter table public.apc_entities force row level security;

alter table public.apc_grants enable row level security;
alter table public.apc_grants force row level security;

revoke all privileges on table public.apc_principals, public.apc_entities, public.apc_grants from public, anon, authenticated, service_role;
