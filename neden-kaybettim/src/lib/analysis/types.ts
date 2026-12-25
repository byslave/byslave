import type { Square } from 'chess.js';

export type MoveClass = 'best' | 'good' | 'inaccuracy' | 'mistake' | 'blunder';

export type GamePhase = 'opening' | 'middlegame' | 'endgame';

/** Stockfish score stored from White's point of view. */
export type PositionEval = {
  centipawns: number | null;
  mateIn: number | null;
  bestMoveUci: string | null;
  depth: number;
};

export type AnalyzedMove = {
  ply: number;
  san: string;
  uci: string;
  color: 'w' | 'b';
  fenBefore: string;
  fenAfter: string;
  from: Square;
  to: Square;
  classification: MoveClass;
  /** Mover's win chance before the move, 0–100. */
  winPercentBefore: number;
  winPercentAfter: number;
  /** How many win-percent points the mover gave away. Negative means the score rose. */
  loss: number;
  bestMoveUci: string | null;
  bestMoveSan: string | null;
  phase: GamePhase;
  evalBefore: PositionEval;
  evalAfter: PositionEval;
};

export type Explanation = {
  summary: string;
  moments: { ply: number; text: string }[];
};
