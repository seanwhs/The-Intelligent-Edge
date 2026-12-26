/**
 * Streaming pipeline: wires the simulator into tumbling windows, features,
 * detectors and the alert feed. This is the heart of EdgeSense Studio and is
 * deliberately transport-agnostic so it can run in the browser, in Node, or
 * inside a service worker.
 * License: MIT (see repository LICENSE).
 */
import { EnsembleDetector } from "./detectors.js";
import type {
  AnomalyAlert,
  DetectorId,
  DeviceProfile,
  SensorReading,
  WindowFeatures,
  WindowFrame,
} from "./types.js";

/** Compute summary features for a batch of values. */
export function computeFeatures(values: number[]): WindowFeatures {
  if (values.length === 0) {
    return { mean: 0, std: 0, min: 0, max: 0, slope: 0 };
  }
  const n = values.length;
  const mean = values.reduce((s, v) => s + v, 0) / n;
  const std = Math.sqrt(
    Math.max(values.reduce((s, v) => s + (v - mean) ** 2, 0) / n, 0),
  );
  const min = Math.min(...values);
  const max = Math.max(...values);
  // Ordinary least squares slope over index 0..n-1.
  const xMean = (n - 1) / 2;
  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i++) {
    num += (i - xMean) * (values[i] - mean);
    den += (i - xMean) ** 2;
  }
  const slope = den === 0 ? 0 : num / den;
  return { mean, std, min, max, slope };
}

export interface PipelineOptions {
  windowSize?: number;
  /** Maximum alerts retained in the feed. */
  alertLimit?: number;
  /** Drift guard sensitivity in slope-sigmas (default 4). */
  driftK?: number;
  /** Stuck guard: window std below this fraction of sensor noise (default 0.2). */
  stuckRatio?: number;
}

interface DeviceRuntime {
  profile: DeviceProfile;
  ensemble: EnsembleDetector;
  buffer: SensorReading[];
}

export interface PipelineTickReport {
  readings: SensorReading[];
  windows: WindowFrame[];
  alerts: AnomalyAlert[];
}

/** Single-device windower + detector bundle. */
export class Pipeline {
  private readonly runtimes = new Map<string, DeviceRuntime>();
  private readonly windowSize: number;
  private readonly alertLimit: number;
  private readonly driftK: number;
  private readonly stuckRatio: number;
  private alertCounter = 0;
  readonly alerts: AnomalyAlert[] = [];
  readonly windows: WindowFrame[] = [];

  constructor(
    devices: DeviceProfile[],
    options: PipelineOptions = {},
  ) {
    this.windowSize = options.windowSize ?? 10;
    this.alertLimit = options.alertLimit ?? 100;
    this.driftK = options.driftK ?? 4;
    this.stuckRatio = options.stuckRatio ?? 0.2;
    for (const profile of devices) {
      this.runtimes.set(profile.deviceId, {
        profile,
        ensemble: EnsembleDetector.forDevice(profile),
        buffer: [],
      });
    }
  }

  /** Feed one batch (one simulator tick) through windows and detectors. */
  ingest(readings: SensorReading[]): PipelineTickReport {
    const windows: WindowFrame[] = [];
    const alerts: AnomalyAlert[] = [];
    for (const reading of readings) {
      const rt = this.runtimes.get(reading.deviceId);
      if (!rt) continue;
      rt.buffer.push(reading);
      const { result } = rt.ensemble.update(reading);
      if (result.fired) {
        alerts.push(this.makeAlert(rt.profile, reading, result));
      }
      if (rt.buffer.length >= this.windowSize) {
        const frame = this.closeWindow(rt);
        rt.buffer = [];
        windows.push(frame);
        this.windows.push(frame);
        if (this.windows.length > 200) this.windows.shift();
        alerts.push(...this.evaluateWindowGuards(frame));
      }
    }
    return { readings, windows, alerts };
  }

