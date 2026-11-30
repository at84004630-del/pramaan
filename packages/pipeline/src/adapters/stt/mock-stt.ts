// packages/pipeline/src/adapters/stt/mock-stt.ts
import type { SttProvider, TranscriptResult, WordTimestamp } from '../../interfaces.js';

export class MockStt implements SttProvider {
  name = 'MockStt';

  // Preset fixture transcripts with synthetic word timestamps
  private fixtures: Record<string, string> = {
    scenario_a:
      'Haan, gaadi UP 32 KT 4412, M20... nahi sorry M25 concrete, 6 cubic meter, Verma Constructions ki Vibhuti Khand site bhej rahe hain, driver Ramesh ko 500 bhatta diya.',
    scenario_b:
      '[Engine Noise] Gaadi number UP32 MN 8810, Shree Balaji Infra Shaheed Path, M30 grade saade paanch cum, Suresh ko char sau bhatta.',
    scenario_c:
      'UP78 BR 2109 par 10 ton 12mm steel Apex Builders ko bhej do.',
    scenario_d:
      'UP32 KT 4412 mein 8 cum M25 daal do Verma Constructions Vibhuti Khand ke liye.',
  };

  async transcribe(
    audio: ArrayBuffer | Blob | string,
    vocabularyHints?: string[]
  ): Promise<TranscriptResult> {
    let transcriptText = '';

    if (typeof audio === 'string') {
      if (this.fixtures[audio]) {
        transcriptText = this.fixtures[audio];
      } else {
        transcriptText = audio;
      }
    } else {
      // Default fallback mock transcription
      transcriptText = this.fixtures.scenario_a;
    }

    // Synthesize word timestamps with realistic cadence (280ms per word)
    const wordsRaw = transcriptText.split(/\s+/).filter(Boolean);
    let currentMs = 400; // 400ms intro silence

    const words: WordTimestamp[] = wordsRaw.map((w) => {
      const duration = Math.max(180, Math.min(600, w.length * 60));
      const startMs = currentMs;
      const endMs = startMs + duration;
      currentMs = endMs + 80; // 80ms inter-word gap

      return {
        word: w.replace(/[.,:;?!]/g, ''),
        startMs,
        endMs,
        confidence: 0.94,
      };
    });

    return {
      text: transcriptText,
      words,
      language: 'hi-IN',
      audioDurationMs: currentMs + 500,
    };
  }
}
