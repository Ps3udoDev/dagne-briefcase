begin;
create extension if not exists pgtap with schema extensions;
select plan(18);

insert into auth.users (id, instance_id, email, aud, role, encrypted_password, created_at, updated_at)
values
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-000000000000', 'staff@test.local', 'authenticated', 'authenticated', '', now(), now()),
  ('00000000-0000-0000-0000-0000000000b2', '00000000-0000-0000-0000-000000000000', 'pa@test.local', 'authenticated', 'authenticated', '', now(), now()),
  ('00000000-0000-0000-0000-0000000000c3', '00000000-0000-0000-0000-000000000000', 'pb@test.local', 'authenticated', 'authenticated', '', now(), now());

insert into public.patients (id, owner_id, full_name, email) values
  ('00000000-0000-0000-0000-00000000aa01', '00000000-0000-0000-0000-0000000000a1', 'Paciente A', 'pa@test.local'),
  ('00000000-0000-0000-0000-00000000bb02', '00000000-0000-0000-0000-0000000000a1', 'Paciente B', 'pb@test.local');

insert into public.user_roles (user_id, role, patient_id) values
  ('00000000-0000-0000-0000-0000000000a1', 'psychologist', null),
  ('00000000-0000-0000-0000-0000000000b2', 'patient', '00000000-0000-0000-0000-00000000aa01'),
  ('00000000-0000-0000-0000-0000000000c3', 'patient', '00000000-0000-0000-0000-00000000bb02');

insert into public.exercise_assignments (id, patient_id, exercise_key, exercise_version, assigned_by, starts_on) values
  ('00000000-0000-0000-0000-0000000a5a01', '00000000-0000-0000-0000-00000000aa01', 'diario', 1, '00000000-0000-0000-0000-0000000000a1', current_date),
  ('00000000-0000-0000-0000-0000000a5b02', '00000000-0000-0000-0000-00000000bb02', 'diario', 1, '00000000-0000-0000-0000-0000000000a1', current_date);

insert into public.exercise_entries (id, assignment_id, patient_id, section, schema_version, entry_date, data, shared_at) values
  ('00000000-0000-0000-0000-0000000e0a01', '00000000-0000-0000-0000-0000000a5a01', '00000000-0000-0000-0000-00000000aa01', 'entry', 1, current_date, '{}', now()),
  ('00000000-0000-0000-0000-0000000e0a02', '00000000-0000-0000-0000-0000000a5a01', '00000000-0000-0000-0000-00000000aa01', 'entry', 1, current_date - 1, '{}', null),
  ('00000000-0000-0000-0000-0000000e0b01', '00000000-0000-0000-0000-0000000a5b02', '00000000-0000-0000-0000-00000000bb02', 'entry', 1, current_date, '{}', now());

-- patient A
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000b2"}';
select is((select count(*) from public.exercise_assignments), 1::bigint, 'A sees only own assignment');
select is((select count(*) from public.exercise_entries), 2::bigint, 'A sees only own entries');
select is((select count(*) from public.patients), 1::bigint, 'A sees only own patient row');
select throws_ok($$ insert into public.exercise_entries (assignment_id, patient_id, section, schema_version, entry_date, data)
  values ('00000000-0000-0000-0000-0000000a5b02', '00000000-0000-0000-0000-00000000aa01', 'entry', 1, current_date, '{}') $$,
  '23503', null, 'A cannot insert entry into B assignment (composite FK)');
select throws_ok($$ update public.exercise_entries set assignment_id = '00000000-0000-0000-0000-0000000a5b02' where id = '00000000-0000-0000-0000-0000000e0a02' $$,
  '23503', null, 'A cannot move own entry to B assignment');
select throws_ok($$ insert into public.patients (full_name, email) values ('X', 'x@x.com') $$, '42501', null, 'A cannot insert patients');
select throws_ok($$ insert into public.exercise_assignments (patient_id, exercise_key, exercise_version, assigned_by, starts_on)
  values ('00000000-0000-0000-0000-00000000aa01', 'k', 1, '00000000-0000-0000-0000-0000000000b2', current_date) $$, '42501', null, 'A cannot insert assignments');

-- patient B
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000c3"}';
select is_empty($$ select * from public.exercise_assignments where patient_id = '00000000-0000-0000-0000-00000000aa01' $$, 'B cannot see A assignments');
select is_empty($$ select * from public.patients where id = '00000000-0000-0000-0000-00000000aa01' $$, 'B cannot see A patient row');
select is((select count(*) from public.exercise_entries where patient_id = '00000000-0000-0000-0000-00000000aa01'), 0::bigint, 'B sees nothing of A');

-- staff
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000a1"}';
select is((select count(*) from public.exercise_assignments where id in ('00000000-0000-0000-0000-0000000a5a01','00000000-0000-0000-0000-0000000a5b02')), 2::bigint, 'staff sees both assignments');
select is((select count(*) from public.exercise_entries where patient_id = '00000000-0000-0000-0000-00000000aa01'), 1::bigint, 'staff sees only shared entry of A');
select throws_ok($$ insert into public.exercise_entries (assignment_id, patient_id, section, schema_version, entry_date, data)
  values ('00000000-0000-0000-0000-0000000a5a01', '00000000-0000-0000-0000-00000000aa01', 'entry', 1, current_date, '{}') $$, '42501', null, 'staff cannot insert entries');
select is_empty($$ with u as (update public.exercise_entries set data = '{"x":1}' returning 1) select * from u $$, 'staff update affects 0 rows');
select is_empty($$ with d as (delete from public.exercise_entries returning 1) select * from d $$, 'staff delete affects 0 rows');

select throws_ok($$ update public.exercise_assignments set patient_id = '00000000-0000-0000-0000-00000000bb02' where id = '00000000-0000-0000-0000-0000000a5a01' $$,
  '23503', null, 'staff cannot move assignment with entries to another patient');

-- A unshares, staff loses access
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000b2"}';
select isnt_empty($$ with u as (update public.exercise_entries set shared_at = null where id = '00000000-0000-0000-0000-0000000e0a01' returning 1) select * from u $$, 'A unshare updated a row');
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000a1"}';
select is((select count(*) from public.exercise_entries where patient_id = '00000000-0000-0000-0000-00000000aa01'), 0::bigint, 'staff loses entry after A unshares');

select * from finish();
rollback;
