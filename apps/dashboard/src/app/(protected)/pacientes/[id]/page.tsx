import Link from 'next/link';
import { cookies } from 'next/headers';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { z } from 'zod';
import { createServerSupabaseClient } from '@psicoiris/database/server';
import { Badge } from '@psicoiris/ui';
import { AssignDiaryButton, PatientAccessPanel } from '@/components/PatientForms';
import { EntryCard, formatEntryDate, groupByDate, type DiaryEntryRow } from '@/components/exercises/emotion-diary/EntryCard';
import { ReflectionCard } from '@/components/exercises/emotion-diary/ReflectionCard';

export const dynamic = 'force-dynamic';

const REFLECTION_GROUPS = [
  ['reflection_emotion', 'Por emoción'],
  ['reflection_person', 'Por persona'],
  ['reflection_situation', 'Por situación'],
] as const;

const EXERCISE_LABELS: Record<string, string> = { 'emotion-diary': 'Diario de emociones' };

function formatDate(isoDate: string): string {
  // starts_on es una fecha sin hora; se fija a mediodía UTC para no cambiar de día.
  return new Intl.DateTimeFormat('es-EC', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(`${isoDate}T12:00:00Z`)
  );
}

const cardClass =
  'space-y-4 rounded-2xl border border-mauve-border/60 bg-surface-container-lowest p-5 shadow-calmed md:p-6';

export default async function PatientPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();

  const supabase = createServerSupabaseClient(await cookies());
  const [{ data: patient }, { data: access }, { data: assignments }, { data: sharedRows }] = await Promise.all([
    supabase.from('patients').select('id, full_name, email, phone').eq('id', id).maybeSingle(),
    supabase.from('user_roles').select('user_id').eq('patient_id', id).limit(1).maybeSingle(),
    supabase
      .from('exercise_assignments')
      .select('id, exercise_key, starts_on, ends_on, min_days, status')
      .eq('patient_id', id)
      .order('created_at', { ascending: false }),
    // RLS: el staff solo recibe registros compartidos; el filtro lo hace explícito.
    supabase
      .from('exercise_entries')
      .select('id, section, entry_date, data, shared_at')
      .eq('patient_id', id)
      .not('shared_at', 'is', null)
      .order('entry_date', { ascending: false })
      .order('created_at', { ascending: false }),
  ]);
  const rows = (sharedRows ?? []) as (DiaryEntryRow & { section: string })[];
  const shared = rows.filter((r) => r.section === 'entry');
  const reflectionGroups = REFLECTION_GROUPS.map(
    ([section, label]) => [label, rows.filter((r) => r.section === section)] as const
  ).filter(([, items]) => items.length > 0);
  if (!patient) notFound();

  return (
    <div className="space-y-6">
      <Link
        href="/pacientes"
        className="inline-flex min-h-[44px] items-center gap-2 rounded-lg text-sm text-on-surface-variant hover:text-plum-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Pacientes
      </Link>

      <header className="space-y-2">
        <h1 className="font-serif text-3xl font-normal text-plum-ink md:text-4xl">{patient.full_name}</h1>
        <p className="break-all text-sm text-on-surface-variant">
          {[patient.email, patient.phone].filter(Boolean).join(' · ')}
        </p>
      </header>

      <div className="grid gap-6 md:grid-cols-2 md:items-start">
        <section aria-labelledby="access-title" className={cardClass}>
          <div className="flex items-center justify-between gap-3">
            <h2 id="access-title" className="font-serif text-xl text-plum-ink">Acceso</h2>
            <Badge variant={access ? 'lavender' : 'outline'}>{access ? 'Acceso creado' : 'Sin acceso'}</Badge>
          </div>
          <PatientAccessPanel patientId={patient.id} hasEmail={Boolean(patient.email)} hasAccess={Boolean(access)} />
        </section>

        <section aria-labelledby="exercises-title" className={cardClass}>
          <h2 id="exercises-title" className="font-serif text-xl text-plum-ink">Ejercicios</h2>
          {assignments?.length ? (
            <ul className="divide-y divide-mauve-border/40">
              {assignments.map((a) => (
                <li key={a.id} className="flex items-start justify-between gap-3 py-3">
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-plum-ink">{EXERCISE_LABELS[a.exercise_key] ?? a.exercise_key}</p>
                    <p className="text-xs text-on-surface-variant">
                      Desde el {formatDate(a.starts_on)}
                      {a.ends_on ? ` hasta el ${formatDate(a.ends_on)}` : ''} · mínimo {a.min_days} días
                    </p>
                  </div>
                  <Badge variant={a.status === 'activa' ? 'lavender' : 'outline'}>
                    {a.status === 'activa' ? 'Activa' : 'Cerrada'}
                  </Badge>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-on-surface-variant">Sin ejercicios asignados.</p>
          )}
          <AssignDiaryButton patientId={patient.id} />
        </section>
      </div>

      <section aria-labelledby="shared-title" className="space-y-4">
        <div className="space-y-1">
          <h2 id="shared-title" className="font-serif text-2xl text-plum-ink">Compartido por el paciente</h2>
          <p className="text-sm text-on-surface-variant">Solo lectura: registros del diario que el paciente decidió compartir.</p>
        </div>
        {shared.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-mauve-border p-6 text-center text-sm text-on-surface-variant">
            Aún no hay registros compartidos.
          </p>
        ) : (
          groupByDate(shared).map(([date, items]) => (
            <div key={date} className="space-y-3">
              <h3 className="font-serif text-lg first-letter:uppercase text-plum-ink">{formatEntryDate(date)}</h3>
              <ul className="grid gap-3 md:grid-cols-2 md:items-start">
                {items.map((entry) => (
                  <li key={entry.id}>
                    <EntryCard entry={entry} />
                  </li>
                ))}
              </ul>
            </div>
          ))
        )}

        {reflectionGroups.length > 0 && (
          <div className="space-y-4 pt-2">
            <h3 className="font-serif text-xl text-plum-ink">Reflexiones compartidas</h3>
            {reflectionGroups.map(([label, items]) => (
              <div key={label} className="space-y-3">
                <h4 className="text-sm font-medium uppercase tracking-wider text-primary">{label}</h4>
                <ul className="grid gap-3 md:grid-cols-2 md:items-start">
                  {items.map((r) => (
                    <li key={r.id}>
                      <ReflectionCard section={r.section} data={r.data as unknown as Record<string, string>} />
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
