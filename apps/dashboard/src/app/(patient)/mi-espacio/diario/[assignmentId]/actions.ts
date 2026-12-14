'use server';

import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { createServerSupabaseClient } from '@psicoiris/database/server';
import { EntryDateSchema, getExerciseSchema } from '@psicoiris/exercises';
import { requirePatientSession } from '@/lib/auth';

type ActionResult = { ok: true } | { ok: false; error: string };

const SaveInputSchema = z.object({
  assignmentId: z.uuid(),
  entryId: z.uuid().optional(),
  section: z.string(),
  entryDate: EntryDateSchema,
  data: z.unknown(),
});

export async function saveEntryAction(input: {
  assignmentId: string;
  entryId?: string;
  section: string;
  entryDate: string;
  data: unknown;
}): Promise<ActionResult> {
  const session = await requirePatientSession();
  if (!session.patientId) return { ok: false, error: 'Tu cuenta no está vinculada a un paciente.' };

  const parsed = SaveInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: 'Datos inválidos.' };
  const { assignmentId, entryId, section, entryDate } = parsed.data;

  const supabase = createServerSupabaseClient(await cookies());
  // RLS: el paciente solo ve sus propias asignaciones.
  const { data: assignment } = await supabase
    .from('exercise_assignments')
    .select('id, exercise_key, exercise_version, status')
    .eq('id', assignmentId)
    .maybeSingle();
  if (!assignment) return { ok: false, error: 'No encontramos este diario.' };

  const schema = getExerciseSchema(assignment.exercise_key, assignment.exercise_version, section);
  if (!schema) return { ok: false, error: 'Sección no válida.' };
  const data = schema.safeParse(parsed.data.data);
  if (!data.success) return { ok: false, error: 'Revisa tus respuestas: falta alguna o es demasiado larga.' };

  const row = { entry_date: entryDate, data: data.data, schema_version: assignment.exercise_version };

  if (entryId) {
    const { data: updated, error } = await supabase
      .from('exercise_entries')
      .update(row)
      .eq('id', entryId)
      .eq('assignment_id', assignmentId)
      .eq('section', section)
      .select('id');
    if (error || !updated?.length) return { ok: false, error: 'No se pudo guardar el registro.' };
  } else {
    // Cerrado = terminó el autorregistro; las reflexiones se escriben justo después (PDF, paso 2).
    if (assignment.status === 'cerrada' && section === 'entry') {
      return { ok: false, error: 'Este diario está cerrado y ya no admite registros nuevos.' };
    }
    const { error } = await supabase.from('exercise_entries').insert({
      ...row,
      assignment_id: assignmentId,
      patient_id: session.patientId,
      section,
    });
    if (error) return { ok: false, error: 'No se pudo guardar el registro.' };
  }

  revalidatePath('/mi-espacio', 'layout');
  return { ok: true };
}

export async function setEntrySharedAction(entryId: string, shared: boolean): Promise<ActionResult> {
  await requirePatientSession();
  const parsed = z.object({ entryId: z.uuid(), shared: z.boolean() }).safeParse({ entryId, shared });
  if (!parsed.success) return { ok: false, error: 'Datos inválidos.' };

  const supabase = createServerSupabaseClient(await cookies());
  const { data, error } = await supabase
    .from('exercise_entries')
    .update({ shared_at: parsed.data.shared ? new Date().toISOString() : null })
    .eq('id', parsed.data.entryId)
    .select('id');
  if (error || !data?.length) return { ok: false, error: 'No se pudo cambiar la privacidad del registro.' };

  revalidatePath('/mi-espacio', 'layout');
  return { ok: true };
}

export async function deleteEntryAction(entryId: string): Promise<ActionResult> {
  await requirePatientSession();
  const id = z.uuid().safeParse(entryId);
  if (!id.success) return { ok: false, error: 'Datos inválidos.' };

  const supabase = createServerSupabaseClient(await cookies());
  const { data, error } = await supabase.from('exercise_entries').delete().eq('id', id.data).select('id');
  if (error || !data?.length) return { ok: false, error: 'No se pudo eliminar el registro.' };

  revalidatePath('/mi-espacio', 'layout');
  return { ok: true };
}
