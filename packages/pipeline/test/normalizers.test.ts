// packages/pipeline/test/normalizers.test.ts
import { describe, it, expect } from 'vitest';
import {
  normalizeIndianNumerals,
  normalizeDevanagariDigits,
} from '../src/normalizers/numbers.js';
import {
  normalizeSpokenPlateText,
  snapPlateToYardFleet,
} from '../src/normalizers/plates.js';
import { stripFillersAndNoise } from '../src/normalizers/fillers.js';
import { LUCKNOW_VEHICLES } from '@pramaan/db';

describe('1. Indian Numerals & Spoken Number Normalizer', () => {
  it('converts colloquial fractions correctly', () => {
    expect(normalizeIndianNumerals('saade paanch cum')).toContain('5.5 cum');
    expect(normalizeIndianNumerals('dhai cum')).toContain('2.5 cum');
    expect(normalizeIndianNumerals('dedh cum')).toContain('1.5 cum');
    expect(normalizeIndianNumerals('sawa teen cum')).toContain('3.25 cum');
    expect(normalizeIndianNumerals('paune char cum')).toContain('3.75 cum');
  });

  it('converts Hindi hundred and thousand multipliers', () => {
    expect(normalizeIndianNumerals('char sau bhatta')).toContain('400 bhatta');
    expect(normalizeIndianNumerals('paanch sau rupaye')).toContain('500 rupaye');
    expect(normalizeIndianNumerals('ek hazaar bhatta')).toContain('1000 bhatta');
  });

  it('translates Devanagari numerals to ASCII digits', () => {
    expect(normalizeDevanagariDigits('६ cum')).toBe('6 cum');
    expect(normalizeDevanagariDigits('५.५ cum')).toBe('5.5 cum');
    expect(normalizeDevanagariDigits('UP३२ KT ४४१२')).toBe('UP32 KT 4412');
  });

  it('normalizes Devanagari spoken Hindi number words for Web Speech hi-IN transcripts', () => {
    expect(normalizeIndianNumerals('साढ़े पांच क्यूबिक मीटर')).toContain('5.5 क्यूबिक मीटर');
    expect(normalizeIndianNumerals('चार सौ भत्ता')).toContain('400 भत्ता');
    expect(normalizeIndianNumerals('छह क्यूबिक मीटर')).toContain('6 क्यूबिक मीटर');
  });
});

describe('2. Hindi Spoken Plate Snapping', () => {
  it('normalizes phonetic Hindi plate strings to standard registration format', () => {
    const raw = 'U P battis K T chavalis barah';
    const normalized = normalizeSpokenPlateText(raw);
    expect(normalized).toContain('UP32 KT 4412');
  });

  it('snaps fuzzy candidate against the Lucknow yard fleet', () => {
    const snap1 = snapPlateToYardFleet('UP 32 KT 4412', LUCKNOW_VEHICLES);
    expect(snap1.matchedVehicle?.plate).toBe('UP32 KT 4412');
    expect(snap1.confidence).toBeGreaterThanOrEqual(0.95);

    const snap2 = snapPlateToYardFleet('gaadi number UP32 MN 8810', LUCKNOW_VEHICLES);
    expect(snap2.matchedVehicle?.plate).toBe('UP32 MN 8810');
    expect(snap2.confidence).toBeGreaterThanOrEqual(0.95);

    const snap3 = snapPlateToYardFleet('UP78 BR 2109', LUCKNOW_VEHICLES);
    expect(snap3.matchedVehicle?.plate).toBe('UP78 BR 2109');
    expect(snap3.confidence).toBeGreaterThanOrEqual(0.95);
  });
});

describe('3. Filler and Ambient Noise Stripping', () => {
  it('strips bracketed tags like [Engine Noise] and conversation openers', () => {
    const text = '[Engine Noise] Gaadi number UP32 MN 8810, Shree Balaji Infra';
    const cleaned = stripFillersAndNoise(text);
    expect(cleaned).not.toContain('[Engine Noise]');
    expect(cleaned).toContain('UP32 MN 8810');
  });
});
