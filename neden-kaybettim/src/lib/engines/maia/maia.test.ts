import { describe, expect, it } from 'vitest';
import { encodeHistory, mirrorSquare } from './encode';
import { rankPolicy } from './policy';
import { MAIA_MOVES } from './vocabulary';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

describe('Maia encoding', () => {
  it('keeps the published move order and mirrors ranks', () => {
    expect(MAIA_MOVES).toHaveLength(1858);
    expect(MAIA_MOVES.indexOf('e2e4')).toBe(322);
    expect(mirrorSquare('e2')).toBe('e7');
  });

  it('puts the starting pawns on the side-to-move planes', () => {
    const planes = encodeHistory([START]);
    expect(planes).toHaveLength(112 * 64);
    // White pawn on e2 is plane 0, square index 12.
    expect(planes[12]).toBe(1);
    // Black pawn on e7 is plane 6.
    expect(planes[6 * 64 + 52]).toBe(1);
    // Edge plane is filled.
    expect(planes[111 * 64]).toBe(1);
  });

  it('ranks a legal move from policy logits and drops illegal ones', () => {
    const policy = new Float32Array(1858).fill(-20);
    const e4 = MAIA_MOVES.indexOf('e2e4');
    const d4 = MAIA_MOVES.indexOf('d2d4');
    policy[e4] = 4;
    policy[d4] = 2;
    const ranked = rankPolicy(START, policy);
    expect(ranked[0]?.uci).toBe('e2e4');
    expect(ranked[1]?.uci).toBe('d2d4');
    expect(ranked.every((move) => move.uci !== 'e2e5')).toBe(true);
  });
});
