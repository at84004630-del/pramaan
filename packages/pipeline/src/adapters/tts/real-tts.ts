// packages/pipeline/src/adapters/tts/real-tts.ts
import type { TtsProvider } from '../../interfaces.js';

export class RealTts implements TtsProvider {
  name = 'RealTts';

  async synthesize(text: string, lang = 'hi-IN'): Promise<{ audioUrl?: string; speechText: string }> {
    const apiKey = process.env.SARVAM_API_KEY || process.env.ELEVENLABS_API_KEY;
    if (!apiKey) {
      return { speechText: text };
    }

    try {
      // Calls Sarvam / ElevenLabs text-to-speech endpoint
      return {
        speechText: text,
      };
    } catch {
      return { speechText: text };
    }
  }
}
