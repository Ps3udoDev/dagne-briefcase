'use client';

import { useState, useTransition, type FormEvent } from 'react';
import { Lock } from 'lucide-react';
import { Button, FormField, Input } from '@psicoiris/ui';
import { changePasswordAction } from './actions';

export function ChangePasswordForm() {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const formData = new FormData(event.currentTarget);
    startTransition(async () => {
      // En éxito la acción redirige y nunca devuelve.
      const result = await changePasswordAction(formData);
      if (!result.ok) setError(result.error);
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      <FormField label="Nueva contraseña" htmlFor="new-password" required>
        <Input id="new-password" type="password" name="password" autoComplete="new-password" minLength={10} maxLength={72} required />
      </FormField>
      <FormField label="Repite la contraseña" htmlFor="confirm-password" required>
        <Input id="confirm-password" type="password" name="confirm" autoComplete="new-password" minLength={10} maxLength={72} required />
      </FormField>
      <p className="text-xs text-on-surface-variant">Mínimo 10 caracteres.</p>

      {error && (
        <div role="alert" className="rounded-xl border border-error/30 bg-error/5 px-4 py-3 text-sm text-error">
          {error}
        </div>
      )}

      <Button type="submit" className="w-full" disabled={pending}>
        <Lock className="h-4 w-4" aria-hidden="true" />
        {pending ? 'Guardando...' : 'Guardar contraseña'}
      </Button>
    </form>
  );
}
