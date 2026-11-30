// packages/db/test/rls.test.ts
import { describe, it, expect, beforeEach } from 'vitest';
import { MockDatabase } from '../src/mock-db.js';
import { verifyEventChain } from '../src/hash.js';
import { LUCKNOW_YARD_ID, LUCKNOW_USERS } from '../src/seed.js';

describe('Database Schema, Triggers, and RLS Policies', () => {
  let db: MockDatabase;
  const clerkId = LUCKNOW_USERS[0].id; // Ram Ashray
  const ownerId = LUCKNOW_USERS[1].id; // Er. Pradeep Mishra
  const foreignYardId = '99999999-9999-9999-9999-999999999999';

  beforeEach(() => {
    db = new MockDatabase();
  });

  describe('1. Schema & Seed Initialization', () => {
    it('initializes the Lucknow pilot dataset with yard, parties, vehicles, and materials', () => {
      const yard = db.yards.get(LUCKNOW_YARD_ID);
      expect(yard).toBeDefined();
      expect(yard?.name).toBe('Gomti ReadyMix & Aggregates Pvt. Ltd.');

      expect(db.parties.size).toBe(3);
      expect(db.vehicles.size).toBe(3);
      expect(db.materials.size).toBe(4);
      expect(db.drivers.size).toBe(3);
    });
  });

  describe('2. Multi-Tenant RLS Enforcement', () => {
    it('blocks access when a user attempts to operate in an unassigned yard', () => {
      expect(() => {
        db.createChallan(clerkId, foreignYardId, {
          challan_no: 'CH-TEST-001',
          party_id: 'e0000000-0000-0000-0000-000000000001',
          vehicle_id: '10000000-0000-0000-0000-000000000001',
          total_paise: 3120000,
          client_request_id: 'req-rls-001',
        });
      }).toThrow(/RLS Violation/i);
    });

    it('allows valid yard members with CLERK or OWNER role to create challans', () => {
      const challan = db.createChallan(clerkId, LUCKNOW_YARD_ID, {
        challan_no: 'CH-2026-0001',
        party_id: 'e0000000-0000-0000-0000-000000000001',
        site_id: 'f0000000-0000-0000-0000-000000000001',
        vehicle_id: '10000000-0000-0000-0000-000000000001',
        total_paise: 3120000,
        client_request_id: 'req-001',
        lines: [
          {
            material_id: '20000000-0000-0000-0000-000000000002',
            qty: 6.0,
            unit: 'cum',
            rate_paise: 520000,
            amount_paise: 3120000,
          },
        ],
      });

      expect(challan).toBeDefined();
      expect(challan.status).toBe('DRAFT');

      const retrieved = db.getChallan(clerkId, LUCKNOW_YARD_ID, challan.id);
      expect(retrieved?.party_name).toBe('Verma Constructions');
      expect(retrieved?.vehicle_plate).toBe('UP32 KT 4412');
      expect(retrieved?.lines?.length).toBe(1);
    });
  });

  describe('3. Trigger Enforcement: Immutable Append-Only Ledger', () => {
    it('strictly forbids UPDATE operations on challan_events', () => {
      expect(() => {
        db.updateEvent();
      }).toThrow(/Trigger Exception: challan_events is an immutable/i);
    });

    it('strictly forbids DELETE operations on challan_events', () => {
      expect(() => {
        db.deleteEvent();
      }).toThrow(/Trigger Exception: challan_events is an immutable/i);
    });

    it('appends events in a verifiable SHA-256 cryptographic chain', () => {
      const challan = db.createChallan(clerkId, LUCKNOW_YARD_ID, {
        challan_no: 'CH-2026-0002',
        party_id: 'e0000000-0000-0000-0000-000000000001',
        vehicle_id: '10000000-0000-0000-0000-000000000001',
        total_paise: 3120000,
        client_request_id: 'req-002',
      });

      // 1. Genesis event: DISPATCH_AUDIO
      const evt1 = db.appendEvent(clerkId, LUCKNOW_YARD_ID, challan.id, {
        event_type: 'DISPATCH_AUDIO',
        payload: { duration_ms: 10400, format: 'audio/opus' },
        actor: { id: clerkId, role: 'CLERK', name: 'Ram Ashray' },
      });
      expect(evt1.prev_hash).toBeNull();
      expect(evt1.hash).toBeDefined();

      // 2. Second event: TRANSCRIPT
      const evt2 = db.appendEvent(clerkId, LUCKNOW_YARD_ID, challan.id, {
        event_type: 'TRANSCRIPT',
        payload: { text: 'gaadi UP32 KT 4412 M25 6 cum Verma Constructions' },
        actor: { role: 'SYSTEM' },
      });
      expect(evt2.prev_hash).toBe(evt1.hash);

      // 3. Third event: SENT
      const evt3 = db.appendEvent(clerkId, LUCKNOW_YARD_ID, challan.id, {
        event_type: 'SENT',
        payload: { channel: 'WHATSAPP', recipient: '+919876500001' },
        actor: { id: clerkId, role: 'CLERK' },
      });
      expect(evt3.prev_hash).toBe(evt2.hash);

      // Verify chain
      const events = db.getEvents(clerkId, LUCKNOW_YARD_ID, challan.id);
      expect(events.length).toBe(3);

      const verification = verifyEventChain(events);
      expect(verification.valid).toBe(true);

      // Verify status derivation trigger
      const updatedChallan = db.getChallan(clerkId, LUCKNOW_YARD_ID, challan.id);
      expect(updatedChallan?.status).toBe('SENT');
    });

    it('detects tampering in event payload or hash pointer', () => {
      const challan = db.createChallan(clerkId, LUCKNOW_YARD_ID, {
        challan_no: 'CH-2026-0003',
        party_id: 'e0000000-0000-0000-0000-000000000001',
        vehicle_id: '10000000-0000-0000-0000-000000000001',
        total_paise: 3120000,
        client_request_id: 'req-003',
      });

      db.appendEvent(clerkId, LUCKNOW_YARD_ID, challan.id, {
        event_type: 'DISPATCH_AUDIO',
        payload: { duration_ms: 8000 },
        actor: { role: 'CLERK' },
      });

      db.appendEvent(clerkId, LUCKNOW_YARD_ID, challan.id, {
        event_type: 'SENT',
        payload: { channel: 'WHATSAPP' },
        actor: { role: 'CLERK' },
      });

      const events = db.getEvents(clerkId, LUCKNOW_YARD_ID, challan.id);

      // Tamper with event 0 payload
      events[0].payload = { duration_ms: 999999 };

      const check = verifyEventChain(events);
      expect(check.valid).toBe(false);
      expect(check.brokenAt).toBe(0);
      expect(check.reason).toContain('Hash tampered');
    });
  });

  describe('4. Trigger Enforcement: Confirmed Challan Lock', () => {
    it('blocks direct edits to confirmed challan records, allowing only VOID', () => {
      const challan = db.createChallan(clerkId, LUCKNOW_YARD_ID, {
        challan_no: 'CH-2026-0004',
        party_id: 'e0000000-0000-0000-0000-000000000001',
        vehicle_id: '10000000-0000-0000-0000-000000000001',
        total_paise: 3120000,
        client_request_id: 'req-004',
      });

      // Confirm via buyer event
      db.appendEvent(clerkId, LUCKNOW_YARD_ID, challan.id, {
        event_type: 'BUYER_TAP',
        payload: { action: 'CONFIRMED', phone: '+919876500001' },
        actor: { role: 'BUYER', name: 'Er. Alok Verma' },
      });

      const confirmedChallan = db.getChallan(clerkId, LUCKNOW_YARD_ID, challan.id);
      expect(confirmedChallan?.status).toBe('CONFIRMED');

      // Attempt to modify total_paise or vehicle
      expect(() => {
        db.updateChallan(clerkId, LUCKNOW_YARD_ID, challan.id, {
          total_paise: 1000000,
        });
      }).toThrow(/Trigger violation: Challan .* is already CONFIRMED and cannot be modified/i);

      // Voiding with reason is allowed
      const voided = db.updateChallan(clerkId, LUCKNOW_YARD_ID, challan.id, {
        status: 'VOID',
        void_reason: 'Concrete rejected at site due to slump loss (>90 min in transit)',
      });
      expect(voided.status).toBe('VOID');
      expect(voided.void_reason).toContain('slump loss');
    });
  });
});
