-- Scale Question Bank to 1M+ rows: difficulty metadata, trigram & filter indexes, and random pick RPCs.

alter table public.questions
  add column difficulty text not null default 'medium'
  check (difficulty in ('easy', 'medium', 'hard'));

create extension if not exists pg_trgm with schema extensions;

create index questions_prompt_trgm_idx
  on public.questions using gin (prompt extensions.gin_trgm_ops)
  where archived_at is null;

create index questions_bank_filter_idx
  on public.questions (subject_id, grade_id, topic_id, type, difficulty, origin, created_at desc)
  where archived_at is null;

create index questions_creator_idx
  on public.questions (created_by, created_at desc)
  where archived_at is null;

create function public.count_matching_questions(
  p_subject_id uuid default null,
  p_grade_id uuid default null,
  p_topic_id uuid default null,
  p_type text default null,
  p_difficulty text default null,
  p_scope text default 'system',
  p_query text default null,
  p_exclude_ids uuid[] default '{}'
) returns bigint
language plpgsql
stable
security invoker
set search_path = public
as $$
declare
  v_can_manage boolean := public.has_permission('questions.manage');
  v_scope text := coalesce(nullif(p_scope, ''), 'system');
  v_query text := nullif(btrim(p_query), '');
  v_escaped_query text;
  v_exclude uuid[] := coalesce(array_remove(p_exclude_ids, null), '{}');
  v_count bigint;
begin
  if not v_can_manage and v_scope not in ('system', 'mine', 'systemOrMine') then
    v_scope := 'systemOrMine';
  end if;

  if v_query is not null then
    v_escaped_query := replace(replace(replace(v_query, '\', '\\'), '%', '\%'), '_', '\_');
  end if;

  select count(*)
  into v_count
  from public.questions q
  where q.archived_at is null
    and (p_subject_id is null or q.subject_id = p_subject_id)
    and (p_grade_id is null or q.grade_id = p_grade_id)
    and (p_topic_id is null or q.topic_id = p_topic_id)
    and (nullif(p_type, '') is null or q.type = p_type)
    and (nullif(p_difficulty, '') is null or q.difficulty = p_difficulty)
    and (
      case v_scope
        when 'system' then q.origin = 'system'
        when 'parent' then q.origin = 'parent'
        when 'all' then true
        when 'mine' then q.created_by = auth.uid()
        when 'systemOrMine' then (q.origin = 'system' or q.created_by = auth.uid())
        else false
      end
    )
    and (v_escaped_query is null or q.prompt ilike ('%' || v_escaped_query || '%') escape '\')
    and (cardinality(v_exclude) = 0 or not (q.id = any(v_exclude)));

  return v_count;
end;
$$;

create function public.pick_random_questions(
  p_subject_id uuid,
  p_grade_id uuid,
  p_topic_id uuid default null,
  p_type text default null,
  p_difficulty text default null,
  p_scope text default 'system',
  p_exclude_ids uuid[] default '{}',
  p_limit int default 1
) returns table (id uuid, prompt text, type text, difficulty text, topic_id uuid)
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_can_manage boolean := public.has_permission('questions.manage');
  v_scope text := coalesce(nullif(p_scope, ''), 'system');
  v_exclude uuid[] := coalesce(array_remove(p_exclude_ids, null), '{}');
  v_limit int := least(greatest(coalesce(p_limit, 1), 1), 50);
  v_total bigint;
  v_pivot uuid;
  v_found int;
begin
  if not v_can_manage and v_scope not in ('system', 'mine', 'systemOrMine') then
    v_scope := 'systemOrMine';
  end if;

  v_total := public.count_matching_questions(
    p_subject_id,
    p_grade_id,
    p_topic_id,
    p_type,
    p_difficulty,
    v_scope,
    null,
    v_exclude
  );

  if v_total = 0 then
    return;
  end if;

  if v_total <= 500 then
    return query
    select q.id, q.prompt, q.type, q.difficulty, q.topic_id
    from public.questions q
    where q.archived_at is null
      and (p_subject_id is null or q.subject_id = p_subject_id)
      and (p_grade_id is null or q.grade_id = p_grade_id)
      and (p_topic_id is null or q.topic_id = p_topic_id)
      and (nullif(p_type, '') is null or q.type = p_type)
      and (nullif(p_difficulty, '') is null or q.difficulty = p_difficulty)
      and (
        case v_scope
          when 'system' then q.origin = 'system'
          when 'parent' then q.origin = 'parent'
          when 'all' then true
          when 'mine' then q.created_by = auth.uid()
          when 'systemOrMine' then (q.origin = 'system' or q.created_by = auth.uid())
          else false
        end
      )
      and (cardinality(v_exclude) = 0 or not (q.id = any(v_exclude)))
    order by random()
    limit v_limit;
    return;
  end if;

  v_pivot := gen_random_uuid();

  return query
  select q.id, q.prompt, q.type, q.difficulty, q.topic_id
  from public.questions q
  where q.archived_at is null
    and (p_subject_id is null or q.subject_id = p_subject_id)
    and (p_grade_id is null or q.grade_id = p_grade_id)
    and (p_topic_id is null or q.topic_id = p_topic_id)
    and (nullif(p_type, '') is null or q.type = p_type)
    and (nullif(p_difficulty, '') is null or q.difficulty = p_difficulty)
    and (
      case v_scope
        when 'system' then q.origin = 'system'
        when 'parent' then q.origin = 'parent'
        when 'all' then true
        when 'mine' then q.created_by = auth.uid()
        when 'systemOrMine' then (q.origin = 'system' or q.created_by = auth.uid())
        else false
      end
    )
    and (cardinality(v_exclude) = 0 or not (q.id = any(v_exclude)))
    and q.id >= v_pivot
  order by q.id asc
  limit v_limit;

  get diagnostics v_found = row_count;

  if v_found < v_limit then
    return query
    select q.id, q.prompt, q.type, q.difficulty, q.topic_id
    from public.questions q
    where q.archived_at is null
      and (p_subject_id is null or q.subject_id = p_subject_id)
      and (p_grade_id is null or q.grade_id = p_grade_id)
      and (p_topic_id is null or q.topic_id = p_topic_id)
      and (nullif(p_type, '') is null or q.type = p_type)
      and (nullif(p_difficulty, '') is null or q.difficulty = p_difficulty)
      and (
        case v_scope
          when 'system' then q.origin = 'system'
          when 'parent' then q.origin = 'parent'
          when 'all' then true
          when 'mine' then q.created_by = auth.uid()
          when 'systemOrMine' then (q.origin = 'system' or q.created_by = auth.uid())
          else false
        end
      )
      and (cardinality(v_exclude) = 0 or not (q.id = any(v_exclude)))
      and q.id < v_pivot
    order by q.id asc
    limit (v_limit - v_found);
  end if;
end;
$$;

revoke all on function public.count_matching_questions(uuid, uuid, uuid, text, text, text, text, uuid[]) from public, anon;
grant execute on function public.count_matching_questions(uuid, uuid, uuid, text, text, text, text, uuid[]) to authenticated;

revoke all on function public.pick_random_questions(uuid, uuid, uuid, text, text, text, uuid[], int) from public, anon;
grant execute on function public.pick_random_questions(uuid, uuid, uuid, text, text, text, uuid[], int) to authenticated;
