'use client';

import { useEffect, useRef, useState, useTransition, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { EntryDateSchema } from '@psicoiris/exercises';
import { Button, Input, Textarea } from '@psicoiris/ui';
import { saveEntryAction } from '@/app/(patient)/mi-espacio/diario/[assignmentId]/actions';
import { INTENSITY_LABELS, type EntryData } from './EntryCard';
import { ENTRY_QUESTIONS } from './questions';
import { WheelPicker, chipClass, type EmotionPath } from './WheelPicker';

const STEPS = [
  'entryDate',
  'place',
  'emotion',
  'intensity',
  'event',
  'body',
  'thoughts',
  'expression',
  'consequences',
  'after',
] as const;
type StepKey = (typeof STEPS)[number];
type TextKey = 'place' | 'event' | 'body' | 'thoughts' | 'expression' | 'consequences' | 'after';

const OPTIONAL = new Set<StepKey>(['place', 'body', 'after']);

interface Draft extends Record<TextKey, string> {
  step: number;
  entryDate: string;
  emotion: EmotionPath;
  intensity: string;
}

function initialDraft(initial?: { entryDate: string; data: EntryData }): Draft {
  const d = initial?.data;
  return {
    step: 0,
    entryDate: initial?.entryDate ?? '',
    place: d?.place ?? '',
    emotion: d?.emotion ?? {},
    intensity: d?.intensity ?? '',
    event: d?.event ?? '',
    body: d?.body ?? '',
    thoughts: d?.thoughts ?? '',
    expression: d?.expression ?? '',
    consequences: d?.consequences ?? '',
    after: d?.after ?? '',
  };
}

function isAnswered(key: StepKey, draft: Draft): boolean {
  if (key === 'entryDate') return EntryDateSchema.safeParse(draft.entryDate).success;
  if (key === 'emotion') return Boolean(draft.emotion.basic);
  if (key === 'intensity') return Boolean(draft.intensity);
  return OPTIONAL.has(key) || draft[key].trim() !== '';
}

function toEntryData(draft: Draft) {
  const optional = (value: string) => value.trim() || undefined;
  return {
    place: draft.place.trim(),
    emotion: draft.emotion,
    intensity: draft.intensity,
    event: draft.event.trim(),
    body: optional(draft.body),
    thoughts: draft.thoughts.trim(),
    expression: draft.expression.trim(),
    consequences: draft.consequences.trim(),
    after: optional(draft.after),
  };
}

export function EntryWizard({
  assignmentId,
  entryId,
  initial,
  doneHref,
}: {
  assignmentId: string;
  entryId?: string;
  initial?: { entryDate: string; data: EntryData };
  doneHref: string;
}) {
  const router = useRouter();
  const draftKey = `diary-draft:${assignmentId}:${entryId ?? 'new'}`;
  const [draft, setDraft] = useState<Draft>(() => initialDraft(initial));
  const [touched, setTouched] = useState(false);
  const [restored, setRestored] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);

  // Solo en cliente: fecha local del dispositivo y borrador guardado (evita desajustes de hidratación).
  useEffect(() => {
    let saved: Partial<Draft> | null = null;
    try {
      saved = JSON.parse(localStorage.getItem(draftKey) ?? 'null');
    } catch {
      saved = null;
    }
    setDraft((current) => {
      const next = { ...current, ...(saved ?? {}) };
      if (!next.entryDate) next.entryDate = new Date().toLocaleDateString('en-CA');
      next.step = Math.min(Math.max(Math.trunc(Number(next.step)) || 0, 0), STEPS.length - 1);
      return next;
    });
    if (saved) {
      setRestored(true);
      setTouched(true);
    }
  }, [draftKey]);

  useEffect(() => {
    if (!touched) return;
    try {
      localStorage.setItem(draftKey, JSON.stringify(draft));
    } catch {
      // Sin almacenamiento (p. ej. modo privado): el asistente sigue funcionando sin borrador.
    }
  }, [touched, draftKey, draft]);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    headingRef.current?.focus();
  }, [draft.step]);

  const key = STEPS[draft.step]!;
  const isLast = draft.step === STEPS.length - 1;
  const questionId = `diary-q-${key}`;

  function update(patch: Partial<Draft>) {
    setError(null);
    setTouched(true);
    setDraft((current) => ({ ...current, ...patch }));
  }

  function discardDraft() {
    try {
      localStorage.removeItem(draftKey);
    } catch {}
    setRestored(false);
    setTouched(false);
    setDraft({ ...initialDraft(initial), entryDate: initial?.entryDate ?? new Date().toLocaleDateString('en-CA') });
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isAnswered(key, draft)) {
      setError(key === 'emotion' ? 'Elige al menos una emoción básica.' : 'Responde esta pregunta para continuar.');
      return;
    }
    if (!isLast) {
      update({ step: draft.step + 1 });
      return;
    }
    const missing = STEPS.findIndex((k) => !isAnswered(k, draft));
    if (missing !== -1) {
      update({ step: missing });
      return;
    }
    setError(null);
    startTransition(async () => {
      const result = await saveEntryAction({
        assignmentId,
        entryId,
        section: 'entry',
        entryDate: draft.entryDate,
        data: toEntryData(draft),
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      try {
        localStorage.removeItem(draftKey);
      } catch {}
      router.push(doneHref);
    });
  }

  const textField = (k: TextKey) =>
    k === 'place' ? (
      <Input
        id={questionId}
        value={draft.place}
        onChange={(e) => update({ place: e.target.value })}
        maxLength={200}
        autoComplete="off"
        placeholder="En casa, en el trabajo..."
      />
    ) : (
      <Textarea
        id={questionId}
        value={draft[k]}
        onChange={(e) => update({ [k]: e.target.value })}
        maxLength={2000}
        rows={5}
      />
    );

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      {restored && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-lavender-soft/50 px-4 py-2 text-sm text-plum-ink">
          <span>Recuperamos tu borrador.</span>
          <button
            type="button"
            onClick={discardDraft}
            className="min-h-[44px] rounded-lg px-2 font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            Descartar
          </button>
        </div>
      )}

      <div className="space-y-2">
        <p className="text-xs font-medium uppercase tracking-wider text-primary">
          Pregunta {draft.step + 1} de {STEPS.length}
          {OPTIONAL.has(key) ? ' · opcional' : ''}
        </p>
        <div className="h-1.5 overflow-hidden rounded-full bg-lavender-soft" aria-hidden="true">
          <div
            className="h-full rounded-full bg-primary transition-[width] duration-300 motion-reduce:transition-none"
            style={{ width: `${((draft.step + 1) / STEPS.length) * 100}%` }}
          />
        </div>
      </div>

      <section className="space-y-4 rounded-2xl border border-mauve-border/60 bg-surface-container-lowest p-5 shadow-calmed md:p-6">
        <h2
          ref={headingRef}
          id={`${questionId}-title`}
          tabIndex={-1}
          className="font-serif text-2xl font-normal leading-snug text-plum-ink focus:outline-none md:text-3xl"
        >
          {key === 'emotion' || key === 'intensity' ? (
            ENTRY_QUESTIONS[key]
          ) : (
            <label htmlFor={questionId}>{ENTRY_QUESTIONS[key]}</label>
          )}
        </h2>

        {key === 'entryDate' && (
          <Input
            id={questionId}
            type="date"
            value={draft.entryDate}
            onChange={(e) => update({ entryDate: e.target.value })}
          />
        )}

        {key === 'emotion' && (
          <div role="group" aria-labelledby={`${questionId}-title`}>
            <WheelPicker value={draft.emotion} onChange={(emotion) => update({ emotion })} />
          </div>
        )}

        {key === 'intensity' && (
          <div role="group" aria-labelledby={`${questionId}-title`} className="flex flex-wrap gap-2">
            {(Object.keys(INTENSITY_LABELS) as EntryData['intensity'][]).map((level) => (
              <button
                key={level}
                type="button"
                aria-pressed={draft.intensity === level}
                onClick={() => update({ intensity: level })}
                className={chipClass(draft.intensity === level)}
              >
                {INTENSITY_LABELS[level]}
              </button>
            ))}
          </div>
        )}

        {key !== 'entryDate' && key !== 'emotion' && key !== 'intensity' && textField(key)}

        {error && (
          <p role="alert" className="text-sm text-error">
            {error}
          </p>
        )}
      </section>

      <div className="flex gap-3">
        {draft.step > 0 && (
          <Button type="button" variant="secondary" className="flex-1 md:flex-none" onClick={() => update({ step: draft.step - 1 })}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Atrás
          </Button>
        )}
        <Button type="submit" className="flex-1 md:flex-none" disabled={pending}>
          {isLast ? (
            <>
              <Check className="h-4 w-4" aria-hidden="true" />
              {pending ? 'Guardando...' : 'Guardar registro'}
            </>
          ) : (
            <>
              Siguiente
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </>
          )}
        </Button>
      </div>
    </form>
  );
}
