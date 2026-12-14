import {
  EMOTION_REFLECTION_QUESTIONS,
  EXPRESSION_OPTIONS,
  FREQUENCY_OPTIONS,
  SUBJECT_REFLECTION_QUESTIONS,
} from './questions';

const optionLabel = (options: [string, string][], value?: string) => options.find(([v]) => v === value)?.[1] ?? value;

/** Lectura de una reflexión compartida (staff). Server-safe. */
export function ReflectionCard({ section, data }: { section: string; data: Record<string, string> }) {
  const e = EMOTION_REFLECTION_QUESTIONS;
  const s = SUBJECT_REFLECTION_QUESTIONS;
  const isEmotion = section === 'reflection_emotion';
  const title = isEmotion ? data.basic : data.subject;
  const rows: [string, string | undefined][] = isEmotion
    ? [
        [e.perceived_frequency, optionLabel(FREQUENCY_OPTIONS, data.perceived_frequency)],
        [e.allowed_expression, optionLabel(EXPRESSION_OPTIONS, data.allowed_expression)],
        [e.feeling, data.feeling],
        [e.insight, data.insight],
      ]
    : [
        [s.feeling, data.feeling],
        [s.body_location, data.body_location],
        [s.recurring_thoughts, data.recurring_thoughts],
        [s.insight, data.insight],
      ];

  return (
    <article className="space-y-3 rounded-2xl border border-mauve-border/60 bg-surface-container-lowest p-4 shadow-calmed md:p-5">
      <p className="break-words font-serif text-xl text-plum-ink">{title}</p>
      <dl className="space-y-3">
        {rows.map(([label, value]) => (
          <div key={label} className="space-y-0.5">
            <dt className="text-xs font-medium text-on-surface-variant">{label}</dt>
            <dd className="whitespace-pre-wrap break-words text-sm text-on-surface">{value}</dd>
          </div>
        ))}
      </dl>
    </article>
  );
}
