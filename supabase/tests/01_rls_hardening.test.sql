begin;
create extension if not exists pgtap with schema extensions;
select plan(13);

insert into auth.users (id, instance_id, email, aud, role, encrypted_password, created_at, updated_at)
values
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-000000000000', 'staff@test.local', 'authenticated', 'authenticated', '', now(), now()),
  ('00000000-0000-0000-0000-0000000000b2', '00000000-0000-0000-0000-000000000000', 'patient@test.local', 'authenticated', 'authenticated', '', now(), now());

insert into public.user_roles (user_id, role) values
  ('00000000-0000-0000-0000-0000000000a1', 'psychologist'),
  ('00000000-0000-0000-0000-0000000000b2', 'patient');

-- anon: public form still works
set local role anon;
select lives_ok(
  $$ insert into public.contact_requests (full_name, email, reason, consent_accepted) values ('Anon', 'a@x.com', 'test', true) $$,
  'anon can insert contact_requests with consent');

-- patient
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000b2"}';

select is_empty($$ select * from public.contact_requests $$, 'patient cannot read contact_requests');
select is_empty($$ with u as (update public.contact_requests set status = 'reviewed' returning 1) select * from u $$, 'patient update contact_requests affects 0 rows');
select throws_ok($$ insert into public.post_categories (name, slug) values ('x', 'x') $$, '42501', null, 'patient cannot insert post_categories');
select throws_ok($$ insert into public.posts (author_id, title, slug, excerpt, content_md) values ('00000000-0000-0000-0000-0000000000b2', 't', 't', 'e', 'c') $$, '42501', null, 'patient cannot insert posts');
select throws_ok($$ insert into public.site_profile (owner_id, tenant_slug) values ('00000000-0000-0000-0000-0000000000b2', 'pt') $$, '42501', null, 'patient cannot insert site_profile');
select throws_ok($$ insert into storage.objects (bucket_id, name, owner) values ('psicoiris-media', 'pt.png', '00000000-0000-0000-0000-0000000000b2') $$, '42501', null, 'patient cannot upload to psicoiris-media');
select is_empty($$ with u as (update public.user_roles set role = 'admin' returning 1) select * from u $$, 'patient cannot change own role');
select is(public.app_role(), 'patient', 'app_role returns patient');

-- staff
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000a1"}';

select isnt_empty($$ select * from public.contact_requests $$, 'staff reads contact_requests');
select lives_ok($$ insert into public.post_categories (name, slug) values ('x', 'x') $$, 'staff can insert post_categories');
select ok(public.is_staff(), 'is_staff true for psychologist');
select is(public.app_patient_id(), null, 'staff has no patient_id');

select * from finish();
rollback;
