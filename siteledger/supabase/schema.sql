-- SiteLedger initial schema. Run in the Supabase SQL editor.
-- Each row is owned by its authenticated user; browser clients cannot bypass RLS.

create extension if not exists pgcrypto;

create table if not exists public.companies (
  id text primary key default gen_random_uuid()::text,
  user_id uuid not null unique references auth.users(id) on delete cascade,
  name text not null,
  business_type text,
  registration_number text,
  vat_number text,
  contact_name text,
  email text,
  phone text,
  website text,
  address text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.clients (
  id text primary key default gen_random_uuid()::text,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  company text not null,
  email text,
  phone text,
  type text not null default 'Other',
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Supports a composite foreign key so projects cannot reference another user's client.
create unique index if not exists clients_id_user_id_key on public.clients (id, user_id);

create table if not exists public.projects (
  id text primary key default gen_random_uuid()::text,
  user_id uuid not null references auth.users(id) on delete cascade,
  client_id text references public.clients(id) on delete set null,
  name text not null,
  code text,
  site text,
  status text not null default 'Planning' check (status in ('In progress', 'Planning', 'Completed')),
  start_date date,
  end_date date,
  value numeric(14, 2) not null default 0 check (value >= 0),
  lead text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint projects_client_owner_fk foreign key (client_id, user_id)
    references public.clients (id, user_id) on delete restrict
);

create table if not exists public.documents (
  id text primary key default gen_random_uuid()::text,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  category text not null default 'Other',
  reference_number text,
  expiry_date date,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists projects_user_id_idx on public.projects (user_id);
create index if not exists projects_client_id_idx on public.projects (client_id);
create index if not exists clients_user_id_idx on public.clients (user_id);
create index if not exists documents_user_id_idx on public.documents (user_id);

-- Automatically maintain update timestamps.
create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists companies_set_updated_at on public.companies;
create trigger companies_set_updated_at before update on public.companies
for each row execute function public.set_updated_at();
drop trigger if exists clients_set_updated_at on public.clients;
create trigger clients_set_updated_at before update on public.clients
for each row execute function public.set_updated_at();
drop trigger if exists projects_set_updated_at on public.projects;
create trigger projects_set_updated_at before update on public.projects
for each row execute function public.set_updated_at();
drop trigger if exists documents_set_updated_at on public.documents;
create trigger documents_set_updated_at before update on public.documents
for each row execute function public.set_updated_at();

-- RLS applies equally to selects, inserts, updates, and deletes.
alter table public.companies enable row level security;
alter table public.clients enable row level security;
alter table public.projects enable row level security;
alter table public.documents enable row level security;

drop policy if exists "Users manage their company" on public.companies;
create policy "Users manage their company" on public.companies
for all to authenticated using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));
drop policy if exists "Users manage their clients" on public.clients;
create policy "Users manage their clients" on public.clients
for all to authenticated using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));
drop policy if exists "Users manage their projects" on public.projects;
create policy "Users manage their projects" on public.projects
for all to authenticated using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));
drop policy if exists "Users manage their documents" on public.documents;
create policy "Users manage their documents" on public.documents
for all to authenticated using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));
