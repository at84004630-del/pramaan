// packages/pipeline/test/self-correct.test.ts
import { describe, it, expect } from 'vitest';
import { resolveSelfCorrections } from '../src/normalizers/self-correct.js';

describe('Mid-Sentence Self Correction Resolver', () => {
  it('corrects material grade when clerk says "M20... nahi sorry M25"', () => {
    const text =
      'Haan, gaadi UP 32 KT 4412, M20... nahi sorry M25 concrete, 6 cubic meter';
    const { repairedText, correctionsDetected } = resolveSelfCorrections(text);

    expect(correctionsDetected.length).toBeGreaterThan(0);
    expect(repairedText).toContain('M25 concrete');
    expect(repairedText).not.toContain('M20');
  });

  it('corrects numbers when clerk says "char... matlab paanch cum"', () => {
    const text = 'gaadi UP32 KT 4412 char... matlab paanch cum';
    const { repairedText, correctionsDetected } = resolveSelfCorrections(text);

    expect(correctionsDetected.length).toBeGreaterThan(0);
    expect(repairedText).toContain('paanch cum');
  });
});
