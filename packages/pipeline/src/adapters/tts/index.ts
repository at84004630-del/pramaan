// packages/pipeline/src/adapters/tts/index.ts
import type { TtsProvider } from '../../interfaces.js';
import { BrowserSpeechSynthesis } from './browser-tts.js';
import { RealTts } from './real-tts.js';

export * from './browser-tts.js';
export * from './real-tts.js';

export function getTtsProvider(): TtsProvider {
  const provider = (process.env.TTS_PROVIDER || 'browser').toLowerCase();
  if (provider === 'real') {
    return new RealTts();
  }
  return new BrowserSpeechSynthesis();
}
