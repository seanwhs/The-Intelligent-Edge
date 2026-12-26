/**
 * EdgeSense Studio - core domain types.
 * License: MIT (see repository LICENSE).
 */

/** Physical quantity a simulated device reports. */
export type SensorKind = "temperature" | "humidity" | "vibration" | "co2";

/** Anomaly patterns the simulator can inject into a device stream. */
export type AnomalyKind = "spike" | "drift" | "stuck" | "noise";

/** Which detector raised (or contributed to) an alert. */
export type DetectorId =
  | "threshold"
  | "ewma"
  | "zscore"
  | "ensemble"
  | "drift-guard"
  | "stuck-guard";

/** Static description of one simulated edge device. */
export interface DeviceProfile {
  deviceId: string;
  label: string;
  kind: SensorKind;
  unit: string;
  /** Mean of the healthy signal. */
  base: number;
  /** Amplitude of the healthy daily-style sinusoid. */
  amplitude: number;
  /** Standard deviation of healthy noise. */
  noiseSigma: number;
  /** Hard operating limits used by the threshold rule. */
  min: number;
  max: number;
}

/** A single timestamped telemetry sample. */
export interface SensorReading {
  deviceId: string;
  kind: SensorKind;
  value: number;
  unit: string;
  /** Epoch milliseconds of the (simulated) acquisition. */
  ts: number;
  /** Monotonic per-device sequence number. */
  seq: number;
}

/** A fixed-size batch of consecutive readings for one device stream. */
export interface WindowFrame {
  deviceId: string;
  kind: SensorKind;
  startTs: number;
  endTs: number;
  values: number[];
  /** Summary features computed when the window closed. */
  features: WindowFeatures;
}

/** Feature vector computed for a closed window. */
export interface WindowFeatures {
  mean: number;
  std: number;
  min: number;
  max: number;
  /** Linear slope per sample (ordinary least squares). */
  slope: number;
}

/** One raised anomaly alert with enough context to explain itself. */
export interface AnomalyAlert {
  id: string;
  deviceId: string;
  kind: SensorKind;
  detector: DetectorId;
  /** Detector score, typically a z-score. */
  score: number;
  /** Observed value that triggered the alert. */
  value: number;
  /** Expected (baseline) value at that moment. */
  baseline: number;
  ts: number;
  message: string;
}

/** Detector evaluation result for one reading. */
export interface DetectorResult {
  detector: DetectorId;
  score: number;
  baseline: number;
  fired: boolean;
}

/** Where persisted telemetry lives. */
export type StorageMode = "idb" | "memory";
