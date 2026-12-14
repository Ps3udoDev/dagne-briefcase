import Link from 'next/link';
import { cookies } from 'next/headers';
import { ArrowRight } from 'lucide-react';
import { createServerSupabaseClient } from '@psicoiris/database/server';
import { emotionDiaryV1 } from '@psicoiris/exercises';
import { Badge } from '@psicoiris/ui';
import { DiaryProgress } from '@/components/exercises/emotion-diary/DiaryProgress';
import { requirePatientSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function MiEspacioPage() {
  await requirePatientSession();
  const supabase = createServerSupabaseClient(await cookies());

  // RLS: el paciente solo lee sus asignaciones y registros.
  const [{ data: assignments }, { data: entries }] = await Promise.all([
    supabase
      .from('exercise_assignments')
      .select('id, min_days, status')
      .eq('exercise_key', emotionDiaryV1.key)
      .order('status', { ascending: true })
      .order('created_at', { ascending: false }),
    supabase.from('exercise_entries').select('assignment_id, entry_date').eq('section', 'entry'),
  ]);

  const daysFor = (assignmentId: string) =>
    new Set((entries ?? []).filter((e) => e.assignment_id === assignmentId).map((e) => e.entry_date)).size;

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <h1 className="font-serif text-3xl font-normal text-plum-ink md:text-4xl">Te damos la bienvenida a tu espacio</h1>
        <p className="text-sm leading-relaxed text-on-surface-variant md:text-base">
          Aquí encontrarás los ejercicios que tu psicóloga preparó para ti.
        </p>
      </header>

      {assignments?.length ? (
        <ul className="space-y-4">
          {assignments.map((a) => (
            <li key={a.id}>
              <Link
                href={`/mi-espacio/diario/${a.id}`}
                className="block space-y-4 rounded-2xl border border-mauve-border/60 bg-surface-container-lowest p-5 shadow-calmed transition-colors hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary md:p-6"
              >
                <div className="flex items-start justify-between gap-3">
                  <h2 className="font-serif text-2xl text-plum-ink">Diario de emociones</h2>
                  <Badge variant={a.status === 'activa' ? 'lavender' : 'outline'}>
                    {a.status === 'activa' ? 'Activo' : 'Cerrado'}
                  </Badge>
                </div>
                <DiaryProgress days={daysFor(a.id)} minDays={a.min_days} />
                <span className="inline-flex items-center gap-2 text-sm font-medium text-primary">
                  Abrir diario
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-2xl border border-dashed border-mauve-border p-6 text-center text-sm text-on-surface-variant">
          Aún no tienes ejercicios asignados.
        </p>
      )}
    </div>
  );
}
