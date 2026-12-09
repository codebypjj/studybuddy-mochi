-- Study Planner: initial schema
-- 8 tables, composite foreign keys for ownership integrity, constraints, indexes, RLS.
-- Run once in the Supabase SQL Editor. Wrapped in a transaction: all or nothing.

begin;

-- ============================================================
-- 1. user_settings (one row per user; user_id IS the primary key)
-- ============================================================
create table public.user_settings (
  user_id          uuid primary key default auth.uid()
                   references auth.users (id) on delete cascade,
  display_name     text,
  target_exam_date date,
  created_at       timestamptz not null default now()
);

-- ============================================================
-- 2. subjects
-- ============================================================
create table public.subjects (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid()
              references auth.users (id) on delete cascade,
  name        text not null,
  is_archived boolean not null default false,
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now(),
  constraint subjects_name_not_blank check (length(btrim(name)) > 0),
  -- Target for composite foreign keys (proves a subject belongs to a user).
  constraint subjects_id_user_unique unique (id, user_id)
);

-- Case-insensitive unique name per user (archived subjects still count).
create unique index subjects_user_name_unique
  on public.subjects (user_id, lower(btrim(name)));

-- ============================================================
-- 3. topics
-- ============================================================
create table public.topics (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid()
               references auth.users (id) on delete cascade,
  subject_id   uuid not null,
  name         text not null,
  is_completed boolean not null default false,
  is_archived  boolean not null default false,
  created_at   timestamptz not null default now(),
  constraint topics_name_not_blank check (length(btrim(name)) > 0),
  -- Target for composite foreign keys (proves a topic belongs to a subject AND a user).
  constraint topics_id_subject_user_unique unique (id, subject_id, user_id),
  constraint topics_subject_fk foreign key (subject_id, user_id)
    references public.subjects (id, user_id)
    on delete no action
);

-- Unique name within a subject (case-insensitive). Its first two columns also
-- serve as the covering index for topics_subject_fk and the user_id FK.
create unique index topics_user_subject_name_unique
  on public.topics (user_id, subject_id, lower(btrim(name)));

-- ============================================================
-- 4. tasks (also holds planner entries via planned_* columns)
-- ============================================================
create table public.tasks (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid()
                references auth.users (id) on delete cascade,
  subject_id    uuid,
  topic_id      uuid,
  title         text not null,
  status        text not null default 'todo',
  priority      text not null default 'medium',
  due_date      date,
  planned_date  date,
  planned_start time,
  planned_end   time,
  notes         text,
  completed_at  timestamptz,
  created_at    timestamptz not null default now(),
  constraint tasks_title_not_blank check (length(btrim(title)) > 0),
  constraint tasks_status_valid check (status in ('todo', 'in_progress', 'completed')),
  constraint tasks_priority_valid check (priority in ('low', 'medium', 'high')),
  -- A composite FK is skipped when any column is null, so this check closes the gap.
  constraint tasks_topic_requires_subject check (topic_id is null or subject_id is not null),
  constraint tasks_planned_times_paired check ((planned_start is null) = (planned_end is null)),
  constraint tasks_planned_end_after_start check (planned_start is null or planned_end > planned_start),
  constraint tasks_planned_times_need_date check (planned_start is null or planned_date is not null),
  constraint tasks_completed_at_matches_status check ((status = 'completed') = (completed_at is not null)),
  constraint tasks_subject_fk foreign key (subject_id, user_id)
    references public.subjects (id, user_id)
    on delete no action,
  constraint tasks_topic_fk foreign key (topic_id, subject_id, user_id)
    references public.topics (id, subject_id, user_id)
    on delete no action
);

create index tasks_user_status_due_idx   on public.tasks (user_id, status, due_date);
create index tasks_user_planned_date_idx on public.tasks (user_id, planned_date);
-- Covers both the subject FK (first two columns) and the topic FK (all three).
create index tasks_subject_user_topic_idx on public.tasks (subject_id, user_id, topic_id);

-- ============================================================
-- 5. review_center_sessions (official review center schedule)
-- ============================================================
create table public.review_center_sessions (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid()
               references auth.users (id) on delete cascade,
  subject_id   uuid,
  topic_id     uuid,
  title        text not null,
  session_date date not null,
  start_time   time not null,
  end_time     time not null,
  location     text,
  notes        text,
  created_at   timestamptz not null default now(),
  constraint review_sessions_title_not_blank check (length(btrim(title)) > 0),
  constraint review_sessions_end_after_start check (end_time > start_time),
  constraint review_sessions_topic_requires_subject check (topic_id is null or subject_id is not null),
  constraint review_sessions_subject_fk foreign key (subject_id, user_id)
    references public.subjects (id, user_id)
    on delete no action,
  constraint review_sessions_topic_fk foreign key (topic_id, subject_id, user_id)
    references public.topics (id, subject_id, user_id)
    on delete no action
);

create index review_sessions_user_date_idx
  on public.review_center_sessions (user_id, session_date);
create index review_sessions_subject_user_topic_idx
  on public.review_center_sessions (subject_id, user_id, topic_id);

