import { z } from "zod";
import { EMOTION_WHEEL } from "./wheel";

export const EmotionPathSchema = z
  .object({
    basic: z.string(),
    secondary: z.string().optional(),
    tertiary: z.string().optional(),
  })
  .refine(({ basic, secondary, tertiary }) => {
    const b = EMOTION_WHEEL.find((x) => x.basic === basic);
    if (!b) return false;
    if (!secondary) return !tertiary;
    const s = b.secondaries.find((x) => x.name === secondary);
    if (!s) return false;
    return !tertiary || s.tertiaries.includes(tertiary);
  }, "Invalid emotion path");

export const EntryDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

const text = z.string().min(1).max(2000);

const entry = z.object({
  place: z.string().max(200),
  emotion: EmotionPathSchema,
  intensity: z.enum(["baja", "media", "alta"]),
  event: text,
  body: text.optional(),
  thoughts: text,
  expression: text,
  consequences: text,
  after: text.optional(),
});

const reflection_emotion = z.object({
  basic: z.string(),
  perceived_frequency: z.enum(["mucho", "normal", "poco", "nunca"]),
  allowed_expression: z.enum(["si", "a_veces", "no"]),
  feeling: text,
  insight: text,
});

const reflection_subject = z.object({
  subject: text,
  feeling: text,
  body_location: text,
  recurring_thoughts: text,
  insight: text,
});

export const emotionDiaryV1 = {
  key: "emotion-diary",
  version: 1,
  sections: {
    entry,
    reflection_emotion,
    reflection_person: reflection_subject,
    reflection_situation: reflection_subject,
  },
} as const;

export function countByBasic(
  entries: { section: string; data: unknown }[],
): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const e of entries) {
    if (e.section !== "entry") continue;
    const basic = (e.data as { emotion?: { basic?: string } })?.emotion?.basic;
    if (basic) counts[basic] = (counts[basic] ?? 0) + 1;
  }
  return counts;
}
