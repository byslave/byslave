import { Chess } from 'chess.js';
import { mirrorSquare } from './encode';
import { MAIA_MOVES } from './vocabulary';

export type MaiaChoice = {
  uci: string;
  probability: number;
};

const INDEX = new Map(MAIA_MOVES.map((move, index) => [move, index]));

/** Turns a policy vector into legal moves, strongest first. */
export function rankPolicy(fen: string, policy: ArrayLike<number>): MaiaChoice[] {
  const chess = new Chess(fen);
  const black = chess.turn() === 'b';
  const legal = chess.moves({ verbose: true });
  const scored: { uci: string; logit: number }[] = [];

  for (const move of legal) {
    const uci = `${move.from}${move.to}${move.promotion ?? ''}`;
    const vocab = vocabMove(uci, black);
    const index = INDEX.get(vocab);
    if (index === undefined) continue;
    const logit = policy[index];
    if (typeof logit !== 'number' || !Number.isFinite(logit)) continue;
    scored.push({ uci, logit });
  }

  if (scored.length === 0) return [];
  const max = Math.max(...scored.map((item) => item.logit));
  const weights = scored.map((item) => Math.exp(item.logit - max));
  const total = weights.reduce((sum, value) => sum + value, 0);
  return scored
    .map((item, index) => ({
      uci: item.uci,
      probability: total === 0 ? 0 : (weights[index] ?? 0) / total,
    }))
    .sort((a, b) => b.probability - a.probability);
}

function vocabMove(uci: string, black: boolean): string {
  const oriented = black
    ? `${mirrorSquare(uci.slice(0, 2))}${mirrorSquare(uci.slice(2, 4))}${uci.slice(4)}`
    : uci;
  // The vocabulary stores a knight promotion as the bare pawn move.
  if (oriented.endsWith('n')) return oriented.slice(0, 4);
  return oriented;
}
