-- Направление исполнителя. Нужно выполнить один раз, если таблицы уже созданы.
alter table public.people
  add column if not exists direction text
  check (direction in ('Фото', 'Видео и рилс', 'SMM', 'Копирайт', 'Дизайн'));
