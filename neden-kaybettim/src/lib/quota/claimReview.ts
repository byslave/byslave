import { planConfig, type PlayerPlan } from '@/config/analysis';
import { sql } from '@/lib/db';
import { istanbulDay } from './day';

export type ClaimResult = {
  allowed: boolean;
  plan: PlayerPlan;
  remaining: number | null;
  limit: number | null;
};

export async function claimReview(playerId: string): Promise<ClaimResult> {
  await sql('insert into players (id) values ($1) on conflict (id) do nothing', [playerId]);
  const players = await sql<{ plan: string }>('select plan from players where id = $1', [playerId]);
  const plan: PlayerPlan = players[0]?.plan === 'paid' ? 'paid' : 'free';
  const limit = plan === 'paid' ? 100_000 : planConfig.freeDailyReviews;
  const rows = await sql<{ review_count: number }>(
    `insert into review_usage (player_id, day, review_count)
     values ($1, $2::date, 1)
     on conflict (player_id, day)
     do update set review_count = review_usage.review_count + 1
     where review_usage.review_count < $3
     returning review_count`,
    [playerId, istanbulDay(), limit],
  );
  if (rows.length === 0) {
    return {
      allowed: false,
      plan,
      remaining: 0,
      limit: plan === 'paid' ? null : planConfig.freeDailyReviews,
    };
  }
  const count = rows[0]?.review_count ?? limit;
  return {
    allowed: true,
    plan,
    remaining: plan === 'paid' ? null : Math.max(0, planConfig.freeDailyReviews - count),
    limit: plan === 'paid' ? null : planConfig.freeDailyReviews,
  };
}
