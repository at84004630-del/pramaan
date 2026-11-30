// apps/dashboard/src/lib/idb-outbox.ts
// Offline-first IndexedDB Outbox Queue with client_request_id idempotency

export interface OutboxItem {
  client_request_id: string;
  yard_id: string;
  user_id: string;
  transcript: string;
  resolved: {
    vehicle_plate: string;
    party_name: string;
    site_name?: string;
    material_code: string;
    quantity: number;
    unit: string;
    rate_paise: number;
    total_paise: number;
    driver_name?: string;
    driver_advance_paise?: number;
  };
  override?: {
    rule: string;
    reason_code: string;
    notes?: string;
  };
  queued_at: string;
  sync_status: 'PENDING' | 'SYNCED' | 'FAILED';
  server_challan_id?: string;
  error?: string;
}

// In-Memory store for environments where IndexedDB is unavailable (SSR, Node tests)
const memoryStore = new Map<string, OutboxItem>();

const DB_NAME = 'pramaan_gate_db';
const STORE_NAME = 'outbox';
const DB_VERSION = 1;

async function getDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !window.indexedDB) {
    return null;
  }

  return new Promise((resolve, reject) => {
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (e: any) => {
      const db = e.target.result as IDBDatabase;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'client_request_id' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function enqueueOutboxDispatch(item: OutboxItem): Promise<OutboxItem> {
  const db = await getDb();

  if (!db) {
    memoryStore.set(item.client_request_id, item);
    return item;
  }

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.put(item);

    req.onsuccess = () => resolve(item);
    req.onerror = () => reject(req.error);
  });
}

export async function getPendingOutboxItems(): Promise<OutboxItem[]> {
  const db = await getDb();

  if (!db) {
    return Array.from(memoryStore.values()).filter((i) => i.sync_status === 'PENDING');
  }

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const req = store.getAll();

    req.onsuccess = () => {
      const all = req.result as OutboxItem[];
      resolve(all.filter((i) => i.sync_status === 'PENDING'));
    };
    req.onerror = () => reject(req.error);
  });
}

export async function markOutboxItemSynced(
  clientRequestId: string,
  serverChallanId: string
): Promise<void> {
  const db = await getDb();

  if (!db) {
    const item = memoryStore.get(clientRequestId);
    if (item) {
      item.sync_status = 'SYNCED';
      item.server_challan_id = serverChallanId;
    }
    return;
  }

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const getReq = store.get(clientRequestId);

    getReq.onsuccess = () => {
      const item = getReq.result as OutboxItem;
      if (item) {
        item.sync_status = 'SYNCED';
        item.server_challan_id = serverChallanId;
        store.put(item);
      }
      resolve();
    };
    getReq.onerror = () => reject(getReq.error);
  });
}

export async function clearAllOutboxItems(): Promise<void> {
  memoryStore.clear();
  const db = await getDb();
  if (!db) return;

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.clear();
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

/**
 * Flushes all pending outbox items to the server API.
 * Guarantees idempotency via client_request_id.
 */
export async function flushOutbox(
  syncEndpoint = '/api/dispatch'
): Promise<{ synced: number; failed: number; results: any[] }> {
  const pending = await getPendingOutboxItems();
  let synced = 0;
  let failed = 0;
  const results: any[] = [];

  for (const item of pending) {
    try {
      const res = await fetch(syncEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(item),
      });

      if (!res.ok) {
        failed++;
        continue;
      }

      const data = await res.json();
      await markOutboxItemSynced(item.client_request_id, data.challan?.id || data.id);
      synced++;
      results.push(data);
    } catch (e) {
      failed++;
    }
  }

  return { synced, failed, results };
}
