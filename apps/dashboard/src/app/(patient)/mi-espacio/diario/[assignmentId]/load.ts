import { cookies } from 'next/headers';
import { notFound } from 'next/navigation';
import { z } from 'zod';
import { createServerSupabaseClient } from '@psicoiris/database/server';
import { emotionDiaryV1 } from '@psicoiris/exercises';
import { requirePatientSession } from '@/lib/auth';

/** Carga la asignación del paciente con sesión; inexistente o ajena (RLS → null) da 404. */
export async function loadDiaryAssignment(assignmentId: string) {
  await requirePatientSession();
  if (!z.uuid().safeParse(assignmentId).success) notFound();

  const supabase = createServerSupabaseClient(await cookies());
  const { data: assignment } = await supabase
    .from('exercise_assignments')
    .select('id, exercise_key, exercise_version, min_days, status')
    .eq('id', assignmentId)
    .maybeSingle();
  if (!assignment || assignment.exercise_key !== emotionDiaryV1.key) notFound();

  return { supabase, assignment };
}
