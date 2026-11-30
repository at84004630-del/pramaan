// apps/gate-pwa/test/outbox.test.ts
import { describe, it, expect, beforeEach } from 'vitest';
import {
  enqueueOutboxDispatch,
  getPendingOutboxItems,
  markOutboxItemSynced,
  clearAllOutboxItems,
  type OutboxItem,
} from '../src/lib/idb-outbox.js';
import { MockDatabase, LUCKNOW_YARD_ID, LUCKNOW_USERS } from '@pramaan/db';

describe('Milestone 3 Gate: Offline Outbox Queue & Zero-Duplicate Idempotency', () => {
  let db: MockDatabase;
  const userId = LUCKNOW_USERS[0].id; // Ram Ashray

  beforeEach(async () => {
    db = new MockDatabase();
    await clearAllOutboxItems();
  });

  it('queues 10 recordings while network is offline and verifies zero duplicates on sync', async () => {
    // 1. Simulate 10 voice recordings / presets while offline
    const queuedClientRequestIds: string[] = [];

    for (let i = 1; i <= 10; i++) {
      const clientRequestId = `req_offline_drill_${i}_${Date.now()}`;
      queuedClientRequestIds.push(clientRequestId);

      const item: OutboxItem = {
        client_request_id: clientRequestId,
        yard_id: LUCKNOW_YARD_ID,
        user_id: userId,
        transcript: `Gaadi UP32 KT 4412 Verma Constructions 6 cum M25 batch ${i}`,
        resolved: {
          vehicle_plate: 'UP32 KT 4412',
          party_name: 'Verma Constructions',
          site_name: 'Vibhuti Khand',
          material_code: 'M25',
          quantity: 6.0,
          unit: 'cum',
          rate_paise: 520000,
          total_paise: 3120000,
          driver_name: 'Ramesh Kumar',
          driver_advance_paise: 50000,
        },
        queued_at: new Date().toISOString(),
        sync_status: 'PENDING',
      };

      await enqueueOutboxDispatch(item);
    }

    // 2. Verify all 10 are queued in outbox
    const pendingItems = await getPendingOutboxItems();
    expect(pendingItems.length).toBe(10);

    // 3. Simulate network reconnection: flush all 10 items to backend
    for (const item of pendingItems) {
      const challan = db.createChallan(item.user_id, item.yard_id, {
        challan_no: `CH-2026-${queuedClientRequestIds.indexOf(item.client_request_id) + 1}`,
        party_id: 'e0000000-0000-0000-0000-000000000001',
        site_id: 'f0000000-0000-0000-0000-000000000001',
        vehicle_id: '10000000-0000-0000-0000-000000000001',
        total_paise: item.resolved.total_paise,
        client_request_id: item.client_request_id,
      });

      expect(challan).toBeDefined();
      await markOutboxItemSynced(item.client_request_id, challan.id);
    }

    // Verify outbox is now empty
    const remainingPending = await getPendingOutboxItems();
    expect(remainingPending.length).toBe(0);

    // 4. Verify exactly 10 new challans were added to database
    const totalExpected = 4 + 10; // 4 initial seeded pilot challans + 10 flushed offline challans
    expect(db.challans.size).toBe(totalExpected);

    // 5. Test IDEMPOTENCY: simulate network replay / duplicate retry of all 10 submissions
    for (const reqId of queuedClientRequestIds) {
      const replayChallan = db.createChallan(userId, LUCKNOW_YARD_ID, {
        challan_no: `CH-DUPLICATE-ATTEMPT`,
        party_id: 'e0000000-0000-0000-0000-000000000001',
        vehicle_id: '10000000-0000-0000-0000-000000000001',
        total_paise: 3120000,
        client_request_id: reqId, // exact same client_request_id
      });

      // Database returns the existing challan without creating a duplicate!
      expect(replayChallan.client_request_id).toBe(reqId);
    }

    // Confirm that the database STILL has exactly the same count (ZERO duplicates created!)
    expect(db.challans.size).toBe(totalExpected);
  });
});
