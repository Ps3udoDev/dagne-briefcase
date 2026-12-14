'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { Pencil, Trash2 } from 'lucide-react';
import { Badge, cn } from '@psicoiris/ui';
import {
  deleteEntryAction,
  setEntrySharedAction,
} from '@/app/(patient)/mi-espacio/diario/[assignmentId]/actions';

const linkButtonClass =
  'inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50';

/** Controles del paciente sobre un registro: compartir, editar y eliminar. */
export function EntryControls({ entryId, shared, editHref }: { entryId: string; shared: boolean; editHref?: string }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function run(action: () => Promise<{ ok: true } | { ok: false; error: string }>) {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (!result.ok) setError(result.error);
    });
  }

  return (
    <div className="space-y-2 border-t border-mauve-border/40 pt-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Badge variant={shared ? 'lavender' : 'outline'}>{shared ? 'Compartida' : 'Solo tú'}</Badge>
        <button
          type="button"
          role="switch"
          aria-checked={shared}
          disabled={pending}
          onClick={() => run(() => setEntrySharedAction(entryId, !shared))}
          className="inline-flex min-h-[44px] items-center gap-3 rounded-full pl-2 text-sm text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50"
        >
          Compartir con tu psicóloga
          <span
            aria-hidden="true"
            className={cn(
              'relative h-6 w-11 shrink-0 rounded-full transition-colors motion-reduce:transition-none',
              shared ? 'bg-primary' : 'bg-mauve-border'
            )}
          >
            <span
              className={cn(
                'absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-surface-container-lowest shadow transition-transform motion-reduce:transition-none',
                shared && 'translate-x-5'
              )}
            />
          </span>
        </button>
      </div>
      <div className="flex flex-wrap gap-2">
        {editHref && (<Link href={editHref} className={cn(linkButtonClass, 'bg-lavender-soft/65 text-plum-ink hover:bg-lavender-soft')}>
          <Pencil className="h-4 w-4" aria-hidden="true" />
          Editar
        </Link>)}
        <button
          type="button"
          disabled={pending}
          onClick={() => {
            if (window.confirm('¿Eliminarlo? No se puede deshacer.')) run(() => deleteEntryAction(entryId));
          }}
          className={cn(linkButtonClass, 'text-on-surface-variant hover:bg-surface-container-low hover:text-error')}
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
          Eliminar
        </button>
      </div>
      {error && (
        <p role="alert" className="text-sm text-error">
          {error}
        </p>
      )}
    </div>
  );
}
