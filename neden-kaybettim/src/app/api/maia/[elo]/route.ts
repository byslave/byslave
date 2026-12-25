const RATINGS = new Set(['1100', '1200', '1300', '1400', '1500', '1600', '1700', '1800', '1900']);

export async function GET(_request: Request, context: { params: Promise<{ elo: string }> }) {
  const { elo } = await context.params;
  if (!RATINGS.has(elo)) {
    return Response.json({ error: 'Bu seviye yok.' }, { status: 404 });
  }
  const upstream = await fetch(
    `https://huggingface.co/cstr/maia-chess-onnx-opset15/resolve/main/maia-${elo}.onnx`,
    { cache: 'no-store' },
  );
  if (!upstream.ok || !upstream.body) {
    return Response.json({ error: 'İnsan hamlesi modeli alınamadı.' }, { status: 502 });
  }
  return new Response(upstream.body, {
    headers: {
      'content-type': 'application/octet-stream',
      'cache-control': 'public, max-age=86400',
    },
  });
}
