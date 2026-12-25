import type { PositionEval } from '@/lib/analysis/types';

export function parseInfoLine(
  line: string,
): { depth: number; centipawns: number | null; mateIn: number | null } | null {
  if (!line.startsWith('info ') || line.includes(' lowerbound') || line.includes(' upperbound')) {
    return null;
  }
  const depth = line.match(/\bdepth (\d+)/);
  const cp = line.match(/\bscore cp (-?\d+)/);
  const mate = line.match(/\bscore mate (-?\d+)/);
  if (!depth || (!cp && !mate)) return null;
  return {
    depth: Number(depth[1]),
    centipawns: cp ? Number(cp[1]) : null,
    mateIn: mate ? Number(mate[1]) : null,
  };
}

export function parseBestMove(line: string): string | null {
  const match = line.match(/^bestmove\s+(\S+)/);
  if (!match || match[1] === '(none)') return null;
  return match[1].toLowerCase();
}

/** UCI scores are from the side to move. Store them from White's side. */
export function toWhiteEval(
  fen: string,
  score: { depth: number; centipawns: number | null; mateIn: number | null },
  bestMoveUci: string | null,
): PositionEval {
  const turn = fen.split(' ')[1];
  const flip = turn === 'b';
  return {
    depth: score.depth,
    centipawns: score.centipawns === null ? null : flip ? -score.centipawns : score.centipawns,
    mateIn: score.mateIn === null ? null : flip ? -score.mateIn : score.mateIn,
    bestMoveUci,
  };
}
