import { describe, expect, it } from 'vitest';
import { generateTempPassword } from './accounts';

describe('generateTempPassword', () => {
  it('length is 14', () => {
    expect(generateTempPassword()).toHaveLength(14);
  });

  it('200 samples are unique', () => {
    const set = new Set(Array.from({ length: 200 }, generateTempPassword));
    expect(set.size).toBe(200);
  });

  it('each sample has upper, lower, digit and no 0O1lI', () => {
    for (let i = 0; i < 200; i++) {
      const p = generateTempPassword();
      expect(p).toMatch(/[A-Z]/);
      expect(p).toMatch(/[a-z]/);
      expect(p).toMatch(/[0-9]/);
      expect(p).not.toMatch(/[0O1lI]/);
    }
  });
});
