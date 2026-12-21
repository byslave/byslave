'use client';

import { useEffect, useRef, useState } from 'react';
import { analyzeGame } from '@/lib/analysis/report';
import type { AnalyzedMove, PositionEval } from '@/lib/analysis/types';
import { evaluatePosition, stopEvaluation } from '@/lib/engines/stockfishEngine';
import type { ParsedGame } from '@/lib/pgn/parsePgn';

export type AnalysisState =
  | { phase: 'starting' }
  | { phase: 'limited'; message: string }
  | { phase: 'error'; message: string }
  | {
      phase: 'running';
      done: number;
      total: number;
      moves: AnalyzedMove[];
      remaining: number | null;
    }
  | { phase: 'ready'; moves: AnalyzedMove[]; remaining: number | null; stopped: boolean };

type Claim =
  { ok: true; remaining: number | null } | { ok: false; message: string; limited: boolean };

const claims = new Map<string, Promise<Claim>>();

function claimOnce(key: string): Promise<Claim> {
  const existing = claims.get(key);
  if (existing) return existing;
  const promise = fetch('/api/reviews', { method: 'POST', cache: 'no-store' })
    .then(async (response) => {
      const body = (await response.json().catch(() => ({}))) as {
        remaining?: number | null;
        error?: string;
      };
      if (response.status === 429) {
        return {
          ok: false as const,
          limited: true,
          message: 'Bugün 2 ücretsiz inceleme hakkın doldu.',
        };
      }
      if (response.status === 401) {
        return {
          ok: false as const,
          limited: false,
          message: 'İnceleme için oturumun doğrulanamadı. Sayfayı yenile.',
        };
      }
      if (!response.ok) {
        return {
          ok: false as const,
          limited: false,
          message: body.error ?? 'İnceleme hakkı şu an sayılamadı. Biraz sonra yeniden dene.',
        };
      }
      return {
        ok: true as const,
        remaining: typeof body.remaining === 'number' ? body.remaining : null,
      };
    })
    .catch(() => ({
      ok: false as const,
      limited: false,
      message: 'İnceleme hakkı şu an sayılamadı. Biraz sonra yeniden dene.',
    }));
  claims.set(key, promise);
  return promise;
}

function prefix(game: ParsedGame, evals: (PositionEval | null)[]): AnalyzedMove[] {
  let count = 0;
  while (count < evals.length && evals[count]) count += 1;
  if (count < 2) return [];
  const ready = evals.slice(0, count) as PositionEval[];
  return analyzeGame({ ...game, moves: game.moves.slice(0, count - 1) }, ready);
}

export function useAnalysis(
  game: ParsedGame,
  reviewKey: string,
): {
  state: AnalysisState;
  retry: () => void;
  stop: () => void;
} {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<AnalysisState>({ phase: 'starting' });
  const stopRequested = useRef(false);
  const latestMoves = useRef<AnalyzedMove[]>([]);
  const latestRemaining = useRef<number | null>(null);

  useEffect(() => {
    let live = true;
    stopRequested.current = false;
    const fens = [game.startFen, ...game.moves.map((move) => move.fen)];
    const evals: (PositionEval | null)[] = fens.map(() => null);

    async function run() {
      await Promise.resolve();
      if (!live) return;
      setState({ phase: 'starting' });
      const claim = await claimOnce(`${reviewKey}:${attempt}`);
      if (!live || stopRequested.current) return;
      if (!claim.ok) {
        setState(
          claim.limited
            ? { phase: 'limited', message: claim.message }
            : { phase: 'error', message: claim.message },
        );
        return;
      }
      latestRemaining.current = claim.remaining;
      for (let index = 0; index < fens.length; index += 1) {
        if (!live || stopRequested.current) return;
        const fen = fens[index];
        if (!fen) return;
        const evaluation = await evaluatePosition(fen);
        if (!live || stopRequested.current) return;
        evals[index] = evaluation;
        const moves = prefix(game, evals);
        latestMoves.current = moves;
        if (index + 1 === fens.length) {
          setState({ phase: 'ready', moves, remaining: claim.remaining, stopped: false });
        } else {
          setState({
            phase: 'running',
            done: index + 1,
            total: fens.length,
            moves,
            remaining: claim.remaining,
          });
        }
      }
    }

    run().catch((error: unknown) => {
      if (!live) return;
      if (error instanceof Error && error.name === 'AbortError') {
        setState({
          phase: 'ready',
          moves: latestMoves.current,
          remaining: latestRemaining.current,
          stopped: true,
        });
        return;
      }
      setState({ phase: 'error', message: 'Motor bu partiyi okuyamadı. Yeniden dene.' });
    });

    return () => {
      live = false;
      stopEvaluation();
    };
  }, [attempt, game, reviewKey]);

  return {
    state,
    retry: () => setAttempt((value) => value + 1),
    stop: () => {
      stopRequested.current = true;
      stopEvaluation();
      setState({
        phase: 'ready',
        moves: latestMoves.current,
        remaining: latestRemaining.current,
        stopped: true,
      });
    },
  };
}
