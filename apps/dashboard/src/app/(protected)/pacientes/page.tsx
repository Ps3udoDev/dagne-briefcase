import Link from 'next/link';
import { cookies } from 'next/headers';
import { ChevronRight } from 'lucide-react';
import { createServerSupabaseClient } from '@psicoiris/database/server';
import { Badge } from '@psicoiris/ui';
import { NewPatientForm } from '@/components/PatientForms';

export const dynamic = 'force-dynamic';

export default async function PatientsPage() {
  const supabase = createServerSupabaseClient(await cookies());
  const [{ data: patients }, { data: roles }] = await Promise.all([
    supabase
      .from('patients')
      .select('id, full_name, email, phone')
      .order('full_name'),
    supabase.from('user_roles').select('patient_id').eq('role', 'patient'),
  ]);
  const withAccess = new Set((roles ?? []).map((r) => r.patient_id));

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <p className="text-xs font-medium uppercase tracking-widest text-primary">Consulta</p>
        <h1 className="font-serif text-3xl font-normal text-plum-ink md:text-4xl">Pacientes</h1>
        <p className="max-w-2xl text-sm leading-relaxed text-on-surface-variant md:text-base">
          Registra pacientes, crea su acceso y asigna ejercicios.
        </p>
      </header>

      <div className="grid gap-8 lg:grid-cols-[1fr_22rem] lg:items-start">
        <section aria-labelledby="patients-list-title" className="space-y-4">
          <h2 id="patients-list-title" className="sr-only">Listado de pacientes</h2>
          {!patients?.length ? (
            <div className="rounded-2xl border border-mauve-border/60 bg-surface-container-lowest p-8 text-center text-sm text-on-surface-variant">
              Aún no hay pacientes registrados.
            </div>
          ) : (
            <ul className="space-y-3">
              {patients.map((p) => (
                <li key={p.id}>
                  <Link
                    href={`/pacientes/${p.id}`}
                    className="flex min-h-[48px] items-center justify-between gap-3 rounded-2xl border border-mauve-border/60 bg-surface-container-lowest p-4 shadow-calmed transition-colors hover:bg-surface-container-low/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary md:p-5"
                  >
                    <div className="min-w-0 space-y-1">
                      <p className="font-serif text-lg text-plum-ink">{p.full_name}</p>
                      <p className="truncate text-xs text-on-surface-variant">
                        {[p.email, p.phone].filter(Boolean).join(' · ')}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <Badge variant={withAccess.has(p.id) ? 'lavender' : 'outline'}>
                        {withAccess.has(p.id) ? 'Con acceso' : 'Sin acceso'}
                      </Badge>
                      <ChevronRight className="h-4 w-4 text-on-surface-variant" aria-hidden="true" />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section
          aria-labelledby="new-patient-title"
          className="space-y-4 rounded-2xl border border-mauve-border/60 bg-surface-container-lowest p-5 shadow-calmed md:p-6"
        >
          <h2 id="new-patient-title" className="font-serif text-xl text-plum-ink">Nuevo paciente</h2>
          <NewPatientForm />
        </section>
      </div>
    </div>
  );
}
