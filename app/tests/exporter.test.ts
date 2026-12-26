/**
 * Exporter tests: CSV serialisation rules and manifest shape.
 */
import { describe, expect, it } from "vitest";
import { buildManifest, readingsToCsv } from "../src/core/exporter.js";
import { COLD_CHAIN_DEVICES } from "../src/core/sensorSimulator.js";
import type { SensorReading } from "../src/core/types.js";

const sample: SensorReading[] = [
  {
    deviceId: "fridge-01",
    kind: "temperature",
    value: 4.2,
    unit: "\u00b0C",
    ts: 1700000000000,
    seq: 1,
  },
  {
    deviceId: "store-room",
    kind: "humidity",
    value: 56.5,
    unit: "%RH",
    ts: 1700000002000,
    seq: 2,
  },
];

describe("readingsToCsv", () => {
  it("emits a header row and one row per reading", () => {
    const csv = readingsToCsv(sample);
    const lines = csv.split("\n");
    expect(lines[0]).toBe("deviceId,kind,seq,ts,value,unit");
    expect(lines.length).toBe(3);
    expect(lines[1]).toBe("fridge-01,temperature,1,1700000000000,4.2,\u00b0C");
  });

  it("quotes fields containing commas or quotes", () => {
    const csv = readingsToCsv([
      { ...sample[0], unit: "deg,C" },
    ]);
    expect(csv.split("\n")[1]).toContain('"deg,C"');
  });
});

describe("buildManifest", () => {
  it("produces a self-describing export manifest", () => {
    const manifest = buildManifest({
      devices: COLD_CHAIN_DEVICES,
      readings: sample,
      windows: [],
      alerts: [],
      storageMode: "memory",
      seed: 1337,
    });
    expect(manifest.format).toBe("edgesense-manifest");
    expect(manifest.version).toBe(1);
    expect(manifest.seed).toBe(1337);
    expect(manifest.storageMode).toBe("memory");
    expect(manifest.devices.length).toBe(4);
    expect(manifest.readings.length).toBe(2);
    expect(() => manifest.exportedAt).not.toThrow();
    expect(Number.isNaN(Date.parse(manifest.exportedAt))).toBe(false);
  });
});
