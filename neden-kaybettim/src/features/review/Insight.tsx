import { explainMoments, explainMove, pickCritical } from '@/lib/analysis/report';
import { formatEval } from '@/lib/analysis/score';
import type { AnalyzedMove } from '@/lib/analysis/types';
import type { MaiaRating } from '@/lib/engines/maia/maiaEngine';
import { classColor, classLabel } from './labels';
import type { MaiaNote, MaiaState } from './useMaia';

type InsightProps = {
  moves: AnalyzedMove[];
  focus: 'w' | 'b';
  result: string;
  ply: number;
  rating: MaiaRating;
  maia: MaiaState;
  onPly: (ply: number) => void;
  onFocus: (side: 'w' | 'b') => void;
  onRating: (rating: MaiaRating) => void;
  runningLabel: string | null;
};

export function Insight({
  moves,
  focus,
  result,
  ply,
  rating,
  maia,
  onPly,
  onFocus,
  onRating,
  runningLabel,
}: InsightProps) {
  const moments = pickCritical(moves, focus);
  const explanation = explainMoments(moments, { side: focus, result });
  const current = moves.find((move) => move.ply === ply) ?? null;

  return (
    <div className="flex max-h-[min(56dvh,26rem)] shrink-0 flex-col gap-2 overflow-y-auto overscroll-contain border-b border-line px-4 py-3">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Hangi taraf incelensin">
        <SideButton label="Beyazı incele" pressed={focus === 'w'} onClick={() => onFocus('w')} />
        <SideButton label="Siyahı incele" pressed={focus === 'b'} onClick={() => onFocus('b')} />
      </div>
      <label className="flex items-center gap-2 text-sm text-muted">
        Seviyen
        <select
          value={rating}
          onChange={(event) => onRating(Number(event.target.value) as MaiaRating)}
          className="min-h-10 rounded-md border border-line bg-sunken px-2 text-ink"
        >
          {[1100, 1200, 1300, 1400, 1500, 1600, 1700, 1800, 1900].map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </select>
      </label>
      {maia.phase === 'loading' ? (
        <p className="text-sm text-muted" role="status">
          Bu seviyedeki oyuncunun hamlesine bakılıyor…
        </p>
      ) : null}
      {maia.phase === 'error' ? (
        <p className="text-sm text-muted" role="status">
          {maia.message}
        </p>
      ) : null}
      {runningLabel ? (
        <p className="text-sm text-muted" role="status">
          {runningLabel}
        </p>
      ) : null}
      <p className="text-base leading-7">{explanation.summary}</p>
      {moments.length > 0 ? (
        <ol className="flex flex-col gap-2" aria-label="Kritik anlar">
          {moments.map((moment) => (
            <li key={moment.ply}>
              <button
                type="button"
                onClick={() => onPly(moment.ply)}
                className="flex w-full items-start gap-3 rounded-md px-2 py-2 text-left hover:bg-sunken focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                aria-current={ply === moment.ply ? 'true' : undefined}
              >
                <span
                  className="mt-1 inline-block size-2.5 shrink-0 rounded-full"
                  style={{ background: classColor[moment.classification] }}
                  aria-hidden
                />
                <span className="min-w-0">
                  <span className="block text-sm font-medium">
                    {Math.ceil(moment.ply / 2)}
                    {moment.color === 'b' ? '...' : '.'} {moment.san}
                    <span className="ml-2 font-normal text-muted">
                      {classLabel[moment.classification]}
                    </span>
                  </span>
                  <span className="mt-1 block text-sm leading-6 text-muted">
                    {explanation.moments.find((item) => item.ply === moment.ply)?.text}
                    {maia.phase === 'ready'
                      ? maiaSentence(moment, maia.notes.get(moment.ply), rating)
                      : ''}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ol>
      ) : null}
      {current && !moments.some((moment) => moment.ply === current.ply) ? (
        <p className="text-sm leading-6 text-muted">
          Bu hamle: {classLabel[current.classification]}. {explainMove(current)} Sonuç puanı:{' '}
          {formatEval(current.evalAfter)}.
        </p>
      ) : null}
    </div>
  );
}

function maiaSentence(move: AnalyzedMove, note: MaiaNote | undefined, rating: MaiaRating): string {
  if (!note) return '';
  const share = Math.round(note.probability * 100);
  if (note.uci === move.uci) {
    return ` ${rating} seviyesinde Maia da ${note.san} oynardı (%${share}). Bu, o seviyede sık görülen bir hata.`;
  }
  return ` ${rating} seviyesinde Maia ${note.san} oynardı (%${share}).`;
}

function SideButton({
  label,
  pressed,
  onClick,
}: {
  label: string;
  pressed: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={[
        'inline-flex min-h-10 items-center rounded-md border px-3 text-sm',
        pressed
          ? 'border-accent bg-[color-mix(in_srgb,var(--accent)_18%,transparent)] text-ink'
          : 'border-line text-muted hover:border-accent',
      ].join(' ')}
    >
      {label}
    </button>
  );
}
