-- JURISMIND | Initial database schema
-- Execute this file in Supabase SQL Editor after creating a project.
-- Designed for PostgreSQL + Supabase Auth. No service-role keys belong in client code.

create extension if not exists pgcrypto;

create type public.app_role as enum ('student', 'editor', 'admin');
create type public.content_status as enum ('draft', 'review', 'published', 'archived');
create type public.question_kind as enum ('multiple_choice', 'true_false', 'discursive', 'case');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  learning_goal text not null default 'general',
  role public.app_role not null default 'student',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.subjects (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.topics (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects(id) on delete cascade,
  parent_id uuid references public.topics(id) on delete set null,
  title text not null,
  description text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.questions (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects(id),
  topic_id uuid references public.topics(id) on delete set null,
  kind public.question_kind not null default 'multiple_choice',
  origin text not null check (origin in ('official', 'authorial', 'ai_generated')),
  statement text not null,
  options jsonb not null default '[]'::jsonb,
  correct_answer jsonb,
  explanation text,
  legal_basis text,
  source_title text,
  source_url text,
  exam_board text,
  exam_name text,
  exam_year integer,
  difficulty smallint check (difficulty between 1 and 5),
  status public.content_status not null default 'draft',
  reviewed_at timestamptz,
  reviewed_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint official_question_has_source check (
    origin <> 'official' or (source_title is not null and source_url is not null)
  ),
  constraint questions_published_requires_reviewed_source check (
    status <> 'published' or (
      correct_answer is not null
      and nullif(btrim(explanation), '') is not null
      and nullif(btrim(legal_basis), '') is not null
      and nullif(btrim(source_title), '') is not null
      and source_url ~ '^https?://'
      and reviewed_at is not null
      and reviewed_by is not null
    )
  )
);

create table public.question_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete cascade,
  answer jsonb not null,
  is_correct boolean,
  elapsed_seconds integer check (elapsed_seconds is null or elapsed_seconds >= 0),
  answered_at timestamptz not null default now()
);

create table public.question_favorites (
  user_id uuid not null references public.profiles(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, question_id)
);

create table public.flashcards (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid references public.subjects(id) on delete set null,
  topic_id uuid references public.topics(id) on delete set null,
  front text not null,
  back text not null,
  source_title text,
  source_url text,
  status public.content_status not null default 'draft',
  created_at timestamptz not null default now()
);

create table public.flashcard_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  flashcard_id uuid not null references public.flashcards(id) on delete cascade,
  rating smallint not null check (rating between 1 and 4),
  due_at timestamptz,
  reviewed_at timestamptz not null default now()
);

create table public.study_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  subject_id uuid references public.subjects(id) on delete set null,
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  duration_seconds integer check (duration_seconds is null or duration_seconds >= 0),
  notes text
);

create index questions_subject_status_idx on public.questions(subject_id, status);
create index questions_topic_idx on public.questions(topic_id);
create index attempts_user_date_idx on public.question_attempts(user_id, answered_at desc);
create index sessions_user_date_idx on public.study_sessions(user_id, started_at desc);
create index flashcard_reviews_user_date_idx on public.flashcard_reviews(user_id, reviewed_at desc);

create or replace function public.is_admin_or_editor()
returns boolean language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('admin', 'editor')
  );
$$;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.subjects enable row level security;
alter table public.topics enable row level security;
alter table public.questions enable row level security;
alter table public.question_attempts enable row level security;
alter table public.question_favorites enable row level security;
alter table public.flashcards enable row level security;
alter table public.flashcard_reviews enable row level security;
alter table public.study_sessions enable row level security;

create policy "Users can read own profile" on public.profiles
  for select using (auth.uid() = id);
create policy "Users can update own profile" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);
create policy "Authenticated users can read subjects" on public.subjects
  for select to authenticated using (true);
create policy "Authenticated users can read topics" on public.topics
  for select to authenticated using (true);
create policy "Published questions are readable" on public.questions
  for select to authenticated using (status = 'published' or public.is_admin_or_editor());
create policy "Editors manage questions" on public.questions
  for all to authenticated using (public.is_admin_or_editor()) with check (public.is_admin_or_editor());
create policy "Editors manage subjects" on public.subjects
  for all to authenticated using (public.is_admin_or_editor()) with check (public.is_admin_or_editor());
create policy "Editors manage topics" on public.topics
  for all to authenticated using (public.is_admin_or_editor()) with check (public.is_admin_or_editor());
create policy "Users manage own attempts" on public.question_attempts
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users manage own favorites" on public.question_favorites
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Published flashcards are readable" on public.flashcards
  for select to authenticated using (status = 'published' or public.is_admin_or_editor());
create policy "Editors manage flashcards" on public.flashcards
  for all to authenticated using (public.is_admin_or_editor()) with check (public.is_admin_or_editor());
create policy "Users manage own flashcard reviews" on public.flashcard_reviews
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users manage own study sessions" on public.study_sessions
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

insert into public.subjects (slug, name, sort_order) values
('constitucional','Direito Constitucional',1),
('administrativo','Direito Administrativo',2),
('civil','Direito Civil',3),
('processo-civil','Direito Processual Civil',4),
('penal','Direito Penal',5),
('processo-penal','Direito Processual Penal',6),
('trabalho','Direito do Trabalho',7),
('processo-trabalho','Direito Processual do Trabalho',8),
('tributario','Direito Tributário',9),
('empresarial','Direito Empresarial',10),
('previdenciario','Direito Previdenciário',11),
('ambiental','Direito Ambiental',12),
('internacional','Direito Internacional',13),
('direitos-humanos','Direitos Humanos',14),
('consumidor','Direito do Consumidor',15),
('eleitoral','Direito Eleitoral',16),
('financeiro','Direito Financeiro',17),
('digital','Direito Digital',18),
('desportivo','Direito Desportivo',19),
('filosofia','Filosofia do Direito',20),
('teoria-geral','Teoria Geral do Direito',21)
on conflict (slug) do nothing;


-- Prevent students from granting themselves editorial privileges.
revoke update on public.profiles from authenticated;
grant update (full_name, learning_goal, updated_at) on public.profiles to authenticated;
