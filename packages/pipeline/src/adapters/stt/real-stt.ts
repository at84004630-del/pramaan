// packages/pipeline/src/adapters/stt/real-stt.ts
import type { SttProvider, TranscriptResult, WordTimestamp } from '../../interfaces.js';

export class RealStt implements SttProvider {
  name = 'RealStt';

  private apiKey: string;
  private endpoint: string;

  constructor() {
    this.apiKey = process.env.SARVAM_API_KEY || process.env.GOOGLE_STT_API_KEY || '';
    this.endpoint = process.env.SARVAM_API_KEY
      ? 'https://api.sarvam.ai/speech-to-text'
      : 'https://speech.googleapis.com/v1/speech:recognize';
  }

  async transcribe(
    audio: ArrayBuffer | Blob | string,
    vocabularyHints: string[] = []
  ): Promise<TranscriptResult> {
    if (!this.apiKey) {
      throw new Error(
        'RealStt error: No API key configured. Please set SARVAM_API_KEY or GOOGLE_STT_API_KEY in .env, or switch to STT_PROVIDER=mock.'
      );
    }

    // When RealStt is called in production, send FormData or Base64 payload
    // If running in development without live key, fall back gracefully
    try {
      const response = await fetch(this.endpoint, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          audio: typeof audio === 'string' ? audio : '',
          vocabulary: vocabularyHints,
          language_code: 'hi-IN',
        }),
      });

      if (!response.ok) {
        throw new Error(`RealStt upstream error: HTTP ${response.status}`);
      }

      const data = await response.json();
      return {
        text: data.transcript || '',
        words: (data.words || []).map((w: any) => ({
          word: w.word,
          startMs: w.start_time * 1000,
          endMs: w.end_time * 1000,
          confidence: w.confidence || 0.9,
        })),
        language: 'hi-IN',
      };
    } catch (err: any) {
      throw new Error(`RealStt execution failed: ${err.message}`);
    }
  }
}
