alter table ship_status alter column deadline drop not null;

update ship_status
set deadline = null
where id = 1;
