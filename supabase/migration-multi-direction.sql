-- Несколько направлений у одного исполнителя (хранятся через запятую). Выполнить один раз.
alter table public.people drop constraint if exists people_direction_check;
