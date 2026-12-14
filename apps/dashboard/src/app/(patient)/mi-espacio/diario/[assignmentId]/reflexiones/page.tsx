import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { EMOTION_WHEEL, countByBasic } from '@psicoiris/exercises';
import {
  EmotionReflectionForm,
  SubjectReflectionForm,
  type ReflectionRow,
} from '@/components/exercises/emotion-diary/ReflectionForms';
import { EntryControls } from '@/components/exercises/emotion-diary/EntryControls';
import { loadDiaryAssignment } from '../load';

export const dynamic = 'force-dynamic';

const cardClass =
  'space-y-5 rounded-2xl border border-mauve-border/60 bg-surface-container-lowest p-5 shadow-calmed md:p-6';

type Row = ReflectionRow & { section: string };

function SubjectSection({
  assignmentId,
  kind,
  rows,
}: {
  assignmentId: string;
  kind: 'person' | 'situation';
  rows: Row[];
}) {
  const title = kind === 'person' ? 'Por persona' : 'Por situación';
  return (
    <section aria-labelledby={`reflection-${kind}`} className="space-y-4">
      <h2 id={`reflection-${kind}`} className="font-serif text-2xl text-plum-ink">
        {title}
      </h2>
      {rows.map((row) => (
        <details key={row.id} className={cardClass}>
          <summary className="flex min-h-[44px] cursor-pointer items-center break-words font-serif text-lg text-plum-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
            {row.data.subject}
          </summary>
          <SubjectReflectionForm assignmentId={assignmentId} kind={kind} existing={row} />
          <EntryControls entryId={row.id} shared={row.shared_at !== null} />
        </details>
      ))}
      <div className={cardClass}>
        <h3 className="text-sm font-medium uppercase tracking-wider text-primary">
          {kind === 'person' ? 'Añadir una persona' : 'Añadir una situación'}
        </h3>
        <SubjectReflectionForm assignmentId={assignmentId} kind={kind} />
      </div>
    </section>
  );
}

export default async function ReflectionsPage({ params }: { params: Promise<{ assignmentId: string }> }) {
  const { assignmentId } = await params;
  const { supabase, assignment } = await loadDiaryAssignment(assignmentId);

  const { data } = await supabase
    .from('exercise_entries')
    .select('id, section, entry_date, data, shared_at')
    .eq('assignment_id', assignment.id)
    .order('created_at', { ascending: true });
  const rows = (data ?? []) as Row[];
  const counts = countByBasic(rows);
  const basics = EMOTION_WHEEL.map((b) => b.basic).filter((basic) => (counts[basic] ?? 0) >= 1);
  const bySection = (section: string) => rows.filter((r) => r.section === section);

  return (
    <div className="space-y-10">
      <Link
        href={`/mi-espacio/diario/${assignment.id}`}
        className="inline-flex min-h-[44px] items-center gap-2 rounded-lg text-sm text-on-surface-variant hover:text-plum-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Diario de emociones
      </Link>

      <header className="space-y-3">
        <h1 className="font-serif text-3xl font-normal text-plum-ink md:text-4xl">Reflexiones</h1>
        <p className="text-sm leading-relaxed text-on-surface-variant md:text-base">
          Una vez finalizado el periodo de autorregistro, completa las reflexiones. Cada reflexión es privada hasta
          que decidas compartirla con tu psicóloga.
        </p>
      </header>

      <section aria-labelledby="reflection-emotion" className="space-y-4">
        <h2 id="reflection-emotion" className="font-serif text-2xl text-plum-ink">
          Por emoción
        </h2>
        {basics.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-mauve-border p-6 text-center text-sm text-on-surface-variant">
            Cuando registres emociones en tu diario, aquí podrás reflexionar sobre cada una.
          </p>
        ) : (
          basics.map((basic) => {
            const existing = bySection('reflection_emotion').find((r) => r.data.basic === basic);
            return (
              <div key={basic} className={cardClass}>
                <h3 className="font-serif text-xl text-plum-ink">
                  Registraste {basic} {counts[basic]} {counts[basic] === 1 ? 'vez' : 'veces'}
                </h3>
                <EmotionReflectionForm assignmentId={assignment.id} basic={basic} existing={existing} />
                {existing && <EntryControls entryId={existing.id} shared={existing.shared_at !== null} />}
              </div>
            );
          })
        )}
      </section>

      <SubjectSection assignmentId={assignment.id} kind="person" rows={bySection('reflection_person')} />
      <SubjectSection assignmentId={assignment.id} kind="situation" rows={bySection('reflection_situation')} />
    </div>
  );
}
