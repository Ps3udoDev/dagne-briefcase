'use server';

import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import {
  createAdminSupabaseClient,
  createServerSupabaseClient,
} from '@psicoiris/database/server';
import { emotionDiaryV1 } from '@psicoiris/exercises';
import { requireStaffSession } from '@/lib/auth';
import { provisionPatientAccess, type PatientAccessResult } from '@/lib/patient-access';

type ActionResult = { ok: true } | { ok: false; error: string };

const blankToUndefined = (v: unknown) =>
  typeof v === 'string' && v.trim() !== '' ? v.trim() : undefined;

const PatientSchema = z
  .object({
    full_name: z.string().trim().min(1, 'Indica el nombre completo.').max(200),
    email: z.preprocess(
      (v) => blankToUndefined(v)?.toLowerCase(),
      z.email('El correo no es válido.').max(254).optional()
    ),
    phone: z.preprocess(blankToUndefined, z.string().max(40).optional()),
  })
  .refine((v) => v.email || v.phone, {
    message: 'Indica al menos un correo o un teléfono.',
    path: ['email'],
  });

const PatientIdSchema = z.uuid();

export async function createPatientAction(formData: FormData): Promise<ActionResult> {
  const user = await requireStaffSession();

  const parsed = PatientSchema.safeParse({
    full_name: formData.get('full_name') ?? '',
    email: formData.get('email'),
    phone: formData.get('phone'),
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Datos inválidos.' };
  }

  const supabase = createServerSupabaseClient(await cookies());
  const { data, error } = await supabase
    .from('patients')
    .insert({
      owner_id: user.id,
      full_name: parsed.data.full_name,
      email: parsed.data.email ?? null,
      phone: parsed.data.phone ?? null,
    })
    .select('id')
    .single();
  if (error) {
    return {
      ok: false,
      error:
        error.code === '23505'
          ? 'Ya existe un paciente con ese correo.'
          : 'No se pudo registrar al paciente.',
    };
  }

  revalidatePath('/pacientes');
  redirect(`/pacientes/${data.id}`);
}

export async function createPatientAccessAction(
  patientId: string
): Promise<PatientAccessResult> {
  await requireStaffSession();

  const id = PatientIdSchema.safeParse(patientId);
  if (!id.success) return { ok: false, error: 'Paciente no válido.' };

  const supabase = createServerSupabaseClient(await cookies());
  const { data: patient } = await supabase
    .from('patients')
    .select('id, email')
    .eq('id', id.data)
    .maybeSingle();
  if (!patient) return { ok: false, error: 'No se encontró al paciente.' };
  if (!patient.email) {
    return { ok: false, error: 'El paciente necesita un correo para tener acceso.' };
  }

  try {
    const admin = createAdminSupabaseClient();
    const result = await provisionPatientAccess(admin, {
      patientId: patient.id,
      email: patient.email,
    });
    if (!result.ok) return result;

    const { error: upsertError } = await admin.from('user_roles').upsert(
      { user_id: result.userId, role: 'patient', patient_id: patient.id, must_change_password: true },
      { onConflict: 'user_id' }
    );
    if (upsertError) throw upsertError;

    revalidatePath(`/pacientes/${patient.id}`);
    return { ok: true, email: result.email, tempPassword: result.tempPassword };
  } catch {
    return { ok: false, error: 'No se pudo crear el acceso. Intenta nuevamente.' };
  }
}

export async function assignExerciseAction(
  patientId: string,
  exerciseKey: 'emotion-diary'
): Promise<ActionResult> {
  const user = await requireStaffSession();

  const parsed = z
    .object({ patientId: PatientIdSchema, exerciseKey: z.literal(emotionDiaryV1.key) })
    .safeParse({ patientId, exerciseKey });
  if (!parsed.success) return { ok: false, error: 'Datos inválidos.' };

  const supabase = createServerSupabaseClient(await cookies());
  const { count } = await supabase
    .from('exercise_assignments')
    .select('id', { count: 'exact', head: true })
    .eq('patient_id', parsed.data.patientId)
    .eq('exercise_key', parsed.data.exerciseKey)
    .eq('status', 'activa');
  if (count) return { ok: false, error: 'El paciente ya tiene este ejercicio activo.' };

  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Guayaquil' }).format(
    new Date()
  );
  const { error } = await supabase.from('exercise_assignments').insert({
    patient_id: parsed.data.patientId,
    exercise_key: parsed.data.exerciseKey,
    exercise_version: emotionDiaryV1.version,
    assigned_by: user.id,
    starts_on: today,
    min_days: 10,
  });
  if (error) return { ok: false, error: 'No se pudo asignar el ejercicio.' };

  revalidatePath(`/pacientes/${parsed.data.patientId}`);
  return { ok: true };
}
