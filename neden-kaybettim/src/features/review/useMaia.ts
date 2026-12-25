'use client';

import { useEffect, useState } from 'react';
import { pickCritical } from '@/lib/analysis/report';
import { uciToSan } from '@/lib/analysis/score';
import type { AnalyzedMove } from '@/lib/analysis/types';
import { predictMaia, type MaiaRating } from '@/lib/engines/maia/maiaEngine';
import type { ParsedGame } from '@/lib/pgn/parsePgn';

export type MaiaNote = {
  uci: string;
  san: string;
  probability: number;
};

export type MaiaState =
  | { phase: 'idle' }
  | { phase: 'loading' }
  | { phase: 'ready'; notes: Map<number, MaiaNote> }
  | { phase: 'error'; message: string };

export function useMaia(
  game: ParsedGame,
  moves: AnalyzedMove[],
  focus: 'w' | 'b',
  rating: MaiaRating,
  enabled: boolean,
): MaiaState {
  const [state, setState] = useState<MaiaState>({ phase: 'idle' });

  useEffect(() => {
    if (!enabled || moves.length === 0) return;
    let live = true;
    const moments = pickCritical(moves, focus);

    async function run() {
      await Promise.resolve();
      if (!live) return;
      setState({ phase: 'loading' });
      const notes = new Map<number, MaiaNote>();
      for (const moment of moments) {
        const history = historyBefore(game, moment.ply);
        const ranked = await predictMaia(history, rating);
        if (!live) return;
        const top = ranked[0];
        const san = top ? uciToSan(moment.fenBefore, top.uci) : null;
        if (top && san) {
          notes.set(moment.ply, { uci: top.uci, san, probability: top.probability });
        }
      }
      if (live) setState({ phase: 'ready', notes });
    }

    run().catch(() => {
      if (!live) return;
      setState({
        phase: 'error',
        message: 'İnsan hamlesi karşılaştırması yüklenemedi. Motor sonucu duruyor.',
      });
    });

    return () => {
      live = false;
    };
  }, [enabled, focus, game, moves, rating]);

  return state;
}

function historyBefore(game: ParsedGame, ply: number): string[] {
  const history = [game.startFen];
  for (const move of game.moves) {
    if (move.ply >= ply) break;
    history.push(move.fen);
  }
  return history;
}
