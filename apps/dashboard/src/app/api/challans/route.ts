// apps/dashboard/src/app/api/challans/route.ts
import { NextResponse } from 'next/server';
import {
  MockDatabase,
  LUCKNOW_YARD_ID,
  LUCKNOW_USERS,
  LUCKNOW_VEHICLES,
  LUCKNOW_PARTIES,
  LUCKNOW_SITES,
  LUCKNOW_MATERIALS,
  LUCKNOW_DRIVERS,
} from '@pramaan/db';

const globalForDb = globalThis as unknown as { pramaanDb: MockDatabase };
const db = globalForDb.pramaanDb || new MockDatabase();
if (process.env.NODE_ENV !== 'production') globalForDb.pramaanDb = db;

// Seed 4 initial dispatches if database is currently fresh
function ensurePilotChallans() {
  if (db.challans.size > 0) return;

  const clerkId = LUCKNOW_USERS[0].id;
  const yardId = LUCKNOW_YARD_ID;

  // 1. CONFIRMED Challan
  const ch1 = db.createChallan(clerkId, yardId, {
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
  db.appendEvent(clerkId, yardId, ch1.id, {
    event_type: 'DISPATCH_AUDIO',
    payload: { transcript: 'UP32 KT 4412 Verma Constructions 6 cum M25', duration_ms: 10200 },
    actor: { id: clerkId, role: 'CLERK', name: 'Ram Ashray' },
  });
  db.appendEvent(clerkId, yardId, ch1.id, {
    event_type: 'SENT',
    payload: { channel: 'WHATSAPP' },
    actor: { role: 'SYSTEM' },
  });
  db.appendEvent(clerkId, yardId, ch1.id, {
    event_type: 'DRIVER_PHOTO',
    payload: { note: 'Site unload photo verified' },
    geo: { lat: 26.8654, lng: 80.9981, accuracy_m: 5 },
    actor: { role: 'DRIVER', name: 'Ramesh Kumar' },
  });
  db.appendEvent(clerkId, yardId, ch1.id, {
    event_type: 'BUYER_TAP',
    payload: { action: 'CONFIRMED' },
    actor: { role: 'BUYER', name: 'Er. Alok Verma' },
  });

  // 2. AUTO_CONFIRMED Challan (Billable, unacknowledged)
  const ch2 = db.createChallan(clerkId, yardId, {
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
  db.appendEvent(clerkId, yardId, ch2.id, {
    event_type: 'SENT',
    payload: { channel: 'WHATSAPP' },
    actor: { role: 'SYSTEM' },
  });
  db.appendEvent(clerkId, yardId, ch2.id, {
    event_type: 'AUTO_CONFIRM',
    payload: { rule: 'PARTY_4H_WINDOW_ELAPSED' },
    actor: { role: 'SYSTEM' },
  });

  // 3. SENT / PENDING CONFIRMATION (<2h)
  const ch3 = db.createChallan(clerkId, yardId, {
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
  db.appendEvent(clerkId, yardId, ch3.id, {
    event_type: 'SENT',
    payload: { channel: 'WHATSAPP' },
    actor: { role: 'SYSTEM' },
  });

  // 4. DISPUTED Challan
  const ch4 = db.createChallan(clerkId, yardId, {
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
  db.appendEvent(clerkId, yardId, ch4.id, {
    event_type: 'SENT',
    payload: { channel: 'WHATSAPP' },
    actor: { role: 'SYSTEM' },
  });
  db.appendEvent(clerkId, yardId, ch4.id, {
    event_type: 'DISPUTE',
    payload: {
      reason: '0.5 cum slump loss / shortage claimed at pour',
      claimed_qty: 5.0,
    },
    actor: { role: 'BUYER', name: 'Er. Rajesh Pandey' },
  });
}

export async function GET() {
  ensurePilotChallans();
  const userId = LUCKNOW_USERS[1].id; // Owner
  const yardId = LUCKNOW_YARD_ID;

  const challans = Array.from(db.challans.values()).map((c) => {
    return db.getChallan(userId, yardId, c.id);
  });

  const events = db.challanEvents;
  const overrides = Array.from(db.overrides.values());

  return NextResponse.json({
    challans: challans.filter(Boolean),
    events,
    overrides,
  });
}
