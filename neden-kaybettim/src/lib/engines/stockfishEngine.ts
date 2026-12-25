import { analysisConfig } from '@/config/analysis';
import type { PositionEval } from '@/lib/analysis/types';
import { parseBestMove, parseInfoLine, toWhiteEval } from './uci';

type Job = {
  fen: string;
  depth: number;
  moveTimeMs: number;
  aborted: boolean;
  settled: boolean;
  score: { depth: number; centipawns: number | null; mateIn: number | null } | null;
  resolve: (value: PositionEval) => void;
  reject: (error: Error) => void;
};

let worker: Worker | null = null;
let ready: Promise<void> | null = null;
let job: Job | null = null;
const queue: Job[] = [];

function abortError(): Error {
  const error = new Error('İnceleme durduruldu.');
  error.name = 'AbortError';
  return error;
}

function boot(): Promise<void> {
  if (ready) return ready;
  ready = new Promise((resolve, reject) => {
    if (typeof Worker === 'undefined') {
      reject(new Error('Bu tarayıcı motoru çalıştıramıyor.'));
      ready = null;
      return;
    }
    const engine = new Worker('/stockfish/stockfish-19-lite-single.js');
    worker = engine;
    const timeout = setTimeout(() => {
      reject(new Error('Motor açılışı zaman aşımına uğradı.'));
      ready = null;
    }, 20000);
    const onBoot = (event: MessageEvent) => {
      const line = String(event.data);
      if (line.includes('uciok')) engine.postMessage('isready');
      if (line === 'readyok') {
        clearTimeout(timeout);
        engine.removeEventListener('message', onBoot);
        engine.addEventListener('message', onSearch);
        resolve();
      }
    };
    engine.addEventListener('message', onBoot);
    engine.addEventListener('error', () => {
      clearTimeout(timeout);
      reject(new Error('Motor dosyası yüklenemedi.'));
      ready = null;
    });
    engine.postMessage('uci');
  });
  return ready;
}

function onSearch(event: MessageEvent) {
  const line = String(event.data);
  if (!job) return;
  const info = parseInfoLine(line);
  if (info) job.score = info;
  if (!line.startsWith('bestmove')) return;
  const current = job;
  job = null;
  current.settled = true;
  if (current.aborted) current.reject(abortError());
  else {
    const score = current.score ?? { depth: 0, centipawns: 0, mateIn: null };
    current.resolve(toWhiteEval(current.fen, score, parseBestMove(line)));
  }
  pump();
}

function pump() {
  if (job || queue.length === 0 || !worker) return;
  const next = queue.shift();
  if (!next) return;
  job = next;
  worker.postMessage('ucinewgame');
  worker.postMessage(`position fen ${next.fen}`);
  worker.postMessage(`go depth ${next.depth} movetime ${next.moveTimeMs}`);
}

export function evaluatePosition(
  fen: string,
  depth = analysisConfig.depth,
  moveTimeMs = analysisConfig.moveTimeMs,
): Promise<PositionEval> {
  return boot().then(
    () =>
      new Promise((resolve, reject) => {
        queue.push({
          fen,
          depth,
          moveTimeMs,
          aborted: false,
          settled: false,
          score: null,
          resolve,
          reject,
        });
        pump();
      }),
  );
}

/** Drops queued positions and asks the engine to finish the one it is on. */
export function stopEvaluation() {
  for (const waiting of queue) {
    if (!waiting.settled) {
      waiting.settled = true;
      waiting.reject(abortError());
    }
  }
  queue.length = 0;
  if (job && !job.settled) {
    job.aborted = true;
    worker?.postMessage('stop');
  }
}
