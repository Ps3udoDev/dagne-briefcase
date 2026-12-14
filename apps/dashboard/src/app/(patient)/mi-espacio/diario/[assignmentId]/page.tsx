import Link from 'next/link';
import { ArrowLeft, Plus, Sparkles } from 'lucide-react';
import { EntryCard, formatEntryDate, groupByDate, type DiaryEntryRow } from '@/components/exercises/emotion-diary/EntryCard';
import { EntryControls } from '@/components/exercises/emotion-diary/EntryControls';
import { DiaryProgress } from '@/components/exercises/emotion-diary/DiaryProgress';
import { loadDiaryAssignment } from './load';

export const dynamic = 'force-dynamic';

const backLinkClass =
  'inline-flex min-h-[44px] items-center gap-2 rounded-lg text-sm text-on-surface-variant hover:text-plum-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary';

const actionLinkClass =
  'inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full px-6 py-3 text-base font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface';

export default async function DiaryPage({ params }: { params: Promise<{ assignmentId: string }> }) {
  const { assignmentId } = await params;
  const { supabase, assignment } = await loadDiaryAssignment(assignmentId);

  const { data } = await supabase
    .from('exercise_entries')
    .select('id, entry_date, data, shared_at')
    .eq('assignment_id', assignment.id)
    .eq('section', 'entry')
    .order('entry_date', { ascending: false })
    .order('created_at', { ascending: false });
  const entries = (data ?? []) as DiaryEntryRow[];
  const days = new Set(entries.map((e) => e.entry_date)).size;
  const base = `/mi-espacio/diario/${assignment.id}`;
  const closed = assignment.status === 'cerrada';

  return (
    <div className="space-y-8">
      <Link href="/mi-espacio" className={backLinkClass}>
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Mi espacio
      </Link>

      <header className="space-y-4">
        <h1 className="font-serif text-3xl font-normal text-plum-ink md:text-4xl">Diario de emociones</h1>
        <p className="text-sm leading-relaxed text-on-surface-variant md:text-base">
          Registra al menos {assignment.min_days} días, 2–3 emociones por día. Cada registro es privado hasta que
          decidas compartirlo con tu psicóloga.
        </p>
        <DiaryProgress days={days} minDays={assignment.min_days} />
        <div className="flex flex-col gap-3 sm:flex-row">
          {closed ? (
            <p className="text-sm text-on-surface-variant">Este diario está cerrado.</p>
          ) : (
            <Link
              href={`${base}/registro`}
              className={`${actionLinkClass} bg-primary text-on-primary shadow-calmed hover:bg-primary-accent`}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Nuevo registro
            </Link>
          )}
          <Link
            href={`${base}/reflexiones`}
            className={`${actionLinkClass} border border-mauve-border bg-lavender-soft/65 text-plum-ink hover:bg-lavender-soft`}
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            Reflexiones
          </Link>
        </div>
      </header>

      {entries.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-mauve-border p-6 text-center text-sm text-on-surface-variant">
          {closed
            ? 'Este diario no tiene registros.'
            : 'Aún no tienes registros. Cuando sientas una emoción que quieras observar, toca «Nuevo registro».'}
        </p>
      ) : (
        groupByDate(entries).map(([date, items]) => (
          <section key={date} aria-label={formatEntryDate(date)} className="space-y-3">
            <h2 className="font-serif text-lg text-plum-ink first-letter:uppercase">{formatEntryDate(date)}</h2>
            <ul className="space-y-3">
              {items.map((entry) => (
                <li key={entry.id}>
                  <EntryCard
                    entry={entry}
                    controls={
                      <EntryControls
                        entryId={entry.id}
                        shared={entry.shared_at !== null}
                        editHref={`${base}/registro?entrada=${entry.id}`}
                      />
                    }
                  />
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}
