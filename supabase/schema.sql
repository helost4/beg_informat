-- ============================================================
-- СХЕМА SUPABASE ДЛЯ ИНТЕРАКТИВНЫХ УРОКОВ ИНФОРМАТИКИ
-- Эквивалент листов Apps Script: «Аккаунты», «Лист1» и «Настройки».
-- Выполнить в SQL Editor Supabase перед деплоем Edge Function.
-- ============================================================

-- Уникальность ключа входа (имя|класс) гарантируется на уровне БД.
create table if not exists public.users (
  id             text primary key,
  name           text not null,
  class_name     text not null,
  track          text not null default 'standard',
  login_key      text not null unique,
  password_salt  text not null,
  password_hash  text not null,
  role           text not null default 'student'
                 check (role in ('student', 'teacher', 'parent', 'admin')),
  scope          text not null default '',
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

comment on table public.users is
  'Аккаунты. Идентификаторы и хеши паролей переносятся из Apps Script без изменений.';

-- Append-only журнал попыток. Заменяет лист «Лист1».
create table if not exists public.attempts (
  id           bigint generated always as identity primary key,
  client_id    text unique,
  user_id      text references public.users(id) on delete set null,
  student_name text not null default '',
  class_name   text not null default '',
  lesson       text not null default '',
  variant      text not null default '',
  score        numeric not null default 0,
  max_score    numeric not null default 0,
  grade        integer not null default 2,
  work_type    text not null default 'test',
  details      text not null default '',
  created_at   timestamptz not null default now(),
  legacy_row   integer
);

-- Для уже существующих баз: колонка с разбалловкой по заданиям.
alter table public.attempts add column if not exists details text not null default '';

comment on column public.attempts.client_id is
  'Ключ идемпотентности: _id/clientId из клиентской очереди. Повторная отправка не создаёт дубль.';
comment on column public.attempts.legacy_row is
  'Номер строки в старом листе Google Sheets — для сверки при миграции.';
comment on column public.attempts.details is
  'JSON с разбалловкой по заданиям: [{n, weight, earned, correct}]. Пусто для старых попыток.';

create index if not exists attempts_user_created_idx
  on public.attempts (user_id, created_at desc);
create index if not exists attempts_lesson_type_idx
  on public.attempts (work_type, lesson);
create index if not exists attempts_legacy_name_idx
  on public.attempts (student_name, class_name)
  where user_id is null;

-- Текущее состояние урока. Раньше жило только в localStorage браузера.
create table if not exists public.progress (
  user_id     text not null references public.users(id) on delete cascade,
  lesson      text not null,
  scope       text not null,
  started_at  timestamptz,
  finished_at timestamptz,
  score       numeric,
  max_score   numeric,
  grade       integer,
  result_sent boolean not null default false,
  payload     jsonb not null default '{}'::jsonb,
  updated_at  timestamptz not null default now(),
  primary key (user_id, lesson, scope)
);

comment on column public.progress.scope is
  'Например: variant:A, homework, exam:ege:13:block1.';

-- Файлы практических работ. Сам файл лежит в приватном бакете Storage,
-- здесь — метаданные, подпись и оценка учителя.
create table if not exists public.practice_submissions (
  id           bigint generated always as identity primary key,
  client_id    text unique,
  user_id      text references public.users(id) on delete set null,
  student_name text not null default '',
  class_name   text not null default '',
  lesson       text not null default '',
  work_type    text not null default 'practice',
  label        text not null default '',
  file_name    text not null default '',
  mime_type    text not null default '',
  file_size    integer not null default 0,
  storage_key  text not null default '',
  score        numeric not null default 0,
  max_score    numeric not null default 0,
  grade        integer not null default 0,
  comment      text not null default '',
  reviewer_id  text,
  reviewed_at  timestamptz,
  created_at   timestamptz not null default now()
);

comment on column public.practice_submissions.client_id is
  'Ключ идемпотентности сдачи: submissionId из клиента.';
comment on column public.practice_submissions.storage_key is
  'Путь к файлу в приватном бакете practice-files.';

create index if not exists practice_submissions_user_idx
  on public.practice_submissions (user_id, created_at desc);
create index if not exists practice_submissions_lesson_idx
  on public.practice_submissions (work_type, lesson);

-- Приватный бакет: читать файлы можно только через /api после проверки прав.
insert into storage.buckets (id, name, public)
  values ('practice-files', 'practice-files', false)
  on conflict (id) do nothing;

-- Настройки контрольной работы (окно доступности и длительность).
-- Одна строка на ключ; менять их может только teacher/admin через /api.
create table if not exists public.control_settings (
  key              text primary key,
  start_at         timestamptz,
  end_at           timestamptz,
  duration_minutes integer not null default 40
                   check (duration_minutes between 1 and 240),
  updated_at       timestamptz not null default now(),
  updated_by       text
);

insert into public.control_settings (key, duration_minutes)
  values ('control_numeration', 40),
         ('control_numeration:10а', 40),
         ('control_numeration:10б', 40),
         ('control_numeration:10в', 40),
         ('control_numeration:10г', 40),
         ('control_graphic_editor:5а', 40),
         ('control_graphic_editor:5б', 40),
         ('control_graphic_editor:5в', 40),
         ('control_graphic_editor:5г', 40)
  on conflict (key) do nothing;

comment on table public.control_settings is
  'Настройки контрольных работ. Пустые start_at/end_at означают доступ без ограничения по времени.';

-- Edge Function работает от service_role и минует RLS. Прямой доступ
-- anon/authenticated намеренно запрещён: вся логика прав живёт в /api.
alter table public.users    enable row level security;
alter table public.attempts enable row level security;
alter table public.progress enable row level security;
alter table public.practice_submissions enable row level security;
alter table public.control_settings enable row level security;
