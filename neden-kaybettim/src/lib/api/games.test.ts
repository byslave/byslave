import { describe, expect, it } from 'vitest';
import {
  chessComArchiveUrl,
  parseChessComMonth,
  parseLichessNdjson,
  withChessComOutcome,
} from './games';

describe('import parsers', () => {
  it('keeps standard Lichess games and skips a broken line', () => {
    const body = [
      JSON.stringify({
        id: 'abc',
        variant: 'standard',
        speed: 'blitz',
        createdAt: 1_700_000_000_000,
        winner: 'black',
        players: {
          white: { user: { name: 'Ada' }, rating: 1500 },
          black: { user: { name: 'Can' }, rating: 1600 },
        },
        pgn: '[Result "0-1"]\n\n1. e4 e5 0-1',
      }),
      'not-json',
      JSON.stringify({ id: 'crazy', variant: 'crazyhouse', pgn: '1. e4' }),
    ].join('\n');
    const games = parseLichessNdjson(body);
    expect(games).toHaveLength(1);
    expect(games[0]).toMatchObject({
      id: 'abc',
      white: 'Ada',
      black: 'Can',
      result: '0-1',
      speed: 'blitz',
    });
  });

  it('reads a Chess.com month and drops a non-standard variant', () => {
    const games = parseChessComMonth({
      games: [
        {
          url: 'https://www.chess.com/game/live/10',
          end_time: 1_700_000_000,
          time_class: 'rapid',
          white: { username: 'ada', result: 'win' },
          black: { username: 'can', result: 'checkmated' },
          pgn: '[Result "1-0"]\n\n1. e4 1-0',
        },
        {
          url: 'https://www.chess.com/game/live/11',
          white: { username: 'ada', result: 'win' },
          black: { username: 'can', result: 'loss' },
          pgn: '[Variant "Crazyhouse"]\n\n1. e4',
        },
      ],
    });
    expect(games.map((game) => game.id)).toEqual(['10']);
    expect(games[0]?.result).toBe('1-0');
  });

  it('accepts only that player’s Chess.com archive URL', () => {
    expect(
      chessComArchiveUrl('Hikaru', 'https://api.chess.com/pub/player/hikaru/games/2026/12'),
    ).toBe('https://api.chess.com/pub/player/hikaru/games/2026/12');
    expect(() =>
      chessComArchiveUrl('hikaru', 'https://example.com/pub/player/hikaru/games/2026/12'),
    ).toThrow(/arşivi/);
  });

  it('marks the result from the connected player’s side', () => {
    const games = withChessComOutcome(
      [
        {
          id: '10',
          white: 'Ada',
          black: 'Can',
          result: '0-1',
          date: '',
          speed: 'blitz',
          pgn: '1. e4',
        },
      ],
      'ada',
    );
    expect(games[0]?.outcome).toBe('loss');
  });
});
