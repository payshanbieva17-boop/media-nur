-- Медиа НУР: таблицы и права доступа.
-- Вставьте этот файл целиком в Supabase → SQL Editor → Run.

create table if not exists public.people (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  direction text check (direction in ('Фото', 'Видео и рилс', 'SMM', 'Копирайт', 'Дизайн')),
  created_at timestamptz not null default now()
);

create table if not exists public.requests (
  id uuid primary key default gen_random_uuid(),
  event_date date not null,
  title text not null,
  committee text not null,
  kind text not null check (kind in ('Фото', 'Рилс', 'Репортаж', 'Дизайн', 'SMM', 'Копирайт')),
  assignee_id uuid references public.people(id) on delete set null,
  status text not null default 'Новая'
    check (status in ('Новая', 'В работе', 'Выполнена', 'Не в срок', 'Отклонена')),
  note text,
  created_at timestamptz not null default now()
);

create index if not exists requests_event_date_idx on public.requests (event_date);

-- Доступ к таблицам через API (нужен, если в проекте выключена автовыдача прав).
grant usage on schema public to anon, authenticated;
grant select on public.people, public.requests to anon;
grant select, insert, update, delete on public.people, public.requests to authenticated;

alter table public.people enable row level security;
alter table public.requests enable row level security;

-- Смотреть может любой (открытый просмотр).
create policy "people: read all" on public.people
  for select to anon, authenticated using (true);
create policy "requests: read all" on public.requests
  for select to anon, authenticated using (true);

-- Менять могут только вошедшие пользователи (редакторы).
create policy "people: edit by editors" on public.people
  for all to authenticated using (true) with check (true);
create policy "requests: edit by editors" on public.requests
  for all to authenticated using (true) with check (true);
