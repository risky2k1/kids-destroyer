-- Plugin trips ("Chuyến đi"): trips (planned / done) made of ordered stops at shared spots, on a 34-province map.
-- Access: anyone (anon included) reads; only `trips.manage` writes. Tables are prefixed `trp_`.

create table public.trp_provinces (
  code text primary key,
  name text not null,
  kind text not null,
  merged_from text,
  area_km2 numeric,
  population integer,
  highlights text check (char_length(highlights) <= 1000)
);

create table public.trp_spots (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  province_code text not null references public.trp_provinces (code),
  maps_url text check (char_length(maps_url) <= 2000),
  note text check (char_length(note) <= 1000),
  created_at timestamptz not null default now()
);

create index trp_spots_province_idx on public.trp_spots (province_code);

create table public.trp_trips (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 120),
  status text not null check (status in ('planned', 'done')),
  days smallint not null check (days between 1 and 30),
  companions text check (char_length(companions) <= 200),
  note text check (char_length(note) <= 2000),
  start_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.trp_trip_stops (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trp_trips (id) on delete cascade,
  spot_id uuid not null references public.trp_spots (id) on delete restrict,
  position smallint not null,
  activity text check (char_length(activity) <= 200),
  unique (trip_id, position)
);

create index trp_trip_stops_spot_idx on public.trp_trip_stops (spot_id);

alter table public.trp_provinces enable row level security;
alter table public.trp_spots enable row level security;
alter table public.trp_trips enable row level security;
alter table public.trp_trip_stops enable row level security;

create policy read_all on public.trp_provinces for select to anon, authenticated using (true);
create policy read_all on public.trp_spots for select to anon, authenticated using (true);
create policy read_all on public.trp_trips for select to anon, authenticated using (true);
create policy read_all on public.trp_trip_stops for select to anon, authenticated using (true);

create policy manage on public.trp_provinces for all to authenticated
  using (public.has_permission('trips.manage')) with check (public.has_permission('trips.manage'));
create policy manage on public.trp_spots for all to authenticated
  using (public.has_permission('trips.manage')) with check (public.has_permission('trips.manage'));
create policy manage on public.trp_trips for all to authenticated
  using (public.has_permission('trips.manage')) with check (public.has_permission('trips.manage'));
create policy manage on public.trp_trip_stops for all to authenticated
  using (public.has_permission('trips.manage')) with check (public.has_permission('trips.manage'));

-- Save a trip and replace its stops in one transaction. Runs as the caller, so RLS still guards every write.
create or replace function public.trp_save_trip(p_trip jsonb, p_stops jsonb, p_id uuid default null)
returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  v_id uuid := p_id;
begin
  if v_id is null then
    insert into public.trp_trips (title, status, days, companions, note, start_date)
    values (
      p_trip ->> 'title',
      p_trip ->> 'status',
      (p_trip ->> 'days')::smallint,
      p_trip ->> 'companions',
      p_trip ->> 'note',
      (p_trip ->> 'start_date')::date
    )
    returning id into v_id;
  else
    update public.trp_trips set
      title = p_trip ->> 'title',
      status = p_trip ->> 'status',
      days = (p_trip ->> 'days')::smallint,
      companions = p_trip ->> 'companions',
      note = p_trip ->> 'note',
      start_date = (p_trip ->> 'start_date')::date,
      updated_at = now()
    where id = v_id;
    if not found then
      raise exception 'trip not found' using errcode = 'P0002';
    end if;
    delete from public.trp_trip_stops where trip_id = v_id;
  end if;

  insert into public.trp_trip_stops (trip_id, spot_id, position, activity)
  select v_id, (s.value ->> 'spot_id')::uuid, (s.ordinality - 1)::smallint, s.value ->> 'activity'
  from jsonb_array_elements(coalesce(p_stops, '[]'::jsonb)) with ordinality as s;

  return v_id;
end;
$$;

revoke execute on function public.trp_save_trip(jsonb, jsonb, uuid) from public, anon;
grant execute on function public.trp_save_trip(jsonb, jsonb, uuid) to authenticated;

insert into public.role_permissions (role_id, permission) values ('admin', 'trips.manage');
