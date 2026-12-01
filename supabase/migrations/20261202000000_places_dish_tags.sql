-- Places: split dishes out of "Loại" into a new tag kind 'dish' (Món), and enrich categories and vibes.
-- Existing links survive: dish-like categories change kind in place; 'Bún/Phở/Mỳ' becomes 'Bún'.

alter table public.plc_tags drop constraint plc_tags_kind_check;
alter table public.plc_tags
  add constraint plc_tags_kind_check check (kind in ('category', 'dish', 'vibe', 'area'));

update public.plc_tags set kind = 'dish'
where kind = 'category' and name in ('Nướng', 'Lẩu', 'Cơm');

update public.plc_tags set kind = 'dish', name = 'Bún'
where kind = 'category' and name = 'Bún/Phở/Mỳ';

insert into public.plc_tags (kind, emoji, name, sort) values
  ('category', '🧋', 'Trà sữa/Trà', 3),
  ('category', '🍱', 'Buffet', 4),
  ('category', '🍢', 'Ăn vặt', 5),
  ('category', '🍺', 'Bia/Nhậu', 6),
  ('dish', '🍜', 'Phở', 0),
  ('dish', '🍜', 'Bún', 1),
  ('dish', '🍝', 'Mỳ/Mì', 2),
  ('dish', '🥖', 'Bánh mì', 3),
  ('dish', '🍚', 'Cơm', 4),
  ('dish', '🍲', 'Lẩu', 5),
  ('dish', '🔥', 'Nướng', 6),
  ('dish', '🦐', 'Hải sản', 7),
  ('dish', '🐚', 'Ốc', 8),
  ('dish', '🍗', 'Gà rán', 9),
  ('dish', '🦆', 'Ngan/Vịt', 10),
  ('dish', '🥟', 'Món Hoa', 11),
  ('vibe', null, 'Bình dân/vỉa hè', 6),
  ('vibe', null, 'Sang trọng', 7),
  ('vibe', null, 'Ấm cúng', 8),
  ('vibe', null, 'Hợp gia đình/trẻ em', 9),
  ('vibe', null, 'Hẹn hò', 10),
  ('vibe', null, 'Hợp nhóm đông', 11),
  ('vibe', null, 'Ngồi làm việc', 12),
  ('vibe', null, 'Ngoài trời', 13),
  ('vibe', null, 'Mở khuya', 14),
  ('vibe', null, 'Có chỗ đỗ ô tô', 15)
on conflict (kind, lower(name)) do nothing;

-- Moved/renamed dish tags keep their own emoji; just place them in the Món order.
update public.plc_tags t set sort = v.sort
from (values ('Bún', 1), ('Cơm', 4), ('Lẩu', 5), ('Nướng', 6)) as v(name, sort)
where t.kind = 'dish' and t.name = v.name;

-- Community suggestions may also pick dishes.
drop policy suggest_place_tag on public.plc_place_tags;
create policy suggest_place_tag on public.plc_place_tags for insert to anon, authenticated
  with check (
    public.plc_suggestion_is_open(place_id)
    and exists (
      select 1
      from public.plc_tags t
      where t.id = tag_id
        and t.kind in ('category', 'dish', 'vibe')
    )
  );
