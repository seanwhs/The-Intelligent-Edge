/**
 * Unit tests for the streaming detectors.
 * All inputs are hand-picked so assertions are exact and stable.
 */
import { describe, expect, it } from "vitest";
import {
  EnsembleDetector,
  EwmaDetector,
  ThresholdRule,
  ZScoreDetector,
} from "../src/core/detectors.js";
import type { SensorReading } from "../src/core/types.js";

function reading(value: number, seq: number): SensorReading {
  return {
    deviceId: "test-device",
    kind: "temperature",
    value,
    unit: "\u00b0C",
    ts: seq * 1000,
    seq,
  };
}

describe("ThresholdRule", () => {
  it("does not fire for healthy values", () => {
    const rule = new ThresholdRule(0, 8, 2);
    expect(rule.update(reading(4, 1)).fired).toBe(false);
    expect(rule.update(reading(7.5, 2)).fired).toBe(false);
  });

  it("fires only after the configured consecutive breaches", () => {
    const rule = new ThresholdRule(0, 8, 2);
    const first = rule.update(reading(9, 1));
    const second = rule.update(reading(9.5, 2));
    expect(first.fired).toBe(false);
    expect(second.fired).toBe(true);
    expect(rule.update(reading(4, 3)).fired).toBe(false);
  });
});

describe("EwmaDetector", () => {
  it("stays quiet during warm-up and stable operation", () => {
    const detector = new EwmaDetector(0.3, 3, 10);
    const samples = [4.0, 4.2, 3.8, 4.1, 3.9, 4.15, 3.85, 4.05, 3.95, 4.1, 3.9, 4.0];
    for (const [i, v] of samples.entries()) {
      expect(detector.update(reading(v, i + 1)).fired).toBe(false);
    }
  });

  it("raises a large deviation above the baseline", () => {
    const detector = new EwmaDetector(0.3, 3, 5);
    const samples = [4.0, 4.2, 3.8, 4.1, 3.9, 4.15, 3.85, 4.05];
    for (const [i, v] of samples.entries()) detector.update(reading(v, i + 1));
    const result = detector.update(reading(12, samples.length + 1));
    expect(result.fired).toBe(true);
    expect(result.score).toBeGreaterThan(3);
    expect(result.baseline).toBeGreaterThan(3.5);
  });

  it("reset clears internal state", () => {
    const detector = new EwmaDetector(0.3, 3, 2);
    detector.update(reading(4, 1));
    detector.update(reading(40, 2));
    detector.reset();
    const result = detector.update(reading(4, 3));
    expect(result.fired).toBe(false);
    expect(result.score).toBe(0);
  });
});

describe("ZScoreDetector", () => {
  it("fires when a value leaves the rolling distribution", () => {
    const detector = new ZScoreDetector(30, 3);
    for (const [i, v] of [4.0, 4.2, 3.8, 4.1, 3.9, 4.15, 3.85, 4.05, 3.95, 4.1].entries()) {
      detector.update(reading(v, i + 1));
    }
    expect(detector.update(reading(12, 11)).fired).toBe(true);
  });

  it("ignores values inside one window of warm-up", () => {
    const detector = new ZScoreDetector(30, 3);
    expect(detector.update(reading(50, 1)).fired).toBe(false);
    expect(detector.update(reading(50, 2)).fired).toBe(false);
  });
});

describe("EnsembleDetector (2-of-3 with hysteresis)", () => {
  const healthy = [4.0, 4.2, 3.8, 4.1, 3.9, 4.15, 3.85, 4.05, 3.95, 4.1, 3.9, 4.0];

  function warmedEnsemble(): EnsembleDetector {
    const ensemble = EnsembleDetector.forDevice({ min: 0, max: 8 });
    for (const [i, v] of healthy.entries()) ensemble.update(reading(v, i + 1));
    return ensemble;
  }

  it("raises as soon as two members agree, even mid-warm-up of the threshold rule", () => {
    const ensemble = warmedEnsemble();
    // A single huge spike fires the EWMA and rolling z-score members while the
    // threshold rule is still counting its first breach - two votes suffice.
    const first = ensemble.update(reading(12, 100)).result;
    const second = ensemble.update(reading(21, 101)).result;
    expect(first.fired).toBe(true);
    expect(second.fired).toBe(true);
  });

  it("holds the alert through a short dip, then clears", () => {
    const ensemble = warmedEnsemble();
    ensemble.update(reading(12, 100));
    ensemble.update(reading(4.1, 102));
    expect(ensemble.update(reading(4.2, 103)).result.fired).toBe(true);
    expect(ensemble.update(reading(4.0, 104)).result.fired).toBe(false);
  });
});
