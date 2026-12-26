# Part 5 — Storage Adapters: Memory and IndexedDB

**Status:** Completed: part-03 · Active: part-04 · Next: part-06

## The Target

The app remembers. One new module, `src/core/storage.ts`, defines the `StorageAdapter` interface and two interchangeable implementations behind it: `MemoryStorage`, an in-memory ring buffer that doubles as the deterministic test double, and `IndexedDbStorage`, the real browser database adapter that degrades to memory whenever IndexedDB is unavailable. One new test file, `tests/storage.test.ts`, runs seven tests — three for the memory adapter, four for the IndexedDB adapter, the latter against the standards-faithful `fake-indexeddb` implementation rather than a hand-rolled mock. The global teardown pattern in `tests/setup.ts`, created back in Part 1, finally gets its full explanation.

When the part ends, the storage file passes alone with seven green tests and the suite stands at four files and 33 passing tests. Verify with `npx vitest run tests/storage.test.ts` (expect `Tests  7 passed (7)`) and `npm run test:run` (expect `Tests  33 passed (33)`).

## The Concept

Ask the four questions about persistence in a browser-side edge analytics app. What is it? A storage layer with one interface and two adapters: a fixed-capacity memory buffer, and IndexedDB — the browser's built-in asynchronous key-value database, which persists across page reloads and works offline. Why does it matter? Telemetry you cannot retrieve is telemetry you lost: the export buttons, the after-reload state and any later analysis all read from storage, and a hard dependency on one storage technology would break the app the moment a browser blocks it. When do you use an adapter split like this? Whenever a capability has a best-case implementation and a worst-case environment: private browsing modes, hardened browser settings and embedded frames can all deny or wipe IndexedDB without warning. How does it work? Every method of the IndexedDB adapter is written to resolve even when the database is not there — if the open fails, or a transaction throws, or the store reports nothing, that method falls back to the same operation on an internal `MemoryStorage`, so the UI never breaks.

Two shapes matter as much as the fallback. The memory adapter is a ring buffer: it appends to the end and shifts from the front once the count passes its limit (600 readings by default, 100 alerts hard-coded), so memory usage is bounded no matter how long the sandbox runs. The IndexedDB adapter stores each reading under a composite key — `deviceId:seq` — and trims old readings by timestamp after every append, recreating the ring-buffer discipline on top of a database that would otherwise grow forever. Both adapters return copies, not live references, so callers cannot corrupt stored state through a returned array.

## The Implementation

The contract every adapter honours comes first:

```ts
export interface StorageAdapter {
  readonly mode: StorageMode;
  appendReading(reading: SensorReading): Promise<void>;
  appendAlert(alert: AnomalyAlert): Promise<void>;
  getReadings(deviceId: string): Promise<SensorReading[]>;
  getAlerts(): Promise<AnomalyAlert[]>;
  counts(): Promise<{ readings: number; alerts: number }>;
  clearAll(): Promise<void>;
}
```

Six members. `mode` reports which adapter is live (the union `"idb" | "memory"` from Part 1). The two `append` methods write; the two `get` methods read, one filtered by device; `counts` returns both totals for the UI chips; `clearAll` empties everything for the Reset button. Every method returns a promise because one of the two implementations — the real database — is inherently asynchronous, and the interface must not promise more than its slowest member can deliver.

The memory adapter is small enough to read whole, and it sets the behavioural standard the database adapter must match:

```ts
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
```

The constructor's `limit` defaults to 600 — with four devices producing one reading per simulated two-second tick, that is 150 readings, or five minutes of history, per device before the oldest record is shifted out, and the UI's chart only ever shows the most recent 60 points per device, so 600 is generous. Alerts are capped at 100, mirroring the pipeline's own `alertLimit`. The read methods complete the class: `getReadings(deviceId)` filters by device and returns shallow copies of each record, `getAlerts` returns copied alerts, `counts` returns the two live lengths, and `clearAll` replaces both arrays with empty ones.

The IndexedDB adapter opens lazily and defensively. Three module constants name the database and its stores — `DB_NAME` is `"edgesense"`, `DB_VERSION` is 1, and the stores are `"readings"` and `"alerts"` — and the constructor starts opening immediately, storing the attempt as a promise so every later method awaits the same single open:

```ts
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
```

Note what failure means here: never a rejection, always a resolved `null`. If `indexedDB` does not exist at all (a Node context, a hardened browser), if the open call throws synchronously, if the request errors, or if the open is blocked by another tab holding an older version, the promise resolves `null` and the adapter's methods quietly route to the memory fallback. Schema creation happens in `onupgradeneeded`, the one event in which a database may create stores: the readings store gets the `deviceId` index for fast per-device reads, and both stores use `keyPath: "id"`, meaning the stored object's `id` property is its primary key.

The append path shows the composite key, the per-method fallback and the trim, in that order:

```ts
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
```

The stored record is the reading plus one derived field: `id` is the device identifier and sequence number joined by a colon, for example `fridge-01:42`. Because `put` is an upsert — insert new, overwrite existing under the same key — re-appending the same reading is idempotent rather than duplicative, and the composite form means two devices can both hold sequence number 42 without colliding. The `tx` helper wraps one transaction and resolves `null` when there is no database; a `null` result or a thrown error both route the reading into the fallback, so the call never fails from the caller's perspective. The trim runs after every append:

