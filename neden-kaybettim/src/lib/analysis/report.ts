import { analysisConfig } from '@/config/analysis';
import type { ParsedGame, ParsedMove } from '@/lib/pgn/parsePgn';
import { classifyLoss, gamePhase, moverWinPercent, uciToSan } from './score';
import type { AnalyzedMove, Explanation, PositionEval } from './types';
import { phaseName, sanInTurkish, sideName } from './turkish';

export function playedUci(move: ParsedMove): string {
  return `${move.from}${move.to}${move.promotion ?? ''}`.toLowerCase();
}

export function analyzeGame(game: ParsedGame, evals: PositionEval[]): AnalyzedMove[] {
  if (evals.length !== game.moves.length + 1) {
    throw new Error('Each position, including the start, needs an evaluation.');
  }

  return game.moves.map((move, index) => {
    const before = evals[index];
    const after = evals[index + 1];
    if (!before || !after) throw new Error('Missing evaluation.');
    const uci = playedUci(move);
    const best = before.bestMoveUci?.toLowerCase() ?? null;
    const playedBest = best !== null && best === uci;
    const winPercentBefore = moverWinPercent(before, move.color);
    const winPercentAfter = moverWinPercent(after, move.color);
    const loss = winPercentBefore - winPercentAfter;
    return {
      ply: move.ply,
      san: move.san,
      uci,
      color: move.color,
      fenBefore: index === 0 ? game.startFen : (game.moves[index - 1]?.fen ?? game.startFen),
      fenAfter: move.fen,
      from: move.from,
      to: move.to,
      classification: classifyLoss(loss, playedBest),
      winPercentBefore,
      winPercentAfter,
      loss,
      bestMoveUci: best,
      bestMoveSan: best
        ? uciToSan(index === 0 ? game.startFen : fenBefore(game, index), best)
        : null,
      phase: gamePhase(move.fen, move.ply),
      evalBefore: before,
      evalAfter: after,
    };
  });
}

export function pickCritical(moves: AnalyzedMove[], color: 'w' | 'b'): AnalyzedMove[] {
  const mine = moves.filter((move) => move.color === color);
  const serious = mine.filter(
    (move) =>
      move.classification === 'inaccuracy' ||
      move.classification === 'mistake' ||
      move.classification === 'blunder',
  );
  const pool = serious.length > 0 ? serious : mine.filter((move) => move.loss > 2);
  return [...pool]
    .sort((a, b) => b.loss - a.loss)
    .slice(0, analysisConfig.criticalMomentCount)
    .sort((a, b) => a.ply - b.ply);
}

/**
 * Templated Turkish explanation. This is the seam for a later LLM:
 * replace the body, but keep using only the moves and scores already on `moments`.
 * Do not add a move that is not `san` or `bestMoveSan`.
 */
export function explainMoments(
  moments: AnalyzedMove[],
  context?: { side: 'w' | 'b'; result: string },
): Explanation {
  const side = context?.side;
  const summary = summaryFor(moments, side, context?.result);
  return {
    summary,
    moments: moments.map((moment) => ({ ply: moment.ply, text: explainMove(moment) })),
  };
}

export function explainMove(move: AnalyzedMove): string {
  const who = sideName(move.color);
  const played = sanInTurkish(move.san);
  const label = classSentence(move.classification);
  const points = Math.max(0, Math.round(move.loss));
  const engine = move.bestMoveSan
    ? `Motor ${move.bestMoveSan} (${sanInTurkish(move.bestMoveSan)}) oynardı.`
    : 'Motorun önerdiği hamle bu derinlikte yazılamadı.';
  const swing =
    move.classification === 'best'
      ? 'Puan neredeyse yerinde kaldı.'
      : `Kazanma şansı yaklaşık ${points} puan düştü.`;
  return `${moveNumber(move.ply)}. hamlede ${who} ${played} oynadı. ${label} ${swing} ${engine} Bu, ${phaseName(move.phase)} oldu.`;
}

export function losingSide(result: string): 'w' | 'b' {
  if (result === '0-1') return 'w';
  if (result === '1-0') return 'b';
  return 'w';
}

function summaryFor(
  moments: AnalyzedMove[],
  side: 'w' | 'b' | undefined,
  result: string | undefined,
): string {
  if (moments.length === 0) {
    return 'Bu tarafta motor büyük bir sapma görmedi. Hamleler, bu derinlikte motorun tercihine yakın.';
  }
  const worst = [...moments].sort((a, b) => b.loss - a.loss)[0];
  const lead = worst ? `En sert darbe ${moveNumber(worst.ply)}. hamlede.` : '';
  if (!side || !result) return `Puanın gittiği anlar bunlar. ${lead}`.trim();
  const lost = (side === 'w' && result === '0-1') || (side === 'b' && result === '1-0');
  const drew = result === '1/2-1/2';
  if (lost) return `Kaybın büyüdüğü yerler bunlar. ${lead}`.trim();
  if (drew) return `Beraberlikte puanın eridiği yerler bunlar. ${lead}`.trim();
  return `Kazandın. Yine de şu anlar puan götürdü. ${lead}`.trim();
}

function classSentence(classification: AnalyzedMove['classification']): string {
  switch (classification) {
    case 'best':
      return 'Bu, motorun da ilk tercihiydi.';
    case 'good':
      return 'Bu iyi bir hamle.';
    case 'inaccuracy':
      return 'Bu küçük bir hata.';
    case 'mistake':
      return 'Bu bir hata.';
    case 'blunder':
      return 'Bu büyük bir hata.';
  }
}

function moveNumber(ply: number): number {
  return Math.ceil(ply / 2);
}

function fenBefore(game: ParsedGame, index: number): string {
  if (index <= 0) return game.startFen;
  return game.moves[index - 1]?.fen ?? game.startFen;
}
