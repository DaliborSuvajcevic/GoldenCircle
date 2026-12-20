-- The Golden Circle: Edukacija (Golden Masterclass lekcije). Pokreće se jednom u Supabase SQL editoru.
-- Sadržaj lekcija 3 do 8 NIJE u ovom repou (repo je javan). Ubacuje se posebnim fajlom edukacija-lekcije.sql.

-- 1) Pristup: ko je kupio (upisuje ga samo funkcija "gumroad" preko service role ključa)
create table if not exists public.entitlements (
  email text not null check (email = lower(email) and char_length(email) < 320),
  product text not null check (product in ('masterclass')),
  sale_id text unique,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (email, product)
);
alter table public.entitlements enable row level security;
-- Prijavljeni korisnik vidi samo red za svoj (potvrđeni) mail, i ne može ništa da menja
create policy "pristup: svoj" on public.entitlements
  for select to authenticated
  using (email = lower((select auth.jwt() ->> 'email')));
revoke all on public.entitlements from anon;
revoke insert, update, delete on public.entitlements from authenticated;

-- 2) Sadržaj zaključanih lekcija: čita ga samo nalog sa aktivnim pristupom
create table if not exists public.edu_lessons (
  id int primary key check (id between 1 and 50),
  title text not null,
  html text not null check (char_length(html) < 500000),
  updated_at timestamptz not null default now()
);
alter table public.edu_lessons enable row level security;
create policy "lekcije: samo kupci" on public.edu_lessons
  for select to authenticated
  using (exists (
    select 1 from public.entitlements e
    where e.email = lower((select auth.jwt() ->> 'email'))
      and e.product = 'masterclass' and e.active));
revoke all on public.edu_lessons from anon;
revoke insert, update, delete on public.edu_lessons from authenticated;

-- Ručno davanje pristupa (npr. poklon ili test), primer:
-- insert into public.entitlements (email, product) values ('ime@mail.com', 'masterclass')
--   on conflict (email, product) do update set active = true, updated_at = now();
