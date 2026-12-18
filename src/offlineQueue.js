/* ═══════════════════════════════════════════════════════════════
   Offline Order Queue — IndexedDB backed
   When internet is unavailable, orders are saved locally.
   When connection returns, they sync to the Java backend.
   ═══════════════════════════════════════════════════════════════ */

const DB_NAME    = 'eatover-offline';
const DB_VERSION = 1;
const STORE      = 'pending_orders';

function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = e => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(STORE)) {
        const store = db.createObjectStore(STORE, { keyPath: 'local_id', autoIncrement: true });
        store.createIndex('queued_at', 'queued_at');
      }
    };
    req.onsuccess = e => resolve(e.target.result);
    req.onerror   = e => reject(e.target.error);
  });
}

export async function queueOrder(order) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx   = db.transaction(STORE, 'readwrite');
    const data = { ...order, queued_at: new Date().toISOString(), synced: false };
    const req  = tx.objectStore(STORE).add(data);
    req.onsuccess = () => resolve({ local_id: req.result, ...data });
    req.onerror   = e => reject(e.target.error);
  });
}

export async function getPendingOrders() {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx  = db.transaction(STORE, 'readonly');
    const req = tx.objectStore(STORE).getAll();
    req.onsuccess = () => resolve((req.result || []).filter(o => !o.synced));
    req.onerror   = e => reject(e.target.error);
  });
}

export async function markSynced(local_id) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx    = db.transaction(STORE, 'readwrite');
    const store = tx.objectStore(STORE);
    const get   = store.get(local_id);
    get.onsuccess = () => {
      const record = get.result;
      if (record) { record.synced = true; store.put(record); }
      resolve();
    };
    get.onerror = e => reject(e.target.error);
  });
}

export async function getPendingCount() {
  const pending = await getPendingOrders();
  return pending.length;
}

/** Try to sync all pending offline orders to the backend */
export async function syncPendingOrders(createOrderFn) {
  const pending = await getPendingOrders();
  if (pending.length === 0) return { synced: 0, failed: 0 };

  let synced = 0, failed = 0;
  for (const order of pending) {
    try {
      const result = await createOrderFn(order);
      if (result.success) {
        await markSynced(order.local_id);
        synced++;
      } else {
        failed++;
      }
    } catch (_) {
      failed++;
    }
  }
  return { synced, failed };
}
