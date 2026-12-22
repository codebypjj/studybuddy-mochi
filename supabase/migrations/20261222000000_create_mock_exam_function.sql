begin;

create function public.create_mock_exam(
  p_subject_id uuid,
  p_topic_id uuid,
  p_exam_date date,
  p_score numeric,
  p_total_possible numeric,
  p_notes text default null,
  p_incorrect_topic_ids uuid[] default '{}'
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_exam_id uuid;
begin
  -- Save the exam first.
  insert into public.mock_exams (
    subject_id,
    topic_id,
    exam_date,
    score,
    total_possible,
    notes
  )
  values (
    p_subject_id,
    p_topic_id,
    p_exam_date,
    p_score,
    p_total_possible,
    p_notes
  )
  returning id into v_exam_id;

  -- Save the incorrect topics, if provided.
  insert into public.mock_exam_incorrect_topics (
    mock_exam_id,
    topic_id,
    subject_id
  )
  select
    v_exam_id,
    t.topic_id,
    p_subject_id
  from pg_catalog.unnest(p_incorrect_topic_ids)
    as t(topic_id);

  return v_exam_id;
end;
$$;

-- Remove default execution privileges.
revoke all on function public.create_mock_exam(
  uuid, uuid, date, numeric, numeric, text, uuid[]
) from public, anon;

-- Allow signed-in users to execute the function.
grant execute on function public.create_mock_exam(
  uuid, uuid, date, numeric, numeric, text, uuid[]
) to authenticated;

commit;