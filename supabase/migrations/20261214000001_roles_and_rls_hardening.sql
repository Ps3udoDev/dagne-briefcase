-- Roles (admin / psychologist / patient) y endurecimiento de RLS: solo staff gestiona tablas administrativas.

create table public.user_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('admin', 'psychologist', 'patient')),
  patient_id uuid, -- FK a patients se añade en el Task 2
  must_change_password boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.user_roles enable row level security;

-- Helpers security definer: leen user_roles sin recursión de RLS.
create function public.app_role() returns text
language sql stable security definer set search_path = ''
as $$ select role from public.user_roles where user_id = auth.uid() $$;

create function public.is_staff() returns boolean
language sql stable security definer set search_path = ''
as $$ select coalesce(public.app_role() in ('admin', 'psychologist'), false) $$;

create function public.app_patient_id() returns uuid
language sql stable security definer set search_path = ''
as $$ select patient_id from public.user_roles where user_id = auth.uid() $$;

create function public.clear_must_change_password() returns void
language sql security definer set search_path = ''
as $$ update public.user_roles set must_change_password = false where user_id = auth.uid() $$;

revoke execute on function public.app_role(), public.is_staff(), public.app_patient_id(), public.clear_must_change_password() from public, anon;
grant execute on function public.app_role(), public.is_staff(), public.app_patient_id(), public.clear_must_change_password() to authenticated;

-- Sin policies de insert/update/delete: solo service_role (bypass RLS) escribe roles.
create policy "Read own role or staff reads all"
  on public.user_roles for select
  to authenticated
  using (user_id = auth.uid() or public.is_staff());

-- contact_requests
drop policy "Authenticated can read and update contact_requests" on public.contact_requests;
drop policy "Authenticated can update contact_requests" on public.contact_requests;
create policy "Staff can read contact_requests"
  on public.contact_requests for select to authenticated
  using (public.is_staff());
create policy "Staff can update contact_requests"
  on public.contact_requests for update to authenticated
  using (public.is_staff()) with check (public.is_staff());

-- post_categories
drop policy "Authenticated can manage post_categories" on public.post_categories;
create policy "Staff can manage post_categories"
  on public.post_categories for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

-- posts
drop policy "Author can manage own posts" on public.posts;
create policy "Staff author can manage own posts"
  on public.posts for all to authenticated
  using (public.is_staff() and auth.uid() = author_id)
  with check (public.is_staff() and auth.uid() = author_id);

-- post_images
drop policy "Author can manage images of own posts" on public.post_images;
create policy "Staff author can manage images of own posts"
  on public.post_images for all to authenticated
  using (
    public.is_staff() and exists (
      select 1 from public.posts p
      where p.id = post_images.post_id and p.author_id = auth.uid()
    )
  )
  with check (
    public.is_staff() and exists (
      select 1 from public.posts p
      where p.id = post_images.post_id and p.author_id = auth.uid()
    )
  );

-- site_profile
drop policy "Owner can manage own site_profile" on public.site_profile;
create policy "Staff owner can manage own site_profile"
  on public.site_profile for all to authenticated
  using (public.is_staff() and auth.uid() = owner_id)
  with check (public.is_staff() and auth.uid() = owner_id);

-- storage psicoiris-media
drop policy "Authenticated upload to psicoiris-media" on storage.objects;
drop policy "Authenticated update/delete own files in psicoiris-media" on storage.objects;
drop policy "Authenticated update own files in psicoiris-media" on storage.objects;
create policy "Staff upload to psicoiris-media"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'psicoiris-media' and public.is_staff());
create policy "Staff update own files in psicoiris-media"
  on storage.objects for update to authenticated
  using (bucket_id = 'psicoiris-media' and public.is_staff() and auth.uid() = owner)
  with check (bucket_id = 'psicoiris-media' and public.is_staff());
create policy "Staff delete own files in psicoiris-media"
  on storage.objects for delete to authenticated
  using (bucket_id = 'psicoiris-media' and public.is_staff() and auth.uid() = owner);

-- Seed: la psicóloga existente conserva acceso.
insert into public.user_roles (user_id, role)
select id, 'psychologist' from auth.users where lower(email) = 'dagneraza123@gmail.com'
on conflict do nothing;
