'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { parsePgn, type ParsedGame, type PgnErrorCode } from '@/lib/pgn/parsePgn';
import { ImportPanel } from './ImportPanel';
import { PgnForm } from './PgnForm';
import { ReviewPanel } from './ReviewPanel';
import { PGN_STORAGE_KEY, SAMPLE_PGN } from './sampleGame';
import { ThemeToggle } from './ThemeToggle';

type View = {
  draft: string;
  game: ParsedGame | null;
};

const emptyView: View = { draft: '', game: null };

let cachedView: View | null = null;

function subscribe() {
  return () => {};
}

function readStoredView(): View {
  if (cachedView) return cachedView;
  const saved = readSavedPgn();
  if (!saved) {
    cachedView = emptyView;
    return cachedView;
  }
  const parsed = parsePgn(saved);
  cachedView = parsed.ok ? { draft: saved, game: parsed.game } : { draft: saved, game: null };
  return cachedView;
}

export function Studio() {
  const stored = useSyncExternalStore(subscribe, readStoredView, () => emptyView);
  const [override, setOverride] = useState<View | null>(null);
  const [error, setError] = useState<PgnErrorCode | null>(null);
  const [ply, setPly] = useState(0);
  const [orientation, setOrientation] = useState<'white' | 'black'>('white');
  const [reviewKey, setReviewKey] = useState('acilis');
  const view = override ?? stored;

  useEffect(() => {
    if (!view.game) return;
    const root = document.documentElement;
    const previous = root.style.overflow;
    const desktop = window.matchMedia('(min-width: 1024px)');
    function apply() {
      root.style.overflow = desktop.matches ? 'hidden' : previous;
    }
    apply();
    desktop.addEventListener('change', apply);
    return () => {
      desktop.removeEventListener('change', apply);
      root.style.overflow = previous;
    };
  }, [view.game]);

  function openPgn(raw: string) {
    const parsed = parsePgn(raw);
    if (!parsed.ok) {
      setError(parsed.error);
      return;
    }
    setError(null);
    setOverride({ draft: raw, game: parsed.game });
    setPly(0);
    setOrientation('white');
    setReviewKey(`${Date.now()}`);
    writeSavedPgn(raw);
    window.scrollTo(0, 0);
  }

  function changePly(next: number) {
    const y = window.scrollY;
    setPly(next);
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        if (window.scrollY !== y) window.scrollTo(0, y);
      });
    });
  }

  function closeGame() {
    setOverride({ draft: view.draft, game: null });
    setPly(0);
    setOrientation('white');
    writeSavedPgn(null);
  }

  return (
    <div className="flex min-h-full flex-col bg-bg text-ink">
      <a
        href="#icerik"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-10 focus:rounded-md focus:bg-raised focus:px-3 focus:py-2"
      >
        İçeriğe geç
      </a>
      <header className="border-b border-line">
        <div
          className={[
            'mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6',
            view.game ? 'py-3' : 'py-5',
          ].join(' ')}
        >
          <div>
            <p
              className={[
                'font-display leading-none tracking-tight',
                view.game ? 'text-2xl' : 'text-3xl',
              ].join(' ')}
            >
              Neden Kaybettim?
            </p>
            {view.game ? null : (
              <p className="mt-2 max-w-xl text-sm leading-6 text-muted">
                Bir partiyi aç. Motor hatalı hamleleri bulur ve kaybın nedenini sade Türkçe yazar.
              </p>
            )}
          </div>
          <ThemeToggle />
        </div>
      </header>

      <main
        id="icerik"
        className={[
          'mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6',
          view.game ? 'py-3' : 'py-6',
        ].join(' ')}
      >
        {view.game ? (
          <ReviewPanel
            game={view.game}
            reviewKey={reviewKey}
            ply={ply}
            orientation={orientation}
            onPly={changePly}
            onFlip={() => setOrientation((current) => (current === 'white' ? 'black' : 'white'))}
            onClose={closeGame}
          />
        ) : (
          <>
            <PgnForm
              draft={view.draft}
              error={error}
              onDraft={(value) => {
                setOverride({ draft: value, game: null });
                if (error) setError(null);
              }}
              onSubmit={() => openPgn(view.draft)}
              onSample={() => openPgn(SAMPLE_PGN)}
              onFile={(text) => openPgn(text)}
              onTooLong={() => setError('too-long')}
            />
            <ImportPanel onOpen={openPgn} />
          </>
        )}
      </main>

      <footer className={view.game ? 'hidden' : 'border-t border-line'}>
        <p className="mx-auto w-full max-w-6xl px-4 py-4 text-sm text-muted sm:px-6">
          Ücretsiz planda günde 2 inceleme. Puanlar Stockfish ile, seviye karşılaştırması Maia ile
          senin tarayıcında yapılır. Örnek parti gerçek bir oyuncu değildir.
        </p>
      </footer>
    </div>
  );
}

function readSavedPgn(): string | null {
  try {
    return sessionStorage.getItem(PGN_STORAGE_KEY);
  } catch {
    return null;
  }
}

function writeSavedPgn(value: string | null) {
  try {
    if (value === null) sessionStorage.removeItem(PGN_STORAGE_KEY);
    else sessionStorage.setItem(PGN_STORAGE_KEY, value);
  } catch {
    // The review still works for this visit when storage is blocked.
  }
}
