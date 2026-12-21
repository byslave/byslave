/**
 * Contracts for the engines added in later phases.
 * Phase 1 does not construct either engine. The review screen only replays a PGN.
 *
 * EvaluationEngine is the objective engine (Stockfish, phase 2).
 * HumanMoveEngine is the human-move model (Maia, phase 3).
 * Both are meant to run inside Web Workers so the page stays responsive.
 */

export type Evaluation = {
  fen: string;
  /** Centipawns from White's point of view. Null when the score is a forced mate. */
  centipawns: number | null;
  /** Positive when White forces mate, negative when Black does. */
  mateIn: number | null;
  bestMoveUci: string | null;
  depth: number;
};

export interface EvaluationEngine {
  evaluate(
    fen: string,
    depth: number,
    onProgress?: (depthReached: number) => void,
  ): Promise<Evaluation>;
  stop(): void;
}

export type HumanMove = {
  uci: string;
  /** Share of the model's policy, from 0 to 1, after illegal moves are removed. */
  probability: number;
};

export interface HumanMoveEngine {
  /** `rating` is a Maia bracket such as 1100 or 1500. */
  predict(fen: string, rating: number): Promise<HumanMove[]>;
}
