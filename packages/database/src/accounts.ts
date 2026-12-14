import { randomInt } from 'node:crypto';

// Sin caracteres ambiguos (0, O, 1, l, I).
const UPPER = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const LOWER = 'abcdefghijkmnopqrstuvwxyz';
const DIGIT = '23456789';
const ALPHABET = UPPER + LOWER + DIGIT;
const LENGTH = 14;

const pick = (set: string) => set[randomInt(set.length)]!;

export function generateTempPassword(): string {
  const chars = [pick(UPPER), pick(LOWER), pick(DIGIT)];
  while (chars.length < LENGTH) chars.push(pick(ALPHABET));
  // Fisher-Yates para no dejar los 3 obligatorios al inicio.
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j]!, chars[i]!];
  }
  return chars.join('');
}
