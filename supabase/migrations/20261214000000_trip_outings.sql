-- Outings stay on trp_trips (kind = 'outing') with a private moment list.
-- Anyone can still read kind = 'trip'. Only trips.manage can read or write an outing or trp_moments.

alter table public.trp_trips
  add column kind text not null default 'trip'
    check (kind in ('trip', 'outing'));

alter table public.trp_trips
  add constraint trp_trips_outing_day
    check (kind <> 'outing' or (days = 1 and start_date is not null and companions is null));

create table public.trp_moments (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trp_trips (id) on delete cascade,
  position smallint not null,
  at time not null,
  label text not null check (char_length(label) between 1 and 200),
  place_id uuid references public.plc_places (id) on delete set null,
  unique (trip_id, position)
);

create index trp_moments_place_idx on public.trp_moments (place_id);

alter table public.trp_moments enable row level security;

drop policy read_all on public.trp_trips;
create policy read_all on public.trp_trips for select to anon, authenticated using (kind = 'trip');

create policy manage on public.trp_moments for all to authenticated
  using (public.has_permission('trips.manage'))
  with check (public.has_permission('trips.manage'));

-- p_moments defaults to [] so existing (p_trip, p_stops) and (p_trip, p_stops, p_id) calls keep working.
drop function public.trp_save_trip(jsonb, jsonb, uuid);

create function public.trp_save_trip(
  p_trip jsonb,
  p_stops jsonb,
  p_id uuid default null,
  p_moments jsonb default '[]'
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_id uuid := p_id;
  v_kind text := coalesce(p_trip ->> 'kind', 'trip');
  v_stored text;
  v_stops jsonb := coalesce(p_stops, '[]'::jsonb);
  v_moments jsonb := coalesce(p_moments, '[]'::jsonb);
  v_days smallint;
  v_companions text;
begin
  if v_kind = 'outing' and jsonb_array_length(v_stops) > 0 then
    raise exception 'outing has no stops' using errcode = 'P0001';
  end if;
  if v_kind = 'trip' and jsonb_array_length(v_moments) > 0 then
    raise exception 'trip has no moments' using errcode = 'P0001';
  end if;

  if v_kind = 'outing' then
    v_days := 1;
    v_companions := null;
  else
    v_days := (p_trip ->> 'days')::smallint;
    v_companions := p_trip ->> 'companions';
  end if;

  if v_id is null then
    insert into public.trp_trips (title, status, kind, days, companions, note, start_date)
    values (
      p_trip ->> 'title',
      p_trip ->> 'status',
      v_kind,
      v_days,
      v_companions,
      p_trip ->> 'note',
      (p_trip ->> 'start_date')::date
    )
    returning id into v_id;
  else
    select kind into v_stored from public.trp_trips where id = v_id;
    if not found then
      raise exception 'trip not found' using errcode = 'P0002';
    end if;
    if v_stored is distinct from v_kind then
      raise exception 'kind is fixed' using errcode = 'P0001';
    end if;
    update public.trp_trips set
      title = p_trip ->> 'title',
      status = p_trip ->> 'status',
      kind = v_kind,
      days = v_days,
      companions = v_companions,
      note = p_trip ->> 'note',
      start_date = (p_trip ->> 'start_date')::date,
      updated_at = now()
    where id = v_id;
    -- A public trip is visible to the kind select, but RLS still hides the update
    -- from anyone without trips.manage. Zero rows is the old "trip not found".
    if not found then
      raise exception 'trip not found' using errcode = 'P0002';
    end if;
  end if;

  if v_kind = 'outing' then
    delete from public.trp_trip_stops where trip_id = v_id;
    delete from public.trp_moments where trip_id = v_id;
    insert into public.trp_moments (trip_id, position, at, label, place_id)
    select
      v_id,
      (m.ordinality - 1)::smallint,
      (m.value ->> 'at')::time,
      m.value ->> 'label',
      nullif(m.value ->> 'place_id', '')::uuid
    from jsonb_array_elements(v_moments) with ordinality as m;
  else
    delete from public.trp_moments where trip_id = v_id;
    delete from public.trp_trip_stops where trip_id = v_id;
    insert into public.trp_trip_stops (trip_id, spot_id, position, activity)
    select v_id, (s.value ->> 'spot_id')::uuid, (s.ordinality - 1)::smallint, s.value ->> 'activity'
    from jsonb_array_elements(v_stops) with ordinality as s;
  end if;

  return v_id;
end;
$$;

revoke execute on function public.trp_save_trip(jsonb, jsonb, uuid, jsonb) from public, anon;
grant execute on function public.trp_save_trip(jsonb, jsonb, uuid, jsonb) to authenticated;
