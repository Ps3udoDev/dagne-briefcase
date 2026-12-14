import {
  generateTempPassword,
  type createAdminSupabaseClient,
} from '@psicoiris/database/server';

// Solo servidor: recibe el cliente service role. Llamar siempre tras requireStaffSession().
type AdminClient = ReturnType<typeof createAdminSupabaseClient>;

export type PatientAccessResult =
  | { ok: true; email: string; tempPassword: string }
  | { ok: false; error: string };

// El vínculo en user_roles lo escribe la server action (archivo 'use server') con este userId.
export type ProvisionResult =
  | { ok: true; email: string; tempPassword: string; userId: string }
  | { ok: false; error: string };

const PER_PAGE = 200;

async function findAuthUserIdByEmail(
  admin: AdminClient,
  email: string
): Promise<string | null> {
  // shortcut: recorre todas las páginas de Auth; volumen muy bajo. Si crece, usar una RPC por email.
  for (let page = 1; ; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: PER_PAGE });
    if (error) throw error;
    const match = data.users.find((u) => u.email?.toLowerCase() === email);
    if (match) return match.id;
    if (data.users.length < PER_PAGE) return null;
  }
}

export async function provisionPatientAccess(
  admin: AdminClient,
  { patientId, email: rawEmail }: { patientId: string; email: string }
): Promise<ProvisionResult> {
  const email = rawEmail.trim().toLowerCase();
  const existingId = await findAuthUserIdByEmail(admin, email);

  if (existingId) {
    const { data: role, error } = await admin
      .from('user_roles')
      .select('role, patient_id')
      .eq('user_id', existingId)
      .maybeSingle();
    if (error) throw error;
    if (role && role.role !== 'patient') {
      return { ok: false, error: 'Ese correo pertenece a una cuenta del equipo. Usa otro correo para el paciente.' };
    }
    if (role?.patient_id && role.patient_id !== patientId) {
      return { ok: false, error: 'Ese correo ya tiene acceso vinculado a otro paciente.' };
    }
  }

  // Un paciente, un acceso: evita un segundo login si su correo cambió.
  const { data: linked, error: linkedError } = await admin
    .from('user_roles')
    .select('user_id')
    .eq('patient_id', patientId);
  if (linkedError) throw linkedError;
  if (linked.some((r) => r.user_id !== existingId)) {
    return { ok: false, error: 'Este paciente ya tiene un acceso con otro correo.' };
  }

  const tempPassword = generateTempPassword();
  let userId = existingId;
  if (userId) {
    const { error } = await admin.auth.admin.updateUserById(userId, { password: tempPassword, email_confirm: true });
    if (error) throw error;
  } else {
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password: tempPassword,
      email_confirm: true,
    });
    if (error) throw error;
    userId = data.user.id;
  }


  return { ok: true, email, tempPassword, userId };
}
