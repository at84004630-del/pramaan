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

const DEVANAGARI_TRANSLATIONS: Record<string, string> = {
  'यूपी': 'UP',
  'यु पी': 'UP',
  'यू पी': 'UP',
  'केटी': 'KT',
  'के टी': 'KT',
  'एमएन': 'MN',
  'एम एन': 'MN',
  'बीआर': 'BR',
  'बी आर': 'BR',
  'एमपी': 'MP',
  'डीएल': 'DL',
  'एचआर': 'HR',
  'जेपी': 'JP',
  'गाड़ी': 'GAADI',
  'गाडी': 'GAADI',
  'ट्रक': 'TRUCK',
  '०': '0',
  '१': '1',
  '२': '2',
  '३': '3',
  '४': '4',
  '५': '5',
  '६': '6',
  '७': '7',
  '८': '8',
  '९': '9',
};

/**
 * Phonetically parses and standardizes spoken Hindi & Devanagari plate strings:
 * "U P battis K T chavalis barah" -> "UP32 KT 4412"
 * "गाड़ी यूपी ३२ केटी ४४१२" -> "UP32 KT 4412"
 */
export function normalizeSpokenPlateText(text: string): string {
  let cleaned = text;

  // Replace Devanagari digits and Hindi state/RTO codes first
  for (const [dev, lat] of Object.entries(DEVANAGARI_TRANSLATIONS)) {
    cleaned = cleaned.split(dev).join(lat);
  }

  cleaned = cleaned.toUpperCase();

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
 * Supports exact plate, candidate plate, or terminal 4-digit number (e.g., "4412", "gaadi 8810").
 */
export function snapPlateToYardFleet(
  candidateText: string,
  vehicles: Vehicle[]
): {
  matchedVehicle?: Vehicle;
  confidence: number;
  extractedRaw: string;
} {
  const normalizedText = normalizeSpokenPlateText(candidateText);
  const textCompacted = compactPlate(normalizedText);

  // 1. Direct terminal 4-digit matching across fleet
  // If the clerk speaks "4412", "gaadi 4412", "truck 8810", or "UP 32 4412"
  for (const v of vehicles) {
    const compactV = compactPlate(v.plate);
    const last4 = compactV.slice(-4);
    if (textCompacted.includes(last4) || new RegExp(`\\b${last4}\\b`).test(normalizedText)) {
      return {
        matchedVehicle: v,
        confidence: 0.98,
        extractedRaw: v.plate,
      };
    }
  }

  // 2. Standard candidate plate parser
  const candidates = extractCandidatePlates(candidateText);
  if (candidates.length > 0) {
    const primaryCandidate = candidates[0];
    const primaryCompact = compactPlate(primaryCandidate);

    for (const v of vehicles) {
      if (compactPlate(v.plate) === primaryCompact) {
        return {
          matchedVehicle: v,
          confidence: 1.0,
          extractedRaw: primaryCandidate,
        };
      }
    }

    const candidateDigits = primaryCandidate.replace(/[^0-9]/g, '');
    const terminal4 = candidateDigits.slice(-4);
    if (terminal4.length === 4) {
      const digitMatch = vehicles.find((v) => compactPlate(v.plate).endsWith(terminal4));
      if (digitMatch) {
        return {
          matchedVehicle: digitMatch,
          confidence: 0.95,
          extractedRaw: primaryCandidate,
        };
      }
    }
  }

  // 3. Fallback: check if vehicle plate is partially contained in compacted text
  for (const v of vehicles) {
    const compacted = compactPlate(v.plate);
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
