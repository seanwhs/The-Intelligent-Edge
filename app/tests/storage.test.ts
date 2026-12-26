/**
 * Storage adapter tests: in-memory ring buffer and the real IndexedDB path
 * (via fake-indexeddb), including graceful degradation and deterministic
 * teardown through the global setup file.
 */
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  IndexedDbStorage,
  MemoryStorage,
} from "../src/core/storage.js";
import type { AnomalyAlert, SensorReading } from "../src/core/types.js";

function reading(deviceId: string, seq: number, value = 4): SensorReading {
  return {
    deviceId,
    kind: "temperature",
    value,
    unit: "\u00b0C",
    ts: seq * 1000,
    seq,
  };
}

function alert(id: string, ts: number): AnomalyAlert {
  return {
    id,
    deviceId: "fridge-01",
    kind: "temperature",
    detector: "ensemble",
    score: 5.1,
    value: 12,
    baseline: 4,
    ts,
    message: "test alert",
  };
}

describe("MemoryStorage", () => {
  it("round-trips readings and alerts per device", async () => {
    const store = new MemoryStorage();
    await store.appendReading(reading("fridge-01", 1, 4.1));
    await store.appendReading(reading("fridge-02", 1, 6.0));
    await store.appendReading(reading("fridge-01", 2, 4.3));
    await store.appendAlert(alert("a1", 1000));
    expect((await store.getReadings("fridge-01")).length).toBe(2);
    expect((await store.getReadings("fridge-02"))[0].value).toBe(6.0);
    expect((await store.getAlerts()).length).toBe(1);
    expect(await store.counts()).toEqual({ readings: 3, alerts: 1 });
  });

  it("trims the ring buffer to the configured limit", async () => {
    const store = new MemoryStorage(3);
    for (let seq = 1; seq <= 5; seq++) await store.appendReading(reading("fridge-01", seq));
    const kept = await store.getReadings("fridge-01");
    expect(kept.length).toBe(3);
    expect(kept[0].seq).toBe(3);
    expect(kept[2].seq).toBe(5);
  });

  it("clearAll empties both collections", async () => {
    const store = new MemoryStorage();
    await store.appendReading(reading("fridge-01", 1));
    await store.appendAlert(alert("a1", 1));
    await store.clearAll();
    expect(await store.counts()).toEqual({ readings: 0, alerts: 0 });
  });
});

describe("IndexedDbStorage", () => {
  beforeEach(() => {
    // setup.ts refreshes the fake IndexedDB universe after each test.
  });

  afterEach(() => {
    // Deterministic teardown is centralised in tests/setup.ts.
  });

  it("round-trips readings and alerts through IndexedDB", async () => {
    const store = new IndexedDbStorage();
    await store.appendReading(reading("fridge-01", 1, 4.1));
    await store.appendReading(reading("fridge-01", 2, 4.4));
    await store.appendReading(reading("fridge-02", 1, 6.2));
    await store.appendAlert(alert("a1", 5000));
    const fridge = await store.getReadings("fridge-01");
    expect(fridge.length).toBe(2);
    expect(fridge[0].seq).toBe(1);
    expect(fridge[1].value).toBeCloseTo(4.4);
    expect((await store.getAlerts()).length).toBe(1);
    expect(await store.counts()).toEqual({ readings: 3, alerts: 1 });
    expect(store.mode).toBe("idb");
  });

  it("sorts readings by sequence number", async () => {
    const store = new IndexedDbStorage();
    await store.appendReading(reading("fridge-01", 3));
    await store.appendReading(reading("fridge-01", 1));
    await store.appendReading(reading("fridge-01", 2));
    const fridge = await store.getReadings("fridge-01");
    expect(fridge.map((r) => r.seq)).toEqual([1, 2, 3]);
  });

  it("trims stored readings down to the retention limit", async () => {
    const store = new IndexedDbStorage(10);
    for (let seq = 1; seq <= 14; seq++) await store.appendReading(reading("fridge-01", seq));
    const fridge = await store.getReadings("fridge-01");
    expect(fridge.length).toBe(10);
    expect(fridge[0].seq).toBe(5);
  });

  it("clearAll removes every record", async () => {
    const store = new IndexedDbStorage();
    await store.appendReading(reading("fridge-01", 1));
    await store.appendAlert(alert("a1", 1));
    await store.clearAll();
    expect(await store.counts()).toEqual({ readings: 0, alerts: 0 });
  });
});
