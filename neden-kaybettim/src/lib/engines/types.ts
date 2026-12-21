/**
 * Engine contracts.
 *
 * Stockfish is the EvaluationEngine, running in a Web Worker
 * (`stockfishEngine.ts`) so the page stays responsive.
 * HumanMoveEngine is the seam for a human-move model. It is not wired:
 * a wrong human move is worse than leaving that comparison out.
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
