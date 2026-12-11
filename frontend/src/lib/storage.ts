// Local persistence for the anonymous MVP, behind a tiny async interface so a
// server-backed store (Postgres/SQLite per user) can replace it later without
// touching the UI. Uses IndexedDB; falls back to localStorage if unavailable.

import type { Companion } from "./types";

const DB_NAME = "pixe";
const STORE = "kv";
const KEY = "companion";

export interface CompanionStore {
  load(): Promise<Companion | null>;
  save(c: Companion): Promise<void>;
  clear(): Promise<void>;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore(STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function idbGet<T>(key: string): Promise<T | null> {
  return openDb().then(
    (db) =>
      new Promise<T | null>((resolve, reject) => {
        const tx = db.transaction(STORE, "readonly");
        const r = tx.objectStore(STORE).get(key);
        r.onsuccess = () => resolve((r.result as T) ?? null);
        r.onerror = () => reject(r.error);
      })
  );
}

function idbSet(key: string, value: unknown): Promise<void> {
  return openDb().then(
    (db) =>
      new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE, "readwrite");
        tx.objectStore(STORE).put(value, key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      })
  );
}

function idbDel(key: string): Promise<void> {
  return openDb().then(
    (db) =>
      new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE, "readwrite");
        tx.objectStore(STORE).delete(key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      })
  );
}

const hasIDB = typeof indexedDB !== "undefined";

export const companionStore: CompanionStore = {
  async load() {
    try {
      if (hasIDB) return await idbGet<Companion>(KEY);
      const raw = localStorage.getItem("pixe:" + KEY);
      return raw ? (JSON.parse(raw) as Companion) : null;
    } catch {
      return null;
    }
  },
  async save(c) {
    try {
      if (hasIDB) return await idbSet(KEY, c);
      localStorage.setItem("pixe:" + KEY, JSON.stringify(c));
    } catch {
      /* best-effort; the app still works in-memory this session */
    }
  },
  async clear() {
    try {
      if (hasIDB) return await idbDel(KEY);
      localStorage.removeItem("pixe:" + KEY);
    } catch {
      /* ignore */
    }
  },
};
