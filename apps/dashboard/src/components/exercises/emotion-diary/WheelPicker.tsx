import { cn } from '@psicoiris/ui';

export { EmotionWheel as WheelPicker, type EmotionPath } from './EmotionWheel';

export function chipClass(selected: boolean) {
  return cn(
    'inline-flex min-h-[44px] items-center rounded-full border px-4 text-sm font-medium transition-colors motion-reduce:transition-none',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface',
    selected
      ? 'border-primary bg-primary text-on-primary'
      : 'border-mauve-border bg-surface-container-lowest text-plum-ink hover:bg-lavender-soft/65'
  );
}
