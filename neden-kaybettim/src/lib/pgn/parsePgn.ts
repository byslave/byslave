import { Chess, type Square } from 'chess.js';

export type PgnErrorCode = 'empty' | 'too-long' | 'invalid' | 'no-moves';

export type ParsedMove = {
  ply: number;
  san: string;
  color: 'w' | 'b';
  from: Square;
  to: Square;
  fen: string;
  /** Present when the move promotes, for example `q`. */
  promotion?: string;
};

export type ParsedGame = {
  white: string;
  black: string;
  result: string;
  event: string;
  site: string;
  date: string;
  startFen: string;
  moves: ParsedMove[];
  /** True when the paste contained more than one game. Only the first is kept. */
  extraGamesOmitted: boolean;
};

export type ParseResult = { ok: true; game: ParsedGame } | { ok: false; error: PgnErrorCode };

const MAX_PGN_CHARS = 500_000;

const PLACEHOLDER_HEADERS = new Set(['', '?', '????.??.??']);

export function parsePgn(input: string): ParseResult {
  const trimmed = input.replace(/^\uFEFF/, '').trim();
  if (!trimmed) return { ok: false, error: 'empty' };
  if (trimmed.length > MAX_PGN_CHARS) return { ok: false, error: 'too-long' };

  const { pgn, extraGamesOmitted } = takeFirstGame(trimmed);
  const chess = new Chess();

  try {
    chess.loadPgn(pgn);
  } catch {
    return { ok: false, error: 'invalid' };
  }

  const history = chess.history({ verbose: true });
  if (history.length === 0) return { ok: false, error: 'no-moves' };

  const headers = chess.getHeaders();
  const moves = history.map((move, index) => ({
    ply: index + 1,
    san: move.san,
    color: move.color,
    from: move.from,
    to: move.to,
    fen: move.after,
    ...(move.promotion ? { promotion: move.promotion } : {}),
  }));

  return {
    ok: true,
    game: {
      white: cleanHeader(headers.White),
      black: cleanHeader(headers.Black),
      result: cleanResult(headers.Result),
      event: cleanHeader(headers.Event),
      site: cleanHeader(headers.Site),
      date: cleanHeader(headers.Date),
      startFen: history[0]?.before ?? chess.fen(),
      moves,
      extraGamesOmitted,
    },
  };
}

export function fenAt(game: ParsedGame, ply: number): string {
  if (ply <= 0) return game.startFen;
  const move = game.moves[Math.min(ply, game.moves.length) - 1];
  return move?.fen ?? game.startFen;
}

export function moveAt(game: ParsedGame, ply: number): ParsedMove | null {
  if (ply <= 0) return null;
  return game.moves[ply - 1] ?? null;
}

/** Square of the king that is in check, or null when the side to move is safe. */
export function kingInCheck(fen: string): Square | null {
  try {
    const chess = new Chess(fen);
    if (!chess.isCheck()) return null;
    const squares = chess.findPiece({ type: 'k', color: chess.turn() });
    return squares[0] ?? null;
  } catch {
    return null;
  }
}

function takeFirstGame(pgn: string): { pgn: string; extraGamesOmitted: boolean } {
  const parts = pgn
    .split(/\n(?=\[Event\b)/)
    .map((part) => part.trim())
    .filter((part) => part.length > 0);

  if (parts.length <= 1) return { pgn, extraGamesOmitted: false };
  return { pgn: parts[0] ?? pgn, extraGamesOmitted: true };
}

function cleanHeader(value: string | undefined): string {
  const trimmed = value?.trim() ?? '';
  return PLACEHOLDER_HEADERS.has(trimmed) ? '' : trimmed;
}

function cleanResult(value: string | undefined): string {
  const trimmed = value?.trim() ?? '';
  if (trimmed === '1-0' || trimmed === '0-1' || trimmed === '1/2-1/2' || trimmed === '*') {
    return trimmed;
  }
  return '*';
}
