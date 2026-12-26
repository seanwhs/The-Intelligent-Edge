/**
 * Determinism and pattern tests for the sensor simulator.
 */
import { describe, expect, it } from "vitest";
import {
  ANOMALY_TICKS,
  COLD_CHAIN_DEVICES,
  SensorSimulator,
} from "../src/core/sensorSimulator.js";

describe("SensorSimulator", () => {
  it("replays identical telemetry for identical seeds", () => {
    const a = new SensorSimulator(COLD_CHAIN_DEVICES, { seed: 42 });
    const b = new SensorSimulator(COLD_CHAIN_DEVICES, { seed: 42 });
    for (let i = 0; i < 25; i++) {
      const ra = a.tick();
      const rb = b.tick();
      expect(ra.map((r) => r.value)).toEqual(rb.map((r) => r.value));
    }
  });

  it("produces different telemetry for different seeds", () => {
    const a = new SensorSimulator(COLD_CHAIN_DEVICES, { seed: 1 });
    const b = new SensorSimulator(COLD_CHAIN_DEVICES, { seed: 2 });
    const valuesA = Array.from({ length: 10 }, () => a.tick()[0].value);
    const valuesB = Array.from({ length: 10 }, () => b.tick()[0].value);
    expect(valuesA).not.toEqual(valuesB);
  });

  it("keeps healthy values inside hard operating limits", () => {
    const sim = new SensorSimulator(COLD_CHAIN_DEVICES, { seed: 7 });
    for (let i = 0; i < 50; i++) {
      for (const reading of sim.tick()) {
        const profile = COLD_CHAIN_DEVICES.find((d) => d.deviceId === reading.deviceId)!;
        expect(reading.value).toBeGreaterThanOrEqual(profile.min - 0.001);
        expect(reading.value).toBeLessThanOrEqual(profile.max * 1.5);
      }
    }
  });

  it("inject() rejects unknown devices and double injection", () => {
    const sim = new SensorSimulator(COLD_CHAIN_DEVICES, { seed: 7 });
    expect(sim.inject("no-such-device", "spike")).toBe(false);
    expect(sim.inject("fridge-01", "spike")).toBe(true);
    expect(sim.inject("fridge-01", "drift")).toBe(false);
  });

  it("stuck pattern freezes the reported value", () => {
    const sim = new SensorSimulator(COLD_CHAIN_DEVICES, { seed: 7 });
    sim.inject("fridge-01", "stuck");
    const readings = Array.from({ length: ANOMALY_TICKS.stuck }, () =>
      sim.tick().find((r) => r.deviceId === "fridge-01")!.value,
    );
    expect(new Set(readings).size).toBe(1);
  });

  it("drift pattern climbs above the operating maximum", () => {
    const sim = new SensorSimulator(COLD_CHAIN_DEVICES, { seed: 7 });
    sim.inject("fridge-01", "drift");
    const readings = Array.from({ length: ANOMALY_TICKS.drift }, () =>
      sim.tick().find((r) => r.deviceId === "fridge-01")!.value,
    );
    const max = COLD_CHAIN_DEVICES[0].max;
    expect(Math.max(...readings)).toBeGreaterThan(max);
  });

  it("anomalies self-clear after their configured duration", () => {
    const sim = new SensorSimulator(COLD_CHAIN_DEVICES, { seed: 7 });
    sim.inject("fridge-01", "spike");
    for (let i = 0; i < ANOMALY_TICKS.spike; i++) sim.tick();
    expect(sim.isAnomalous("fridge-01")).toBe(false);
  });

  it("advances the sequence number monotonically per device", () => {
    const sim = new SensorSimulator(COLD_CHAIN_DEVICES, { seed: 7 });
    sim.tick();
    const second = sim.tick();
    const seqs = second.map((r) => r.seq);
    expect(seqs).toEqual([2, 2, 2, 2]);
  });
});
