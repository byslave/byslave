import { Chess, type Square } from 'chess.js';

const PLANE = 64;
const HISTORY = 8;
const PLANES_PER_STEP = 13;
const AUX = HISTORY * PLANES_PER_STEP;

const PIECE_PLANE: Record<string, number> = { p: 0, n: 1, b: 2, r: 3, q: 4, k: 5 };

/**
 * Classical Leela input: 112 planes of 8×8, from the side to move.
 * `history` is oldest to newest and must end with the position being judged.
 * Missing history repeats the oldest position, except the starting position,
 * which stays empty the way a FEN-only Leela input does.
 */
export function encodeHistory(history: string[]): Float32Array {
  if (history.length === 0) throw new Error('Maia needs a position.');
  const planes = new Float32Array(112 * PLANE);
  const current = history[history.length - 1];
  if (!current) throw new Error('Maia needs a position.');
  const weAreBlack = sideToMove(current) === 'b';

  writeAux(planes, current, weAreBlack);

  const startFen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  for (let step = 0; step < HISTORY; step += 1) {
    const index = history.length - 1 - step;
    if (index < 0 && samePosition(history[0] ?? '', startFen)) break;
    const fen = history[Math.max(0, index)];
    if (!fen) break;
    const mirror = step % 2 === 1;
    writePieces(planes, step * PLANES_PER_STEP, fen, weAreBlack, mirror);
    if (repeated(history, Math.max(0, index))) {
      fill(planes, step * PLANES_PER_STEP + 12, 1);
    }
  }
  return planes;
}

export function mirrorSquare(square: string): string {
  const file = square[0];
  const rank = square[1];
  if (!file || !rank) return square;
  return `${file}${9 - Number(rank)}`;
}

function writeAux(planes: Float32Array, fen: string, weAreBlack: boolean) {
  const chess = new Chess(fen);
  const castle = chess.getCastlingRights(weAreBlack ? 'b' : 'w');
  const theirs = chess.getCastlingRights(weAreBlack ? 'w' : 'b');
  if (castle.q) fill(planes, AUX + 0, 1);
  if (castle.k) fill(planes, AUX + 1, 1);
  if (theirs.q) fill(planes, AUX + 2, 1);
  if (theirs.k) fill(planes, AUX + 3, 1);
  if (weAreBlack) fill(planes, AUX + 4, 1);
  const rule50 = Number(fen.split(' ')[4] ?? '0');
  fill(planes, AUX + 5, Number.isFinite(rule50) ? rule50 : 0);
  fill(planes, AUX + 7, 1);
}

function writePieces(
  planes: Float32Array,
  base: number,
  fen: string,
  weAreBlack: boolean,
  mirror: boolean,
) {
  const chess = new Chess(fen);
  for (const row of chess.board()) {
    for (const piece of row) {
      if (!piece) continue;
      const ours = piece.color === (weAreBlack ? 'b' : 'w');
      const plane = base + (ours ? 0 : 6) + (PIECE_PLANE[piece.type] ?? 0);
      const square = orient(piece.square, weAreBlack !== mirror);
      planes[plane * PLANE + squareIndex(square)] = 1;
    }
  }
}

function orient(square: Square, flip: boolean): string {
  return flip ? mirrorSquare(square) : square;
}

function squareIndex(square: string): number {
  const file = square.charCodeAt(0) - 97;
  const rank = Number(square[1]) - 1;
  return rank * 8 + file;
}

function fill(planes: Float32Array, plane: number, value: number) {
  planes.fill(value, plane * PLANE, plane * PLANE + PLANE);
}

function sideToMove(fen: string): 'w' | 'b' {
  return fen.split(' ')[1] === 'b' ? 'b' : 'w';
}

function samePosition(left: string, right: string): boolean {
  return left.split(' ').slice(0, 4).join(' ') === right.split(' ').slice(0, 4).join(' ');
}

function repeated(history: string[], index: number): boolean {
  const key = history[index]?.split(' ').slice(0, 4).join(' ');
  if (!key) return false;
  let seen = 0;
  for (let i = 0; i <= index; i += 1) {
    if (history[i]?.split(' ').slice(0, 4).join(' ') === key) seen += 1;
  }
  return seen >= 2;
}
