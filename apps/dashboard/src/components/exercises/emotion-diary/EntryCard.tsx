import type { ReactNode } from 'react';
import type { z } from 'zod';
import type { emotionDiaryV1 } from '@psicoiris/exercises';

export type EntryData = z.infer<typeof emotionDiaryV1.sections.entry>;

export interface DiaryEntryRow {
  id: string;
  entry_date: string;
  data: EntryData;
  shared_at: string | null;
}

// Preguntas del «Diario de emociones» de la psicóloga (PDF), dirigidas al paciente de tú.
export const ENTRY_QUESTIONS = {
  entryDate: 'Fecha',
  place: '¿Dónde estabas?',
  emotion: '¿Qué emoción sentiste?',
  intensity: '¿Con qué intensidad?',
  event: '¿Qué pasó? ¿Qué originó la emoción?',
  body: '¿Qué sensaciones notaste en tu cuerpo?',
  thoughts: '¿Qué pensaste?',
  expression: '¿Cómo la expresaste?',
  consequences: '¿Qué consecuencias tuvo?',
  after: '¿Cómo te sentiste después de tu reacción?',
} as const;

export const INTENSITY_LABELS: Record<EntryData['intensity'], string> = {
  baja: 'Baja',
  media: 'Media',
  alta: 'Alta',
};

export function formatEntryDate(isoDate: string): string {
  // entry_date es una fecha sin hora; mediodía UTC evita cambiar de día.
  return new Intl.DateTimeFormat('es-EC', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${isoDate}T12:00:00Z`));
}

/** Agrupa filas ya ordenadas por fecha, conservando el orden. */
export function groupByDate<T extends { entry_date: string }>(rows: T[]): [string, T[]][] {
  const groups = new Map<string, T[]>();
  for (const row of rows) groups.set(row.entry_date, [...(groups.get(row.entry_date) ?? []), row]);
  return [...groups];
}

export function EntryCard({ entry, controls }: { entry: DiaryEntryRow; controls?: ReactNode }) {
  const { data } = entry;
  const path = [data.emotion.basic, data.emotion.secondary, data.emotion.tertiary].filter(Boolean).join(' › ');
  const details = (['body', 'thoughts', 'expression', 'consequences', 'after'] as const).filter((k) => data[k]);

  return (
    <article className="space-y-3 rounded-2xl border border-mauve-border/60 bg-surface-container-lowest p-4 shadow-calmed md:p-5">
      <div className="space-y-1">
        <p className="break-words font-serif text-xl text-plum-ink">{path}</p>
        <p className="text-xs text-on-surface-variant">
          Intensidad {INTENSITY_LABELS[data.intensity]?.toLowerCase()}
          {data.place ? ` · ${data.place}` : ''}
        </p>
      </div>
      <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-on-surface">{data.event}</p>

      {details.length > 0 && (
        <details className="group">
          <summary className="flex min-h-[44px] cursor-pointer items-center rounded-lg text-sm font-medium text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
            <span className="group-open:hidden">Ver registro completo</span>
            <span className="hidden group-open:inline">Ocultar detalle</span>
          </summary>
          <dl className="space-y-3 pt-1">
            {details.map((k) => (
              <div key={k} className="space-y-0.5">
                <dt className="text-xs font-medium text-on-surface-variant">{ENTRY_QUESTIONS[k]}</dt>
                <dd className="whitespace-pre-wrap break-words text-sm text-on-surface">{data[k]}</dd>
              </div>
            ))}
          </dl>
        </details>
      )}

      {controls}
    </article>
  );
}
