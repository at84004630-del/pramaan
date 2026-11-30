// packages/pipeline/src/adapters/tts/browser-tts.ts
import type { TtsProvider } from '../../interfaces.js';

export class BrowserSpeechSynthesis implements TtsProvider {
  name = 'BrowserSpeechSynthesis';

  async synthesize(text: string, lang = 'hi-IN'): Promise<{ speechText: string }> {
    // In browser client runtime, window.speechSynthesis.speak(utterance) is used
    return {
      speechText: text,
    };
  }
}
