-- JURISMIND platform expansion: execute after schema.sql.
-- Safe to rerun for tables, indexes and constraints. Review policies before adapting custom environments.
create table if not exists public.lessons (
 id uuid primary key default gen_random_uuid(),
 subject_id uuid not null references public.subjects(id) on delete cascade,
 topic_id uuid references public.topics(id) on delete set null,
 title text not null, summary text, content_md text not null,
 estimated_minutes integer not null default 15 check(estimated_minutes between 1 and 600),
 source_title text not null, source_url text not null, source_updated_at date,
 status public.content_status not null default 'draft',
 reviewed_at timestamptz, reviewed_by uuid references public.profiles(id),
 created_at timestamptz not null default now(),updated_at timestamptz not null default now(),
 constraint lessons_published_requires_review check(status<>'published' or (nullif(btrim(content_md),'') is not null and nullif(btrim(source_title),'') is not null and source_url is not null and source_url ~ '^https?://' and reviewed_at is not null and reviewed_by is not null))
);
create table if not exists public.mock_exams (
 id uuid primary key default gen_random_uuid(),subject_id uuid references public.subjects(id) on delete set null,
 title text not null,description text,duration_minutes integer not null default 120 check(duration_minutes between 1 and 600),
 status public.content_status not null default 'draft',reviewed_at timestamptz,reviewed_by uuid references public.profiles(id),
 created_at timestamptz not null default now(),updated_at timestamptz not null default now(),
 constraint mock_exams_published_requires_review check(status<>'published' or (reviewed_at is not null and reviewed_by is not null))
);
create table if not exists public.mock_exam_questions (
 exam_id uuid not null references public.mock_exams(id) on delete cascade,
 question_id uuid not null references public.questions(id) on delete cascade,
 position integer not null default 0,primary key(exam_id,question_id),unique(exam_id,position)
);
create table if not exists public.mock_exam_attempts (
 id uuid primary key default gen_random_uuid(),user_id uuid not null references public.profiles(id) on delete cascade,
 exam_id uuid not null references public.mock_exams(id) on delete cascade,
 answers jsonb not null default '{}'::jsonb,correct_count integer,total_questions integer,
 started_at timestamptz not null default now(),submitted_at timestamptz,
 duration_seconds integer check(duration_seconds is null or duration_seconds>=0)
);
create table if not exists public.flashcard_progress (
 user_id uuid not null references public.profiles(id) on delete cascade,
 flashcard_id uuid not null references public.flashcards(id) on delete cascade,
 repetitions integer not null default 0 check(repetitions>=0),interval_days integer not null default 0 check(interval_days>=0),
 due_at timestamptz not null default now(),last_reviewed_at timestamptz,primary key(user_id,flashcard_id)
);
create table if not exists public.plans (
 id uuid primary key default gen_random_uuid(),plan_key text not null unique,name text not null,description text,
 price_cents integer check(price_cents is null or price_cents>=0),
 billing_interval text check(billing_interval is null or billing_interval in ('month','year','one_time')),
 features jsonb not null default '[]'::jsonb,active boolean not null default true,created_at timestamptz not null default now()
);
create table if not exists public.subscriptions (
 id uuid primary key default gen_random_uuid(),user_id uuid not null references public.profiles(id) on delete cascade,
 plan_id uuid not null references public.plans(id),provider text,provider_customer_id text,
 provider_subscription_id text unique,status text not null default 'pending' check(status in ('pending','trialing','active','past_due','canceled','expired')),
 current_period_start timestamptz,current_period_end timestamptz,cancel_at_period_end boolean not null default false,
 created_at timestamptz not null default now(),updated_at timestamptz not null default now()
);
alter table public.flashcards add column if not exists reviewed_at timestamptz;
alter table public.flashcards add column if not exists reviewed_by uuid references public.profiles(id);
alter table public.flashcards drop constraint if exists flashcards_published_requires_review;
alter table public.flashcards add constraint flashcards_published_requires_review check(status<>'published' or (nullif(btrim(front),'') is not null and nullif(btrim(back),'') is not null and nullif(btrim(source_title),'') is not null and source_url is not null and source_url ~ '^https?://' and reviewed_at is not null and reviewed_by is not null));
alter table public.questions drop constraint if exists questions_published_requires_reviewed_source;
alter table public.questions add constraint questions_published_requires_reviewed_source check(status<>'published' or (correct_answer is not null and nullif(btrim(explanation),'') is not null and nullif(btrim(legal_basis),'') is not null and nullif(btrim(source_title),'') is not null and source_url is not null and source_url ~ '^https?://' and reviewed_at is not null and reviewed_by is not null));
alter table public.lessons drop constraint if exists lessons_published_requires_review;
alter table public.lessons add constraint lessons_published_requires_review check(status<>'published' or (nullif(btrim(content_md),'') is not null and nullif(btrim(source_title),'') is not null and source_url is not null and source_url ~ '^https?://' and reviewed_at is not null and reviewed_by is not null));
insert into public.plans(plan_key,name,description,price_cents,billing_interval,features) values
('free','Gratuito','Acesso inicial à plataforma jurídica.',0,'month','["Biblioteca pública de conteúdos publicados","Questões e acompanhamento básico"]'::jsonb),
('premium','Premium','Plano avançado — preço e meio de pagamento serão definidos antes da ativação.',null,'month','["Banco ampliado de questões","Simulados completos","Revisão espaçada","Ferramentas avançadas de estudo","JURISMIND AI conforme política de uso"]'::jsonb)
on conflict(plan_key) do nothing;
create or replace function public.is_admin_or_editor() returns boolean language sql stable set search_path=public as $$ select exists(select 1 from public.profiles where id=(select auth.uid()) and role in ('admin','editor')); $$;
revoke all on function public.is_admin_or_editor() from public,anon;
grant execute on function public.is_admin_or_editor() to authenticated;
revoke all on function public.handle_new_user() from public,anon,authenticated;
drop policy if exists "Editors manage questions" on public.questions;
drop policy if exists "Published questions are readable" on public.questions;
create policy "Read published questions or editorial workspace" on public.questions for select to authenticated using(status='published' or (select public.is_admin_or_editor()));
create policy "Editors insert questions" on public.questions for insert to authenticated with check((select public.is_admin_or_editor()));
create policy "Editors update questions" on public.questions for update to authenticated using((select public.is_admin_or_editor())) with check((select public.is_admin_or_editor()));
create policy "Editors delete questions" on public.questions for delete to authenticated using((select public.is_admin_or_editor()));
drop policy if exists "Editors manage subjects" on public.subjects;
drop policy if exists "Authenticated users can read subjects" on public.subjects;
create policy "Authenticated read subjects" on public.subjects for select to authenticated using(true);
create policy "Editors insert subjects" on public.subjects for insert to authenticated with check((select public.is_admin_or_editor()));
create policy "Editors update subjects" on public.subjects for update to authenticated using((select public.is_admin_or_editor())) with check((select public.is_admin_or_editor()));
create policy "Editors delete subjects" on public.subjects for delete to authenticated using((select public.is_admin_or_editor()));
drop policy if exists "Editors manage topics" on public.topics;
drop policy if exists "Authenticated users can read topics" on public.topics;
create policy "Authenticated read topics" on public.topics for select to authenticated using(true);
create policy "Editors insert topics" on public.topics for insert to authenticated with check((select public.is_admin_or_editor()));
create policy "Editors update topics" on public.topics for update to authenticated using((select public.is_admin_or_editor())) with check((select public.is_admin_or_editor()));
create policy "Editors delete topics" on public.topics for delete to authenticated using((select public.is_admin_or_editor()));
drop policy if exists "Editors manage flashcards" on public.flashcards;
drop policy if exists "Published flashcards are readable" on public.flashcards;
create policy "Read published flashcards or editorial workspace" on public.flashcards for select to authenticated using(status='published' or (select public.is_admin_or_editor()));
create policy "Editors insert flashcards" on public.flashcards for insert to authenticated with check((select public.is_admin_or_editor()));
create policy "Editors update flashcards" on public.flashcards for update to authenticated using((select public.is_admin_or_editor())) with check((select public.is_admin_or_editor()));
create policy "Editors delete flashcards" on public.flashcards for delete to authenticated using((select public.is_admin_or_editor()));
drop policy if exists "Users can read own profile" on public.profiles;
create policy "Users can read own profile" on public.profiles for select to authenticated using((select auth.uid())=id);
drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile" on public.profiles for update to authenticated using((select auth.uid())=id) with check((select auth.uid())=id);
drop policy if exists "Users manage own attempts" on public.question_attempts;
create policy "Users manage own attempts" on public.question_attempts for all to authenticated using((select auth.uid())=user_id) with check((select auth.uid())=user_id);
drop policy if exists "Users manage own favorites" on public.question_favorites;
create policy "Users manage own favorites" on public.question_favorites for all to authenticated using((select auth.uid())=user_id) with check((select auth.uid())=user_id);
drop policy if exists "Users manage own flashcard reviews" on public.flashcard_reviews;
create policy "Users manage own flashcard reviews" on public.flashcard_reviews for all to authenticated using((select auth.uid())=user_id) with check((select auth.uid())=user_id);
drop policy if exists "Users manage own study sessions" on public.study_sessions;
create policy "Users manage own study sessions" on public.study_sessions for all to authenticated using((select auth.uid())=user_id) with check((select auth.uid())=user_id);
alter table public.lessons enable row level security;alter table public.mock_exams enable row level security;alter table public.mock_exam_questions enable row level security;alter table public.mock_exam_attempts enable row level security;alter table public.flashcard_progress enable row level security;alter table public.plans enable row level security;alter table public.subscriptions enable row level security;
create policy "Read published lessons or editorial workspace" on public.lessons for select to authenticated using(status='published' or (select public.is_admin_or_editor()));
create policy "Editors insert lessons" on public.lessons for insert to authenticated with check((select public.is_admin_or_editor()));
create policy "Editors update lessons" on public.lessons for update to authenticated using((select public.is_admin_or_editor())) with check((select public.is_admin_or_editor()));
create policy "Editors delete lessons" on public.lessons for delete to authenticated using((select public.is_admin_or_editor()));
create policy "Read published exams or editorial workspace" on public.mock_exams for select to authenticated using(status='published' or (select public.is_admin_or_editor()));
create policy "Editors insert exams" on public.mock_exams for insert to authenticated with check((select public.is_admin_or_editor()));
create policy "Editors update exams" on public.mock_exams for update to authenticated using((select public.is_admin_or_editor())) with check((select public.is_admin_or_editor()));
create policy "Editors delete exams" on public.mock_exams for delete to authenticated using((select public.is_admin_or_editor()));
create policy "Read questions in published exams or editorial workspace" on public.mock_exam_questions for select to authenticated using(exists(select 1 from public.mock_exams e where e.id=exam_id and (e.status='published' or (select public.is_admin_or_editor()))));
create policy "Editors insert exam questions" on public.mock_exam_questions for insert to authenticated with check((select public.is_admin_or_editor()));
create policy "Editors update exam questions" on public.mock_exam_questions for update to authenticated using((select public.is_admin_or_editor())) with check((select public.is_admin_or_editor()));
create policy "Editors delete exam questions" on public.mock_exam_questions for delete to authenticated using((select public.is_admin_or_editor()));
create policy "Users manage own exam attempts" on public.mock_exam_attempts for all to authenticated using((select auth.uid())=user_id) with check((select auth.uid())=user_id);
create policy "Users manage own flashcard progress" on public.flashcard_progress for all to authenticated using((select auth.uid())=user_id) with check((select auth.uid())=user_id);
create policy "Authenticated users read plans" on public.plans for select to authenticated using(active=true);
create policy "Users read own subscriptions" on public.subscriptions for select to authenticated using((select auth.uid())=user_id);
grant select on public.lessons,public.mock_exams,public.mock_exam_questions,public.plans,public.subscriptions to authenticated;
grant insert,update,delete on public.lessons,public.mock_exams,public.mock_exam_questions to authenticated;
grant select,insert,update,delete on public.mock_exam_attempts,public.flashcard_progress to authenticated;
grant select on public.plans to anon;
create index if not exists topics_parent_id_idx on public.topics(parent_id);
create index if not exists topics_subject_id_idx on public.topics(subject_id);
create index if not exists questions_reviewed_by_idx on public.questions(reviewed_by);
create index if not exists question_attempts_question_id_idx on public.question_attempts(question_id);
create index if not exists question_favorites_question_id_idx on public.question_favorites(question_id);
create index if not exists flashcards_subject_id_idx on public.flashcards(subject_id);
create index if not exists flashcards_topic_id_idx on public.flashcards(topic_id);
create index if not exists flashcards_reviewed_by_idx on public.flashcards(reviewed_by);
create index if not exists flashcard_reviews_flashcard_id_idx on public.flashcard_reviews(flashcard_id);
create index if not exists study_sessions_subject_id_idx on public.study_sessions(subject_id);
create index if not exists lessons_subject_status_idx on public.lessons(subject_id,status);
create index if not exists lessons_topic_id_idx on public.lessons(topic_id);
create index if not exists lessons_reviewed_by_idx on public.lessons(reviewed_by);
create index if not exists mock_exams_subject_status_idx on public.mock_exams(subject_id,status);
create index if not exists mock_exams_reviewed_by_idx on public.mock_exams(reviewed_by);
create index if not exists mock_exam_questions_question_id_idx on public.mock_exam_questions(question_id);
create index if not exists mock_exam_attempts_user_date_idx on public.mock_exam_attempts(user_id,started_at desc);
create index if not exists mock_exam_attempts_exam_id_idx on public.mock_exam_attempts(exam_id);
create index if not exists flashcard_progress_due_idx on public.flashcard_progress(user_id,due_at);
create index if not exists flashcard_progress_flashcard_id_idx on public.flashcard_progress(flashcard_id);
create index if not exists subscriptions_user_status_idx on public.subscriptions(user_id,status);
create index if not exists subscriptions_plan_id_idx on public.subscriptions(plan_id);


-- AI request accounting and per-user rate limiting.
create table if not exists public.ai_usage(id uuid primary key default gen_random_uuid(),user_id uuid not null references public.profiles(id) on delete cascade,requested_at timestamptz not null default now());
alter table public.ai_usage enable row level security;
drop policy if exists "Users read own AI usage" on public.ai_usage;
create policy "Users read own AI usage" on public.ai_usage for select to authenticated using((select auth.uid())=user_id);
drop policy if exists "Users create own AI usage" on public.ai_usage;
create policy "Users create own AI usage" on public.ai_usage for insert to authenticated with check((select auth.uid())=user_id);
grant select,insert on public.ai_usage to authenticated;
create index if not exists ai_usage_user_date_idx on public.ai_usage(user_id,requested_at desc);
