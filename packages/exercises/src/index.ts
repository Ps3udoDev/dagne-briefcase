import type { z } from "zod";
import { emotionDiaryV1 } from "./emotion-diary/v1";

export * from "./emotion-diary/wheel";
export * from "./emotion-diary/v1";

export function getExerciseSchema(
  key: string,
  version: number,
  section: string,
): z.ZodType | null {
  if (key !== emotionDiaryV1.key || version !== emotionDiaryV1.version) return null;
  return Object.hasOwn(emotionDiaryV1.sections, section)
    ? (emotionDiaryV1.sections as Record<string, z.ZodType>)[section]!
    : null;
}
