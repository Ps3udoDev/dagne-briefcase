import type { ReactNode } from 'react';
import { DashboardShell } from '@/components/DashboardShell';
import { requireStaffSession } from '@/lib/auth';

export default async function ProtectedLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await requireStaffSession();

  return (
    <DashboardShell userEmail={user.email ?? ''}>
      {children}
    </DashboardShell>
  );
}
