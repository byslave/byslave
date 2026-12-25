import { describe, expect, it } from 'vitest';
import { istanbulDay } from './day';

describe('istanbulDay', () => {
  it('uses the Europe/Istanbul calendar, including after midnight there', () => {
    expect(istanbulDay(new Date('2026-12-21T20:00:00Z'))).toBe('2026-12-21');
    expect(istanbulDay(new Date('2026-12-21T21:30:00Z'))).toBe('2026-12-22');
  });
});
