import { Chess } from 'chess.js';
import { analysisConfig } from '@/config/analysis';
import type { GamePhase, MoveClass, PositionEval } from './types';

/** Lichess win chance for White, from 0 to 100. */
export function whiteWinPercent(centipawns: number | null, mateIn: number | null): number {
  const cp = mateIn === null ? (centipawns ?? 0) : mateToCentipawns(mateIn);
  const clamped = Math.max(-1000, Math.min(1000, cp));
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * clamped)) - 1);
}

export function moverWinPercent(evaluation: PositionEval, color: 'w' | 'b'): number {
  const white = whiteWinPercent(evaluation.centipawns, evaluation.mateIn);
  return color === 'w' ? white : 100 - white;
}

export function classifyLoss(loss: number, playedBest: boolean): MoveClass {
  if (playedBest) return 'best';
  if (loss > analysisConfig.blunderAt) return 'blunder';
  if (loss > analysisConfig.mistakeAt) return 'mistake';
  if (loss > analysisConfig.inaccuracyAt) return 'inaccuracy';
  return 'good';
}

export function gamePhase(fen: string, ply: number): GamePhase {
  const material = materialCount(fen);
  if (
    (material.queens === 0 && material.total <= analysisConfig.endgameMaterialWithoutQueens) ||
    material.total <= analysisConfig.endgameMaterial
  ) {
    return 'endgame';
  }
  if (ply <= analysisConfig.openingPlies) return 'opening';
  return 'middlegame';
}

export function uciToSan(fen: string, uci: string): string | null {
  if (!/^[a-h][1-8][a-h][1-8][nbrq]?$/.test(uci)) return null;
  try {
    const chess = new Chess(fen);
    const promotion = uci.length > 4 ? uci.slice(4) : undefined;
    const move = chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion });
    return move.san;
  } catch {
    return null;
  }
}

export function formatEval(evaluation: PositionEval): string {
  if (evaluation.mateIn !== null) {
    const moves = Math.abs(evaluation.mateIn);
    return evaluation.mateIn > 0 ? `Beyaz ${moves} hamlede mat` : `Siyah ${moves} hamlede mat`;
  }
  if (evaluation.centipawns === null) return 'Puan yok';
  const pawns = evaluation.centipawns / 100;
  const sign = pawns > 0 ? '+' : '';
  return `${sign}${pawns.toFixed(1)}`;
}

function mateToCentipawns(mateIn: number): number {
  const magnitude = 1000 - Math.min(Math.abs(mateIn), 100);
  return mateIn > 0 ? magnitude : -magnitude;
}

function materialCount(fen: string): { total: number; queens: number } {
  const chess = new Chess(fen);
  let total = 0;
  let queens = 0;
  for (const row of chess.board()) {
    for (const piece of row) {
      if (!piece || piece.type === 'k') continue;
      const value = { p: 1, n: 3, b: 3, r: 5, q: 9 }[piece.type];
      total += value;
      if (piece.type === 'q') queens += 1;
    }
  }
  return { total, queens };
}
