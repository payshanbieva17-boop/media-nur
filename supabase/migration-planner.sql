-- Медиа НУР: календарь мероприятий и контент-план.
-- Вставьте целиком в Supabase → SQL Editor → Run.

create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  event_date date not null,
  title text not null,
  shoot boolean not null default false,
  note text,
  created_at timestamptz not null default now()
);

create table if not exists public.content_posts (
  id uuid primary key default gen_random_uuid(),
  post_date date not null,
  title text not null,
  platform text not null default 'Instagram',
  format text not null default 'Пост',
  assignee_id uuid references public.people(id) on delete set null,
  status text not null default 'Идея' check (status in ('Идея', 'В работе', 'Готово', 'Вышло')),
  link text,
  note text,
  created_at timestamptz not null default now()
);

create index if not exists events_date_idx on public.events (event_date);
create index if not exists content_posts_date_idx on public.content_posts (post_date);

grant select on public.events, public.content_posts to anon;
grant select, insert, update, delete on public.events, public.content_posts to authenticated;

alter table public.events enable row level security;
alter table public.content_posts enable row level security;

create policy "events: read all" on public.events
  for select to anon, authenticated using (true);
create policy "content_posts: read all" on public.content_posts
  for select to anon, authenticated using (true);

create policy "events: edit by editors" on public.events
  for all to authenticated using (true) with check (true);
create policy "content_posts: edit by editors" on public.content_posts
  for all to authenticated using (true) with check (true);
