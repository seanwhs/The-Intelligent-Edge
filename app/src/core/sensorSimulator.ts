/**
 * Deterministic sensor stream simulator for the Marina College cold-chain pilot.
 * Each device emits healthy periodic telemetry; instructors or tutorials can
 * inject four anomaly patterns (spike, drift, stuck, noise) at any moment.
 * License: MIT (see repository LICENSE).
 */
import { clamp, gaussian, mulberry32 } from "./rng.js";
import type { AnomalyKind, DeviceProfile, SensorReading } from "./types.js";

/** Active anomaly state for a single device. */
interface InjectedAnomaly {
  kind: AnomalyKind;
  /** Ticks remaining before the anomaly self-clears. */
  remainingTicks: number;
  /** Accumulated offset for drift, or the frozen value for stuck signals. */
  state: number;
}

export interface SimulatorOptions {
  seed?: number;
  /** Milliseconds between (simulated) samples; also advances the fake clock. */
  tickMs?: number;
  startTs?: number;
}

export const COLD_CHAIN_DEVICES: DeviceProfile[] = [
  {
    deviceId: "fridge-01",
    label: "Fridge 01 - Dairy",
    kind: "temperature",
    unit: "\u00b0C",
    base: 4,
    amplitude: 0.8,
    noiseSigma: 0.15,
    min: 0,
    max: 8,
  },
  {
    deviceId: "fridge-02",
    label: "Fridge 02 - Produce",
    kind: "temperature",
    unit: "\u00b0C",
    base: 6,
    amplitude: 1.0,
    noiseSigma: 0.2,
    min: 1,
    max: 10,
  },
  {
    deviceId: "store-room",
    label: "Store Room - Ambient",
    kind: "humidity",
    unit: "%RH",
    base: 55,
    amplitude: 5,
    noiseSigma: 1.2,
    min: 30,
    max: 80,
  },
  {
    deviceId: "compressor",
    label: "Compressor - Vibration",
    kind: "vibration",
    unit: "mm/s",
    base: 2.4,
    amplitude: 0.4,
    noiseSigma: 0.12,
    min: 0,
    max: 4.5,
  },
];

/** Default anomaly durations, in ticks. */
export const ANOMALY_TICKS: Record<AnomalyKind, number> = {
  spike: 2,
  drift: 24,
  stuck: 16,
  noise: 10,
};

export class SensorSimulator {
  readonly devices: DeviceProfile[];
  private readonly rand: () => number;
  private readonly tickMs: number;
  private clock: number;
  private readonly seqs = new Map<string, number>();
  private readonly active = new Map<string, InjectedAnomaly>();

  constructor(devices: DeviceProfile[] = COLD_CHAIN_DEVICES, options: SimulatorOptions = {}) {
    this.devices = devices.map((d) => ({ ...d }));
    this.rand = mulberry32(options.seed ?? 1337);
    this.tickMs = options.tickMs ?? 2000;
    this.clock = options.startTs ?? 1_700_000_000_000;
  }

  /** Advance the simulation by one sample per device. */
  tick(): SensorReading[] {
    this.clock += this.tickMs;
    const readings: SensorReading[] = [];
    for (const device of this.devices) {
      const seq = (this.seqs.get(device.deviceId) ?? 0) + 1;
      this.seqs.set(device.deviceId, seq);
      const healthy =
        device.base +
        device.amplitude * Math.sin(seq / 12) +
        gaussian(this.rand) * device.noiseSigma;
      const value = this.applyAnomaly(device, healthy);
      readings.push({
        deviceId: device.deviceId,
        kind: device.kind,
        value: Number(value.toFixed(3)),
        unit: device.unit,
        ts: this.clock,
        seq,
      });
      this.decayAnomaly(device.deviceId);
    }
    return readings;
  }

  /** Schedule an anomaly on a device; returns false if one is already active. */
  inject(deviceId: string, kind: AnomalyKind, magnitude = 1): boolean {
    if (!this.devices.some((d) => d.deviceId === deviceId)) return false;
    if (this.active.has(deviceId)) return false;
    const device = this.devices.find((d) => d.deviceId === deviceId)!;
    const span = (device.max - device.min) || 1;
    this.active.set(deviceId, {
      kind,
      remainingTicks: ANOMALY_TICKS[kind],
      state: magnitude * span * 0.45,
    });
    return true;
  }

  /** True while an injected anomaly is still influencing this device. */
  isAnomalous(deviceId: string): boolean {
    return this.active.has(deviceId);
  }

  private applyAnomaly(device: DeviceProfile, healthy: number): number {
    const a = this.active.get(device.deviceId);
    if (!a) return clamp(healthy, device.min, device.max);
    switch (a.kind) {
      case "spike":
        return clamp(healthy + a.state, device.min, device.max * 1.5);
      case "drift":
        a.state += (device.max - device.min) * 0.012;
        return clamp(healthy + a.state, device.min, device.max * 1.5);
      case "stuck":
        if (a.remainingTicks === ANOMALY_TICKS.stuck) a.state = healthy;
        return a.state;
      case "noise":
        return clamp(
          healthy + gaussian(this.rand) * device.noiseSigma * 6,
          device.min,
          device.max * 1.5,
        );
    }
  }

  private decayAnomaly(deviceId: string): void {
    const a = this.active.get(deviceId);
    if (!a) return;
    a.remainingTicks -= 1;
    if (a.remainingTicks <= 0) this.active.delete(deviceId);
  }
}
