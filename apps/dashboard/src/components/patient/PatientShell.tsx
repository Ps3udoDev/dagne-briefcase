'use client';

import { useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { LogOut } from 'lucide-react';
import { createBrowserSupabaseClient } from '@psicoiris/database';
import { BrandMark, Button } from '@psicoiris/ui';

export function PatientShell({ name, children }: { name: string; children: ReactNode }) {
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await createBrowserSupabaseClient().auth.signOut();
      Object.keys(localStorage)
        .filter((k) => k.startsWith('diary-draft:'))
        .forEach((k) => localStorage.removeItem(k));
      router.push('/login');
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <div className="min-h-screen bg-surface">
      <header className="border-b border-mauve-border/70 bg-surface-container-lowest/95">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-5 py-3">
          <BrandMark size={32} idPrefix="patient-shell" />
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <span className="min-w-0 max-w-[9rem] truncate text-sm text-on-surface-variant">{name}</span>
            {/* En móvil solo el icono (con nombre accesible) para no desbordar a 390px. */}
            <Button type="button" variant="ghost" onClick={handleSignOut} disabled={signingOut} className="min-w-[48px] shrink-0 px-3 sm:px-6">
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span className="sr-only sm:not-sr-only">{signingOut ? 'Saliendo...' : 'Cerrar sesión'}</span>
            </Button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-5 py-8">{children}</main>
    </div>
  );
}
