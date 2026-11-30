// packages/db/src/mock-db.ts
// In-Memory Database Engine simulating PostgreSQL schema, RLS, and triggers
import { computeEventHash, verifyEventChain } from './hash.js';
import type {
  Yard,
  User,
  Membership,
  Driver,
  Party,
  Site,
  Vehicle,
  Material,
  Challan,
  ChallanLine,
  ChallanEvent,
  DriverAdvance,
  OverrideLog,
  Consent,
  YardRole,
} from './types.js';
import {
  LUCKNOW_YARD,
  LUCKNOW_USERS,
  LUCKNOW_MEMBERSHIPS,
  LUCKNOW_DRIVERS,
  LUCKNOW_PARTIES,
  LUCKNOW_SITES,
  LUCKNOW_VEHICLES,
  LUCKNOW_MATERIALS,
  LUCKNOW_CONSENTS,
} from './seed.js';

export class MockDatabase {
  yards: Map<string, Yard> = new Map();
  users: Map<string, User> = new Map();
  memberships: Map<string, Membership> = new Map();
  drivers: Map<string, Driver> = new Map();
  parties: Map<string, Party> = new Map();
  sites: Map<string, Site> = new Map();
  vehicles: Map<string, Vehicle> = new Map();
  materials: Map<string, Material> = new Map();
  challans: Map<string, Challan> = new Map();
  challanLines: Map<string, ChallanLine> = new Map();
  challanEvents: ChallanEvent[] = [];
  driverAdvances: Map<string, DriverAdvance> = new Map();
  overrides: Map<string, OverrideLog> = new Map();
  consents: Map<string, Consent> = new Map();

  constructor() {
    this.seedLucknow();
  }

  seedLucknow() {
    this.yards.set(LUCKNOW_YARD.id, { ...LUCKNOW_YARD });
    LUCKNOW_USERS.forEach((u) => this.users.set(u.id, { ...u }));
    LUCKNOW_MEMBERSHIPS.forEach((m) => this.memberships.set(m.id, { ...m }));
    LUCKNOW_DRIVERS.forEach((d) => this.drivers.set(d.id, { ...d }));
    LUCKNOW_PARTIES.forEach((p) => this.parties.set(p.id, { ...p }));
    LUCKNOW_SITES.forEach((s) => this.sites.set(s.id, { ...s }));
    LUCKNOW_VEHICLES.forEach((v) => this.vehicles.set(v.id, { ...v }));
    LUCKNOW_MATERIALS.forEach((m) => this.materials.set(m.id, { ...m }));
    LUCKNOW_CONSENTS.forEach((c) => this.consents.set(c.id, { ...c }));

    this.seedDemoChallans();
  }

