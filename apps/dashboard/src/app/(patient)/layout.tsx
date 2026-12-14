import type { ReactNode } from 'react';
import { cookies } from 'next/headers';
import { createServerSupabaseClient } from '@psicoiris/database/server';
import { PatientShell } from '@/components/patient/PatientShell';
import { requirePatientSession } from '@/lib/auth';

export default async function PatientLayout({ children }: { children: ReactNode }) {
  const session = await requirePatientSession();

  // RLS: el paciente solo lee su propia fila.
  const supabase = createServerSupabaseClient(await cookies());
  const { data } = await supabase
    .from('patients')
    .select('full_name')
    .eq('id', session.patientId!)
    .maybeSingle();

  return <PatientShell name={data?.full_name ?? session.user.email ?? ''}>{children}</PatientShell>;
}
