// Preguntas del «Diario de emociones» de la psicóloga (PDF, págs. 4 y 34-40), adaptadas a tú.
// Única fuente de textos: la usan el asistente, los formularios y las tarjetas de lectura.

export const ENTRY_QUESTIONS = {
  entryDate: 'Fecha',
  place: 'Lugar',
  emotion: '¿Qué emoción sentiste?',
  intensity: 'Intensidad (baja, media o alta)',
  event: '¿Qué acontecimiento originó esta emoción?',
  body: '¿Qué sensaciones notaste en tu cuerpo?',
  thoughts: '¿Qué pensaste o qué te dijiste a ti mismo/a?',
  expression: '¿Cómo expresaste la emoción? ¿La dejaste sin expresar?',
  consequences: '¿Qué consecuencias tuvo tu forma de responder?',
  after: '¿Cómo te sentiste tras tu reacción y sus consecuencias?',
} as const;

export const EMOTION_REFLECTION_QUESTIONS = {
  basic: '¿Qué emoción básica sentiste?',
  perceived_frequency: '¿Con qué frecuencia la sentiste?',
  allowed_expression: '¿Te permitiste expresarla?',
  feeling: '¿Cómo te sentiste después de expresarla o de no expresarla?',
  insight: '¿De qué te das cuenta?',
} as const;

export const SUBJECT_REFLECTION_QUESTIONS = {
  subject: { person: '¿Con qué persona te ocurre?', situation: '¿En qué situación te ocurre?' },
  feeling: '¿Cómo te sientes habitualmente?',
  body_location: '¿Dónde lo notas en tu cuerpo?',
  recurring_thoughts: '¿Qué pensamientos recurrentes tienes?',
  insight: '¿De qué te das cuenta?',
} as const;

export const FREQUENCY_OPTIONS: [value: string, label: string][] = [
  ['mucho', 'Mucho'],
  ['normal', 'Normal'],
  ['poco', 'Poco'],
  ['nunca', 'Nunca'],
];

export const EXPRESSION_OPTIONS: [value: string, label: string][] = [
  ['si', 'Sí'],
  ['a_veces', 'A veces'],
  ['no', 'No'],
];
