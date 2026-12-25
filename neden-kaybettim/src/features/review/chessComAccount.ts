export const CHESSCOM_STORAGE_KEY = 'nk-chesscom';

const listeners = new Set<() => void>();
let memory: string | null = null;

export function subscribeChessCom(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function readChessComAccount(): string {
  if (memory !== null) return memory;
  try {
    return localStorage.getItem(CHESSCOM_STORAGE_KEY) ?? '';
  } catch {
    return '';
  }
}

export function writeChessComAccount(username: string) {
  memory = username;
  try {
    if (username) localStorage.setItem(CHESSCOM_STORAGE_KEY, username);
    else localStorage.removeItem(CHESSCOM_STORAGE_KEY);
  } catch {
    // The in-memory name still applies for this visit.
  }
  listeners.forEach((listener) => listener());
}

export function serverChessComAccount(): string {
  return '';
}
