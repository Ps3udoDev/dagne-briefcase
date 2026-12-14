'use client';

import { useId, useState, useTransition, type FormEvent } from 'react';
import { Check, Trash2 } from 'lucide-react';
import { Button, FormField, Input, Textarea, cn } from '@psicoiris/ui';
import { deleteEntryAction, saveEntryAction } from '@/app/(patient)/mi-espacio/diario/[assignmentId]/actions';

export interface ReflectionRow {
  id: string;
  entry_date: string;
  data: Record<string, string>;
}

type Section = 'reflection_emotion' | 'reflection_person' | 'reflection_situation';

function useReflectionSave(assignmentId: string, section: Section, existing?: ReflectionRow) {
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, startTransition] = useTransition();

  function submit(event: FormEvent<HTMLFormElement>, extra: Record<string, string> = {}) {
    event.preventDefault();
    const form = event.currentTarget;
    const data: Record<string, string> = { ...extra };
    new FormData(form).forEach((value, name) => {
      data[name] = String(value).trim();
    });
    setError(null);
    setSaved(false);
    startTransition(async () => {
      const result = await saveEntryAction({
        assignmentId,
        entryId: existing?.id,
        section,
        entryDate: existing?.entry_date ?? new Date().toLocaleDateString('en-CA'),
        data,
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setSaved(true);
      if (!existing) form.reset();
    });
  }

  function remove() {
    if (!existing || !window.confirm('¿Eliminar esta reflexión? No se puede deshacer.')) return;
    setError(null);
    startTransition(async () => {
      const result = await deleteEntryAction(existing.id);
      if (!result.ok) setError(result.error);
    });
  }

  return { error, saved, pending, submit, remove };
}

function ChoiceGroup({
  name,
  legend,
  options,
  defaultValue,
}: {
  name: string;
  legend: string;
  options: [value: string, label: string][];
  defaultValue?: string;
}) {
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium text-on-surface">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(([value, label]) => (
          <label
            key={value}
            className={cn(
              'inline-flex min-h-[44px] cursor-pointer items-center rounded-full border border-mauve-border bg-surface-container-lowest px-4 text-sm font-medium text-plum-ink transition-colors motion-reduce:transition-none hover:bg-lavender-soft/65',
              'has-[:checked]:border-primary has-[:checked]:bg-primary has-[:checked]:text-on-primary',
              'has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary has-[:focus-visible]:ring-offset-2'
            )}
          >
            <input type="radio" name={name} value={value} defaultChecked={value === defaultValue} required className="sr-only" />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function FormFooter({
  pending,
  saved,
  error,
  isNew,
  onDelete,
}: {
  pending: boolean;
  saved: boolean;
  error: string | null;
  isNew: boolean;
  onDelete?: () => void;
}) {
  return (
    <div className="space-y-3">
      {error && (
        <div role="alert" className="rounded-xl border border-error/30 bg-error/5 px-4 py-3 text-sm text-error">
          {error}
        </div>
      )}
      {saved && !error && (
        <p role="status" className="text-sm text-primary">
          Reflexión guardada.
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={pending} className="flex-1 md:flex-none">
          <Check className="h-4 w-4" aria-hidden="true" />
          {pending ? 'Guardando...' : isNew ? 'Guardar reflexión' : 'Actualizar'}
        </Button>
        {onDelete && (
          <Button type="button" variant="ghost" disabled={pending} onClick={onDelete}>
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            Eliminar
          </Button>
        )}
      </div>
    </div>
  );
}

const textareaProps = { rows: 3, maxLength: 2000, required: true, className: 'min-h-[96px]' } as const;

/** Reflexión 1: por emoción básica. */
export function EmotionReflectionForm({
  assignmentId,
  basic,
  existing,
}: {
  assignmentId: string;
  basic: string;
  existing?: ReflectionRow;
}) {
  const id = useId();
  const { error, saved, pending, submit } = useReflectionSave(assignmentId, 'reflection_emotion', existing);
  const d = existing?.data;

  return (
    <form onSubmit={(e) => submit(e, { basic })} className="space-y-5">
      <ChoiceGroup
        name="perceived_frequency"
        legend="¿Con qué frecuencia la sentiste?"
        options={[
          ['mucho', 'Mucho'],
          ['normal', 'Normal'],
          ['poco', 'Poco'],
          ['nunca', 'Nunca'],
        ]}
        defaultValue={d?.perceived_frequency}
      />
      <ChoiceGroup
        name="allowed_expression"
        legend="¿Te permitiste expresarla?"
        options={[
          ['si', 'Sí'],
          ['a_veces', 'A veces'],
          ['no', 'No'],
        ]}
        defaultValue={d?.allowed_expression}
      />
      <FormField label="¿Cómo te sentiste?" htmlFor={`${id}-feeling`} required>
        <Textarea name="feeling" defaultValue={d?.feeling} {...textareaProps} />
      </FormField>
      <FormField label="¿De qué te das cuenta?" htmlFor={`${id}-insight`} required>
        <Textarea name="insight" defaultValue={d?.insight} {...textareaProps} />
      </FormField>
      <FormFooter pending={pending} saved={saved} error={error} isNew={!existing} />
    </form>
  );
}

/** Reflexión 2: por persona o por situación (repetible). */
export function SubjectReflectionForm({
  assignmentId,
  kind,
  existing,
}: {
  assignmentId: string;
  kind: 'person' | 'situation';
  existing?: ReflectionRow;
}) {
  const id = useId();
  const { error, saved, pending, submit, remove } = useReflectionSave(assignmentId, `reflection_${kind}`, existing);
  const d = existing?.data;

  return (
    <form onSubmit={(e) => submit(e)} className="space-y-5">
      <FormField label={kind === 'person' ? '¿Con qué persona?' : '¿En qué situación?'} htmlFor={`${id}-subject`} required>
        <Input name="subject" defaultValue={d?.subject} maxLength={2000} required autoComplete="off" />
      </FormField>
      <FormField label="¿Cómo te sientes?" htmlFor={`${id}-feeling`} required>
        <Textarea name="feeling" defaultValue={d?.feeling} {...textareaProps} />
      </FormField>
      <FormField label="¿Dónde lo notas en tu cuerpo?" htmlFor={`${id}-body`} required>
        <Textarea name="body_location" defaultValue={d?.body_location} {...textareaProps} />
      </FormField>
      <FormField label="¿Qué pensamientos se repiten?" htmlFor={`${id}-thoughts`} required>
        <Textarea name="recurring_thoughts" defaultValue={d?.recurring_thoughts} {...textareaProps} />
      </FormField>
      <FormField label="¿De qué te das cuenta?" htmlFor={`${id}-insight`} required>
        <Textarea name="insight" defaultValue={d?.insight} {...textareaProps} />
      </FormField>
      <FormFooter pending={pending} saved={saved} error={error} isNew={!existing} onDelete={existing ? remove : undefined} />
    </form>
  );
}
