-- Pacientes y ejercicios genéricos (diario de emociones). Staff solo ve entradas compartidas.

create table public.patients (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id),
  full_name text not null,
  email text,
  phone text,
  status text not null default 'activo' check (status in ('activo', 'en_pausa', 'alta', 'archivado')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (email is not null or phone is not null)
);
create unique index patients_email_key on public.patients (lower(email)) where email is not null;
create trigger patients_updated_at before update on public.patients
  for each row execute function public.handle_updated_at();

alter table public.user_roles
  add constraint user_roles_patient_id_fkey foreign key (patient_id) references public.patients(id) on delete set null;

create table public.exercise_assignments (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients(id) on delete cascade,
  exercise_key text not null,
  exercise_version int not null,
  assigned_by uuid not null references auth.users(id),
  starts_on date not null,
  ends_on date,
  min_days int not null default 10,
  status text not null default 'activa' check (status in ('activa', 'cerrada')),
  created_at timestamptz not null default now()
);
create index exercise_assignments_patient_idx on public.exercise_assignments (patient_id);

create table public.exercise_entries (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.exercise_assignments(id) on delete cascade,
  patient_id uuid not null references public.patients(id),
  section text not null check (section in ('entry', 'reflection_emotion', 'reflection_person', 'reflection_situation')),
  schema_version int not null,
  entry_date date not null,
  data jsonb not null,
  shared_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index exercise_entries_assignment_idx on public.exercise_entries (assignment_id);
create index exercise_entries_patient_idx on public.exercise_entries (patient_id);
create trigger exercise_entries_updated_at before update on public.exercise_entries
  for each row execute function public.handle_updated_at();

create function public.check_entry_patient() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.patient_id is distinct from (select patient_id from public.exercise_assignments where id = new.assignment_id) then
    raise exception 'entry patient_id must match its assignment' using errcode = '23514';
  end if;
  return new;
end $$;
revoke execute on function public.check_entry_patient() from public, anon, authenticated;
create trigger exercise_entries_check_patient before insert or update on public.exercise_entries
  for each row execute function public.check_entry_patient();

alter table public.patients enable row level security;
alter table public.exercise_assignments enable row level security;
alter table public.exercise_entries enable row level security;

create policy "Staff manage patients" on public.patients for all to authenticated
  using ((select public.is_staff())) with check ((select public.is_staff()));
create policy "Patient reads own row" on public.patients for select to authenticated
  using (id = (select public.app_patient_id()));

create policy "Staff manage assignments" on public.exercise_assignments for all to authenticated
  using ((select public.is_staff())) with check ((select public.is_staff()));
create policy "Patient reads own assignments" on public.exercise_assignments for select to authenticated
  using (patient_id = (select public.app_patient_id()));

create policy "Patient manages own entries" on public.exercise_entries for all to authenticated
  using (patient_id = (select public.app_patient_id()))
  with check (patient_id = (select public.app_patient_id()));
create policy "Staff reads shared entries" on public.exercise_entries for select to authenticated
  using ((select public.is_staff()) and shared_at is not null);
