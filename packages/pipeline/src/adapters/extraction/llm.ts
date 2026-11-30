// packages/pipeline/src/adapters/extraction/llm.ts
import type {
  ExtractionProvider,
  ExtractedEntities,
  YardContext,
} from '../../interfaces.js';
import { RuleBasedExtractor } from '../../extractor.js';

export class LlmExtractor implements ExtractionProvider {
  name = 'LlmExtractor';
  private fallback = new RuleBasedExtractor();

  async extract(transcript: string, context: YardContext): Promise<ExtractedEntities> {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      // Fallback to rule-based if no LLM key present
      return this.fallback.extract(transcript, context);
    }

    try {
      const prompt = `You are an expert Indian building material dispatch clerk assistant. Extract structured dispatch entities from the following Hinglish speech transcript.
Transcript: "${transcript}"

Yard Fleet Plates: ${context.vehicles.map((v) => v.plate).join(', ')}
Yard Parties: ${context.parties.map((p) => p.name).join(', ')}
Yard Sites: ${context.sites.map((s) => s.name).join(', ')}
Yard Materials: ${context.materials.map((m) => m.code).join(', ')}
Yard Drivers: ${context.drivers.map((d) => d.name).join(', ')}

Return strictly valid JSON with keys:
- rawPlate (string)
- rawMaterial (string)
- rawQuantity (number)
- rawUnit (string, "cum" or "ton")
- rawParty (string)
- rawSite (string or null)
- rawDriver (string or null)
- rawAdvanceBhatta (number or null)
- correctionsDetected (array of strings)`;

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { responseMimeType: 'application/json' },
          }),
        }
      );

      if (!res.ok) {
        return this.fallback.extract(transcript, context);
      }

      const data = await res.json();
      const content = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!content) {
        return this.fallback.extract(transcript, context);
      }

      const parsed = JSON.parse(content);
      return {
        rawPlate: parsed.rawPlate,
        rawMaterial: parsed.rawMaterial,
        rawQuantity: parsed.rawQuantity,
        rawUnit: parsed.rawUnit,
        rawParty: parsed.rawParty,
        rawSite: parsed.rawSite || undefined,
        rawDriver: parsed.rawDriver || undefined,
        rawAdvanceBhatta: parsed.rawAdvanceBhatta || undefined,
        correctionsDetected: parsed.correctionsDetected || [],
      };
    } catch {
      return this.fallback.extract(transcript, context);
    }
  }
}
