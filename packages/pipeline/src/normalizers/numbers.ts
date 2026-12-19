// packages/pipeline/src/normalizers/numbers.ts
// Deterministic normalizer for Indian numerals, Hindi spoken numbers, and Devanagari digits

const DEVANAGARI_DIGITS: Record<string, string> = {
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

export const HINDI_BASE_NUMBERS: Record<string, number> = {
  shunya: 0,
  zero: 0,
  ek: 1,
  do: 2,
  teen: 3,
  char: 4,
  chaar: 4,
  paanch: 5,
  panch: 5,
  cheh: 6,
  chhe: 6,
  saat: 7,
  aath: 8,
  nau: 9,
  das: 10,
  gyarah: 11,
  barah: 12,
  terah: 13,
  chaudah: 14,
  pandrah: 15,
  solah: 16,
  satrah: 17,
  atharah: 18,
  unnees: 19,
  bees: 20,
  ikkees: 21,
  ikkis: 21,
  baees: 22,
  teis: 23,
  chaubees: 24,
  pachchees: 25,
  chhabees: 26,
  sattaees: 27,
  athaees: 28,
  untees: 29,
  tees: 30,
  iktees: 31,
  battis: 32,
  taintis: 33,
  chauntis: 34,
  paintees: 35,
  chhattis: 36,
  saintees: 37,
  adhtees: 38,
  untaalees: 39,
  chalees: 40,
  iktalees: 41,
  byalees: 42,
  taintalees: 43,
  chavalis: 44,
  chawalees: 44,
  paintaalees: 45,
  chhiyaalees: 46,
  saintaalees: 47,
  adhtaalees: 48,
  unchaas: 49,
  pachaas: 50,
  sattar: 70,
  athattar: 78,
  assi: 80,
  athasi: 88,
  nabbe: 90,
  sau: 100,
  hazaar: 1000,
  hazar: 1000,
  laakh: 100000,
  lakh: 100000,
};

const DEVANAGARI_NUMBER_WORDS: Record<string, string> = {
  'शून्य': 'shunya',
  'साढ़े': 'saade',
  'साढे': 'saade',
  'सवा': 'sawa',
  'पौने': 'paune',
  'ढाई': 'dhai',
  'डेढ़': 'dedh',
  'डेढ': 'dedh',
  'आधा': 'aadha',
  'एक': 'ek',
  'दो': 'do',
  'तीन': 'teen',
  'चार': 'chaar',
  'पाँच': 'paanch',
  'पांच': 'paanch',
  'छह': 'cheh',
  'छः': 'cheh',
  'छे': 'cheh',
  'सात': 'saat',
  'आठ': 'aath',
  'नौ': 'nau',
  'दस': 'das',
  'ग्यारह': 'gyarah',
  'बारह': 'barah',
  'पंद्रह': 'pandrah',
  'बीस': 'bees',
  'पच्चीस': 'pachchees',
  'तीस': 'tees',
  'बत्तीस': 'battis',
  'चवालीस': 'chavalis',
  'पचास': 'pachaas',
  'सौ': 'sau',
  'हज़ार': 'hazaar',
  'हजार': 'hazaar',
};

/**
 * Replaces Devanagari numerals (०-९) with standard ASCII digits (0-9)
 */
export function normalizeDevanagariDigits(text: string): string {
  let result = text;
  for (const [dev, lat] of Object.entries(DEVANAGARI_DIGITS)) {
    result = result.split(dev).join(lat);
  }
  return result;
}

/**
 * Translates Devanagari spoken number words into canonical Romanized tokens
 * before applying unified fraction and multiplier normalization.
 */
function transliterateDevanagariNumberWords(text: string): string {
  let result = text;
  for (const [devWord, romanWord] of Object.entries(DEVANAGARI_NUMBER_WORDS)) {
    const escaped = devWord.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(^|[\\s,.;:!?()]+)${escaped}(?=$|[\\s,.;:!?()]+)`, 'g');
    result = result.replace(regex, `$1${romanWord}`);
  }
  return result;
}

/**
 * Normalizes colloquial Hindi compound quantities and fractions:
 * - "saade paanch" / "साढ़े पांच" -> 5.5
 * - "dhai" / "ढाई" -> 2.5
 * - "dedh" / "डेढ़" -> 1.5
 * - "sawa teen" -> 3.25
 * - "paune char" -> 3.75
 * - "char sau" / "चार सौ" -> 400
 * - "paanch sau" -> 500
 * - "hazaar" -> 1000
 */
export function normalizeIndianNumerals(text: string): string {
  let normalized = transliterateDevanagariNumberWords(normalizeDevanagariDigits(text));

  // Standalone fractional keywords
  normalized = normalized.replace(/\b(dhai|dhaai|dhayi)\b/gi, '2.5');
  normalized = normalized.replace(/\b(dedh|dehd)\b/gi, '1.5');
  normalized = normalized.replace(/\b(aadha|adha)\b/gi, '0.5');

  // "saade X" -> X + 0.5
  normalized = normalized.replace(
    /\b(saade|saadhe)\s+(ek|do|teen|char|chaar|paanch|panch|cheh|chhe|saat|aath|nau|das|\d+)\b/gi,
    (_, __, numStr) => {
      const base = HINDI_BASE_NUMBERS[numStr.toLowerCase()] ?? parseFloat(numStr);
      if (!isNaN(base)) {
        return (base + 0.5).toString();
      }
      return _;
    }
  );

  // "sawa X" -> X + 0.25
  normalized = normalized.replace(
    /\b(sawa|sawwa)\s+(ek|do|teen|char|chaar|paanch|panch|cheh|chhe|saat|aath|nau|das|\d+)\b/gi,
    (_, __, numStr) => {
      const base = HINDI_BASE_NUMBERS[numStr.toLowerCase()] ?? parseFloat(numStr);
      if (!isNaN(base)) {
        return (base + 0.25).toString();
      }
      return _;
    }
  );

  // "paune X" -> X - 0.25
  normalized = normalized.replace(
    /\b(paune|pone)\s+(ek|do|teen|char|chaar|paanch|panch|cheh|chhe|saat|aath|nau|das|\d+)\b/gi,
    (_, __, numStr) => {
      const base = HINDI_BASE_NUMBERS[numStr.toLowerCase()] ?? parseFloat(numStr);
      if (!isNaN(base)) {
        return (base - 0.25).toString();
      }
      return _;
    }
  );

  // "X sau" -> X * 100 (e.g., "char sau" -> 400, "paanch sau" -> 500)
  normalized = normalized.replace(
    /\b(ek|do|teen|char|chaar|paanch|panch|cheh|chhe|saat|aath|nau|das|\d+)\s+sau\b/gi,
    (_, numStr) => {
      const base = HINDI_BASE_NUMBERS[numStr.toLowerCase()] ?? parseFloat(numStr);
      if (!isNaN(base)) {
        return (base * 100).toString();
      }
      return _;
    }
  );

  // "X hazaar" -> X * 1000
  normalized = normalized.replace(
    /\b(ek|do|teen|char|chaar|paanch|panch|cheh|chhe|saat|aath|nau|das|\d+)\s+(hazaar|hazar)\b/gi,
    (_, numStr) => {
      const base = HINDI_BASE_NUMBERS[numStr.toLowerCase()] ?? parseFloat(numStr);
      if (!isNaN(base)) {
        return (base * 1000).toString();
      }
      return _;
    }
  );

  // Replace single isolated Hindi base number words (e.g., "das" -> 10, "char" -> 4)
  // Ensure we do not accidentally mangle non-number words
  const isolatedWordRegex = /\b(ek|do|teen|chaar|paanch|cheh|saat|aath|nau|das|gyarah|barah|pandrah|bees|pachees|tees|pachaas)\b/gi;
  normalized = normalized.replace(isolatedWordRegex, (match) => {
    const val = HINDI_BASE_NUMBERS[match.toLowerCase()];
    return val !== undefined ? val.toString() : match;
  });

  return normalized;
}
