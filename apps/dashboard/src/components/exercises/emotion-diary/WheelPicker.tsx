'use client';

import { useId } from 'react';
import { EMOTION_WHEEL } from '@psicoiris/exercises';
import { cn } from '@psicoiris/ui';

export interface EmotionPath {
  basic?: string;
  secondary?: string;
  tertiary?: string;
}

export function chipClass(selected: boolean) {
  return cn(
    'inline-flex min-h-[44px] items-center rounded-full border px-4 text-sm font-medium transition-colors motion-reduce:transition-none',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface',
    selected
      ? 'border-primary bg-primary text-on-primary'
      : 'border-mauve-border bg-surface-container-lowest text-plum-ink hover:bg-lavender-soft/65'
  );
}

function ChipRow({
  label,
  options,
  selected,
  onSelect,
}: {
  label: string;
  options: readonly string[];
  selected?: string;
  onSelect: (option: string) => void;
}) {
  const id = useId();
  return (
    <div className="space-y-2">
      <p id={id} className="text-sm font-medium text-on-surface-variant">
        {label}
      </p>
      <div role="group" aria-labelledby={id} className="flex flex-wrap gap-2">
        {options.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={option === selected}
            onClick={() => onSelect(option)}
            className={chipClass(option === selected)}
          >
            {option}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Rueda de emociones en 3 toques; se puede parar en cualquier nivel. Tocar de nuevo un chip lo deselecciona. */
export function WheelPicker({ value, onChange }: { value: EmotionPath; onChange: (value: EmotionPath) => void }) {
  const basic = EMOTION_WHEEL.find((b) => b.basic === value.basic);
  const secondary = basic?.secondaries.find((s) => s.name === value.secondary);

  return (
    <div className="space-y-5">
      <ChipRow
        label="Emoción básica"
        options={EMOTION_WHEEL.map((b) => b.basic)}
        selected={value.basic}
        onSelect={(v) => onChange(v === value.basic ? {} : { basic: v })}
      />
      {basic && (
        <ChipRow
          label="Si quieres, precísala más"
          options={basic.secondaries.map((s) => s.name)}
          selected={value.secondary}
          onSelect={(v) => onChange(v === value.secondary ? { basic: basic.basic } : { basic: basic.basic, secondary: v })}
        />
      )}
      {basic && secondary && (
        <ChipRow
          label="¿Y con más detalle?"
          options={secondary.tertiaries}
          selected={value.tertiary}
          onSelect={(v) =>
            onChange(
              v === value.tertiary
                ? { basic: basic.basic, secondary: secondary.name }
                : { basic: basic.basic, secondary: secondary.name, tertiary: v }
            )
          }
        />
      )}
    </div>
  );
}
