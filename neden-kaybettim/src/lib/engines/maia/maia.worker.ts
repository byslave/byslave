import * as ort from 'onnxruntime-web/wasm';

ort.env.wasm.numThreads = 1;
ort.env.wasm.wasmPaths = '/ort/';

let session: ort.InferenceSession | null = null;
let loaded = '';

type LoadMessage = { type: 'load'; url: string };
type PredictMessage = { type: 'predict'; id: number; planes: Float32Array };

let queue = Promise.resolve();

self.onmessage = (event: MessageEvent<LoadMessage | PredictMessage>) => {
  queue = queue.then(() => handle(event.data));
};

async function handle(message: LoadMessage | PredictMessage) {
  try {
    if (message.type === 'load') {
      if (loaded !== message.url || !session) {
        session = await ort.InferenceSession.create(message.url, { executionProviders: ['wasm'] });
        loaded = message.url;
      }
      self.postMessage({ type: 'ready', url: message.url });
      return;
    }
    if (!session) throw new Error('Model yüklenmedi.');
    const input = new ort.Tensor('float32', message.planes, [1, 112, 8, 8]);
    const output = await session.run({ '/input/planes': input });
    const policy = output['/output/policy']?.data;
    if (!policy) throw new Error('Model hamle üretmedi.');
    self.postMessage({
      type: 'policy',
      id: message.id,
      policy: Float32Array.from(policy as ArrayLike<number>),
    });
  } catch (error) {
    const text = error instanceof Error ? error.message : 'Model çalışmadı.';
    self.postMessage({ type: 'error', message: text });
  }
}