```ts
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
```

It reads everything, keeps the newest 600 by timestamp, and deletes the rest by key. It is deliberately simple — a full scan per append is fine at this volume and far easier to reason about than a cursor-based tail trim.

The remaining methods follow the same pattern. `appendAlert` stores the alert under its own `id` (the pipeline already assigns identifiers like `alert-3`) with the same try-and-fallback discipline. `getReadings(deviceId)` fetches all readings, filters by device, sorts by `seq` ascending (the database stores insertion order, not sequence order, and the sort test below pins this), and strips the derived `id` field before returning clean `SensorReading` objects. `getAlerts` sorts by timestamp. `counts` uses `store.count()` on both stores, defaulting each to zero when there is no database. `clearAll` clears both stores, or falls back to the memory adapter when the database never opened.

Choosing an adapter is a one-line rule at the bottom of the module:

```ts
/** Create the best available adapter for the current runtime. */
export function createStorage(): StorageAdapter {
  return typeof indexedDB !== "undefined" ? new IndexedDbStorage() : new MemoryStorage();
}
```

If the global `indexedDB` exists, take the real adapter — it will degrade per method if anything goes wrong later. If it does not exist, take memory directly. Either way the caller holds a `StorageAdapter` and never learns which one it got, beyond the `mode` chip.

Now the tests. Create `tests/storage.test.ts` with two groups. The `MemoryStorage` group contributes three tests: `round-trips readings and alerts per device`, `trims the ring buffer to the configured limit` and `clearAll empties both collections`. The `IndexedDbStorage` group contributes four: `round-trips readings and alerts through IndexedDB`, `sorts readings by sequence number`, `trims stored readings down to the retention limit` and `clearAll removes every record`. Both groups build fixtures from two tiny helpers — a `reading(deviceId, seq, value)` and an `alert(id, ts)` — so every assertion is written against known records. The ring-buffer trim test shows the style:

```ts
  it("trims the ring buffer to the configured limit", async () => {
    const store = new MemoryStorage(3);
    for (let seq = 1; seq <= 5; seq++) await store.appendReading(reading("fridge-01", seq));
    const kept = await store.getReadings("fridge-01");
    expect(kept.length).toBe(3);
    expect(kept[0].seq).toBe(3);
    expect(kept[2].seq).toBe(5);
  });
```

Five readings into a limit-3 buffer leaves the newest three, sequences 3, 4 and 5 — the oldest two were shifted out. The IndexedDB tests exercise the real code path: the round-trip test writes three readings and one alert, reads them back, checks counts as `{ readings: 3, alerts: 1 }` and asserts `store.mode` is `"idb"`; the sort test appends sequences 3, 1, 2 in that order and expects `[1, 2, 3]` back; the retention test writes 14 readings into a limit-10 adapter and expects the newest ten starting at sequence 5.

These four tests are why `tests/setup.ts` exists. Revisit it with full understanding:

```ts
/**
 * Vitest global setup: provide a deterministic fake IndexedDB in jsdom so the
 * storage adapter tests run the real IndexedDB code path everywhere.
 */
import "fake-indexeddb/auto";
import { IDBFactory } from "fake-indexeddb";
import { afterEach } from "vitest";

afterEach(() => {
  // Deterministic teardown: every test starts from a fresh IndexedDB universe.
  indexedDB = new IDBFactory();
});
```

The first import installs the fake IndexedDB into the global scope, so `typeof indexedDB` is defined in the jsdom test environment and the adapter under test is the genuine article — index creation, transaction ordering, trimming, all of it. The `afterEach` hook is the deterministic teardown: after every single test, the global factory is replaced with a brand-new `IDBFactory`, discarding every database the test just created. Without it, the four database tests would leak records into each other, and their outcomes would depend on file execution order — the classic order-dependent failure. With it, every test starts from an empty universe regardless of what its predecessors stored.

## The Verification

```bash
npx vitest run tests/storage.test.ts
npm run test:run
```

Verified against the repository: the storage file alone prints `Tests  7 passed (7)`, and the full suite prints four file lines — simulator 8, pipeline 9, detectors 9, storage 7 — with the summary:

```
 Test Files  4 passed (4)
      Tests  33 passed (33)
```

Per-test timings vary; the counts are exact. As a behavioural spot check, the sort test's expectation is the one to remember: the adapter returns readings by ascending sequence number even though they were appended out of order, because the pipeline and the chart rely on sequence order, not insertion order.

> [!CHECKPOINT] Why is each stored reading keyed by `deviceId:seq` instead of by timestamp or by an auto-incremented key?
> Because the pair of device identifier and sequence number is the natural unique identity of a reading: the simulator guarantees sequence numbers increase monotonically per device, so the composite key is collision-free across devices and deterministic without a clock. It also makes re-appending idempotent — `put` overwrites the same key rather than duplicating — and it makes any later reading cheap to fetch or delete by identity, where a timestamp key would wobble under clock adjustments and an auto-increment key would say nothing about which device the record belongs to.

Part 6 builds the face of the app: export and the dependency-free UI.
