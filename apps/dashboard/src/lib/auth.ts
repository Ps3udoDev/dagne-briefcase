import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { createServerSupabaseClient } from '@psicoiris/database/server';

// Evita depender de @supabase/supabase-js directamente en el dashboard.
type User = NonNullable<
  Awaited<
    ReturnType<ReturnType<typeof createServerSupabaseClient>['auth']['getUser']>
  >['data']['user']
>;

export type AppRole = 'admin' | 'psychologist' | 'patient';

export interface Session {
  user: User;
  role: AppRole | null;
  patientId: string | null;
  mustChangePassword: boolean;
}

export async function getSession(): Promise<Session | null> {
  const supabase = createServerSupabaseClient(await cookies());
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  // RLS: cada usuario solo lee su propia fila.
  const { data } = await supabase
    .from('user_roles')
    .select('role, patient_id, must_change_password')
    .eq('user_id', user.id)
    .maybeSingle();

  return {
    user,
    role: (data?.role as AppRole | undefined) ?? null,
    patientId: data?.patient_id ?? null,
    mustChangePassword: data?.must_change_password ?? false,
  };
}

export async function requireStaffSession(): Promise<User> {
  const session = await getSession();
  if (!session) redirect('/login');
  if (session.role === 'patient') redirect('/mi-espacio');
  // Un Server Component no puede borrar cookies; el route handler cierra sesión.
  if (!session.role) redirect('/auth/signout');
  return session.user;
}

export async function requirePatientSession(): Promise<Session> {
  const session = await getSession();
  if (!session) redirect('/login');
  if (session.role !== 'patient') redirect(session.role ? '/' : '/auth/signout');
  if (session.mustChangePassword) redirect('/cambiar-clave');
  return session;
}
