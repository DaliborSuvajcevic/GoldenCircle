-- The Golden Circle: šema baze (Supabase projekat golden-circle)
-- Svaki korisnik vidi i menja samo svoje redove (Row Level Security).

-- 1) Profil: ime (za pozdrav u vokativu) i tema
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null default '' check (char_length(name) <= 40),
  theme text not null default 'dark' check (theme in ('dark', 'light')),
  updated_at timestamptz not null default now()
);

-- 2) Process: jedan red po danu (zadaci, večernji pregled)
create table if not exists public.process_days (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, day),
  check (pg_column_size(data) < 200000)
);

-- 3) Ostali dokumenti: podešavanja Process-a, dnevnik trejdova, kalkulator
create table if not exists public.user_docs (
  user_id uuid not null references auth.users(id) on delete cascade,
  key text not null check (key in ('process:settings', 'gtj:v2', 'gc:calc')),
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, key),
  check (pg_column_size(data) < 5000000)
);

alter table public.profiles enable row level security;
alter table public.process_days enable row level security;
alter table public.user_docs enable row level security;

-- Pristup samo prijavljenom korisniku, samo njegovim redovima
create policy "profil: svoj" on public.profiles
  for all to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create policy "process: svoj" on public.process_days
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "dokumenti: svoji" on public.user_docs
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Neprijavljeni posetioci nemaju nikakav pristup tabelama
revoke all on public.profiles, public.process_days, public.user_docs from anon;

-- Pri registraciji se automatski pravi profil sa imenom iz forme
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, name)
  values (new.id, left(coalesce(new.raw_user_meta_data ->> 'name', ''), 40))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
