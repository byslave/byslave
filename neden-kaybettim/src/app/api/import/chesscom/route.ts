import {
  ImportError,
  assertUsername,
  chessComArchiveUrl,
  chessComArchives,
  chessComProfile,
  fetchJson,
  pace,
  parseChessComMonth,
  withChessComOutcome,
} from '@/lib/api/games';

const GAME_LIMIT = 20;
const MONTH_LIMIT = 3;

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { username?: unknown };
    const username = assertUsername(typeof body.username === 'string' ? body.username : '');
    const account = username.toLowerCase();
    const games = await pace(async () => {
      const profile = chessComProfile.parse(
        await fetchJson(`https://api.chess.com/pub/player/${encodeURIComponent(account)}`),
      );
      const archives = chessComArchives.parse(
        await fetchJson(
          `https://api.chess.com/pub/player/${encodeURIComponent(account)}/games/archives`,
        ),
      );
      const months = archives.archives.slice(-MONTH_LIMIT).reverse();
      const found = [];
      for (const month of months) {
        const url = chessComArchiveUrl(account, month);
        found.push(...parseChessComMonth(await fetchJson(url)));
        if (found.length >= GAME_LIMIT) break;
      }
      return withChessComOutcome(found.slice(0, GAME_LIMIT), profile.username);
    });
    return Response.json({ games }, { headers: { 'cache-control': 'private, no-store' } });
  } catch (error) {
    if (error instanceof ImportError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    return Response.json(
      { error: 'Chess.com yanıtı okunamadı veya siteye ulaşılamadı.' },
      { status: 502 },
    );
  }
}
