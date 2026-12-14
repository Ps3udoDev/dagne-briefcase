'use client';

import { useState, useTransition, type FormEvent } from 'react';
import { BookHeart, Check, Copy, KeyRound, UserPlus } from 'lucide-react';
import { Button, FormField, Input } from '@psicoiris/ui';
import {
  assignExerciseAction,
  createPatientAccessAction,
  createPatientAction,
} from '@/app/(protected)/pacientes/actions';

function ErrorAlert({ message }: { message: string }) {
  return (
    <div role="alert" className="rounded-xl border border-error/30 bg-error/5 px-4 py-3 text-sm text-error">
      {message}
    </div>
  );
}

export function NewPatientForm() {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const formData = new FormData(event.currentTarget);
    startTransition(async () => {
      // En éxito la acción redirige a la ficha.
      const result = await createPatientAction(formData);
      if (!result.ok) setError(result.error);
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <FormField label="Nombre completo" htmlFor="patient-name" required>
        <Input id="patient-name" name="full_name" autoComplete="off" maxLength={200} required />
      </FormField>
      <FormField label="Correo" htmlFor="patient-email" hint="Necesario para crear su acceso.">
        <Input id="patient-email" name="email" type="email" autoComplete="off" maxLength={254} />
      </FormField>
      <FormField label="Teléfono" htmlFor="patient-phone">
        <Input id="patient-phone" name="phone" type="tel" autoComplete="off" maxLength={40} />
      </FormField>
      <p className="text-xs text-on-surface-variant">Indica al menos un correo o un teléfono.</p>
      {error && <ErrorAlert message={error} />}
      <Button type="submit" className="w-full md:w-auto" disabled={pending}>
        <UserPlus className="h-4 w-4" aria-hidden="true" />
        {pending ? 'Guardando...' : 'Registrar paciente'}
      </Button>
    </form>
  );
}

export function PatientAccessPanel({
  patientId,
  hasEmail,
  hasAccess,
}: {
  patientId: string;
  hasEmail: boolean;
  hasAccess: boolean;
}) {
  const [error, setError] = useState<string | null>(null);
  const [credentials, setCredentials] = useState<{ email: string; tempPassword: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [pending, startTransition] = useTransition();

  function handleClick() {
    setError(null);
    setCredentials(null);
    setCopied(false);
    startTransition(async () => {
      const result = await createPatientAccessAction(patientId);
      if (result.ok) setCredentials({ email: result.email, tempPassword: result.tempPassword });
      else setError(result.error);
    });
  }

  async function handleCopy() {
    if (!credentials) return;
    try {
      await navigator.clipboard.writeText(credentials.tempPassword);
      setCopied(true);
    } catch {
      setError('No se pudo copiar. Selecciona la contraseña y cópiala manualmente.');
    }
  }

  if (!hasEmail) {
    return (
      <p className="text-sm text-on-surface-variant">
        Añade un correo al paciente para poder crear su acceso.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <Button variant={hasAccess ? 'secondary' : 'primary'} onClick={handleClick} disabled={pending} className="w-full md:w-auto">
        <KeyRound className="h-4 w-4" aria-hidden="true" />
        {pending ? 'Generando...' : hasAccess ? 'Restablecer contraseña' : 'Crear acceso'}
      </Button>

      {error && <ErrorAlert message={error} />}

      {credentials && (
        <div className="space-y-3 rounded-2xl border border-mauve-border/60 bg-lavender-soft/40 p-4">
          <p className="text-sm text-plum-ink">
            Contraseña temporal para <span className="break-all font-medium">{credentials.email}</span>:
          </p>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <code className="min-w-0 break-all rounded-lg bg-surface-container-lowest px-3 py-2 font-mono text-base text-plum-ink">
              {credentials.tempPassword}
            </code>
            <Button variant="secondary" onClick={handleCopy} className="shrink-0">
              {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
              {copied ? 'Copiada' : 'Copiar'}
            </Button>
          </div>
          <p className="text-xs leading-relaxed text-on-surface-variant">
            Solo se muestra esta vez: compártela por un canal privado. Al entrar se pedirá cambiarla.
          </p>
        </div>
      )}
    </div>
  );
}

export function AssignDiaryButton({ patientId }: { patientId: string }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleClick() {
    setError(null);
    startTransition(async () => {
      const result = await assignExerciseAction(patientId, 'emotion-diary');
      if (!result.ok) setError(result.error);
    });
  }

  return (
    <div className="space-y-3">
      <Button onClick={handleClick} disabled={pending} className="w-full md:w-auto">
        <BookHeart className="h-4 w-4" aria-hidden="true" />
        {pending ? 'Asignando...' : 'Asignar diario de emociones'}
      </Button>
      {error && <ErrorAlert message={error} />}
    </div>
  );
}
