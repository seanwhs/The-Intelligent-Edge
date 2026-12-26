/**
 * Integration tests: windowing, features, and end-to-end alert flow
 * from injected anomaly pattern to raised alert.
 */
import { describe, expect, it } from "vitest";
import { computeFeatures, Pipeline } from "../src/core/pipeline.js";
import { COLD_CHAIN_DEVICES, SensorSimulator } from "../src/core/sensorSimulator.js";

describe("computeFeatures", () => {
  it("returns zeros for an empty window", () => {
    expect(computeFeatures([])).toEqual({ mean: 0, std: 0, min: 0, max: 0, slope: 0 });
  });

  it("computes exact mean, min, max and slope", () => {
    const f = computeFeatures([1, 2, 3, 4, 5]);
    expect(f.mean).toBeCloseTo(3);
    expect(f.min).toBe(1);
    expect(f.max).toBe(5);
    expect(f.slope).toBeCloseTo(1);
    expect(f.std).toBeCloseTo(Math.sqrt(2));
  });
});

describe("Pipeline", () => {
  const fridge = COLD_CHAIN_DEVICES[0];

  function readingsFrom(sim: SensorSimulator, ticks: number) {
    const out = [];
    for (let i = 0; i < ticks; i++) out.push(...sim.tick());
    return out;
  }

  it("closes a tumbling window every windowSize readings", () => {
    const pipeline = new Pipeline([fridge], { windowSize: 5 });
    const sim = new SensorSimulator([fridge], { seed: 11 });
    pipeline.ingest(readingsFrom(sim, 12).filter((r) => r.deviceId === fridge.deviceId));
    expect(pipeline.windows.length).toBe(2);
    expect(pipeline.windows[0].values.length).toBe(5);
    expect(pipeline.windows[1].values.length).toBe(5);
  });

  it("alerts end-to-end when a drift pattern is injected (window drift guard)", () => {
    const pipeline = new Pipeline([fridge]);
    const sim = new SensorSimulator([fridge], { seed: 11 });
    expect(sim.inject(fridge.deviceId, "drift")).toBe(true);
    pipeline.ingest(readingsFrom(sim, 30));
    expect(pipeline.alerts.length).toBeGreaterThan(0);
    const alert = pipeline.alerts[0];
    expect(alert.deviceId).toBe(fridge.deviceId);
    // Slow drift defeats every per-sample detector: only the window-level
    // drift guard, running on closed windows, sees the sustained slope.
    expect(alert.detector).toBe("drift-guard");
    expect(alert.score).toBeGreaterThan(4);
  });

  it("alerts end-to-end when a spike pattern is injected (2-of-3 ensemble)", () => {
    const pipeline = new Pipeline([fridge]);
    const sim = new SensorSimulator([fridge], { seed: 11 });
    // Warm the detectors on healthy telemetry first, as an operator would.
    pipeline.ingest(readingsFrom(sim, 15));
    expect(sim.inject(fridge.deviceId, "spike")).toBe(true);
    pipeline.ingest(readingsFrom(sim, 8));
    expect(pipeline.alerts.some((a) => a.detector === "ensemble")).toBe(true);
  });

  it("alerts end-to-end when a stuck sensor freezes (window stuck guard)", () => {
    const pipeline = new Pipeline([fridge]);
    const sim = new SensorSimulator([fridge], { seed: 11 });
    pipeline.ingest(readingsFrom(sim, 15));
    expect(sim.inject(fridge.deviceId, "stuck")).toBe(true);
    pipeline.ingest(readingsFrom(sim, 15));
    expect(pipeline.alerts.some((a) => a.detector === "stuck-guard")).toBe(true);
  });

  it("stays silent while telemetry is healthy", () => {
    const pipeline = new Pipeline(COLD_CHAIN_DEVICES, { windowSize: 5 });
    const sim = new SensorSimulator(COLD_CHAIN_DEVICES, { seed: 11 });
    pipeline.ingest(readingsFrom(sim, 40));
    expect(pipeline.alerts.length).toBe(0);
  });

  it("caps the retained alert feed", () => {
    const pipeline = new Pipeline([fridge], { alertLimit: 3 });
    const sim = new SensorSimulator([fridge], { seed: 11 });
    sim.inject(fridge.deviceId, "drift");
    pipeline.ingest(readingsFrom(sim, 30));
    expect(pipeline.alerts.length).toBeLessThanOrEqual(3);
  });

  it("reset clears alerts, windows and detector state", () => {
    const pipeline = new Pipeline([fridge], { windowSize: 5 });
    const sim = new SensorSimulator([fridge], { seed: 11 });
    sim.inject(fridge.deviceId, "drift");
    pipeline.ingest(readingsFrom(sim, 30));
    pipeline.reset();
    expect(pipeline.alerts.length).toBe(0);
    expect(pipeline.windows.length).toBe(0);
  });
});