-- ============================================================
-- 6. study_sessions (timer and manual entries)
--    Elapsed time = accumulated_seconds + (now - resumed_at) while running.
-- ============================================================
create table public.study_sessions (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid not null default auth.uid()
                      references auth.users (id) on delete cascade,
  subject_id          uuid not null,
  topic_id            uuid,
  source              text not null default 'timer',
  status              text not null,
  started_at          timestamptz not null,
  resumed_at          timestamptz,
  ended_at            timestamptz,
  accumulated_seconds integer not null default 0,
  notes               text,
  created_at          timestamptz not null default now(),
  constraint study_sessions_source_valid check (source in ('timer', 'manual')),
  constraint study_sessions_status_valid check (status in ('running', 'paused', 'completed')),
  constraint study_sessions_seconds_nonnegative check (accumulated_seconds >= 0),
  constraint study_sessions_running_state check
    (status <> 'running' or (resumed_at is not null and ended_at is null)),
  constraint study_sessions_paused_state check
    (status <> 'paused' or (resumed_at is null and ended_at is null)),
  constraint study_sessions_completed_state check
    (status <> 'completed' or (resumed_at is null and ended_at is not null)),
  constraint study_sessions_manual_state check
    (source <> 'manual' or (status = 'completed' and accumulated_seconds > 0)),
  constraint study_sessions_ended_after_start check (ended_at is null or ended_at >= started_at),
  constraint study_sessions_resumed_after_start check (resumed_at is null or resumed_at >= started_at),
  constraint study_sessions_subject_fk foreign key (subject_id, user_id)
    references public.subjects (id, user_id)
    on delete no action,
  constraint study_sessions_topic_fk foreign key (topic_id, subject_id, user_id)
    references public.topics (id, subject_id, user_id)
    on delete no action
);

create index study_sessions_user_started_idx
  on public.study_sessions (user_id, started_at);
create index study_sessions_subject_user_topic_idx
  on public.study_sessions (subject_id, user_id, topic_id);
-- At most one unfinished (running or paused) session per user.
create unique index study_sessions_one_unfinished_per_user
  on public.study_sessions (user_id)
  where status in ('running', 'paused');

-- ============================================================
-- 7. mock_exams
-- ============================================================
create table public.mock_exams (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null default auth.uid()
                 references auth.users (id) on delete cascade,
  subject_id     uuid not null,
  topic_id       uuid,
  exam_date      date not null,
  score          numeric(7,2) not null,
  total_possible numeric(7,2) not null,
  -- Exact, unrounded, numeric division (avoids integer division and premature rounding).
  percentage     numeric generated always as (score::numeric * 100 / total_possible) stored,
  notes          text,
  created_at     timestamptz not null default now(),
  constraint mock_exams_score_nonnegative check (score >= 0),
  constraint mock_exams_total_positive check (total_possible > 0),
  constraint mock_exams_score_within_total check (score <= total_possible),
  -- Target for the incorrect-topics foreign key.
  constraint mock_exams_id_subject_user_unique unique (id, subject_id, user_id),
  constraint mock_exams_subject_fk foreign key (subject_id, user_id)
    references public.subjects (id, user_id)
    on delete no action,
  constraint mock_exams_topic_fk foreign key (topic_id, subject_id, user_id)
    references public.topics (id, subject_id, user_id)
    on delete no action
);

create index mock_exams_user_subject_date_idx
  on public.mock_exams (user_id, subject_id, exam_date);
create index mock_exams_topic_subject_user_idx
  on public.mock_exams (topic_id, subject_id, user_id);

-- ============================================================
-- 8. mock_exam_incorrect_topics (junction; no id column)
--    subject_id is stored here on purpose: the composite FKs need it to prove
--    each incorrect topic belongs to the SAME subject as its exam.
-- ============================================================
create table public.mock_exam_incorrect_topics (
  mock_exam_id uuid not null,
  topic_id     uuid not null,
  subject_id   uuid not null,
  user_id      uuid not null default auth.uid()
               references auth.users (id) on delete cascade,
  created_at   timestamptz not null default now(),
  primary key (mock_exam_id, topic_id),
  constraint incorrect_topics_exam_fk foreign key (mock_exam_id, subject_id, user_id)
    references public.mock_exams (id, subject_id, user_id)
    on delete cascade,
  constraint incorrect_topics_topic_fk foreign key (topic_id, subject_id, user_id)
    references public.topics (id, subject_id, user_id)
    on delete no action
);

create index incorrect_topics_user_topic_idx
  on public.mock_exam_incorrect_topics (user_id, topic_id);
create index incorrect_topics_topic_subject_user_idx
  on public.mock_exam_incorrect_topics (topic_id, subject_id, user_id);

-- ============================================================
-- Row Level Security: every row is visible/changeable only by its owner.
-- ============================================================
alter table public.user_settings              enable row level security;
alter table public.subjects                   enable row level security;
alter table public.topics                     enable row level security;
alter table public.tasks                      enable row level security;
alter table public.review_center_sessions     enable row level security;
alter table public.study_sessions             enable row level security;
alter table public.mock_exams                 enable row level security;
alter table public.mock_exam_incorrect_topics enable row level security;

create policy "owner_all" on public.user_settings
  for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "owner_all" on public.subjects
  for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "owner_all" on public.topics
  for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "owner_all" on public.tasks
  for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "owner_all" on public.review_center_sessions
  for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "owner_all" on public.study_sessions
  for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "owner_all" on public.mock_exams
  for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "owner_all" on public.mock_exam_incorrect_topics
  for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- ============================================================
-- Privileges: signed-in users only. Anonymous visitors get nothing.
-- ============================================================
revoke all on public.user_settings, public.subjects, public.topics, public.tasks,
  public.review_center_sessions, public.study_sessions, public.mock_exams,
  public.mock_exam_incorrect_topics from anon;

grant select, insert, update, delete on public.user_settings, public.subjects,
  public.topics, public.tasks, public.review_center_sessions, public.study_sessions,
  public.mock_exams, public.mock_exam_incorrect_topics to authenticated;

commit;
