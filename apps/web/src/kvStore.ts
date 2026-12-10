/** Tiny async key-value store (memory for tests, IndexedDB in the browser). */

export interface KvStore {
  get(key: string): Promise<unknown | undefined>;
  set(key: string, value: unknown): Promise<void>;
  delete(key: string): Promise<void>;
}

export function createMemoryKv(seed: Iterable<readonly [string, unknown]> = []): KvStore {
  const map = new Map<string, unknown>(seed);
  return {
    async get(key) {
      return map.has(key) ? map.get(key) : undefined;
    },
    async set(key, value) {
      map.set(key, value);
    },
    async delete(key) {
      map.delete(key);
    },
  };
}

const DB_NAME = "back-life";
const DB_VERSION = 1;
const STORE = "kv";

let idbPromise: Promise<IDBDatabase> | null = null;

function openIdb(): Promise<IDBDatabase> {
  if (typeof indexedDB === "undefined") {
    return Promise.reject(new Error("indexedDB unavailable"));
  }
  if (!idbPromise) {
    idbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE)) {
          db.createObjectStore(STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error ?? new Error("idb open failed"));
    });
  }
  return idbPromise;
}

/** Reset cached DB handle (tests / deleteDatabase). */
export function resetIdbHandle(): void {
  idbPromise = null;
}

export function createIdbKv(): KvStore {
  return {
    async get(key) {
      const db = await openIdb();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE, "readonly");
        const req = tx.objectStore(STORE).get(key);
        req.onsuccess = () => resolve(req.result === undefined ? undefined : req.result);
        req.onerror = () => reject(req.error ?? new Error("idb get failed"));
      });
    },
    async set(key, value) {
      const db = await openIdb();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE, "readwrite");
        tx.objectStore(STORE).put(value, key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error ?? new Error("idb set failed"));
      });
    },
    async delete(key) {
      const db = await openIdb();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE, "readwrite");
        tx.objectStore(STORE).delete(key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error ?? new Error("idb delete failed"));
      });
    },
  };
}

export const IDB_NAME = DB_NAME;
