// packages/pipeline/src/normalizers/plates.ts
// Vehicle plate extraction, phonetic Hindi translation, and yard fleet snapping
import type { Vehicle } from '@pramaan/db';

const HINDI_NUMBER_PAIRS: Record<string, string> = {
  battis: '32',
  battiis: '32',
  athattar: '78',
  athathhar: '78',
  pandrah: '15',
  solah: '16',
  chavalis: '44',
  chawalees: '44',
  barah: '12',
  athasi: '88',
  athaasi: '88',
  das: '10',
  ikkis: '21',
  ikkees: '21',
  nau: '09',
  zero: '0',
  shunya: '0',
};

/**
 * Phonetically parses and standardizes spoken Hindi plate strings:
 * "U P battis K T chavalis barah" -> "UP32 KT 4412"
 */
export function normalizeSpokenPlateText(text: string): string {
  let cleaned = text.toUpperCase();

  // "U P " -> "UP "
  cleaned = cleaned.replace(/\bU\s*P\b/gi, 'UP');
  cleaned = cleaned.replace(/\bM\s*P\b/gi, 'MP');
  cleaned = cleaned.replace(/\bD\s*L\b/gi, 'DL');
  cleaned = cleaned.replace(/\bH\s*R\b/gi, 'HR');

  // Replace spoken 2-digit Hindi pairs
  for (const [hindi, digits] of Object.entries(HINDI_NUMBER_PAIRS)) {
    const regex = new RegExp(`\\b${hindi}\\b`, 'gi');
    cleaned = cleaned.replace(regex, digits);
  }

  // Join spaced single letters (e.g. "K T" -> "KT", "B R" -> "BR", "M N" -> "MN")
  cleaned = cleaned.replace(/\b([A-Z])\s+([A-Z])\b/g, '$1$2');

  // Format standard Indian plate: "UP 32 KT 44 12" -> "UP32 KT 4412"
  cleaned = cleaned.replace(
    /\b([A-Z]{2})\s*([0-9]{2})\s*([A-Z]{1,3})\s*([0-9]{2})\s*([0-9]{2})\b/g,
    '$1$2 $3 $4$5'
  );

  return cleaned;
}

/**
 * Extracts candidate registration plate patterns from text.
 * Standard Indian format: 2 letters (State) + 2 digits (RTO) + 1-2 letters + 4 digits
 * e.g., UP32 KT 4412, UP32MN8810, UP 78 BR 2109
 */
export function extractCandidatePlates(text: string): string[] {
  const normalized = normalizeSpokenPlateText(text);

  // Regex pattern matching Indian commercial registration plates
  const platePattern = /\b([A-Z]{2})\s*([0-9]{1,2})\s*([A-Z]{1,3})\s*([0-9]{3,4})\b/gi;

  const matches: string[] = [];
  let match: RegExpExecArray | null;

  while ((match = platePattern.exec(normalized)) !== null) {
    const state = match[1].toUpperCase();
    const rto = match[2].padStart(2, '0');
    const series = match[3].toUpperCase();
    const number = match[4].padStart(4, '0');
    matches.push(`${state}${rto} ${series} ${number}`);
  }

  return matches;
}

/**
 * Strips whitespace, dashes, and special characters from a plate string for comparison
 */
export function compactPlate(plate: string): string {
  return plate.replace(/[^A-Z0-9]/gi, '').toUpperCase();
}

/**
 * Snaps a candidate plate against a yard's registered fleet.
 * Returns the exact matched vehicle, or closest match if above confidence threshold.
 */
export function snapPlateToYardFleet(
  candidateText: string,
  vehicles: Vehicle[]
): {
  matchedVehicle?: Vehicle;
  confidence: number;
  extractedRaw: string;
} {
  const candidates = extractCandidatePlates(candidateText);
  if (candidates.length === 0) {
    // Fallback: check if any vehicle plate in fleet directly appears inside the raw text
    for (const v of vehicles) {
      const compacted = compactPlate(v.plate);
      const textCompacted = compactPlate(normalizeSpokenPlateText(candidateText));
      if (textCompacted.includes(compacted)) {
        return {
          matchedVehicle: v,
          confidence: 1.0,
          extractedRaw: v.plate,
        };
      }
    }

    return { confidence: 0, extractedRaw: '' };
  }

  const primaryCandidate = candidates[0];
  const primaryCompact = compactPlate(primaryCandidate);

  // Exact fleet match
  for (const v of vehicles) {
    if (compactPlate(v.plate) === primaryCompact) {
      return {
        matchedVehicle: v,
        confidence: 1.0,
        extractedRaw: primaryCandidate,
      };
    }
  }

  // 4-digit terminal number fallback match (e.g. "4412", "8810", "2109")
  const candidateDigits = primaryCandidate.replace(/[^0-9]/g, '');
  const terminal4 = candidateDigits.slice(-4);

  if (terminal4.length === 4) {
    const digitMatch = vehicles.find((v) => compactPlate(v.plate).endsWith(terminal4));
    if (digitMatch) {
      return {
        matchedVehicle: digitMatch,
        confidence: 0.92,
        extractedRaw: primaryCandidate,
      };
    }
  }

  return {
    confidence: 0.5,
    extractedRaw: primaryCandidate,
  };
}
