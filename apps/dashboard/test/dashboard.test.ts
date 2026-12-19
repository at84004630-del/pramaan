// apps/dashboard/test/dashboard.test.ts
import { describe, it, expect } from 'vitest';
import { GET as getTallyCsv } from '../src/app/api/export/tally/route.js';
import { GET as getSttStatus, POST as postStt } from '../src/app/api/stt/route.js';

describe('Milestone 5 Gate: Dashboard & Tally CSV Export Verification', () => {
  it('generates a valid, parseable Tally/GST Delivery Challan CSV with mandatory legal disclosures', async () => {
    const res = await getTallyCsv(new Request('http://localhost/api/export/tally'));
    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toContain('text/csv');

    const csvText = await res.text();
    expect(csvText).toBeDefined();

    const lines = csvText.split('\r\n').filter(Boolean);
    expect(lines.length).toBeGreaterThan(1);

    const headers = lines[0].split(',');
    expect(headers).toContain('Dispatch_Date');
    expect(headers).toContain('Challan_Number');
    expect(headers).toContain('Buyer_Party');
    expect(headers).toContain('Vehicle_Plate');
    expect(headers).toContain('Amount_INR');
    expect(headers).toContain('Lifecycle_Status');
    expect(headers).toContain('Cryptographic_SHA256');
    expect(headers).toContain('Statutory_Classification');

    // Verify row structure and legal scope guard footer
    for (let i = 1; i < lines.length; i++) {
      const row = lines[i];
      expect(row).toContain('Delivery challan. Not a tax invoice.');
      expect(row).not.toContain('Tax Invoice');
      expect(row).not.toContain('GST Invoice');
    }
  });

  it('reports /api/stt availability and returns a safe unconfigured fallback when STT keys are unset', async () => {
    const statusRes = await getSttStatus();
    expect(statusRes.status).toBe(200);
    const statusJson = await statusRes.json();
    expect(typeof statusJson.available).toBe('boolean');

    if (!statusJson.available) {
      const postRes = await postStt(new Request('http://localhost/api/stt', { method: 'POST' }));
      expect(postRes.status).toBe(200);
      const postJson = await postRes.json();
      expect(postJson.available).toBe(false);
      expect(postJson.reason).toBe('NO_STT_KEY');
    }
  });
});
