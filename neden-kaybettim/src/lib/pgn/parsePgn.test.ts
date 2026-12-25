import { describe, expect, it } from 'vitest';
import { fenAt, kingInCheck, moveAt, parsePgn } from './parsePgn';

const SCHOLARS_MATE = `[Event "Örnek parti"]
[Site "Neden Kaybettim"]
[Date "2024.01.01"]
[White "Örnek Beyaz"]
[Black "Örnek Siyah"]
[Result "1-0"]

1. e4 e5 2. Qh5 Nc6 3. Bc4 Nf6 4. Qxf7# 1-0
`;

describe('parsePgn', () => {
  it('reads headers and the main line of a finished game', () => {
    const parsed = parsePgn(SCHOLARS_MATE);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    expect(parsed.game.white).toBe('Örnek Beyaz');
    expect(parsed.game.black).toBe('Örnek Siyah');
    expect(parsed.game.event).toBe('Örnek parti');
    expect(parsed.game.date).toBe('2024.01.01');
    expect(parsed.game.result).toBe('1-0');
    expect(parsed.game.moves.map((move) => move.san)).toEqual([
      'e4',
      'e5',
      'Qh5',
      'Nc6',
      'Bc4',
      'Nf6',
      'Qxf7#',
    ]);
    expect(parsed.game.extraGamesOmitted).toBe(false);
    expect(kingInCheck(fenAt(parsed.game, parsed.game.moves.length))).toBe('e8');
    expect(kingInCheck(parsed.game.startFen)).toBeNull();
  });

  it('keeps castling squares and promotion moves', () => {
    const parsed = parsePgn(
      '1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O d5 6. exd5 e4 7. Re1 b5',
    );
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    const castle = parsed.game.moves.find((move) => move.san === 'O-O');
    expect(castle).toMatchObject({ from: 'e1', to: 'g1', color: 'w' });

    const promoted = parsePgn('1. e4 d5 2. exd5 c6 3. dxc6 Nf6 4. cxb7 Nc6 5. bxa8=Q');
    expect(promoted.ok).toBe(true);
    if (!promoted.ok) return;
    expect(promoted.game.moves.at(-1)).toMatchObject({
      san: 'bxa8=Q',
      from: 'b7',
      to: 'a8',
    });
  });

  it('follows the main line when a variation is written in the text', () => {
    const parsed = parsePgn('1. e4 e5 (1... c5) 2. Nf3 {geliştirme} Nc6');
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.game.moves.map((move) => move.san)).toEqual(['e4', 'e5', 'Nf3', 'Nc6']);
  });

  it('opens only the first game when several are pasted', () => {
    const parsed = parsePgn(`[Event "Bir"]

1. e4 e5 1-0

[Event "Iki"]

1. d4 d5 1-0
`);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.game.event).toBe('Bir');
    expect(parsed.game.moves.map((move) => move.san)).toEqual(['e4', 'e5']);
    expect(parsed.game.extraGamesOmitted).toBe(true);
  });

  it('hides placeholder headers chess.js inserts for missing tags', () => {
    const parsed = parsePgn('1. e4 e5 *');
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.game.white).toBe('');
    expect(parsed.game.black).toBe('');
    expect(parsed.game.event).toBe('');
    expect(parsed.game.date).toBe('');
    expect(parsed.game.result).toBe('*');
  });

  it('rejects empty text, a header with no moves, and an illegal move', () => {
    expect(parsePgn('   ')).toEqual({ ok: false, error: 'empty' });
    expect(parsePgn('\uFEFF')).toEqual({ ok: false, error: 'empty' });
    expect(parsePgn('[Event "X"]\n[White "A"]\n[Black "B"]\n\n*')).toEqual({
      ok: false,
      error: 'no-moves',
    });
    expect(parsePgn('1. e4 e5 2. Qh5 Nf3')).toEqual({ ok: false, error: 'invalid' });
    expect(parsePgn('bu bir parti değil')).toEqual({ ok: false, error: 'invalid' });
  });

  it('rejects a paste that is far too long for one game', () => {
    expect(parsePgn(`${'1. e4 e5 '.repeat(80_000)}`)).toEqual({ ok: false, error: 'too-long' });
  });

  it('walks the stored positions ply by ply', () => {
    const parsed = parsePgn(SCHOLARS_MATE);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    expect(fenAt(parsed.game, 0)).toBe(parsed.game.startFen);
    expect(moveAt(parsed.game, 0)).toBeNull();
    expect(moveAt(parsed.game, 1)?.san).toBe('e4');
    expect(fenAt(parsed.game, 1)).toBe(parsed.game.moves[0]?.fen);
    expect(fenAt(parsed.game, 99)).toBe(parsed.game.moves.at(-1)?.fen);
  });
});
