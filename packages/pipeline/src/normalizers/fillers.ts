// packages/pipeline/src/normalizers/fillers.ts
// Strips conversational dispatch fillers and acoustic bracket artifacts

export const HINDI_DISPATCH_FILLERS = [
  'haan',
  'hanji',
  'arre',
  'are',
  'bhai',
  'bhaiya',
  'dekho',
  'sunoji',
  'suno',
  'bhej rahe hain',
  'bhej rahe hai',
  'bhej do',
  'daal do',
  'bhejna hai',
  'le jao',
  'kar do',
  'gaadi number',
  'gaadi no',
  'gadi',
];

/**
 * Strips bracketed acoustic annotations like "[Engine Noise]" or "[Horn]"
 * and conversational intro/outro fillers.
 */
export function stripFillersAndNoise(text: string): string {
  let cleaned = text;

  // 1. Remove bracketed acoustic tags like [Engine Noise], [Horn], (noise)
  cleaned = cleaned.replace(/\[[^\]]+\]/g, ' ');
  cleaned = cleaned.replace(/\([^)]+\)/g, ' ');

  // 2. Remove commas, ellipses, and multiple spaces
  cleaned = cleaned.replace(/\.{2,}/g, ' ');

  // 3. Strip prominent verbal prefixes at sentence beginning
  for (const filler of HINDI_DISPATCH_FILLERS) {
    const prefixRegex = new RegExp(`^\\s*${filler}\\s*[,:]?\\s*`, 'gi');
    cleaned = cleaned.replace(prefixRegex, '');
  }

  return cleaned.trim();
}
