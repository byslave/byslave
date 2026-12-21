import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { parsePgn } from '@/lib/pgn/parsePgn';
import { analyzeGame, explainMoments, explainMove, pickCritical } from './report';
import { classifyLoss, whiteWinPercent } from './score';
import type { PositionEval } from './types';
import { sanInTurkish } from './turkish';
import { parseBestMove, parseInfoLine, toWhiteEval } from '@/lib/engines/uci';

const quiet: PositionEval = { centipawns: 20, mateIn: null, bestMoveUci: 'e2e4', depth: 14 };
const crushed: PositionEval = { centipawns: 900, mateIn: null, bestMoveUci: 'h5f7', depth: 14 };
const mate: PositionEval = { centipawns: null, mateIn: 1, bestMoveUci: 'h5f7', depth: 14 };

describe('win percent and classes', () => {
  it('treats an even position as about 50 and a crush as almost won', () => {
    expect(whiteWinPercent(0, null)).toBeCloseTo(50, 0);
    expect(whiteWinPercent(800, null)).toBeGreaterThan(90);
    expect(whiteWinPercent(null, 1)).toBeGreaterThan(95);
    expect(whiteWinPercent(null, -1)).toBeLessThan(5);
  });

  it('uses the Lichess cutoffs and keeps the engine move as best', () => {
    expect(classifyLoss(5, false)).toBe('good');
    expect(classifyLoss(15, false)).toBe('inaccuracy');
    expect(classifyLoss(25, false)).toBe('mistake');
    expect(classifyLoss(40, false)).toBe('blunder');
    expect(classifyLoss(40, true)).toBe('best');
  });

  it('reads UCI lines and flips Black-to-move scores onto White', () => {
    expect(parseInfoLine('info depth 12 score cp 34 pv e2e4')).toEqual({
      depth: 12,
      centipawns: 34,
      mateIn: null,
    });
    expect(parseInfoLine('info depth 8 score cp 10 lowerbound')).toBeNull();
    expect(parseBestMove('bestmove e2e4 ponder e7e5')).toBe('e2e4');
    expect(parseBestMove('bestmove (none)')).toBeNull();
    const blackFen = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1';
    expect(
      toWhiteEval(blackFen, { depth: 10, centipawns: 30, mateIn: null }, 'e7e5'),
    ).toMatchObject({
      centipawns: -30,
      bestMoveUci: 'e7e5',
    });
  });
});

describe('analyzeGame', () => {
  it('marks the move that allows mate as a blunder and explains only real moves', () => {
    const parsed = parsePgn('1. e4 e5 2. Qh5 Nc6 3. Bc4 Nf6 4. Qxf7#');
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    const start = new Chess();
    const evals: PositionEval[] = [quiet];
    for (const move of parsed.game.moves) {
      start.move(move.san);
      if (move.san === 'Bc4') evals.push({ ...quiet, bestMoveUci: 'g8e7' });
      else if (move.san === 'Nf6') evals.push(crushed);
      else evals.push(quiet);
    }
    evals[evals.length - 1] = mate;

    const moves = analyzeGame(parsed.game, evals);
    const nf6 = moves.find((move) => move.san === 'Nf6');
    expect(nf6?.classification).toBe('blunder');
    expect(nf6?.bestMoveSan).toBeTruthy();

    const moments = pickCritical(moves, 'b');
    expect(moments.some((move) => move.san === 'Nf6')).toBe(true);
    expect(moments.length).toBeLessThanOrEqual(5);

    const text = explainMove(moments[0] ?? nf6!);
    expect(text).toContain('Siyah');
    expect(text).not.toContain('Ke5');
    const explanation = explainMoments(moments, { side: 'b', result: '1-0' });
    expect(explanation.summary).toContain('Kaybın');
    expect(explanation.moments.every((moment) => moment.text.length > 20)).toBe(true);
  });
});

describe('sanInTurkish', () => {
  it('names the piece in Turkish', () => {
    expect(sanInTurkish('Nf6')).toContain('At');
    expect(sanInTurkish('Qxf7#')).toContain('mat');
    expect(sanInTurkish('O-O')).toBe('kısa rok');
  });
});
