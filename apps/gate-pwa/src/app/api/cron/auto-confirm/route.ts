// apps/gate-pwa/src/app/api/cron/auto-confirm/route.ts
import { NextResponse } from 'next/server';
import { MockDatabase, LUCKNOW_YARD_ID, LUCKNOW_USERS } from '@pramaan/db';

const globalForDb = globalThis as unknown as { pramaanDb: MockDatabase };
const db = globalForDb.pramaanDb || new MockDatabase();
if (process.env.NODE_ENV !== 'production') globalForDb.pramaanDb = db;

export async function POST(req: Request) {
  try {
    const userId = LUCKNOW_USERS[0].id;
    const yardId = LUCKNOW_YARD_ID;
    const autoConfirmedChallans: string[] = [];

    const now = Date.now();

    // Iterate over all challans in SENT status
    for (const challan of db.challans.values()) {
      if (challan.status === 'SENT') {
        const party = db.parties.get(challan.party_id);
        if (!party) continue;

        // 1. Consent Check: party must have active consent
        const consent = db.getConsent(party.id, 'AUTO_CONFIRM');
        if (!consent) continue;

        // 2. Window Check: default 4 hours
        const windowHours = party.auto_confirm_window_hours || 4;
        const windowMs = windowHours * 60 * 60 * 1000;
        const createdAtMs = new Date(challan.created_at).getTime();

        // For demo convenience, allow query param ?force=true to test auto-confirm immediately
        const url = new URL(req.url);
        const force = url.searchParams.get('force') === 'true';

        if (force || now - createdAtMs >= windowMs) {
          db.appendEvent(userId, yardId, challan.id, {
            event_type: 'AUTO_CONFIRM',
            payload: {
              window_hours: windowHours,
              consent_id: consent.id,
              text_version: consent.text_version,
              rule: 'PARTY_CONFIGURED_WINDOW_ELAPSED',
            },
            actor: { role: 'SYSTEM', name: 'Pramaan AutoConfirm Job' },
          });

          autoConfirmedChallans.push(challan.challan_no);
        }
      }
    }

    return NextResponse.json({
      success: true,
      autoConfirmedCount: autoConfirmedChallans.length,
      challans: autoConfirmedChallans,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
