/**
 * One place for the numbers the review uses.
 *
 * Move classes follow Lichess: a move is an inaccuracy, mistake, or blunder when
 * the mover's win chance (0–100) falls by more than 10, 20, or 30 points.
 * That curve is Lichess WinPercent (`50 + 50 * (2 / (1 + exp(-0.00368208 * cp)) - 1)`).
 * A move the engine itself chooses is "best" even if the displayed score wiggles.
 *
 * Depth 14 is the review depth. Each position also stops after moveTimeMs so a
 * long game cannot freeze the page. Stockfish Lite (single thread) is stronger
 * than any club player at this depth.
 */
export const analysisConfig = {
  depth: 14,
  moveTimeMs: 1000,
  criticalMomentCount: 5,
  /** Win-percent points. Same cutoffs Lichess uses in Advice. */
  inaccuracyAt: 10,
  mistakeAt: 20,
  blunderAt: 30,
  /** Opening lasts this many plies, unless the position is already an endgame. */
  openingPlies: 20,
  /**
   * Endgame when queens are gone and the remaining material is at most this,
   * or when all material (queen = 9 … pawn = 1, kings ignored) is at most 14.
   */
  endgameMaterialWithoutQueens: 20,
  endgameMaterial: 14,
} as const;

export const planConfig = {
  freeDailyReviews: 2,
} as const;

export type PlayerPlan = 'free' | 'paid';
