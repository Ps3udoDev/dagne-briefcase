'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { createServerSupabaseClient } from '@psicoiris/database/server';
import { getSession } from '@/lib/auth';

const PasswordSchema = z
  .object({
    password: z.string().min(10, 'La contraseña debe tener al menos 10 caracteres.').max(72, 'La contraseña no puede superar los 72 caracteres.'),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, {
    message: 'Las contraseñas no coinciden.',
    path: ['confirm'],
  });

export async function changePasswordAction(
  formData: FormData
): Promise<{ ok: true } | { ok: false; error: string }> {
  const session = await getSession();
  if (!session) redirect('/login');

  const parsed = PasswordSchema.safeParse({
    password: formData.get('password'),
    confirm: formData.get('confirm'),
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Datos inválidos.' };
  }

  const supabase = createServerSupabaseClient(await cookies());
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    return { ok: false, error: 'No pudimos actualizar la contraseña. Intenta con una distinta.' };
  }
  const { error: rpcError } = await supabase.rpc('clear_must_change_password');
  if (rpcError) {
    return { ok: false, error: 'No pudimos completar el cambio. Intenta nuevamente.' };
  }

  redirect(session.role === 'patient' ? '/mi-espacio' : '/');
}
