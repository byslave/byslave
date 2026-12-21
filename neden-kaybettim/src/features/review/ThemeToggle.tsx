'use client';

import { useSyncExternalStore } from 'react';
import { THEME_STORAGE_KEY } from './sampleGame';

type Theme = 'dark' | 'light';

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function readTheme(): Theme {
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
}

function emitTheme() {
  listeners.forEach((listener) => listener());
}

export function ThemeToggle() {
  const theme = useSyncExternalStore(subscribe, readTheme, (): Theme => 'dark');
  const nextTheme: Theme = theme === 'dark' ? 'light' : 'dark';
  const label = theme === 'dark' ? 'Aydınlık görünüm' : 'Koyu görünüm';

  function apply(next: Theme) {
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Private browsing can block storage. The choice still applies for this visit.
    }
    emitTheme();
  }

  return (
    <button
      type="button"
      className="inline-flex min-h-11 items-center rounded-md border border-line bg-raised px-3 text-sm text-ink hover:border-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      aria-pressed={theme === 'light'}
      onClick={() => apply(nextTheme)}
    >
      {label}
    </button>
  );
}
