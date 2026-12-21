'use client';

import { useEffect } from 'react';
import { fenAt, kingInCheck, moveAt, type ParsedGame } from '@/lib/pgn/parsePgn';
import { BoardView } from './BoardView';
import { playerName, resultLabel, sideLabel } from './copy';
import { MoveList } from './MoveList';

type ReviewPanelProps = {
  game: ParsedGame;
  ply: number;
  orientation: 'white' | 'black';
  onPly: (ply: number) => void;
  onFlip: () => void;
  onClose: () => void;
};

export function ReviewPanel({ game, ply, orientation, onPly, onFlip, onClose }: ReviewPanelProps) {
  const total = game.moves.length;
  const move = moveAt(game, ply);
  const fen = fenAt(game, ply);
  const kingSquare = kingInCheck(fen);
  const atStart = ply <= 0;
  const atEnd = ply >= total;

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const target = event.target;
      if (target instanceof HTMLElement) {
        const tag = target.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || target.isContentEditable) return;
      }

      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        onPly(Math.max(0, ply - 1));
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        onPly(Math.min(total, ply + 1));
      } else if (event.key === 'Home') {
        event.preventDefault();
        onPly(0);
      } else if (event.key === 'End') {
        event.preventDefault();
        onPly(total);
      } else if (event.key === 'f' || event.key === 'F') {
        onFlip();
      }
    }

    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onFlip, onPly, ply, total]);

  const announcement = move ? `${sideLabel(move.color)} hamlesi: ${move.san}` : 'Başlangıç konumu';

  const meta = [game.event, game.site, game.date].filter((part) => part.length > 0);

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-6 lg:grid-cols-[minmax(0,640px)_minmax(280px,1fr)]">
      <section className="flex flex-col gap-4" aria-label="Tahta">
        <BoardView
          fen={fen}
          orientation={orientation}
          lastFrom={move?.from ?? null}
          lastTo={move?.to ?? null}
          kingSquare={kingSquare}
        />
        <div className="flex flex-wrap gap-2" role="group" aria-label="Hamle gezgini">
          <Control label="Başa" disabled={atStart} onClick={() => onPly(0)} />
          <Control label="Önceki" disabled={atStart} onClick={() => onPly(ply - 1)} />
          <Control label="Sonraki" disabled={atEnd} onClick={() => onPly(ply + 1)} />
          <Control label="Sona" disabled={atEnd} onClick={() => onPly(total)} />
          <Control
            label={orientation === 'white' ? 'Siyahın gözünden' : 'Beyazın gözünden'}
            disabled={false}
            onClick={onFlip}
            pressed={orientation === 'black'}
          />
        </div>
        <p className="text-sm leading-6 text-muted">
          Ok tuşları önceki ve sonraki hamleye gider. Home başa, End sona alır. F tahtayı çevirir.
          Taşlar bu adımda oynatılmaz; yapıştırdığın partiyi izlersin.
        </p>
        <p className="sr-only" aria-live="polite">
          {announcement}
        </p>
      </section>

      <section className="flex min-h-[28rem] flex-col overflow-hidden rounded-md border border-line bg-raised lg:min-h-[36rem]">
        <div className="flex items-start justify-between gap-3 border-b border-line px-4 py-4">
          <div className="min-w-0">
            <p className="text-xs uppercase tracking-wide text-muted">Beyaz</p>
            <p className="truncate text-base font-medium">{playerName(game.white, 'white')}</p>
            <p className="mt-3 text-xs uppercase tracking-wide text-muted">Siyah</p>
            <p className="truncate text-base font-medium">{playerName(game.black, 'black')}</p>
            {meta.length > 0 ? (
              <p className="mt-3 truncate text-sm text-muted">{meta.join(' · ')}</p>
            ) : null}
          </div>
          <p className="shrink-0 text-right">
            <span className="block font-display text-2xl leading-none">{game.result}</span>
            <span className="mt-1 block text-sm text-muted">{resultLabel(game.result)}</span>
          </p>
        </div>

        {game.extraGamesOmitted ? (
          <p className="border-b border-line px-4 py-3 text-sm leading-6 text-muted" role="status">
            Birden fazla parti yapıştırdın. Şimdilik yalnız ilkini açtım.
          </p>
        ) : null}

        <MoveList game={game} ply={ply} onPly={onPly} />

        <div className="border-t border-line px-4 py-3">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-11 items-center rounded-md border border-line px-3 text-sm text-ink hover:border-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            Başka parti yapıştır
          </button>
        </div>
      </section>
    </div>
  );
}

function Control({
  label,
  disabled,
  onClick,
  pressed,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  pressed?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      aria-pressed={pressed}
      onClick={onClick}
      className="inline-flex min-h-11 items-center justify-center rounded-md border border-line bg-raised px-3 text-sm font-medium text-ink hover:border-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-40"
    >
      {label}
    </button>
  );
}
