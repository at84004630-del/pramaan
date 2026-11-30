// apps/dashboard/src/app/api/challan/[challan_no]/route.ts
import { NextResponse } from 'next/server';
import {
  MockDatabase,
  LUCKNOW_YARD_ID,
  LUCKNOW_USERS,
  verifyEventChain,
} from '@pramaan/db';

const globalForDb = globalThis as unknown as { pramaanDb: MockDatabase };
const db = globalForDb.pramaanDb || new MockDatabase();
if (process.env.NODE_ENV !== 'production') globalForDb.pramaanDb = db;

export async function GET(
  req: Request,
  { params }: { params: Promise<{ challan_no: string }> }
) {
  try {
    const { challan_no } = await params;
    const userId = LUCKNOW_USERS[0].id;

    // Find challan by challan_no
    const challan = Array.from(db.challans.values()).find(
      (c) => c.challan_no.toUpperCase() === challan_no.toUpperCase()
    );

    if (!challan) {
      return NextResponse.json({ error: 'Challan not found' }, { status: 404 });
    }

    const fullChallan = db.getChallan(userId, challan.yard_id, challan.id);
    const events = db.getEvents(userId, challan.yard_id, challan.id);
    const chainVerification = verifyEventChain(events);

    return NextResponse.json({
      challan: fullChallan,
      events,
      chainVerification,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
