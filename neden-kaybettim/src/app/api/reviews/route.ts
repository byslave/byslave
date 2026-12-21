import { requireIdentity } from '../../../../cursor/identity';
import { claimReview } from '@/lib/quota/claimReview';

export async function POST(request: Request) {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;
  try {
    const result = await claimReview(`${identity.stage}:${identity.sub}`);
    return Response.json(result, {
      status: result.allowed ? 200 : 429,
      headers: { 'cache-control': 'private, no-store' },
    });
  } catch {
    return Response.json(
      { allowed: false, error: 'İnceleme hakkı şu an sayılamadı. Biraz sonra yeniden dene.' },
      { status: 503, headers: { 'cache-control': 'private, no-store' } },
    );
  }
}
