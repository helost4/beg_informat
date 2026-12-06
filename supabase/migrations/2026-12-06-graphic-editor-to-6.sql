-- Перенос контрольной «Графический редактор» из 5 класса в 6 класс.
-- Если для 5а–5г уже было настроено окно доступа, переносим его на 6а–6г,
-- затем удаляем старые ключи, чтобы в кабинетах не осталось лишнего расписания.

insert into public.control_settings (key, start_at, end_at, duration_minutes, updated_by)
select
  replace(key, 'control_graphic_editor:5', 'control_graphic_editor:6'),
  start_at,
  end_at,
  duration_minutes,
  updated_by
from public.control_settings
where key in (
  'control_graphic_editor:5а',
  'control_graphic_editor:5б',
  'control_graphic_editor:5в',
  'control_graphic_editor:5г'
)
on conflict (key) do nothing;

insert into public.control_settings (key, duration_minutes)
  values ('control_graphic_editor:6а', 40),
         ('control_graphic_editor:6б', 40),
         ('control_graphic_editor:6в', 40),
         ('control_graphic_editor:6г', 40)
  on conflict (key) do nothing;

delete from public.control_settings
where key in (
  'control_graphic_editor:5а',
  'control_graphic_editor:5б',
  'control_graphic_editor:5в',
  'control_graphic_editor:5г'
);
