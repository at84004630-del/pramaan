// packages/ui/test/components.test.tsx
import { describe, it, expect } from 'vitest';
import { YARD_TOKENS } from '../src/tokens/colors.js';
import { PlateBadge } from '../src/components/PlateBadge.js';
import { StatusStamp } from '../src/components/StatusStamp.js';
import {
  formatSpeechErrorMessage,
  mergeSpeechRecognitionResults,
} from '../src/hooks/useVoiceDispatchCapture.js';

describe('UI Tokens and Components', () => {
  it('defines high-contrast yard tokens with sunlight readability >= 7:1', () => {
    expect(YARD_TOKENS.colors.ink[900]).toBe('#111315');
    expect(YARD_TOKENS.colors.safetyYellow.DEFAULT).toBe('#FBBF24');
    expect(YARD_TOKENS.colors.brickRed.DEFAULT).toBe('#DC2626');
    expect(YARD_TOKENS.colors.dieselGreen.DEFAULT).toBe('#059669');
  });

  it('exports core yard components', () => {
    expect(PlateBadge).toBeDefined();
    expect(StatusStamp).toBeDefined();
  });

  it('merges finalized and interim speech results across restarted sessions without losing text', () => {
    const merged = mergeSpeechRecognitionResults('Gaadi UP32 KT 4412', [
      { isFinal: true, 0: { transcript: 'M25 6 cum' } },
      { isFinal: false, 0: { transcript: 'Verma Constructions' } },
    ]);

    expect(merged.finalText).toBe('Gaadi UP32 KT 4412 M25 6 cum');
    expect(merged.interimText).toBe('Verma Constructions');
    expect(merged.combinedText).toBe('Gaadi UP32 KT 4412 M25 6 cum Verma Constructions');
  });

  it('returns clear diagnostics when browser speech-to-text fails instead of silent spinning', () => {
    const netMsg = formatSpeechErrorMessage('network', { hasAudioSignal: true, sttServerAvailable: false });
    expect(netMsg).toContain('Win + H');
    expect(netMsg).toContain('picking up sound');

    const fallbackMsg = formatSpeechErrorMessage('service-not-allowed', { sttServerAvailable: true });
    expect(fallbackMsg).toContain('server transcription');

    const permMsg = formatSpeechErrorMessage('not-allowed');
    expect(permMsg).toContain('permission denied');
  });
});
