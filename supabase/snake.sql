-- Snake: nedeljna TOP 5 lista (prijavljeni korisnici Golden Circle aplikacije)
-- Samo dodaje novu tabelu i dve funkcije. Postojece tabele se ne menjaju.

create table if not exists public.snake_scores (
  user_id    uuid not null references auth.users(id) on delete cascade,
  speed      text not null check (speed in ('easy','normal','hard')),
  week       date not null,
  score      int  not null check (score > 0 and score <= 100000),
  updated_at timestamptz not null default now(),
  primary key (user_id, speed, week)
);
create index if not exists snake_scores_board on public.snake_scores (speed, week, score desc);

alter table public.snake_scores enable row level security;
revoke all on public.snake_scores from anon, authenticated;

-- ponedeljak tekuce nedelje po beogradskom vremenu
create or replace function public.snake_week() returns date
language sql stable as $$
  select date_trunc('week', now() at time zone 'Europe/Belgrade')::date
$$;

-- upis: samo za sebe, cuva se samo najbolji rezultat u nedelji po brzini
create or replace function public.snake_submit(p_speed text, p_score int) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if p_speed not in ('easy','normal','hard') or p_score is null or p_score <= 0 or p_score > 100000 then return; end if;
  insert into public.snake_scores (user_id, speed, week, score)
  values (auth.uid(), p_speed, public.snake_week(), p_score)
  on conflict (user_id, speed, week) do update
    set score = excluded.score, updated_at = now()
    where public.snake_scores.score < excluded.score;
end $$;

-- citanje: top 5 tekuce nedelje + moj red ako nisam u top 5; samo prvo ime
create or replace function public.snake_top(p_speed text)
returns table (pos int, name text, score int, me boolean)
language sql stable security definer set search_path = public as $$
  with r as (
    select s.user_id, s.score,
           row_number() over (order by s.score desc, s.updated_at asc)::int as pos
    from public.snake_scores s
    where s.speed = p_speed and s.week = public.snake_week()
  )
  select r.pos,
         left(coalesce(nullif(split_part(btrim(coalesce(nullif(btrim(p.name), ''), u.raw_user_meta_data->>'name', '')), ' ', 1), ''), 'Igrač'), 14),
         r.score,
         r.user_id = auth.uid()
  from r
  left join public.profiles p on p.id = r.user_id
  left join auth.users u on u.id = r.user_id
  where r.pos <= 5 or r.user_id = auth.uid()
  order by r.pos
$$;

revoke all on function public.snake_submit(text, int) from public, anon;
revoke all on function public.snake_top(text) from public, anon;
grant execute on function public.snake_submit(text, int) to authenticated;
grant execute on function public.snake_top(text) to authenticated;
