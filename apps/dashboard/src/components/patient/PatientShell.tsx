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
          <div className="flex items-center gap-3">
            <span className="max-w-[9rem] truncate text-sm text-on-surface-variant">{name}</span>
            <Button type="button" variant="ghost" onClick={handleSignOut} disabled={signingOut}>
              <LogOut className="h-4 w-4" aria-hidden="true" />
              {signingOut ? 'Saliendo...' : 'Cerrar sesión'}
            </Button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-5 py-8">{children}</main>
    </div>
  );
}