  private closeWindow(rt: DeviceRuntime): WindowFrame {
    const first = rt.buffer[0];
    const last = rt.buffer[rt.buffer.length - 1];
    return {
      deviceId: rt.profile.deviceId,
      kind: rt.profile.kind,
      startTs: first.ts,
      endTs: last.ts,
      values: rt.buffer.map((r) => r.value),
      features: computeFeatures(rt.buffer.map((r) => r.value)),
    };
  }

  /**
   * Window-level guards. Per-sample detectors cannot see slow drift (the
   * baseline follows the fault) or frozen sensors (no deviation at all) -
   * Chapter 6's Pitfall Trap. Slope significance uses the OLS variance
   * sigma^2 / sum((i - x̄)^2), so the threshold adapts to window size.
   */
  evaluateWindowGuards(frame: WindowFrame): AnomalyAlert[] {
    const profile = this.runtimes.get(frame.deviceId)?.profile;
    if (!profile) return [];
    const n = frame.values.length;
    const sumSq = (n * (n * n - 1)) / 12;
    if (sumSq <= 0) return [];
    const slopeSigma = profile.noiseSigma / Math.sqrt(sumSq);
    const slopeZ = Math.abs(frame.features.slope) / slopeSigma;
    const stuckCeiling = profile.noiseSigma * this.stuckRatio;
    const alerts: AnomalyAlert[] = [];
    if (slopeZ > this.driftK) {
      alerts.push(
        this.makeGuardAlert(profile, frame, "drift-guard", slopeZ, frame.features.mean,
          `sustained slope ${frame.features.slope.toFixed(3)}${profile.unit}/sample ` +
          `(${slopeZ.toFixed(1)} slope-sigmas) - possible slow drift or wear`),
      );
    }
    if (frame.features.std < stuckCeiling && n >= 5) {
      alerts.push(
        this.makeGuardAlert(profile, frame, "stuck-guard", frame.features.std, stuckCeiling,
          `window std ${frame.features.std.toFixed(4)} collapsed below ` +
          `${this.stuckRatio}x sensor noise - possible frozen sensor`),
      );
    }
    return alerts;
  }

  private makeGuardAlert(
    profile: DeviceProfile,
    frame: WindowFrame,
    detector: DetectorId,
    score: number,
    baseline: number,
    detail: string,
  ): AnomalyAlert {
    return this.pushAlert({
      deviceId: profile.deviceId,
      kind: profile.kind,
      detector,
      score: Number(score.toFixed(3)),
      value: frame.features.mean,
      baseline: Number(baseline.toFixed(3)),
      ts: frame.endTs,
      message: `${profile.label}: ${detail}.`,
    });
  }

  private makeAlert(
    profile: DeviceProfile,
    reading: SensorReading,
    result: { score: number; baseline: number },
  ): AnomalyAlert {
    return this.pushAlert({
      id: undefined,
      deviceId: profile.deviceId,
      kind: profile.kind,
      detector: "ensemble",
      score: result.score,
      value: reading.value,
      baseline: result.baseline,
      ts: reading.ts,
      message:
        `${profile.label}: ${reading.value}${profile.unit} deviates from ` +
        `baseline ${result.baseline.toFixed(2)}${profile.unit} ` +
        `(score ${result.score}).`,
    });
  }

  private pushAlert(input: Omit<AnomalyAlert, "id"> & { id?: string }): AnomalyAlert {
    this.alertCounter += 1;
    const { id: _maybeId, ...rest } = input;
    const alert: AnomalyAlert = { id: `alert-${this.alertCounter}`, ...rest };
    this.alerts.push(alert);
    if (this.alerts.length > this.alertLimit) this.alerts.shift();
    return alert;
  }

  /** Reset detectors, windows and alerts (used by the sandbox Reset button). */
  reset(): void {
    for (const rt of this.runtimes.values()) {
      rt.ensemble.reset();
      rt.buffer = [];
    }
    this.alerts.length = 0;
    this.windows.length = 0;
    this.alertCounter = 0;
  }
}
