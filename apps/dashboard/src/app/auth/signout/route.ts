import { cookies } from 'next/headers';
import { NextResponse, type NextRequest } from 'next/server';
import { createServerSupabaseClient } from '@psicoiris/database/server';
import { getSession } from '@/lib/auth';

// Debe coincidir con basePath de next.config.ts: en route handlers ni nextUrl.basePath
// ni redirect() lo incluyen (verificado con curl).
const BASE_PATH = '/dashboard';

// Cuenta autenticada sin fila en user_roles: cerrar sesión y volver al login.
// Solo cierra sesión si NO hay rol (evita logout por CSRF vía GET).
export async function GET(request: NextRequest) {
  const session = await getSession();
  const url = request.nextUrl.clone();
  url.search = '';
  if (session?.role) {
    url.pathname = `${BASE_PATH}/`;
    return NextResponse.redirect(url);
  }
  if (session) await createServerSupabaseClient(await cookies()).auth.signOut();
  url.pathname = `${BASE_PATH}/login`;
  url.search = '?error=sin-rol';
  return NextResponse.redirect(url);
}
