import {
  ImportError,
  assertUsername,
  chessComArchives,
  fetchJson,
  pace,
  parseChessComMonth,
} from '@/lib/api/games';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { username?: unknown };
    const username = assertUsername(typeof body.username === 'string' ? body.username : '');
    const games = await pace(async () => {
      const archives = chessComArchives.parse(
        await fetchJson(
          `https://api.chess.com/pub/player/${encodeURIComponent(username)}/games/archives`,
        ),
      );
      const latest = archives.archives.at(-1);
      if (!latest) return [];
      return parseChessComMonth(await fetchJson(latest)).slice(0, 12);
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
