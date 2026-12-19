// packages/pipeline/src/extractor.ts
// Deterministic Rule-Based Entity Extractor (works 100% offline without LLM, full Hindi + English support)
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

    // 2. Normalize Indian numerals, Hindi number words, and Devanagari digits
    const numNormalized = normalizeIndianNumerals(repairedText);

    // 3. Clean fillers and bracketed noise tags
    const cleanedText = stripFillersAndNoise(numNormalized);

    // 4. Extract Vehicle Plate (supports UP32 KT 4412, यूपी 32 केटी 4412, gaadi 4412, truck 8810)
    const plateSnap = snapPlateToYardFleet(cleanedText, context.vehicles);
    const rawPlate = plateSnap.matchedVehicle?.plate || plateSnap.extractedRaw || undefined;

    // 5. Extract Driver Bhatta / Advance (e.g. "500 bhatta", "500 भत्ता", "पांच सौ भत्ता", "500 diya")
    let rawAdvanceBhatta: number | undefined;
    const bhattaMatch = /(\d+)\s*(?:rupaye|rs|रुपये|रु)?\s*(?:bhatta|भत्ता|advance|अग्रिम|bhattha|diya|दिए|दिया)/i.exec(cleanedText);
    if (bhattaMatch) {
      rawAdvanceBhatta = parseInt(bhattaMatch[1], 10);
    } else {
      // Check for standalone 500 or 800 bhatta if bhatta appears nearby
      const altBhatta = /(?:bhatta|भत्ता|advance)\s*(?:of|ko)?\s*(\d+)/i.exec(cleanedText);
      if (altBhatta) {
        rawAdvanceBhatta = parseInt(altBhatta[1], 10);
      }
    }

    // 6. Extract Material & Grade (supports M25, M 25, एम 25, एम पच्चीस, M30, M20, concrete, saria, 12mm tmt)
    let rawMaterial: string | undefined;
    const concreteMatch = /(?:^|[\s,.;:!?])(?:M|एम)\s*(10|15|20|25|30|35|40)(?=$|[\s,.;:!?])/i.exec(cleanedText);
    if (concreteMatch) {
      rawMaterial = `M${concreteMatch[1]}`;
    } else if (/(?:M25|एम\s*25|एम\s*२५|पच्चीस)/i.test(cleanedText)) {
      rawMaterial = 'M25';
    } else if (/(?:M20|एम\s*20|एम\s*२०|बीस)/i.test(cleanedText)) {
      rawMaterial = 'M20';
    } else if (/(?:M30|एम\s*30|एम\s*३०|तीस)/i.test(cleanedText)) {
      rawMaterial = 'M30';
    } else if (/(?:concrete|कंक्रीट|कंकरीट|रेडीमिक्स)/i.test(cleanedText)) {
      rawMaterial = 'M25'; // Standard default grade
    } else if (/12\s*mm|tmt|steel|saria|rebar|सरिया|स्टील/i.test(cleanedText)) {
      rawMaterial = '12MM_TMT';
    }

    // 7. Extract Quantity and Unit
    let rawQuantity: number | undefined;
    let rawUnit: string | undefined;

    // Matches "6 cum", "6 cubic meter", "6 क्यूबिक", "5.5 cum", "10 ton", "8 cum"
    const qtyMatch = /(\d+(?:\.\d+)?)\s*(?:cum|cubic\s*meter|क्यूबिक(?:\s*मीटर)?|क्युबिक(?:\s*मीटर)?|घन\s*मीटर|m3|ton|tonne|टन|mt)(?=$|[\s,.;:!?])/i.exec(cleanedText);
    if (qtyMatch) {
      rawQuantity = parseFloat(qtyMatch[1]);
      const u = qtyMatch[0].toLowerCase().trim();
      rawUnit = (u.includes('ton') || u.includes('mt') || u.includes('टन')) ? 'ton' : 'cum';
    } else {
      // Fallback: look for isolated quantity number if unit omitted (e.g. "6 bhej rahe", "6 daal do")
      const generalNum = /\b(\d+(?:\.\d+)?)\s*(?:cum|cubic|gadi|daal|par|bhej|ki|ka)?/i.exec(cleanedText);
      if (generalNum && generalNum[1]) {
        const val = parseFloat(generalNum[1]);
        if (val !== rawAdvanceBhatta && val >= 0.5 && val <= 50) {
          rawQuantity = val;
          rawUnit = plateSnap.matchedVehicle?.unit || 'cum';
        }
      }
    }

    // 8. Extract Party (Buyer) with bilingual aliases
    let rawParty: string | undefined;
    if (/verma|वर्मा|वर्मा\s*कंस्ट्रक्शन/i.test(cleanedText)) {
      rawParty = 'Verma Constructions';
    } else if (/balaji|बालाजी|श्री\s*बालाजी/i.test(cleanedText)) {
      rawParty = 'Shree Balaji Infra';
    } else if (/apex|एपेक्स|apex\s*builders/i.test(cleanedText)) {
      rawParty = 'Apex Builders';
    } else {
      const partyMatch = findBestMatch(cleanedText, context.parties, (p) => p.name, 0.55);
      if (partyMatch) {
        rawParty = partyMatch.item.name;
      }
    }

    // 9. Extract Delivery Site with bilingual aliases
    let rawSite: string | undefined;
    if (/vibhuti|विभूति|विभूति\s*खंड/i.test(cleanedText)) {
      rawSite = 'Vibhuti Khand';
    } else if (/gomti\s*nagar|गोमती\s*नगर|ekana|इकाना/i.test(cleanedText)) {
      rawSite = 'Gomti Nagar Extension';
    } else if (/shaheed|शहीद|शहीद\s*पथ/i.test(cleanedText)) {
      rawSite = 'Shaheed Path';
    } else if (/sultanpur|सुल्तानपुर/i.test(cleanedText)) {
      rawSite = 'Sultanpur Road';
    } else if (/hazratganj|हजरतगंज/i.test(cleanedText)) {
      rawSite = 'Hazratganj';
    } else {
      const siteMatch = findBestMatch(cleanedText, context.sites, (s) => s.name, 0.55);
      if (siteMatch) {
        rawSite = siteMatch.item.name;
      }
    }

    // 10. Extract Driver with bilingual aliases
    let rawDriver: string | undefined;
    if (/ramesh|रमेश/i.test(cleanedText)) {
      rawDriver = 'Ramesh Kumar';
    } else if (/suresh|सुरेश/i.test(cleanedText)) {
      rawDriver = 'Suresh Yadav';
    } else if (/pappu|पप्पू/i.test(cleanedText)) {
      rawDriver = 'Pappu Singh';
    } else {
      const driverMatch = findBestMatch(cleanedText, context.drivers, (d) => d.name, 0.6);
      if (driverMatch) {
        rawDriver = driverMatch.item.name;
      }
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
