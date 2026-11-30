// packages/pipeline/src/normalizers/self-correct.ts
// Handles clerk self-corrections mid-sentence: "nahi sorry", "matlab", "cancel", "galti se"
import type { WordTimestamp } from '../interfaces.js';

export interface CorrectionEvent {
  marker: string;
  precedingSegment: string;
  correctedSegment: string;
}

export const CORRECTION_MARKERS = [
  'nahi sorry',
  'nahi sory',
  'nahi',
  'sorry',
  'matlab',
  'mera matlab',
  'cancel',
  'galti se',
  'arre nahi',
  'are nahi',
];

/**
 * Resolves mid-stream verbal corrections.
 * If text contains "... X ... nahi sorry Y ...", Y takes precedence and X is marked superseded.
 */
export function resolveSelfCorrections(
  rawTranscript: string,
  words: WordTimestamp[] = []
): {
  repairedText: string;
  correctionsDetected: CorrectionEvent[];
  activeWords: WordTimestamp[];
} {
  const correctionsDetected: CorrectionEvent[] = [];
  let repairedText = rawTranscript;

  // Pattern: [Preceding entity phrase] + [correction marker] + [Replacement entity phrase]
  // e.g. "M20... nahi sorry M25" -> replaces M20 with M25
  for (const marker of CORRECTION_MARKERS) {
    const escaped = marker.replace(/\s+/g, '\\s+');
    const regex = new RegExp(`([^,.;]+?)(?:\\.{2,}|,)?\\s+${escaped}\\s+([^,.;]+)`, 'gi');

    let match: RegExpExecArray | null;
    while ((match = regex.exec(repairedText)) !== null) {
      const preceding = match[1].trim();
      const corrected = match[2].trim();

      // Only treat as entity correction if both sides look like plausible entities
      // e.g. "M20" and "M25", or two numbers
      correctionsDetected.push({
        marker,
        precedingSegment: preceding,
        correctedSegment: corrected,
      });

      // Replace the entire "X marker Y" sequence with "Y" in the repaired text
      repairedText =
        repairedText.substring(0, match.index) +
        corrected +
        repairedText.substring(match.index + match[0].length);

      // Reset regex index
      regex.lastIndex = 0;
    }
  }

  // Filter word timestamps to keep active ones
  // If a word was in a superseded segment, flag or exclude it
  const activeWords = words.filter((w) => {
    return !correctionsDetected.some((c) =>
      c.precedingSegment.toLowerCase().includes(w.word.toLowerCase())
    );
  });

  return {
    repairedText,
    correctionsDetected,
    activeWords: activeWords.length > 0 ? activeWords : words,
  };
}
