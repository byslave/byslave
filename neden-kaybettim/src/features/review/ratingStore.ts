import { MAIA_RATINGS, type MaiaRating } from '@/lib/engines/maia/maiaEngine';

export const RATING_STORAGE_KEY = 'nk-rating';

const listeners = new Set<() => void>();
let memory: MaiaRating | null = null;

export function subscribeRating(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function readRating(): MaiaRating {
  if (memory) return memory;
  try {
    const value = Number(localStorage.getItem(RATING_STORAGE_KEY));
    if ((MAIA_RATINGS as readonly number[]).includes(value)) return value as MaiaRating;
  } catch {
    // Private browsing can block storage. The default level still works.
  }
  return 1500;
}

export function writeRating(rating: MaiaRating) {
  memory = rating;
  try {
    localStorage.setItem(RATING_STORAGE_KEY, String(rating));
  } catch {
    // The in-memory choice still applies for this visit.
  }
  listeners.forEach((listener) => listener());
}

export function serverRating(): 1500 {
  return 1500;
}
