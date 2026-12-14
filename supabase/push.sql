-- The Golden Circle: obaveštenja (web push). Pokreće se jednom u Supabase SQL editoru.

-- 1) Pretplate: jedan red po uređaju, korisnik vidi i menja samo svoje
create table if not exists public.push_subs (
  endpoint text primary key check (char_length(endpoint) < 1000),
  user_id uuid not null references auth.users(id) on delete cascade,
  p256dh text not null check (char_length(p256dh) < 200),
  auth text not null check (char_length(auth) < 100),
  morning boolean not null default true,
  evening boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.push_subs enable row level security;
create policy "push: svoj" on public.push_subs
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
revoke all on public.push_subs from anon;

-- 2) Interno stanje funkcije (ključevi i šta je danas već poslato). Bez pristupa iz aplikacije.
create table if not exists public.push_state (
  id int primary key default 1 check (id = 1),
  vapid_public text,
  vapid_private text,
  sent jsonb not null default '{}'::jsonb
);
alter table public.push_state enable row level security;
revoke all on public.push_state from anon, authenticated;

-- 3) Raspored: funkcija se poziva, a sama proverava beogradsko vreme (radi i kad se menja letnje vreme)
create extension if not exists pg_cron;
create extension if not exists pg_net;
select cron.schedule('gc-push-jutro', '30 5,6,7 * * 1-5',
  $$select net.http_post(url := 'https://wikcdapfoqyswocfddog.supabase.co/functions/v1/push', body := '{"a":"run"}'::jsonb, headers := '{"Content-Type":"application/json"}'::jsonb)$$);
select cron.schedule('gc-push-vece', '30 17,18 * * *',
  $$select net.http_post(url := 'https://wikcdapfoqyswocfddog.supabase.co/functions/v1/push', body := '{"a":"run"}'::jsonb, headers := '{"Content-Type":"application/json"}'::jsonb)$$);
