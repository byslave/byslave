import { ImportError, assertUsername, pace, parseLichessNdjson } from '@/lib/api/games';

const USER_AGENT = 'NedenKaybettim/1.0 (+https://neden-kaybettim.apps.grok.bot)';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { username?: unknown };
    const username = assertUsername(typeof body.username === 'string' ? body.username : '');
    const games = await pace(async () => {
      const url = `https://lichess.org/api/games/user/${encodeURIComponent(username)}?max=12&moves=true&pgnInJson=true&opening=false&clocks=false&evals=false&sort=dateDesc`;
      const response = await fetch(url, {
        headers: { 'user-agent': USER_AGENT, accept: 'application/x-ndjson' },
        signal: AbortSignal.timeout(20000),
        cache: 'no-store',
      });
      if (response.status === 404) throw new ImportError('Bu Lichess kullanıcısı bulunamadı.', 404);
      if (response.status === 429) {
        throw new ImportError('Lichess bir dakika beklememizi istedi. Sonra yeniden dene.', 429);
      }
      if (!response.ok) throw new ImportError('Lichess oyunları alınamadı.', response.status);
      return parseLichessNdjson(await response.text());
    });
    return Response.json(
      { games: games.filter((game) => game.pgn.length > 0).slice(0, 12) },
      { headers: { 'cache-control': 'private, no-store' } },
    );
  } catch (error) {
    return errorResponse(error);
  }
}

function errorResponse(error: unknown) {
  if (error instanceof ImportError) {
    return Response.json({ error: error.message }, { status: error.status });
  }
  if (error instanceof SyntaxError) {
    return Response.json({ error: 'İstek okunamadı.' }, { status: 400 });
  }
  return Response.json({ error: 'Lichess’e şu an ulaşılamadı.' }, { status: 502 });
}
