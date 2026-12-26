/**
 * Persistence layer. Two interchangeable adapters behind one interface:
 * an IndexedDB adapter for the real browser sandbox and an in-memory adapter
 * used as a graceful fallback (private mode, blocked storage, tests).
 * License: MIT (see repository LICENSE).
 */
import type { AnomalyAlert, SensorReading, StorageMode } from "./types.js";

export interface StorageAdapter {
  readonly mode: StorageMode;
  appendReading(reading: SensorReading): Promise<void>;
  appendAlert(alert: AnomalyAlert): Promise<void>;
  getReadings(deviceId: string): Promise<SensorReading[]>;
  getAlerts(): Promise<AnomalyAlert[]>;
  counts(): Promise<{ readings: number; alerts: number }>;
  clearAll(): Promise<void>;
}

/** Ring-buffer memory adapter - also the deterministic test double. */
export class MemoryStorage implements StorageAdapter {
  readonly mode = "memory" as const;
  private readings: SensorReading[] = [];
  private alerts: AnomalyAlert[] = [];

  constructor(private readonly limit = 600) {}

  async appendReading(reading: SensorReading): Promise<void> {
    this.readings.push(reading);
    if (this.readings.length > this.limit) this.readings.shift();
  }

  async appendAlert(alert: AnomalyAlert): Promise<void> {
    this.alerts.push(alert);
    if (this.alerts.length > 100) this.alerts.shift();
  }

  async getReadings(deviceId: string): Promise<SensorReading[]> {
    return this.readings.filter((r) => r.deviceId === deviceId).map((r) => ({ ...r }));
  }

  async getAlerts(): Promise<AnomalyAlert[]> {
    return this.alerts.map((a) => ({ ...a }));
  }

  async counts(): Promise<{ readings: number; alerts: number }> {
    return { readings: this.readings.length, alerts: this.alerts.length };
  }

  async clearAll(): Promise<void> {
    this.readings = [];
    this.alerts = [];
  }
}

const DB_NAME = "edgesense";
const DB_VERSION = 1;
const STORE_READINGS = "readings";
const STORE_ALERTS = "alerts";

/**
 * IndexedDB adapter. Opens lazily; every method resolves even when IndexedDB
 * is unavailable by degrading to the in-memory adapter, so the UI never breaks.
 */
export class IndexedDbStorage implements StorageAdapter {
  readonly mode = "idb" as const;
  private db: IDBDatabase | null = null;
  private readonly fallback = new MemoryStorage();
  private readonly opening: Promise<IDBDatabase | null>;

  constructor(private readonly limit = 600) {
    this.opening = this.open();
  }

  private open(): Promise<IDBDatabase | null> {
    if (typeof indexedDB === "undefined") return Promise.resolve(null);
    return new Promise((resolve) => {
      let request: IDBOpenDBRequest;
      try {
        request = indexedDB.open(DB_NAME, DB_VERSION);
      } catch {
        resolve(null);
        return;
      }
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_READINGS)) {
          const store = db.createObjectStore(STORE_READINGS, { keyPath: "id" });
          store.createIndex("deviceId", "deviceId");
        }
        if (!db.objectStoreNames.contains(STORE_ALERTS)) {
          db.createObjectStore(STORE_ALERTS, { keyPath: "id" });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
      request.onblocked = () => resolve(null);
    });
  }

  private async tx<T>(
    store: string,
    mode: IDBTransactionMode,
    fn: (store: IDBObjectStore) => IDBRequest,
  ): Promise<T | null> {
    const db = (await this.opening) ?? this.db;
    if (!db) return null;
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(store, mode);
      const request = fn(transaction.objectStore(store));
      request.onsuccess = () => resolve(request.result as T);
      request.onerror = () => reject(request.error);
    });
  }

  async appendReading(reading: SensorReading): Promise<void> {
    const record = { ...reading, id: `${reading.deviceId}:${reading.seq}` };
    try {
      const done = await this.tx<void>(STORE_READINGS, "readwrite", (store) =>
        store.put(record),
      );
      if (done === null) await this.fallback.appendReading(reading);
    } catch {
      await this.fallback.appendReading(reading);
    }
    await this.trimReadings();
  }

  private async trimReadings(): Promise<void> {
    const all = await this.tx<{ id: string; ts: number }[]>(
      STORE_READINGS,
      "readonly",
      (store) => store.getAll(),
    );
    if (!all || all.length <= this.limit) return;
    all.sort((a, b) => a.ts - b.ts);
    const excess = all.slice(0, all.length - this.limit);
    for (const item of excess) {
      await this.tx<void>(STORE_READINGS, "readwrite", (store) => store.delete(item.id));
    }
  }

  async appendAlert(alert: AnomalyAlert): Promise<void> {
    try {
      const done = await this.tx<void>(STORE_ALERTS, "readwrite", (store) =>
        store.put({ ...alert }),
      );
      if (done === null) await this.fallback.appendAlert(alert);
    } catch {
      await this.fallback.appendAlert(alert);
    }
  }

  async getReadings(deviceId: string): Promise<SensorReading[]> {
    const all = await this.tx<(SensorReading & { id: string })[]>(
      STORE_READINGS,
      "readonly",
      (store) => store.getAll(),
    );
    if (!all) return this.fallback.getReadings(deviceId);
    return all
      .filter((r) => r.deviceId === deviceId)
      .sort((a, b) => a.seq - b.seq)
      .map(({ id: _id, ...rest }) => rest);
  }

  async getAlerts(): Promise<AnomalyAlert[]> {
    const all = await this.tx<AnomalyAlert[]>(STORE_ALERTS, "readonly", (store) =>
      store.getAll(),
    );
    if (!all) return this.fallback.getAlerts();
    return all.sort((a, b) => a.ts - b.ts);
  }

  async counts(): Promise<{ readings: number; alerts: number }> {
    const readings =
      (await this.tx<number>(STORE_READINGS, "readonly", (store) => store.count())) ?? 0;
    const alerts =
      (await this.tx<number>(STORE_ALERTS, "readonly", (store) => store.count())) ?? 0;
    return { readings, alerts };
  }

  async clearAll(): Promise<void> {
    const db = (await this.opening) ?? this.db;
    if (!db) {
      await this.fallback.clearAll();
      return;
    }
    await this.tx<void>(STORE_READINGS, "readwrite", (store) => store.clear());
    await this.tx<void>(STORE_ALERTS, "readwrite", (store) => store.clear());
  }
}

/** Create the best available adapter for the current runtime. */
export function createStorage(): StorageAdapter {
  return typeof indexedDB !== "undefined" ? new IndexedDbStorage() : new MemoryStorage();
}
