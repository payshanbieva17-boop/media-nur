-- SMM и тексты -> SMM, копирайт отдельным направлением и видом заявки
alter table public.requests drop constraint if exists requests_kind_check;
update public.requests set kind = 'SMM' where kind = 'SMM и тексты';
update public.people set direction = replace(direction, 'SMM и тексты', 'SMM') where direction like '%SMM и тексты%';
alter table public.requests add constraint requests_kind_check
  check (kind in ('Фото', 'Рилс', 'Монтаж', 'Дизайн', 'SMM', 'Копирайт'));

-- Репортаж -> Монтаж
alter table public.requests drop constraint if exists requests_kind_check;
update public.requests set kind = 'Монтаж' where kind = 'Репортаж';
alter table public.requests add constraint requests_kind_check
  check (kind in ('Фото', 'Рилс', 'Монтаж', 'Дизайн', 'SMM', 'Копирайт'));

-- Комитет в календаре и контент-плане
alter table public.events add column if not exists committee text;
alter table public.content_posts add column if not exists committee text;
