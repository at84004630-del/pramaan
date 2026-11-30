// packages/db/src/hash.ts
// Deterministic SHA-256 cryptographic chaining for append-only challan events
import { createHash } from 'crypto';
import type { ChallanEvent } from './types.js';

/**
 * Deterministically serialize any JavaScript object / primitive so that
 * key order does not affect the SHA-256 hash.
 */
export function canonicalJsonStringify(obj: any): string {
  if (obj === null || typeof obj !== 'object') {
    return JSON.stringify(obj);
  }

  if (Array.isArray(obj)) {
    return '[' + obj.map((item) => canonicalJsonStringify(item)).join(',') + ']';
  }

  const keys = Object.keys(obj).sort();
  const entries = keys.map((key) => {
    return JSON.stringify(key) + ':' + canonicalJsonStringify(obj[key]);
  });

  return '{' + entries.join(',') + '}';
}

/**
 * Computes SHA256(prev_hash || canonical_payload)
 * If prev_hash is null (Genesis event), uses 64 zeros as the seed.
 */
export function computeEventHash(prevHash: string | null, payload: any): string {
  const effectivePrevHash = prevHash || '0'.repeat(64);
  const serialized = canonicalJsonStringify(payload);
  const dataToHash = `${effectivePrevHash}|${serialized}`;
  return createHash('sha256').update(dataToHash, 'utf8').digest('hex');
}

/**
 * Validates a sequential chain of challan events.
 * Returns valid: true if every hash matches the expected SHA-256 calculation.
 */
export function verifyEventChain(events: ChallanEvent[]): {
  valid: boolean;
  brokenAt?: number;
  reason?: string;
  expectedHash?: string;
  actualHash?: string;
} {
  if (!events || events.length === 0) {
    return { valid: true };
  }

  for (let i = 0; i < events.length; i++) {
    const current = events[i];
    const prev = i > 0 ? events[i - 1] : null;
    const expectedPrevHash = prev ? prev.hash : null;

    if (current.prev_hash !== expectedPrevHash) {
      return {
        valid: false,
        brokenAt: i,
        reason: `Previous hash pointer mismatch at index ${i}. Expected: ${expectedPrevHash}, found: ${current.prev_hash}`,
        expectedHash: expectedPrevHash || undefined,
        actualHash: current.prev_hash || undefined,
      };
    }

    const calculatedHash = computeEventHash(current.prev_hash, current.payload);
    if (calculatedHash !== current.hash) {
      return {
        valid: false,
        brokenAt: i,
        reason: `Hash tampered or invalid at index ${i} (${current.event_type}). Calculated: ${calculatedHash}, stored: ${current.hash}`,
        expectedHash: calculatedHash,
        actualHash: current.hash,
      };
    }
  }

  return { valid: true };
}
