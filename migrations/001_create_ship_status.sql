create table if not exists ship_status (
  id integer primary key default 1 check (id = 1),
  items_left integer not null,
  deadline text not null,
  top_categories jsonb not null,
  as_of text not null,
  updated_at timestamptz not null default now()
);

insert into ship_status (id, items_left, deadline, top_categories, as_of)
values (
  1,
  6618,
  '2026-12-23T16:30:00-06:00',
  '[{"name":"Layflat","left":2451},{"name":"Hardcover","left":2234},{"name":"7x7s (Everyday Photo Book)","left":954},{"name":"Signature Layflat","left":871}]'::jsonb,
  'Monday, Dec 21, 2026 at 11:22 AM CST'
)
on conflict (id) do nothing;
