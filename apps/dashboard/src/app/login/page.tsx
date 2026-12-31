'use client';

import { Suspense, useState, type FormEvent } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Lock } from 'lucide-react';
import { createBrowserSupabaseClient } from '@psicoiris/database';
import { Reveal } from '@psicoiris/motion';
import { AmbientCanvas } from '@psicoiris/motion/ambient-canvas';
import { BrandMark, Button, FormField, Input } from '@psicoiris/ui';
import { PasswordInput } from '@/components/PasswordInput';

export default function LoginPage() {
  // useSearchParams exige Suspense en el build.
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}

function LoginForm() {
  const router = useRouter();
  const sinRol = useSearchParams().get('error') === 'sin-rol';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const normalizedEmail = email.trim().toLowerCase();
    setLoading(true);
    try {
      const supabase = createBrowserSupabaseClient();
      const { error: signInError } =
        await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        });

      if (signInError) {
        setError(
          'Credenciales inválidas. Verifica tu correo y contraseña e intenta nuevamente.'
        );
        return;
      }

      router.push('/');
      router.refresh();
    } catch {
      setError('Ocurrió un error al conectar con el servicio de autenticación.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-surface px-5 py-12">
      <AmbientCanvas
        className="pointer-events-none fixed inset-0 z-0 opacity-75"
        particleCount={36}
      />

      <Reveal className="relative z-10 w-full max-w-md">
        <section className="rounded-3xl border border-mauve-border/70 bg-surface-container-lowest/95 p-6 shadow-calmed backdrop-blur-sm md:p-8">
          <div className="mb-8 flex flex-col items-center text-center">
            <BrandMark size={48} subtitle="Panel Clínico" idPrefix="dash-login" />
            <h1 className="mt-6 font-serif text-2xl font-normal text-plum-ink md:text-3xl">
              Bienvenida de nuevo
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-on-surface-variant">
              Ingresa con tu cuenta profesional para gestionar el portafolio,
              publicaciones y solicitudes.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            <FormField label="Correo electrónico" htmlFor="login-email" required>
              <Input
                id="login-email"
                type="email"
                name="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </FormField>

            <FormField label="Contraseña" htmlFor="login-password" required>
              <PasswordInput
                id="login-password"
                name="password"
                autoComplete="current-password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </FormField>

            {sinRol && !error && (
              <div
                role="alert"
                className="rounded-xl border border-error/30 bg-error/5 px-4 py-3 text-sm text-error"
              >
                Tu cuenta no tiene acceso configurado. Contacta a la administración.
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-error/30 bg-error/5 px-4 py-3 text-sm text-error"
              >
                {error}
              </div>
            )}

            <Button type="submit" className="w-full" disabled={loading}>
              <Lock className="h-4 w-4" aria-hidden="true" />
              {loading ? 'Verificando acceso...' : 'Ingresar al panel'}
            </Button>
          </form>
        </section>
      </Reveal>
    </main>
  );
}
