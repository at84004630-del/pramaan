// apps/gate-pwa/test/buyer-loop.test.ts
import { describe, it, expect, beforeEach } from 'vitest';
import {
  MockDatabase,
  LUCKNOW_YARD_ID,
  LUCKNOW_USERS,
  verifyEventChain,
} from '@pramaan/db';
import { ConsoleWhatsApp } from '@pramaan/pipeline';

describe('Milestone 4 Gate: Full Buyer Confirmation Loop & Cryptographic Hash Chain Audit', () => {
  let db: MockDatabase;
  const clerkId = LUCKNOW_USERS[0].id; // Ram Ashray
  const ownerId = LUCKNOW_USERS[1].id; // Er. Pradeep Mishra
  const whatsapp = new ConsoleWhatsApp();

  beforeEach(() => {
    db = new MockDatabase();
  });

  it('Path A: Dispatch -> Driver Photo (GPS) -> Buyer Confirms -> Status CONFIRMED and Hash Chain Intact', async () => {
    // 1. Dispatch Challan at Gate
    const challan = db.createChallan(clerkId, LUCKNOW_YARD_ID, {
      challan_no: 'CH-2026-0101',
      party_id: 'e0000000-0000-0000-0000-000000000001', // Verma Constructions
      site_id: 'f0000000-0000-0000-0000-000000000001',  // Vibhuti Khand
      vehicle_id: '10000000-0000-0000-0000-000000000001', // UP32 KT 4412
      driver_id: 'd0000000-0000-0000-0000-000000000001',  // Ramesh Kumar
      total_paise: 3120000, // 6 cum M25
      client_request_id: 'req_loop_001',
    });

    // 2. Initial Gate Events
    db.appendEvent(clerkId, LUCKNOW_YARD_ID, challan.id, {
      event_type: 'DISPATCH_AUDIO',
      payload: { transcript: 'gaadi UP32 KT 4412 Verma Constructions 6 cum M25', duration_ms: 9800 },
      actor: { id: clerkId, role: 'CLERK', name: 'Ram Ashray' },
    });

    db.appendEvent(clerkId, LUCKNOW_YARD_ID, challan.id, {
      event_type: 'EXTRACTED',
      payload: { raw_plate: 'UP32 KT 4412', raw_party: 'Verma Constructions', raw_quantity: 6 },
      actor: { role: 'SYSTEM' },
    });

    // Send WhatsApp notification
    const waResult = await whatsapp.sendChallan({
      toPhone: '+919876500001',
      challanNo: challan.challan_no,
      buyerName: 'Verma Constructions',
      vehiclePlate: 'UP32 KT 4412',
      materialSummary: 'Ready-Mix Concrete (M25)',
      quantity: 6,
      unit: 'cum',
      amountPaise: 3120000,
      confirmUrl: `http://localhost:3001/buyer-simulator?challan=${challan.challan_no}&action=confirm`,
      disputeUrl: `http://localhost:3001/buyer-simulator?challan=${challan.challan_no}&action=dispute`,
    });

    expect(waResult.status).toBe('SENT');

    db.appendEvent(clerkId, LUCKNOW_YARD_ID, challan.id, {
      event_type: 'SENT',
      payload: { channel: 'WHATSAPP', message_id: waResult.messageId },
      actor: { role: 'SYSTEM' },
    });

    const sentChallan = db.getChallan(clerkId, LUCKNOW_YARD_ID, challan.id);
    expect(sentChallan?.status).toBe('SENT');

    // 3. Driver captures unloading photo with GPS geofence at site
    const photoEvt = db.appendEvent(clerkId, LUCKNOW_YARD_ID, challan.id, {
      event_type: 'DRIVER_PHOTO',
      media_url: 'data:image/jpeg;base64,mock_unload_photo_payload',
      geo: { lat: 26.8654, lng: 80.9981, accuracy_m: 6 },
      actor: { role: 'DRIVER', name: 'Ramesh Kumar' },
      payload: { note: 'Site unloading completed at Vibhuti Khand' },
    });
    expect(photoEvt.geo?.lat).toBe(26.8654);

    // 4. Buyer taps "Confirm Delivery" on WhatsApp
    const buyerConfirmEvt = db.appendEvent(clerkId, LUCKNOW_YARD_ID, challan.id, {
      event_type: 'BUYER_TAP',
      payload: {
        action: 'CONFIRM',
        phone: '+919876500001',
        device: 'WhatsApp Mobile / Chrome',
      },
      actor: { role: 'BUYER', name: 'Er. Alok Verma' },
    });

    // 5. Verify Challan status automatically transitioned to CONFIRMED
    const confirmedChallan = db.getChallan(clerkId, LUCKNOW_YARD_ID, challan.id);
    expect(confirmedChallan?.status).toBe('CONFIRMED');

    // 6. Verify cryptographic hash chain on proof page
    const allEvents = db.getEvents(clerkId, LUCKNOW_YARD_ID, challan.id);
    expect(allEvents.length).toBe(5);

    const check = verifyEventChain(allEvents);
    expect(check.valid).toBe(true);
    expect(check.brokenAt).toBeUndefined();
  });

  it('Path B: Dispatch -> Buyer Disputes (Short) -> Owner Resolves -> Status RESOLVED and Chain Intact', async () => {
    const challan = db.createChallan(clerkId, LUCKNOW_YARD_ID, {
      challan_no: 'CH-2026-0102',
      party_id: 'e0000000-0000-0000-0000-000000000002', // Shree Balaji Infra
      site_id: 'f0000000-0000-0000-0000-000000000003',  // Shaheed Path
      vehicle_id: '10000000-0000-0000-0000-000000000002', // UP32 MN 8810
      total_paise: 3080000, // 5.5 cum M30
      client_request_id: 'req_loop_002',
    });

    db.appendEvent(clerkId, LUCKNOW_YARD_ID, challan.id, {
      event_type: 'SENT',
      payload: { channel: 'WHATSAPP' },
      actor: { role: 'SYSTEM' },
    });

    // Buyer reports dispute: received only 5.0 cum instead of 5.5 cum due to pump spill
    db.appendEvent(clerkId, LUCKNOW_YARD_ID, challan.id, {
      event_type: 'DISPUTE',
      payload: {
        dispute_type: 'SHORT_QUANTITY',
        claimed_quantity: 5.0,
        expected_quantity: 5.5,
        unit: 'cum',
        reason: 'Pump pipe choked, 0.5 cum concrete wasted before pour',
        reported_by: 'Er. Rajesh Pandey',
      },
      actor: { role: 'BUYER', name: 'Er. Rajesh Pandey' },
    });

    const disputedChallan = db.getChallan(clerkId, LUCKNOW_YARD_ID, challan.id);
    expect(disputedChallan?.status).toBe('DISPUTED');

    // Yard Owner resolves dispute by adjusting billable quantity
    db.appendEvent(ownerId, LUCKNOW_YARD_ID, challan.id, {
      event_type: 'RESOLVE',
      payload: {
        resolution_action: 'CREDIT_NOTE_ADJUSTMENT',
        agreed_quantity: 5.0,
        adjusted_total_paise: 2800000,
        resolution_notes: 'Owner approved 0.5 cum rebate for line blockage',
        resolved_by: 'Er. Pradeep Mishra',
      },
      actor: { id: ownerId, role: 'OWNER', name: 'Er. Pradeep Mishra' },
    });

    const resolvedChallan = db.getChallan(clerkId, LUCKNOW_YARD_ID, challan.id);
    expect(resolvedChallan?.status).toBe('RESOLVED');

    // Verify hash chain
    const events = db.getEvents(clerkId, LUCKNOW_YARD_ID, challan.id);
    expect(events.length).toBe(3);
    const verification = verifyEventChain(events);
    expect(verification.valid).toBe(true);
  });

  it('Path C: Auto-Confirm Job with Party Consent Check', async () => {
    // 1. Party with consent (Verma Constructions)
    const challanConsent = db.createChallan(clerkId, LUCKNOW_YARD_ID, {
      challan_no: 'CH-2026-0103',
      party_id: 'e0000000-0000-0000-0000-000000000001', // Verma Constructions has active consent
      vehicle_id: '10000000-0000-0000-0000-000000000001',
      total_paise: 3120000,
      client_request_id: 'req_loop_003',
    });

    db.appendEvent(clerkId, LUCKNOW_YARD_ID, challanConsent.id, {
      event_type: 'SENT',
      payload: { channel: 'WHATSAPP' },
      actor: { role: 'SYSTEM' },
    });

    // Check party consent
    const consent = db.getConsent(challanConsent.party_id, 'AUTO_CONFIRM');
    expect(consent).toBeDefined();

    // Trigger auto confirm
    db.appendEvent(clerkId, LUCKNOW_YARD_ID, challanConsent.id, {
      event_type: 'AUTO_CONFIRM',
      payload: {
        consent_id: consent?.id,
        window_hours: 4,
        rule: 'PARTY_CONFIGURED_WINDOW_ELAPSED',
      },
      actor: { role: 'SYSTEM', name: 'AutoConfirm Job' },
    });

    const autoConfirmed = db.getChallan(clerkId, LUCKNOW_YARD_ID, challanConsent.id);
    expect(autoConfirmed?.status).toBe('AUTO_CONFIRMED');

    // 2. Party without consent (Apex Builders has NO auto-confirm consent)
    const challanNoConsent = db.createChallan(clerkId, LUCKNOW_YARD_ID, {
      challan_no: 'CH-2026-0104',
      party_id: 'e0000000-0000-0000-0000-000000000003', // Apex Builders
      vehicle_id: '10000000-0000-0000-0000-000000000003',
      total_paise: 5800000,
      client_request_id: 'req_loop_004',
    });

    const noConsent = db.getConsent(challanNoConsent.party_id, 'AUTO_CONFIRM');
    expect(noConsent).toBeUndefined(); // Consent is required before auto-confirm!
  });

  it('Path D: Cryptographic Tamper Defense: Immediate detection of altered payload', async () => {
    const challan = db.createChallan(clerkId, LUCKNOW_YARD_ID, {
      challan_no: 'CH-2026-0105',
      party_id: 'e0000000-0000-0000-0000-000000000001',
      vehicle_id: '10000000-0000-0000-0000-000000000001',
      total_paise: 3120000,
      client_request_id: 'req_loop_005',
    });

    db.appendEvent(clerkId, LUCKNOW_YARD_ID, challan.id, {
      event_type: 'DISPATCH_AUDIO',
      payload: { quantity: 6 },
      actor: { role: 'CLERK' },
    });

    db.appendEvent(clerkId, LUCKNOW_YARD_ID, challan.id, {
      event_type: 'SENT',
      payload: { channel: 'WHATSAPP' },
      actor: { role: 'SYSTEM' },
    });

    const events = db.getEvents(clerkId, LUCKNOW_YARD_ID, challan.id);
    expect(verifyEventChain(events).valid).toBe(true);

    // Maliciously alter payload of event 0 (e.g. attempting to tamper quantity from 6 to 10)
    events[0].payload = { quantity: 10 };

    const tamperResult = verifyEventChain(events);
    expect(tamperResult.valid).toBe(false);
    expect(tamperResult.brokenAt).toBe(0);
    expect(tamperResult.reason).toContain('Hash tampered');
  });
});
