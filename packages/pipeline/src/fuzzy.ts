// packages/pipeline/src/fuzzy.ts
// Fuzzy Levenshtein and token-overlap matcher for romanized Hindi names

export function levenshteinDistance(a: string, b: string): number {
  const an = a ? a.length : 0;
  const bn = b ? b.length : 0;
  if (an === 0) return bn;
  if (bn === 0) return an;

  const matrix = Array.from({ length: bn + 1 }, () => new Array(an + 1).fill(0));

  for (let i = 0; i <= an; i++) matrix[0][i] = i;
  for (let j = 0; j <= bn; j++) matrix[j][0] = j;

  for (let j = 1; j <= bn; j++) {
    for (let i = 1; i <= an; i++) {
      if (a[i - 1] === b[j - 1]) {
        matrix[j][i] = matrix[j - 1][i - 1];
      } else {
        matrix[j][i] = Math.min(
          matrix[j - 1][i - 1] + 1, // substitution
          matrix[j][i - 1] + 1,     // insertion
          matrix[j - 1][i] + 1      // deletion
        );
      }
    }
  }

  return matrix[bn][an];
}

/**
 * Normalized similarity score between 0.0 (completely distinct) and 1.0 (identical)
 */
export function stringSimilarity(strA: string, strB: string): number {
  const sA = strA.toLowerCase().trim();
  const sB = strB.toLowerCase().trim();
  if (sA === sB) return 1.0;
  if (sA.length === 0 || sB.length === 0) return 0.0;

  // Substring containment bonus (e.g., "Verma" inside "Verma Constructions")
  if (sA.includes(sB) || sB.includes(sA)) {
    const minLen = Math.min(sA.length, sB.length);
    const maxLen = Math.max(sA.length, sB.length);
    return Math.max(0.85, minLen / maxLen);
  }

  const dist = levenshteinDistance(sA, sB);
  const maxLen = Math.max(sA.length, sB.length);
  return Math.max(0, 1 - dist / maxLen);
}

/**
 * Matches candidate text against a list of candidates using token overlap + Levenshtein
 */
export function findBestMatch<T>(
  query: string,
  items: T[],
  getName: (item: T) => string,
  threshold = 0.65
): { item: T; similarity: number; matchedQuery: string } | null {
  if (!query || items.length === 0) return null;

  const qLower = query.toLowerCase();
  let bestItem: T | null = null;
  let highestScore = 0;
  let matchedStr = '';

  for (const item of items) {
    const targetName = getName(item);
    const targetLower = targetName.toLowerCase();

    // 1. Direct or multi-word exact containment check
    if (qLower.includes(targetLower) || targetLower.includes(qLower)) {
      const score = Math.max(0.9, stringSimilarity(qLower, targetLower));
      if (score > highestScore) {
        highestScore = score;
        bestItem = item;
        matchedStr = targetName;
      }
      continue;
    }

    // 2. Token overlap: check if individual key tokens match (e.g., "Verma", "Balaji", "Vibhuti")
    const targetTokens = targetLower.split(/\s+/).filter((t) => t.length > 2);
    const queryTokens = qLower.split(/\s+/).filter((t) => t.length > 2);

    for (const tToken of targetTokens) {
      for (const qToken of queryTokens) {
        const sim = stringSimilarity(qToken, tToken);
        if (sim >= 0.8 && sim > highestScore) {
          highestScore = sim;
          bestItem = item;
          matchedStr = targetName;
        }
      }
    }

    // 3. Overall string distance
    const overallSim = stringSimilarity(qLower, targetLower);
    if (overallSim > highestScore) {
      highestScore = overallSim;
      bestItem = item;
      matchedStr = targetName;
    }
  }

  if (bestItem && highestScore >= threshold) {
    return {
      item: bestItem,
      similarity: highestScore,
      matchedQuery: matchedStr,
    };
  }

  return null;
}
