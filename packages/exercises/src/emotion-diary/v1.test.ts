import { describe, expect, it } from "vitest";
import { getExerciseSchema } from "../index";
import { EMOTION_WHEEL } from "./wheel";
import { EmotionPathSchema, EntryDateSchema, countByBasic, emotionDiaryV1 } from "./v1";

const entry = {
  place: "Casa",
  emotion: { basic: "Ira", secondary: "Frustrado", tertiary: "Irritado" },
  intensity: "alta",
  event: "e",
  body: "b",
  thoughts: "t",
  expression: "x",
  consequences: "c",
  after: "a",
};

describe("emotion diary v1", () => {
  it("accepts a full entry", () => {
    expect(emotionDiaryV1.sections.entry.safeParse(entry).success).toBe(true);
  });
  it("accepts basic-only emotion path", () => {
    expect(EmotionPathSchema.safeParse({ basic: "Ira" }).success).toBe(true);
  });
  it("rejects tertiary that is not under the chosen secondary", () => {
    expect(
      EmotionPathSchema.safeParse({ basic: "Ira", secondary: "Frustrado", tertiary: "Hostil" }).success,
    ).toBe(false);
  });
  it("rejects tertiary without secondary", () => {
    expect(EmotionPathSchema.safeParse({ basic: "Ira", tertiary: "Hostil" }).success).toBe(false);
  });
  it("rejects unknown basic", () => {
    expect(EmotionPathSchema.safeParse({ basic: "Nada" }).success).toBe(false);
  });
  it("rejects intensity 'extrema'", () => {
    expect(emotionDiaryV1.sections.entry.safeParse({ ...entry, intensity: "extrema" }).success).toBe(false);
  });
  it("EntryDateSchema rejects '2026-12-14T03:00:00Z'", () => {
    expect(EntryDateSchema.safeParse("2026-12-14T03:00:00Z").success).toBe(false);
    expect(EntryDateSchema.safeParse("2026-12-14").success).toBe(true);
  });
  it("countByBasic counts entries only", () => {
    const e = (basic: string) => ({ section: "entry", data: { emotion: { basic } } });
    expect(
      countByBasic([
        e("Ira"),
        e("Ira"),
        e("Miedo"),
        { section: "reflection_emotion", data: { basic: "Ira" } },
      ]),
    ).toEqual({ Ira: 2, Miedo: 1 });
  });
  it("getExerciseSchema returns null for unknown version/section", () => {
    expect(getExerciseSchema("emotion-diary", 2, "entry")).toBeNull();
    expect(getExerciseSchema("emotion-diary", 1, "nope")).toBeNull();
    expect(getExerciseSchema("emotion-diary", 1, "entry")).not.toBeNull();
  });
  it("getExerciseSchema rejects inherited keys", () => {
    for (const k of ["constructor", "__proto__", "toString"])
      expect(getExerciseSchema("emotion-diary", 1, k)).toBeNull();
  });
  it("EMOTION_WHEEL has 6 basics with 6 secondaries each", () => {
    expect(EMOTION_WHEEL).toHaveLength(6);
    for (const b of EMOTION_WHEEL) expect(b.secondaries).toHaveLength(6);
  });
});
