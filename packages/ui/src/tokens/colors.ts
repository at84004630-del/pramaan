// packages/ui/src/tokens/colors.ts
// Yard-grade design tokens (sunlight readable, >= 7:1 contrast)

export const YARD_TOKENS = {
  colors: {
    // Ink Black: High carbon contrast text, deep borders
    ink: {
      900: '#111315',
      800: '#1F2428',
      700: '#2E353B',
      600: '#48525B',
    },
    // Concrete: Non-glare stone background
    concrete: {
      50: '#F9FAFB',
      100: '#F3F4F6',
      200: '#E5E7EB',
      300: '#D1D5DB',
      400: '#9CA3AF',
    },
    // Safety Yellow: Indian commercial vehicle registration plate
    safetyYellow: {
      light: '#FEF08A',
      DEFAULT: '#FBBF24',
      dark: '#B45309',
      border: '#78350F',
    },
    // Brick Red: Dispute, void, capacity warning
    brickRed: {
      light: '#FEE2E2',
      DEFAULT: '#DC2626',
      dark: '#991B1B',
    },
    // Diesel Green: Verified delivery stamp, success
    dieselGreen: {
      light: '#D1FAE5',
      DEFAULT: '#059669',
      dark: '#065F46',
    },
    // Carbon Paper: Physical parchi second leaf / tint
    carbonPaper: {
      bg: '#EEF2FF',
      border: '#C7D2FE',
      text: '#3730A3',
    },
  },
  typography: {
    fontBody: 'Mukta, -apple-system, BlinkMacSystemFont, sans-serif',
    fontMono: '"JetBrains Mono", "IBM Plex Mono", Menlo, monospace',
  },
} as const;
