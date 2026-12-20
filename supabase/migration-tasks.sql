-- Медиа НУР: страница «Задачи» (с вложенными подзадачами).
-- Вставьте целиком в Supabase → SQL Editor → Run.

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid references public.tasks(id) on delete cascade,
  title text not null,
  assignee_id uuid references public.people(id) on delete set null,
  status text not null default 'Новая' check (status in ('Новая', 'В работе', 'На проверке', 'Готово')),
  priority text not null default 'Обычная' check (priority in ('Обычная', 'Важная', 'Срочная')),
  deadline date,
  note text,
  created_at timestamptz not null default now()
);

create index if not exists tasks_parent_idx on public.tasks (parent_id);

grant select on public.tasks to anon;
grant select, insert, update, delete on public.tasks to authenticated;

alter table public.tasks enable row level security;

create policy "tasks: read all" on public.tasks
  for select to anon, authenticated using (true);
create policy "tasks: edit by editors" on public.tasks
  for all to authenticated using (true) with check (true);
