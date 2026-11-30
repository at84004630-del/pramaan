// packages/pipeline/src/extractor.ts
// Deterministic Rule-Based Entity Extractor (works 100% offline without LLM)
import type { ExtractedEntities, YardContext, ExtractionProvider } from './interfaces.js';
import { normalizeIndianNumerals } from './normalizers/numbers.js';
import { snapPlateToYardFleet } from './normalizers/plates.js';
import { resolveSelfCorrections } from './normalizers/self-correct.js';
import { stripFillersAndNoise } from './normalizers/fillers.js';
import { findBestMatch } from './fuzzy.js';

export class RuleBasedExtractor implements ExtractionProvider {
  name = 'RuleBasedExtractor';

  async extract(transcript: string, context: YardContext): Promise<ExtractedEntities> {
    // 1. Resolve self-corrections first ("M20... nahi sorry M25")
    const { repairedText, correctionsDetected } = resolveSelfCorrections(transcript);

    // 2. Normalize Indian numerals and Hindi numbers
    const numNormalized = normalizeIndianNumerals(repairedText);

    // 3. Clean fillers and bracketed noise tags
    const cleanedText = stripFillersAndNoise(numNormalized);

    // 4. Extract Vehicle Plate
    const plateSnap = snapPlateToYardFleet(cleanedText, context.vehicles);
    const rawPlate = plateSnap.matchedVehicle?.plate || plateSnap.extractedRaw || undefined;

    // 5. Extract Driver Bhatta / Advance (e.g. "500 bhatta", "char sau bhatta")
    let rawAdvanceBhatta: number | undefined;
    const bhattaMatch = /(\d+)\s*(?:rupaye|rs)?\s*bhatta/i.exec(cleanedText);
    if (bhattaMatch) {
      rawAdvanceBhatta = parseInt(bhattaMatch[1], 10);
    }

    // 6. Extract Material & Grade
    let rawMaterial: string | undefined;
    const concreteMatch = /\b(M\s*10|M\s*15|M\s*20|M\s*25|M\s*30|M\s*35|M\s*40)\b/i.exec(cleanedText);
    if (concreteMatch) {
      rawMaterial = concreteMatch[1].replace(/\s+/g, '').toUpperCase();
    } else {
      // Check for steel / TMT rebar mentions
      if (/12\s*mm|tmt|steel|saria|rebar/i.test(cleanedText)) {
        rawMaterial = '12MM_TMT';
      }
    }

    // 7. Extract Quantity and Unit
    let rawQuantity: number | undefined;
    let rawUnit: string | undefined;

    // Matches "6 cum", "6 cubic meter", "5.5 cum", "10 ton", "8 cum"
    const qtyMatch = /(\d+(?:\.\d+)?)\s*(cum|cubic\s*meter|m3|ton|tonne|mt)\b/i.exec(cleanedText);
    if (qtyMatch) {
      rawQuantity = parseFloat(qtyMatch[1]);
      const u = qtyMatch[2].toLowerCase().trim();
      rawUnit = u.startsWith('t') ? 'ton' : 'cum';
    } else {
      // Fallback: look for isolated quantity number if unit omitted or placed after
      const generalNum = /\b(\d+(?:\.\d+)?)\s*(?:gadi|daal|par|bhej)?/i.exec(cleanedText);
      if (generalNum && generalNum[1] && parseFloat(generalNum[1]) !== rawAdvanceBhatta) {
        const val = parseFloat(generalNum[1]);
        if (val <= 50) {
          rawQuantity = val;
          rawUnit = 'cum';
        }
      }
    }

    // 8. Extract Party (Buyer)
    let rawParty: string | undefined;
    const partyMatch = findBestMatch(cleanedText, context.parties, (p) => p.name, 0.6);
    if (partyMatch) {
      rawParty = partyMatch.item.name;
    }

    // 9. Extract Delivery Site
    let rawSite: string | undefined;
    const siteMatch = findBestMatch(cleanedText, context.sites, (s) => s.name, 0.65);
    if (siteMatch) {
      rawSite = siteMatch.item.name;
    }

    // 10. Extract Driver
    let rawDriver: string | undefined;
    const driverMatch = findBestMatch(cleanedText, context.drivers, (d) => d.name, 0.7);
    if (driverMatch) {
      rawDriver = driverMatch.item.name;
    }

    return {
      rawPlate,
      rawMaterial,
      rawQuantity,
      rawUnit,
      rawParty,
      rawSite,
      rawDriver,
      rawAdvanceBhatta,
      correctionsDetected: correctionsDetected.map((c) => `${c.precedingSegment} -> ${c.correctedSegment}`),
    };
  }
}
