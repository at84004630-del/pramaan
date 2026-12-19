// packages/pipeline/test/pipeline.test.ts
import { describe, it, expect } from 'vitest';
import { processDispatchVoice } from '../src/pipeline.js';
import type { YardContext } from '../src/interfaces.js';
import {
  LUCKNOW_YARD_ID,
  LUCKNOW_VEHICLES,
  LUCKNOW_PARTIES,
  LUCKNOW_SITES,
  LUCKNOW_MATERIALS,
  LUCKNOW_DRIVERS,
} from '@pramaan/db';

const lucknowContext: YardContext = {
  yardId: LUCKNOW_YARD_ID,
  yardName: 'Gomti ReadyMix & Aggregates Pvt. Ltd.',
  vehicles: LUCKNOW_VEHICLES,
  parties: LUCKNOW_PARTIES,
  sites: LUCKNOW_SITES,
  materials: LUCKNOW_MATERIALS,
  drivers: LUCKNOW_DRIVERS,
};

describe('End-to-End Pipeline Scenarios', () => {
  it('Scenario (a): self-correction, bhatta, full resolution', async () => {
    const transcript =
      'Haan, gaadi UP 32 KT 4412, M20... nahi sorry M25 concrete, 6 cubic meter, Verma Constructions ki Vibhuti Khand site bhej rahe hain, driver Ramesh ko 500 bhatta diya.';

    const draft = await processDispatchVoice(lucknowContext, { directTranscript: transcript });

    expect(draft.resolved.vehicle?.plate).toBe('UP32 KT 4412');
    expect(draft.resolved.material?.code).toBe('M25');
    expect(draft.resolved.quantity).toBe(6);
    expect(draft.resolved.party?.name).toBe('Verma Constructions');
    expect(draft.resolved.site?.name).toBe('Vibhuti Khand');
    expect(draft.resolved.driver?.name).toBe('Ramesh Kumar');
    expect(draft.resolved.driverAdvancePaise).toBe(50000); // 500 Rs = 50,000 paise
    expect(draft.readyToApprove).toBe(true);

    // Provenance verification
    expect(draft.provenance.vehicle?.value).toBe('UP32 KT 4412');
    expect(draft.provenance.quantity?.value).toBe(6);
  });

  it('Scenario (b): ambient engine noise, saade paanch (5.5) cum, Hindi bhatta', async () => {
    const transcript =
      '[Engine Noise] Gaadi number UP32 MN 8810, Shree Balaji Infra Shaheed Path, M30 grade saade paanch cum, Suresh ko char sau bhatta.';

    const draft = await processDispatchVoice(lucknowContext, { directTranscript: transcript });

    expect(draft.resolved.vehicle?.plate).toBe('UP32 MN 8810');
    expect(draft.resolved.party?.name).toBe('Shree Balaji Infra');
    expect(draft.resolved.site?.name).toBe('Shaheed Path');
    expect(draft.resolved.material?.code).toBe('M30');
    expect(draft.resolved.quantity).toBe(5.5);
    expect(draft.resolved.driver?.name).toBe('Suresh Yadav');
    expect(draft.resolved.driverAdvancePaise).toBe(40000); // 400 Rs
    expect(draft.readyToApprove).toBe(true);
  });

  it('Scenario (c): tipper steel, missing site disambiguation', async () => {
    const transcript = 'UP78 BR 2109 par 10 ton 12mm steel Apex Builders ko bhej do.';

    const draft = await processDispatchVoice(lucknowContext, { directTranscript: transcript });

    expect(draft.resolved.vehicle?.plate).toBe('UP78 BR 2109');
    expect(draft.resolved.party?.name).toBe('Apex Builders');
    expect(draft.resolved.material?.code).toBe('12MM_TMT');
    expect(draft.resolved.quantity).toBe(10);
    expect(draft.resolved.unit).toBe('ton');

    // Site is auto-resolved because Apex Builders only has 1 site (Hazratganj)
    expect(draft.resolved.site?.name).toBe('Hazratganj');
    expect(draft.readyToApprove).toBe(true);
  });

  it('Scenario (d): capacity override flow (8 cum in 6 cum transit mixer)', async () => {
    const transcript =
      'UP32 KT 4412 mein 8 cum M25 daal do Verma Constructions Vibhuti Khand ke liye.';

    const draft = await processDispatchVoice(lucknowContext, { directTranscript: transcript });

    expect(draft.resolved.vehicle?.plate).toBe('UP32 KT 4412');
    expect(draft.resolved.vehicle?.max_capacity).toBe(6.0);
    expect(draft.resolved.quantity).toBe(8);
    expect(draft.resolved.material?.code).toBe('M25');
    expect(draft.resolved.party?.name).toBe('Verma Constructions');
    expect(draft.resolved.site?.name).toBe('Vibhuti Khand');

    // Soft block trigger verification
    expect(draft.needsOverride).toBe(true);
    expect(draft.warnings.some((w) => w.code === 'CAPACITY_EXCEEDED')).toBe(true);
  });

  it('parses pure Devanagari Web Speech hi-IN transcript cleanly', async () => {
    const transcript = 'गाड़ी यूपी ३२ केटी ४४१२ वर्मा कंस्ट्रक्शन एम 25 छह क्यूबिक मीटर रमेश 500 भत्ता';
    const draft = await processDispatchVoice(lucknowContext, { directTranscript: transcript });

    expect(draft.resolved.vehicle?.plate).toBe('UP32 KT 4412');
    expect(draft.resolved.party?.name).toBe('Verma Constructions');
    expect(draft.resolved.material?.code).toBe('M25');
    expect(draft.resolved.quantity).toBe(6);
    expect(draft.resolved.driver?.name).toBe('Ramesh Kumar');
    expect(draft.resolved.driverAdvancePaise).toBe(50000);
  });
});
