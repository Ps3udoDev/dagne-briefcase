import { redirect } from 'next/navigation';
import { BrandMark } from '@psicoiris/ui';
import { getSession } from '@/lib/auth';
import { ChangePasswordForm } from './ChangePasswordForm';

export default async function ChangePasswordPage() {
  if (!(await getSession())) redirect('/login');

  return (
    <main className="flex min-h-screen items-center justify-center bg-surface px-5 py-12">
      <section className="w-full max-w-md rounded-3xl border border-mauve-border/70 bg-surface-container-lowest/95 p-6 shadow-calmed md:p-8">
        <div className="mb-8 flex flex-col items-center text-center">
          <BrandMark size={48} idPrefix="dash-cambiar" />
          <h1 className="mt-6 font-serif text-2xl font-normal text-plum-ink md:text-3xl">
            Crea tu contraseña
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-on-surface-variant">
            Por tu seguridad, elige una contraseña nueva antes de continuar.
          </p>
        </div>
        <ChangePasswordForm />
      </section>
    </main>
  );
}
