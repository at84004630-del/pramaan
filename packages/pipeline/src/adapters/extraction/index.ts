// packages/pipeline/src/adapters/extraction/index.ts
import type { ExtractionProvider } from '../../interfaces.js';
import { RuleBasedExtractor } from '../../extractor.js';
import { LlmExtractor } from './llm.js';

export * from './llm.js';

export function getExtractionProvider(): ExtractionProvider {
  const provider = (process.env.EXTRACTION_PROVIDER || 'rule_based').toLowerCase();
  if (provider === 'llm') {
    return new LlmExtractor();
  }
  return new RuleBasedExtractor();
}
