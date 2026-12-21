import { whiteWinPercent } from '@/lib/analysis/score';
import type { AnalyzedMove } from '@/lib/analysis/types';

type EvalGraphProps = {
  moves: AnalyzedMove[];
  ply: number;
  onPly: (ply: number) => void;
};

export function EvalGraph({ moves, ply, onPly }: EvalGraphProps) {
  if (moves.length === 0) return null;
  const first = moves[0];
  if (!first) return null;
  const points = [
    { ply: 0, percent: whiteWinPercent(first.evalBefore.centipawns, first.evalBefore.mateIn) },
    ...moves.map((move) => ({
      ply: move.ply,
      percent:
        move.color === 'w'
          ? move.winPercentAfter
          : Math.max(0, Math.min(100, 100 - move.winPercentAfter)),
    })),
  ];

  return (
    <div className="rounded-md border border-line bg-sunken px-3 py-3">
      <p className="mb-2 text-xs uppercase tracking-wide text-muted">Beyazın kazanma şansı</p>
      <div className="flex h-16 items-stretch gap-px" role="group" aria-label="Puan grafiği">
        {points.map((point) => (
          <button
            key={point.ply}
            type="button"
            className="relative min-w-0 flex-1 rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            aria-current={point.ply === ply ? 'true' : undefined}
            aria-label={
              point.ply === 0
                ? `Başlangıç, beyazın şansı yüzde ${Math.round(point.percent)}`
                : `${point.ply}. yarı hamle, beyazın şansı yüzde ${Math.round(point.percent)}`
            }
            onClick={() => onPly(point.ply)}
          >
            <span
              className="absolute inset-x-0 bottom-0 rounded-sm"
              style={{
                height: `${Math.max(6, point.percent)}%`,
                background: point.ply === ply ? '#f3f0ea' : '#c4a574',
              }}
            />
          </button>
        ))}
      </div>
    </div>
  );
}
