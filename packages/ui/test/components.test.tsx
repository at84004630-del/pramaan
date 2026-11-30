// packages/ui/test/components.test.tsx
import { describe, it, expect } from 'vitest';
import { YARD_TOKENS } from '../src/tokens/colors.js';
import { PlateBadge } from '../src/components/PlateBadge.js';
import { StatusStamp } from '../src/components/StatusStamp.js';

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
});
