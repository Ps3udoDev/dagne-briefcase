import type { ReactNode } from 'react';
import { DashboardShell } from '@/components/DashboardShell';
import { requireStaff } from '@/lib/auth';

export default async function ProtectedLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await requireStaff();

  return (
    <DashboardShell userEmail={user.email ?? ''}>
      {children}
    </DashboardShell>
  );
}
