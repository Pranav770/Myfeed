-- ============================================================
-- SavedFeed v1 — initial schema
-- Tables: profiles, saves | RLS | pgvector | search + review RPCs
-- ============================================================

create extension if not exists vector with schema extensions;

-- ------------------------------------------------------------
-- profiles: extends auth.users
-- ------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text unique,
  display_name text,
  avatar_url text,
  push_token text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = id);
create policy "profiles_insert_own" on public.profiles
  for insert with check (auth.uid() = id);
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id);

-- Auto-create a profile row whenever a user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ------------------------------------------------------------
-- saves: the core table
-- ------------------------------------------------------------
create table public.saves (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  url text not null,
  title text,
  description text,
  image_url text,
  domain text,
  source_platform text not null default 'web',
  category text not null default 'Technology'
    check (category in (
      'Technology', 'Design', 'Business', 'Health', 'Science', 'Other'
    )),
  tags text[] not null default '{}',
  embedding extensions.vector(768),
  next_resurface_at timestamptz not null default (now() + interval '1 day'),
  resurface_count integer not null default 0,
  times_viewed integer not null default 0,
  last_reviewed_at timestamptz,
  is_archived boolean not null default false,
  is_favourite boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, url)
);

create index saves_user_created_idx on public.saves (user_id, created_at desc);
create index saves_user_active_idx on public.saves (user_id) where not is_archived;
create index saves_next_resurface_idx on public.saves (user_id, next_resurface_at);
create index saves_embedding_idx on public.saves
  using hnsw (embedding extensions.vector_cosine_ops);

alter table public.saves enable row level security;

create policy "saves_select_own" on public.saves
  for select using (auth.uid() = user_id);
create policy "saves_insert_own" on public.saves
  for insert with check (auth.uid() = user_id);
create policy "saves_update_own" on public.saves
  for update using (auth.uid() = user_id);
create policy "saves_delete_own" on public.saves
  for delete using (auth.uid() = user_id);

-- keep updated_at fresh
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger saves_touch_updated_at
  before update on public.saves
  for each row execute procedure public.touch_updated_at();

-- ------------------------------------------------------------
-- Semantic search: cosine similarity on 768-dim embedding
-- ------------------------------------------------------------
drop function if exists search_saves;

create or replace function search_saves(
  query_embedding vector(768),
  similarity_threshold float default 0.3,
  match_count int default 20
)
returns setof saves
language sql stable
as $$
  select *
  from saves
  where user_id = auth.uid()
    and 1 - (saves.embedding <=> query_embedding) > similarity_threshold
  order by saves.embedding <=> query_embedding
  limit match_count;
$$;

grant execute on function public.search_saves to authenticated;

-- ------------------------------------------------------------
-- Spaced repetition: advance a save's next resurface date.
-- Intervals: 1, 3, 7, 14, 30, 60 days. After the last interval
-- the save keeps coming back every 60 days until archived.
-- ------------------------------------------------------------
create or replace function public.review_save(p_save_id uuid)
returns timestamptz
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_intervals integer[] := '{1,3,7,14,30,60}';
  v_count integer;
  v_idx integer;
begin
  select resurface_count + 1 into v_count
  from public.saves
  where id = p_save_id and user_id = auth.uid();

  if v_count is null then
    raise exception 'save not found';
  end if;

  v_idx := least(v_count, array_length(v_intervals, 1));

  update public.saves set
    resurface_count = v_count,
    next_resurface_at = now() + make_interval(days => v_intervals[v_idx]),
    last_reviewed_at = now(),
    times_viewed = times_viewed + 1
  where id = p_save_id and user_id = auth.uid();

  return now() + make_interval(days => v_intervals[v_idx]);
end;
$$;

grant execute on function public.review_save to authenticated;