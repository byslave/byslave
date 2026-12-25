import { encodeHistory } from './encode';
import { rankPolicy, type MaiaChoice } from './policy';

export const MAIA_RATINGS = [1100, 1200, 1300, 1400, 1500, 1600, 1700, 1800, 1900] as const;
export type MaiaRating = (typeof MAIA_RATINGS)[number];

let worker: Worker | null = null;
let nextId = 1;
const pending = new Map<
  number,
  { resolve: (policy: Float32Array) => void; reject: (error: Error) => void }
>();

function getWorker(): Worker {
  if (worker) return worker;
  worker = new Worker(new URL('./maia.worker.ts', import.meta.url), { type: 'module' });
  worker.onmessage = (
    event: MessageEvent<{ type: string; id?: number; policy?: Float32Array; message?: string }>,
  ) => {
    const data = event.data;
    if (data.type === 'policy' && data.id !== undefined && data.policy) {
      pending.get(data.id)?.resolve(data.policy);
      pending.delete(data.id);
    }
    if (data.type === 'error') {
      const error = new Error(data.message ?? 'Model çalışmadı.');
      for (const waiter of pending.values()) waiter.reject(error);
      pending.clear();
    }
  };
  worker.onerror = () => {
    const error = new Error('İnsan hamlesi modeli açılamadı.');
    for (const waiter of pending.values()) waiter.reject(error);
    pending.clear();
  };
  return worker;
}

function load(rating: MaiaRating): Promise<void> {
  const engine = getWorker();
  const url = `/api/maia/${rating}`;
  return new Promise((resolve, reject) => {
    const onMessage = (event: MessageEvent<{ type: string; url?: string; message?: string }>) => {
      if (event.data.type === 'ready' && event.data.url === url) {
        engine.removeEventListener('message', onMessage);
        resolve();
      }
      if (event.data.type === 'error') {
        engine.removeEventListener('message', onMessage);
        reject(new Error(event.data.message ?? 'Model yüklenemedi.'));
      }
    };
    engine.addEventListener('message', onMessage);
    engine.postMessage({ type: 'load', url });
  });
}

export async function predictMaia(history: string[], rating: MaiaRating): Promise<MaiaChoice[]> {
  await load(rating);
  const fen = history[history.length - 1];
  if (!fen) return [];
  const planes = encodeHistory(history);
  const id = nextId;
  nextId += 1;
  const policy = await new Promise<Float32Array>((resolve, reject) => {
    pending.set(id, { resolve, reject });
    getWorker().postMessage({ type: 'predict', id, planes });
  });
  return rankPolicy(fen, policy);
}
