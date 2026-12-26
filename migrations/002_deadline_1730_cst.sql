update ship_status
set deadline = '2026-12-23T17:30:00-06:00'
where id = 1
  and deadline = '2026-12-23T16:30:00-06:00';
