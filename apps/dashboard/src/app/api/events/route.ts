// apps/dashboard/src/app/api/events/route.ts
import { NextResponse } from 'next/server';
import {
  MockDatabase,
  LUCKNOW_YARD_ID,
  LUCKNOW_USERS,
  type EventType,
} from '@pramaan/db';

const globalForDb = globalThis as unknown as { pramaanDb: MockDatabase };
const db = globalForDb.pramaanDb || new MockDatabase();
if (process.env.NODE_ENV !== 'production') globalForDb.pramaanDb = db;

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      challan_no,
      event_type,
      payload = {},
      media_url,
      geo,
      actor = { role: 'BUYER', name: 'Site Engineer' },
    } = body;

    if (!challan_no || !event_type) {
      return NextResponse.json(
        { error: 'Missing challan_no or event_type' },
        { status: 400 }
      );
    }

    const challan = Array.from(db.challans.values()).find(
      (c) => c.challan_no.toUpperCase() === challan_no.toUpperCase()
    );

    if (!challan) {
      return NextResponse.json({ error: 'Challan not found' }, { status: 404 });
    }

    const userId = LUCKNOW_USERS[0].id;
    const yardId = challan.yard_id || LUCKNOW_YARD_ID;

    // Append cryptographic event
    const event = db.appendEvent(userId, yardId, challan.id, {
      event_type: event_type as EventType,
      payload,
      media_url,
      geo,
      actor,
    });

    const updatedChallan = db.getChallan(userId, yardId, challan.id);

    return NextResponse.json({
      success: true,
      event,
      challan: updatedChallan,
    });
  } catch (error: any) {
    console.error('Event append API error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
