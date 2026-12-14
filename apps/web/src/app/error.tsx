'use client';

import Link from 'next/link';
import { useEffect } from 'react';

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="flex min-h-[70dvh] w-full items-center justify-center bg-surface px-margin py-space-xl">
      <div className="flex max-w-md flex-col items-center text-center">
        <p className="mb-space-sm text-xs font-semibold uppercase tracking-widest text-primary">
          Un momento de pausa
        </p>
        <h1 className="mb-space-md font-serif text-[2rem] leading-tight text-plum-ink">
          No pudimos cargar esta página
        </h1>
        <p className="mb-space-lg text-base leading-relaxed text-on-surface-variant">
          Puede ser algo temporal. Inténtalo de nuevo en unos segundos o vuelve al inicio.
        </p>
        <div className="flex w-full flex-col gap-space-sm sm:w-auto sm:flex-row">
          <button
            type="button"
            onClick={reset}
            className="inline-flex min-h-[48px] items-center justify-center rounded-full bg-primary px-7 py-3 text-base font-medium text-on-primary transition-colors hover:bg-primary-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
          >
            Reintentar
          </button>
          <Link
            href="/"
            className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-mauve-border bg-lavender-soft/50 px-6 py-3 text-base font-medium text-plum-ink transition-colors hover:bg-lavender-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
          >
            Volver al inicio
          </Link>
        </div>
      </div>
    </main>
  );
}
