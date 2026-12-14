import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { z } from 'zod';
import type { DiaryEntryRow } from '@/components/exercises/emotion-diary/EntryCard';
import { EntryWizard } from '@/components/exercises/emotion-diary/EntryWizard';
import { loadDiaryAssignment } from '../load';

export const dynamic = 'force-dynamic';

export default async function EntryPage({
  params,
  searchParams,
}: {
  params: Promise<{ assignmentId: string }>;
  searchParams: Promise<{ entrada?: string | string[] }>;
}) {
  const [{ assignmentId }, { entrada }] = await Promise.all([params, searchParams]);
  const { supabase, assignment } = await loadDiaryAssignment(assignmentId);
  const base = `/mi-espacio/diario/${assignment.id}`;

  let entry: DiaryEntryRow | null = null;
  if (entrada !== undefined) {
    if (typeof entrada !== 'string' || !z.uuid().safeParse(entrada).success) notFound();
    const { data } = await supabase
      .from('exercise_entries')
      .select('id, entry_date, data, shared_at')
      .eq('id', entrada)
      .eq('assignment_id', assignment.id)
      .eq('section', 'entry')
      .maybeSingle();
    if (!data) notFound();
    entry = data as DiaryEntryRow;
  } else if (assignment.status === 'cerrada') {
    notFound();
  }

  return (
    <div className="space-y-6">
      <Link
        href={base}
        className="inline-flex min-h-[44px] items-center gap-2 rounded-lg text-sm text-on-surface-variant hover:text-plum-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Diario de emociones
      </Link>
      <h1 className="font-serif text-3xl font-normal text-plum-ink md:text-4xl">
        {entry ? 'Editar registro' : 'Nuevo registro'}
      </h1>
      <EntryWizard
        key={entry?.id ?? 'new'}
        assignmentId={assignment.id}
        entryId={entry?.id}
        initial={entry ? { entryDate: entry.entry_date, data: entry.data } : undefined}
        doneHref={base}
      />
    </div>
  );
}
