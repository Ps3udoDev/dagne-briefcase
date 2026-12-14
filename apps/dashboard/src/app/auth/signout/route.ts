import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@psicoiris/database/server';

// Cuenta autenticada sin fila en user_roles: cerrar sesión y volver al login.
export async function GET(request: Request) {
  const supabase = createServerSupabaseClient(await cookies());
  await supabase.auth.signOut();
  return NextResponse.redirect(new URL('/login?error=sin-rol', request.url));
}
