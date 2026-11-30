// apps/gate-pwa/src/app/api/dispatch/route.ts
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
import { getMessagingProvider } from '@pramaan/pipeline';

// Global singleton instance for local demo server
const globalForDb = globalThis as unknown as { pramaanDb: MockDatabase };
const db = globalForDb.pramaanDb || new MockDatabase();
if (process.env.NODE_ENV !== 'production') globalForDb.pramaanDb = db;

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      client_request_id,
      yard_id = LUCKNOW_YARD_ID,
      user_id = LUCKNOW_USERS[0].id, // Ram Ashray
      transcript,
      resolved,
      override,
    } = body;

    if (!client_request_id) {
      return NextResponse.json({ error: 'Missing client_request_id' }, { status: 400 });
    }

    // 1. Idempotency Check: if already created with this client_request_id, return existing
    const existing = Array.from(db.challans.values()).find(
      (c) => c.client_request_id === client_request_id
    );
    if (existing) {
      const full = db.getChallan(user_id, yard_id, existing.id);
      return NextResponse.json({ challan: full, status: 'EXISTING_IDEMPOTENT' });
    }

    // 2. Resolve Master IDs
    const vehicle = LUCKNOW_VEHICLES.find(
      (v) => v.plate.replace(/\s+/g, '') === resolved.vehicle_plate.replace(/\s+/g, '')
    ) || LUCKNOW_VEHICLES[0];

    const party = LUCKNOW_PARTIES.find(
      (p) => p.name.toLowerCase() === resolved.party_name.toLowerCase()
    ) || LUCKNOW_PARTIES[0];

    const site = resolved.site_name
      ? LUCKNOW_SITES.find((s) => s.name.toLowerCase() === resolved.site_name.toLowerCase())
      : LUCKNOW_SITES.find((s) => s.party_id === party.id);

    const material = LUCKNOW_MATERIALS.find(
      (m) => m.code === resolved.material_code
    ) || LUCKNOW_MATERIALS[1]; // M25 default

    const driver = resolved.driver_name
      ? LUCKNOW_DRIVERS.find((d) => d.name.toLowerCase().includes(resolved.driver_name.toLowerCase()))
      : LUCKNOW_DRIVERS[0];

    // Generate consecutive Challan Serial: CH-2026-0001, 0002...
    const count = db.challans.size + 1;
    const challanNo = `CH-2026-${count.toString().padStart(4, '0')}`;

    // 3. Create Challan Record
    const challan = db.createChallan(user_id, yard_id, {
      challan_no: challanNo,
      party_id: party.id,
      site_id: site?.id,
      vehicle_id: vehicle.id,
      driver_id: driver?.id,
      total_paise: resolved.total_paise,
      client_request_id,
      lines: [
        {
          material_id: material.id,
          qty: resolved.quantity,
          unit: resolved.unit,
          rate_paise: resolved.rate_paise,
          amount_paise: resolved.total_paise,
        },
      ],
    });

    // 4. Append Genesis Event: DISPATCH_AUDIO
    db.appendEvent(user_id, yard_id, challan.id, {
      event_type: 'DISPATCH_AUDIO',
      payload: {
        transcript,
        format: 'audio/opus',
        sampleRate: 16000,
        recorded_at: new Date().toISOString(),
      },
      actor: { id: user_id, role: 'CLERK', name: 'Ram Ashray' },
    });

    // 5. Append EXTRACTED Event
    db.appendEvent(user_id, yard_id, challan.id, {
      event_type: 'EXTRACTED',
      payload: {
        raw_plate: resolved.vehicle_plate,
        raw_party: resolved.party_name,
        raw_quantity: resolved.quantity,
        raw_material: resolved.material_code,
      },
      actor: { role: 'SYSTEM' },
    });

    // 6. Append OVERRIDE Event if soft block was overridden
    if (override && override.rule) {
      db.logOverride(user_id, yard_id, {
        challan_id: challan.id,
        rule: override.rule,
        reason_code: override.reason_code,
        notes: override.notes,
        approved_by: user_id,
      });

      db.appendEvent(user_id, yard_id, challan.id, {
        event_type: 'OVERRIDE',
        payload: {
          rule: override.rule,
          reason_code: override.reason_code,
          notes: override.notes,
        },
        actor: { id: user_id, role: 'CLERK', name: 'Ram Ashray' },
      });
    }

    // 7. Record Driver Advance Bhatta if present
    if (resolved.driver_advance_paise && resolved.driver_advance_paise > 0 && driver) {
      db.addDriverAdvance(user_id, yard_id, {
        challan_id: challan.id,
        driver_id: driver.id,
        amount_paise: resolved.driver_advance_paise,
        payment_mode: 'CASH',
        notes: 'Gate dispatch fuel/food bhatta',
      });
    }

    // 8. Send WhatsApp Notification to Buyer
    const messaging = getMessagingProvider();
    const dashboardBase = process.env.NEXT_PUBLIC_DASHBOARD_URL || 'http://localhost:3001';
    const gateBase = process.env.NEXT_PUBLIC_GATE_URL || 'http://localhost:3000';

    const sendRes = await messaging.sendChallan({
      toPhone: party.phone,
      challanNo: challan.challan_no,
      buyerName: party.name,
      vehiclePlate: vehicle.plate,
      materialSummary: `${material.name} (${material.code})`,
      quantity: resolved.quantity,
      unit: resolved.unit,
      amountPaise: resolved.total_paise,
      confirmUrl: `${dashboardBase}/buyer-simulator?challan=${challan.challan_no}&action=confirm`,
      disputeUrl: `${dashboardBase}/buyer-simulator?challan=${challan.challan_no}&action=dispute`,
    });

    // 9. Append SENT Event (updates status to SENT)
    db.appendEvent(user_id, yard_id, challan.id, {
      event_type: sendRes.status === 'SENT' ? 'SENT' : 'SEND_FAILED',
      payload: {
        channel: 'WHATSAPP',
        message_id: sendRes.messageId,
        recipient: party.phone,
      },
      actor: { role: 'SYSTEM' },
    });

    const fullChallan = db.getChallan(user_id, yard_id, challan.id);
    return NextResponse.json({ challan: fullChallan, status: 'CREATED' });
  } catch (error: any) {
    console.error('Dispatch API error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
