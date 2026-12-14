// Transcribed from docs/specs/rueda-emociones.md (pending validation by the psychologist).
export const EMOTION_WHEEL: readonly {
  basic: string;
  secondaries: readonly { name: string; tertiaries: readonly [string, string] }[];
}[] = [
  {
    basic: "Miedo",
    secondaries: [
      { name: "Herido", tertiaries: ["Devastado", "Apenado"] },
      { name: "Humillado", tertiaries: ["Ridiculizado", "Irrespetado"] },
      { name: "Rechazado", tertiaries: ["Perturbado", "Inadecuado"] },
      { name: "Sumiso", tertiaries: ["Insignificante", "Indignado"] },
      { name: "Inseguro", tertiaries: ["Inferior", "Pobre"] },
      { name: "Asustado", tertiaries: ["Espantado", "Aterrado"] },
    ],
  },
  {
    basic: "Ira",
    secondaries: [
      { name: "Amenazado", tertiaries: ["Inseguro", "Celoso"] },
      { name: "Odioso", tertiaries: ["Resentido", "Violado"] },
      { name: "Desquiciado", tertiaries: ["Enfurecido", "Rabioso"] },
      { name: "Agresivo", tertiaries: ["Provocado", "Hostil"] },
      { name: "Frustrado", tertiaries: ["Enfadado", "Irritado"] },
      { name: "Distante", tertiaries: ["Retraído", "Sospechoso"] },
    ],
  },
  {
    basic: "Disgusto",
    secondaries: [
      { name: "Crítico", tertiaries: ["Sarcástico", "Escéptico"] },
      { name: "Desaprobado", tertiaries: ["Sentencioso", "Aborrecido"] },
      { name: "Decepcionado", tertiaries: ["Repugnante", "Rebelado"] },
      { name: "Terrible", tertiaries: ["Repulsivo", "Detestable"] },
      { name: "Evasivo", tertiaries: ["Aversivo", "Indeciso"] },
      { name: "Culpable", tertiaries: ["Atormentado", "Avergonzado"] },
    ],
  },
  {
    basic: "Tristeza",
    secondaries: [
      { name: "Ansioso", tertiaries: ["Anhelante", "Abrumado"] },
      { name: "Abandonado", tertiaries: ["Ignorado", "Discriminado"] },
      { name: "Desesperado", tertiaries: ["Impotente", "Vulnerable"] },
      { name: "Deprimido", tertiaries: ["Inferior", "Vacío"] },
      { name: "Solitario", tertiaries: ["Abandonado", "Apartado"] },
      { name: "Aburrido", tertiaries: ["Apático", "Indiferente"] },
    ],
  },
  {
    basic: "Felicidad",
    secondaries: [
      { name: "Optimista", tertiaries: ["Inspirado", "Receptivo"] },
      { name: "Íntimo", tertiaries: ["Juguetón", "Sensible"] },
      { name: "Pacífico", tertiaries: ["Esperanzado", "Amoroso"] },
      { name: "Poderoso", tertiaries: ["Valiente", "Provocativo"] },
      { name: "Aceptado", tertiaries: ["Realizado", "Respetado"] },
      { name: "Orgulloso", tertiaries: ["Confiado", "Importante"] },
    ],
  },
  {
    basic: "Sorpresa",
    secondaries: [
      { name: "Jubiloso", tertiaries: ["Eufórico", "Liberado"] },
      { name: "Efusivo", tertiaries: ["Enérgico", "Inquieto"] },
      { name: "Asombrado", tertiaries: ["Pasmado", "Atónito"] },
      { name: "Confundido", tertiaries: ["Perplejo", "Desilusionado"] },
      { name: "Sorprendido", tertiaries: ["Consternado", "Impresionado"] },
      { name: "Interesado", tertiaries: ["Curioso", "Entretenido"] },
    ],
  },
];
