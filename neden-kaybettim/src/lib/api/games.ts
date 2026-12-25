import { z } from 'zod';

export type ImportedGame = {
  id: string;
  white: string;
  black: string;
  result: string;
  date: string;
  speed: string;
  pgn: string;
  outcome?: 'win' | 'loss' | 'draw';
};

const lichessPlayer = z.object({
  user: z.object({ name: z.string().optional() }).optional(),
  rating: z.number().optional(),
});

const lichessGame = z.object({
  id: z.string(),
  variant: z.string().optional(),
  speed: z.string().optional(),
  createdAt: z.number().optional(),
  winner: z.enum(['white', 'black']).optional(),
  pgn: z.string().optional(),
  players: z
    .object({
      white: lichessPlayer.optional(),
      black: lichessPlayer.optional(),
    })
    .optional(),
});

const chessComPlayer = z.object({
  username: z.string().optional(),
  rating: z.number().optional(),
  result: z.string().optional(),
});

const chessComGame = z.object({
  url: z.string().optional(),
  pgn: z.string().optional(),
  end_time: z.number().optional(),
  time_class: z.string().optional(),
  white: chessComPlayer.optional(),
  black: chessComPlayer.optional(),
});

export const chessComArchives = z.object({
  archives: z.array(z.string().url()),
});

export const chessComProfile = z.object({
  username: z.string().min(1),
});

const CHESSCOM_ARCHIVE =
  /^https:\/\/api\.chess\.com\/pub\/player\/([^/]+)\/games\/(\d{4})\/(\d{2})$/;

/** Only Chess.com's own monthly archive URLs may be fetched. */
export function chessComArchiveUrl(username: string, url: string): string {
  const match = CHESSCOM_ARCHIVE.exec(url);
  if (!match || match[1]?.toLowerCase() !== username.toLowerCase()) {
    throw new ImportError('Chess.com oyun arşivi okunamadı.', 502);
  }
  return url;
}

export function withChessComOutcome(games: ImportedGame[], username: string): ImportedGame[] {
  const key = username.toLowerCase();
  return games.map((game) => {
    const youAreWhite = game.white.toLowerCase() === key;
    const youAreBlack = game.black.toLowerCase() === key;
    if (!youAreWhite && !youAreBlack) return game;
    if (game.result === '1/2-1/2') return { ...game, outcome: 'draw' };
    if (game.result === '1-0') return { ...game, outcome: youAreWhite ? 'win' : 'loss' };
    if (game.result === '0-1') return { ...game, outcome: youAreBlack ? 'win' : 'loss' };
    return game;
  });
}

export const chessComMonth = z.object({
  games: z.array(chessComGame),
});

const USER_AGENT = 'NedenKaybettim/1.0 (+https://neden-kaybettim.apps.grok.bot)';

let tail: Promise<unknown> = Promise.resolve();

export function pace<T>(task: () => Promise<T>): Promise<T> {
  const run = tail.then(task, task);
  tail = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

export async function fetchJson(url: string): Promise<unknown> {
  const response = await fetch(url, {
    headers: { 'user-agent': USER_AGENT, accept: 'application/json' },
    signal: AbortSignal.timeout(12000),
    cache: 'no-store',
  });
  if (response.status === 404) throw new ImportError('Bu kullanıcı adı bulunamadı.', 404);
  if (response.status === 429) {
    throw new ImportError(
      'Site çok istek aldığı için durdurdu. Bir dakika sonra yeniden dene.',
      429,
    );
  }
  if (!response.ok) throw new ImportError('Oyun listesi alınamadı.', response.status);
  return response.json();
}

export class ImportError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = 'ImportError';
  }
}

export function parseLichessNdjson(body: string): ImportedGame[] {
  const games: ImportedGame[] = [];
  for (const line of body.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    let json: unknown;
    try {
      json = JSON.parse(trimmed);
    } catch {
      continue;
    }
    const parsed = lichessGame.safeParse(json);
    const pgn = parsed.success ? parsed.data.pgn : undefined;
    if (!parsed.success || parsed.data.variant !== 'standard' || !pgn) continue;
    const game = parsed.data;
    games.push({
      id: game.id,
      white: game.players?.white?.user?.name || 'Beyaz',
      black: game.players?.black?.user?.name || 'Siyah',
      result: game.winner === 'white' ? '1-0' : game.winner === 'black' ? '0-1' : '1/2-1/2',
      date: game.createdAt ? formatStamp(game.createdAt) : '',
      speed: game.speed || '',
      pgn,
    });
  }
  return games;
}

export function parseChessComMonth(payload: unknown): ImportedGame[] {
  const parsed = chessComMonth.safeParse(payload);
  if (!parsed.success) throw new ImportError('Chess.com yanıtı beklenen biçimde değil.', 502);
  const games: ImportedGame[] = [];
  for (const game of parsed.data.games) {
    const pgn = game.pgn;
    if (!pgn) continue;
    if (pgn.includes('[Variant "') && !pgn.includes('[Variant "Standard"')) continue;
    const id = game.url?.split('/').pop() || `${game.end_time ?? games.length}`;
    games.push({
      id,
      white: game.white?.username || 'Beyaz',
      black: game.black?.username || 'Siyah',
      result: chessComResult(game.white?.result, game.black?.result),
      date: game.end_time ? formatStamp(game.end_time * 1000) : '',
      speed: game.time_class || '',
      pgn,
    });
  }
  return games.reverse();
}

export function assertUsername(username: string): string {
  const trimmed = username.trim();
  if (!/^[\p{L}\p{N}_-]{2,30}$/u.test(trimmed)) {
    throw new ImportError('Kullanıcı adı 2–30 harf, rakam, _ veya - olmalı.', 400);
  }
  return trimmed;
}

function chessComResult(white?: string, black?: string): string {
  if (white === 'win') return '1-0';
  if (black === 'win') return '0-1';
  if (white && black) return '1/2-1/2';
  return '*';
}

function formatStamp(ms: number): string {
  return new Intl.DateTimeFormat('tr-TR', {
    timeZone: 'Europe/Istanbul',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(ms));
}
