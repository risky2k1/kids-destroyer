-- "Chuyện hai đứa": a private timeline over trips and outings, written by two people.
-- See docs/superpowers/specs/2026-12-25-story-design.md.
-- Which trips belong to the story is private, so it lives here and not on trp_trips (public for kind = 'trip').

create table public.trp_story (
  id boolean primary key default true check (id), -- single row
  started_on date not null
);

create table public.trp_story_people (
  user_id uuid primary key references public.profiles (id) on delete restrict,
  name text not null check (char_length(name) between 1 and 30),
  ink text not null unique check (ink in ('blue', 'pink')) -- two inks = two people
);

create table public.trp_story_entries (
  trip_id uuid primary key references public.trp_trips (id) on delete cascade,
  included boolean not null default true,
  doodle text check (doodle in ('cup', 'pot', 'bowl', 'loaf', 'tower', 'ticket', 'bike', 'heart')),
  lead text check (char_length(lead) between 1 and 120)
);

create table public.trp_story_notes (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trp_trips (id) on delete cascade,
  author_id uuid not null references public.trp_story_people (user_id) on delete restrict,
  body text not null check (char_length(body) between 1 and 200),
  created_at timestamptz not null default now()
);

create index trp_story_notes_trip_idx on public.trp_story_notes (trip_id, created_at);
create index trp_story_notes_author_idx on public.trp_story_notes (author_id);

alter table public.trp_story enable row level security;
alter table public.trp_story_people enable row level security;
alter table public.trp_story_entries enable row level security;
alter table public.trp_story_notes enable row level security;

-- A member holds trips.story and has taken an ink.
create function public.trp_is_story_member() returns boolean
language sql stable security definer set search_path = '' as $$
  select public.has_permission('trips.story')
    and exists (select 1 from public.trp_story_people where user_id = (select auth.uid()));
$$;
revoke execute on function public.trp_is_story_member() from public, anon;
grant execute on function public.trp_is_story_member() to authenticated;

create policy story_read on public.trp_story for select to authenticated
  using (public.has_permission('trips.story'));
create policy member_insert on public.trp_story for insert to authenticated
  with check (public.trp_is_story_member());
create policy member_update on public.trp_story for update to authenticated
  using (public.trp_is_story_member()) with check (public.trp_is_story_member());

create policy story_read on public.trp_story_people for select to authenticated
  using (public.has_permission('trips.story'));
create policy own_insert on public.trp_story_people for insert to authenticated
  with check (user_id = (select auth.uid()) and public.has_permission('trips.story'));
create policy own_update on public.trp_story_people for update to authenticated
  using (user_id = (select auth.uid()) and public.has_permission('trips.story'))
  with check (user_id = (select auth.uid()) and public.has_permission('trips.story'));
-- An ink is chosen once.
revoke update on public.trp_story_people from anon, authenticated;
grant update (name) on public.trp_story_people to authenticated;

create policy story_read on public.trp_story_entries for select to authenticated
  using (public.has_permission('trips.story'));
create policy owner_insert on public.trp_story_entries for insert to authenticated
  with check (public.has_permission('trips.manage') and public.has_permission('trips.story'));
create policy story_update on public.trp_story_entries for update to authenticated
  using (public.trp_is_story_member()
         or (public.has_permission('trips.manage') and public.has_permission('trips.story')))
  with check (public.trp_is_story_member()
         or (public.has_permission('trips.manage') and public.has_permission('trips.story')));

-- Members without trips.manage may only change the lead.
create function public.trp_guard_story_entry() returns trigger
language plpgsql set search_path = '' as $$
begin
  if (select auth.uid()) is not null
     and (new.trip_id, new.included, new.doodle) is distinct from (old.trip_id, old.included, old.doodle)
     and not public.has_permission('trips.manage') then
    raise exception 'Chỉ người quản lý chuyến đi mới đổi được' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger trp_guard_story_entry before update on public.trp_story_entries
  for each row execute function public.trp_guard_story_entry();

create policy story_read on public.trp_story_notes for select to authenticated
  using (public.has_permission('trips.story'));
create policy own_insert on public.trp_story_notes for insert to authenticated
  with check (
    author_id = (select auth.uid())
    and public.trp_is_story_member()
    and exists (select 1 from public.trp_story_entries e
                where e.trip_id = trp_story_notes.trip_id and e.included)
  );
create policy own_update on public.trp_story_notes for update to authenticated
  using (author_id = (select auth.uid()) and public.trp_is_story_member())
  with check (author_id = (select auth.uid()) and public.trp_is_story_member());
create policy own_delete on public.trp_story_notes for delete to authenticated
  using (author_id = (select auth.uid()) and public.trp_is_story_member());
revoke update on public.trp_story_notes from anon, authenticated;
grant update (body) on public.trp_story_notes to authenticated;

-- Story readers see the outings that are in the story, and nothing else that is private.
create policy story_read on public.trp_trips for select to authenticated
  using (public.has_permission('trips.story')
         and exists (select 1 from public.trp_story_entries e where e.trip_id = trp_trips.id and e.included));
create policy story_read on public.trp_moments for select to authenticated
  using (public.has_permission('trips.story')
         and exists (select 1 from public.trp_story_entries e where e.trip_id = trp_moments.trip_id and e.included));