  private seedDemoChallans() {
    const clerkId = LUCKNOW_USERS[0].id;
    const yardId = LUCKNOW_YARD.id;

    // 1. CONFIRMED Challan
    const ch1 = this.createChallan(clerkId, yardId, {
      challan_no: 'CH-2026-0001',
      party_id: 'e0000000-0000-0000-0000-000000000001',
      site_id: 'f0000000-0000-0000-0000-000000000001',
      vehicle_id: '10000000-0000-0000-0000-000000000001',
      driver_id: 'd0000000-0000-0000-0000-000000000001',
      total_paise: 3120000,
      client_request_id: 'seed-req-001',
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
    this.appendEvent(clerkId, yardId, ch1.id, {
      event_type: 'DISPATCH_AUDIO',
      payload: { transcript: 'UP32 KT 4412 Verma Constructions 6 cum M25', duration_ms: 10200 },
      actor: { id: clerkId, role: 'CLERK', name: 'Ram Ashray' },
    });
    this.appendEvent(clerkId, yardId, ch1.id, {
      event_type: 'SENT',
      payload: { channel: 'WHATSAPP' },
      actor: { role: 'SYSTEM' },
    });
    this.appendEvent(clerkId, yardId, ch1.id, {
      event_type: 'DRIVER_PHOTO',
      payload: { note: 'Site unload photo verified' },
      geo: { lat: 26.8654, lng: 80.9981, accuracy_m: 5 },
      actor: { role: 'DRIVER', name: 'Ramesh Kumar' },
    });
    this.appendEvent(clerkId, yardId, ch1.id, {
      event_type: 'BUYER_TAP',
      payload: { action: 'CONFIRMED' },
      actor: { role: 'BUYER', name: 'Er. Alok Verma' },
    });

    // 2. AUTO_CONFIRMED Challan
    const ch2 = this.createChallan(clerkId, yardId, {
      challan_no: 'CH-2026-0002',
      party_id: 'e0000000-0000-0000-0000-000000000001',
      site_id: 'f0000000-0000-0000-0000-000000000002',
      vehicle_id: '10000000-0000-0000-0000-000000000001',
      driver_id: 'd0000000-0000-0000-0000-000000000001',
      total_paise: 3120000,
      client_request_id: 'seed-req-002',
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
    this.appendEvent(clerkId, yardId, ch2.id, {
      event_type: 'SENT',
      payload: { channel: 'WHATSAPP' },
      actor: { role: 'SYSTEM' },
    });
    this.appendEvent(clerkId, yardId, ch2.id, {
      event_type: 'AUTO_CONFIRM',
      payload: { rule: 'PARTY_4H_WINDOW_ELAPSED' },
      actor: { role: 'SYSTEM' },
    });

    // 3. SENT / In-transit Challan
    const ch3 = this.createChallan(clerkId, yardId, {
      challan_no: 'CH-2026-0003',
      party_id: 'e0000000-0000-0000-0000-000000000002',
      site_id: 'f0000000-0000-0000-0000-000000000003',
      vehicle_id: '10000000-0000-0000-0000-000000000002',
      driver_id: 'd0000000-0000-0000-0000-000000000002',
      total_paise: 3080000,
      client_request_id: 'seed-req-003',
      lines: [
        {
          material_id: '20000000-0000-0000-0000-000000000003',
          qty: 5.5,
          unit: 'cum',
          rate_paise: 560000,
          amount_paise: 3080000,
        },
      ],
    });
    this.appendEvent(clerkId, yardId, ch3.id, {
      event_type: 'SENT',
      payload: { channel: 'WHATSAPP' },
      actor: { role: 'SYSTEM' },
    });

    // 4. DISPUTED Challan
    const ch4 = this.createChallan(clerkId, yardId, {
      challan_no: 'CH-2026-0004',
      party_id: 'e0000000-0000-0000-0000-000000000002',
      site_id: 'f0000000-0000-0000-0000-000000000003',
      vehicle_id: '10000000-0000-0000-0000-000000000002',
      driver_id: 'd0000000-0000-0000-0000-000000000002',
      total_paise: 3080000,
      client_request_id: 'seed-req-004',
      lines: [
        {
          material_id: '20000000-0000-0000-0000-000000000003',
          qty: 5.5,
          unit: 'cum',
          rate_paise: 560000,
          amount_paise: 3080000,
        },
      ],
    });
    this.appendEvent(clerkId, yardId, ch4.id, {
      event_type: 'SENT',
      payload: { channel: 'WHATSAPP' },
      actor: { role: 'SYSTEM' },
    });
    this.appendEvent(clerkId, yardId, ch4.id, {
      event_type: 'DISPUTE',
      payload: { reason: '0.5 cum slump loss claimed' },
      actor: { role: 'BUYER', name: 'Er. Rajesh Pandey' },
    });
  }

  // --- RLS Context Helpers ---
  getUserMembership(userId: string, yardId: string): Membership | undefined {
    return Array.from(this.memberships.values()).find(
      (m) => m.user_id === userId && m.yard_id === yardId
    );
  }

  assertAccess(userId: string, yardId: string, allowedRoles?: YardRole[]) {
    const membership = this.getUserMembership(userId, yardId);
    if (!membership) {
      throw new Error(`RLS Violation: User ${userId} is not a member of yard ${yardId}`);
    }
    if (allowedRoles && !allowedRoles.includes(membership.role)) {
      throw new Error(
        `RLS Violation: Role ${membership.role} insufficient. Required: ${allowedRoles.join(', ')}`
      );
    }
  }

  // --- Challans ---
  createChallan(
    userId: string,
    yardId: string,
    data: Omit<Challan, 'id' | 'yard_id' | 'created_at' | 'updated_at' | 'status' | 'lines'> & {
      lines?: Array<Omit<ChallanLine, 'id' | 'challan_id' | 'created_at'>>;
    }
  ): Challan {
    this.assertAccess(userId, yardId, ['CLERK', 'OWNER']);

    // Check client_request_id idempotency
    const existing = Array.from(this.challans.values()).find(
      (c) => c.client_request_id === data.client_request_id
    );
    if (existing) {
      return existing;
    }

    const id = `challan-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;
    const now = new Date().toISOString();
    const { lines: linesInput, ...challanCore } = data;

    const challan: Challan = {
      ...challanCore,
      id,
      yard_id: yardId,
      status: 'DRAFT',
      created_by: userId,
      created_at: now,
      updated_at: now,
    };

    this.challans.set(id, challan);

    // Save line items
    if (linesInput && linesInput.length > 0) {
      data.lines?.forEach((l, index) => {
        const lineId = `${id}-line-${index + 1}`;
        this.challanLines.set(lineId, {
          ...l,
          id: lineId,
          challan_id: id,
          created_at: now,
        });
      });
    }

    return challan;
  }

  getChallan(userId: string, yardId: string, challanId: string): Challan | undefined {
    this.assertAccess(userId, yardId);
    const challan = this.challans.get(challanId);
    if (!challan || challan.yard_id !== yardId) return undefined;

    // Attach resolved relations
    const party = this.parties.get(challan.party_id);
    const site = challan.site_id ? this.sites.get(challan.site_id) : undefined;
    const vehicle = this.vehicles.get(challan.vehicle_id);
    const driver = challan.driver_id ? this.drivers.get(challan.driver_id) : undefined;
    const lines = Array.from(this.challanLines.values()).filter(
      (l) => l.challan_id === challanId
    );

    return {
      ...challan,
      party_name: party?.name,
      site_name: site?.name,
      vehicle_plate: vehicle?.plate,
      driver_name: driver?.name,
      lines,
    };
  }

  updateChallan(
    userId: string,
    yardId: string,
    challanId: string,
    updates: Partial<Challan>
  ): Challan {
    this.assertAccess(userId, yardId, ['CLERK', 'OWNER']);
    const existing = this.challans.get(challanId);
    if (!existing || existing.yard_id !== yardId) {
      throw new Error(`Challan ${challanId} not found in yard ${yardId}`);
    }

    // Trigger simulation: enforce_confirmed_challan_lock
    if (existing.status === 'CONFIRMED' || existing.status === 'AUTO_CONFIRMED') {
      if (updates.status === 'VOID' && updates.void_reason) {
        // Voiding is permitted
      } else {
        throw new Error(
          `Trigger violation: Challan ${existing.challan_no} is already ${existing.status} and cannot be modified. It may only be voided via a VOID event.`
        );
      }
    }

    const updated: Challan = {
      ...existing,
      ...updates,
      updated_at: new Date().toISOString(),
    };
    this.challans.set(challanId, updated);
    return updated;
  }

  // --- Append-Only Event Store ---
  appendEvent(
    userId: string,
    yardId: string,
    challanId: string,
    eventData: Omit<ChallanEvent, 'id' | 'yard_id' | 'challan_id' | 'occurred_at' | 'prev_hash' | 'hash'>
  ): ChallanEvent {
    this.assertAccess(userId, yardId, ['CLERK', 'OWNER', 'DRIVER']);

    const challan = this.challans.get(challanId);
    if (!challan || challan.yard_id !== yardId) {
      throw new Error(`Challan ${challanId} not found in yard ${yardId}`);
    }

    // Retrieve previous event in chain for this challan
    const existingEvents = this.challanEvents.filter((e) => e.challan_id === challanId);
    const prevEvent = existingEvents.length > 0 ? existingEvents[existingEvents.length - 1] : null;
    const prevHash = prevEvent ? prevEvent.hash : null;

    // Cryptographic hash computation
    const hash = computeEventHash(prevHash, eventData.payload);

    const event: ChallanEvent = {
      ...eventData,
      id: `evt-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
      yard_id: yardId,
      challan_id: challanId,
      occurred_at: new Date().toISOString(),
      prev_hash: prevHash,
      hash,
    };

    this.challanEvents.push(event);

    // Trigger simulation: sync_challan_status_on_event
    let newStatus = challan.status;
    switch (event.event_type) {
      case 'SENT':
        newStatus = 'SENT';
        break;
      case 'SEND_FAILED':
        newStatus = 'SEND_FAILED';
        break;
      case 'BUYER_TAP':
      case 'BUYER_VOICE':
        newStatus = 'CONFIRMED';
        break;
      case 'AUTO_CONFIRM':
        newStatus = 'AUTO_CONFIRMED';
        break;
      case 'DISPUTE':
        newStatus = 'DISPUTED';
        break;
      case 'RESOLVE':
        newStatus = 'RESOLVED';
        break;
      case 'VOID':
        newStatus = 'VOID';
        break;
    }

    if (newStatus !== challan.status) {
      this.challans.set(challanId, {
        ...challan,
        status: newStatus,
        updated_at: event.occurred_at,
      });
    }

    return event;
  }

  // Trigger simulation: enforce_immutable_challan_events
  updateEvent(): never {
    throw new Error(
      'Trigger Exception: challan_events is an immutable, append-only cryptographic ledger. UPDATE operations are strictly forbidden.'
    );
  }

  deleteEvent(): never {
    throw new Error(
      'Trigger Exception: challan_events is an immutable, append-only cryptographic ledger. DELETE operations are strictly forbidden.'
    );
  }

  getEvents(userId: string, yardId: string, challanId: string): ChallanEvent[] {
    this.assertAccess(userId, yardId);
    return this.challanEvents.filter((e) => e.challan_id === challanId);
  }

  // --- Driver Advances (Bhatta) ---
  addDriverAdvance(
    userId: string,
    yardId: string,
    advance: Omit<DriverAdvance, 'id' | 'yard_id' | 'created_at'>
  ): DriverAdvance {
    this.assertAccess(userId, yardId, ['CLERK', 'OWNER']);
    const id = `adv-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;
    const record: DriverAdvance = {
      ...advance,
      id,
      yard_id: yardId,
      created_at: new Date().toISOString(),
    };
    this.driverAdvances.set(id, record);
    return record;
  }

  // --- Overrides ---
  logOverride(
    userId: string,
    yardId: string,
    override: Omit<OverrideLog, 'id' | 'yard_id' | 'created_at'>
  ): OverrideLog {
    this.assertAccess(userId, yardId, ['CLERK', 'OWNER']);
    const id = `ovr-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;
    const record: OverrideLog = {
      ...override,
      id,
      yard_id: yardId,
      created_at: new Date().toISOString(),
    };
    this.overrides.set(id, record);
    return record;
  }

  // --- Consents ---
  getConsent(partyId: string, kind = 'AUTO_CONFIRM'): Consent | undefined {
    return Array.from(this.consents.values()).find(
      (c) => c.party_id === partyId && c.kind === kind
    );
  }
}
