// packages/pipeline/src/adapters/stt/index.ts
import type { SttProvider } from '../../interfaces.js';
import { MockStt } from './mock-stt.js';
import { RealStt } from './real-stt.js';

export * from './mock-stt.js';
export * from './real-stt.js';

export function getSttProvider(): SttProvider {
  const provider = (process.env.STT_PROVIDER || 'mock').toLowerCase();
  if (provider === 'real') {
    return new RealStt();
  }
  return new MockStt();
}
