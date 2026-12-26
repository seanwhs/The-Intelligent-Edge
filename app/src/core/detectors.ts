/**
 * Streaming anomaly detectors: threshold rule, EWMA baseline + z-score,
 * rolling z-score, and a 2-of-3 ensemble with hysteresis.
 * All detectors are pure state machines - no DOM, no timers, fully testable.
 * License: MIT (see repository LICENSE).
 */
import type { DetectorId, DetectorResult, SensorReading } from "./types.js";

export interface SimpleDetector {
  readonly id: DetectorId;
  update(reading: SensorReading): DetectorResult;
  reset(): void;
}

/** Alert when the value breaches hard operating limits for N consecutive ticks. */
export class ThresholdRule implements SimpleDetector {
  readonly id = "threshold" as const;
  private streak = 0;
  private lastBaseline = 0;

  constructor(
    private readonly min: number,
    private readonly max: number,
    private readonly consecutive = 2,
  ) {}

  update(reading: SensorReading): DetectorResult {
    const breach = reading.value < this.min || reading.value > this.max;
    this.streak = breach ? this.streak + 1 : 0;
    this.lastBaseline = reading.value < this.min ? this.min : this.max;
    return {
      detector: this.id,
      score: breach ? this.streak : 0,
      baseline: this.lastBaseline,
      fired: breach && this.streak >= this.consecutive,
    };
  }

  reset(): void {
    this.streak = 0;
  }
}

/**
 * EWMA (exponentially weighted moving average) baseline with an EWMA of the
 * squared error as a running standard deviation. Fires when the z-score of the
 * newest sample exceeds k sigmas. Warm-up suppresses alerts for the first
 * `warmup` samples so the baseline can stabilise.
 */
export class EwmaDetector implements SimpleDetector {
  readonly id = "ewma" as const;
  private mean: number | null = null;
  private variance: number | null = null;
  private count = 0;

  constructor(
    private readonly alpha = 0.3,
    private readonly k = 3,
    private readonly warmup = 10,
  ) {}

  update(reading: SensorReading): DetectorResult {
    const x = reading.value;
    this.count += 1;
    if (this.mean === null || this.variance === null) {
      this.mean = x;
      this.variance = 0;
      return { detector: this.id, score: 0, baseline: x, fired: false };
    }
    const baseline = this.mean;
    const err = x - baseline;
    const std = Math.sqrt(Math.max(this.variance, 1e-9));
    const z = std > 0 ? err / std : 0;
    this.mean = this.alpha * x + (1 - this.alpha) * baseline;
    this.variance = this.alpha * err * err + (1 - this.alpha) * this.variance;
    const warmedUp = this.count > this.warmup && std > 0;
    return {
      detector: this.id,
      score: Number(z.toFixed(3)),
      baseline: Number(baseline.toFixed(3)),
      fired: warmedUp && Math.abs(z) > this.k,
    };
  }

  reset(): void {
    this.mean = null;
    this.variance = null;
    this.count = 0;
  }
}

/** Rolling-window z-score detector over the last `windowSize` samples. */
export class ZScoreDetector implements SimpleDetector {
  readonly id = "zscore" as const;
  private readonly history: number[] = [];

  constructor(
    private readonly windowSize = 30,
    private readonly k = 3,
  ) {}

  update(reading: SensorReading): DetectorResult {
    this.history.push(reading.value);
    if (this.history.length > this.windowSize) this.history.shift();
    if (this.history.length < Math.min(10, this.windowSize)) {
      return { detector: this.id, score: 0, baseline: reading.value, fired: false };
    }
    const mean = this.history.reduce((s, v) => s + v, 0) / this.history.length;
    const variance =
      this.history.reduce((s, v) => s + (v - mean) ** 2, 0) / this.history.length;
    const std = Math.sqrt(Math.max(variance, 1e-9));
    const z = std > 0 ? (reading.value - mean) / std : 0;
    return {
      detector: this.id,
      score: Number(z.toFixed(3)),
      baseline: Number(mean.toFixed(3)),
      fired: Math.abs(z) > this.k,
    };
  }

  reset(): void {
    this.history.length = 0;
  }
}

export interface EnsembleOptions {
  /** Consecutive quiet ticks needed to release a raised alert. */
  clearTicks?: number;
}

/**
 * 2-of-3 ensemble: an alert is raised as soon as at least two detectors agree
 * on the same tick. Release-side hysteresis (three consecutive quiet ticks)
 * prevents alert flapping - the classic "the sensor that cried wolf" failure
 * mode discussed in Chapter 6. Vote-side agreement plus clear-side hysteresis
 * together give stable, explainable alerts.
 */
export class EnsembleDetector {
  readonly id = "ensemble" as const;
  private cleared = 0;
  private raised = false;

  private readonly members: SimpleDetector[];

  constructor(
    members?: SimpleDetector[],
    private readonly options: EnsembleOptions = {},
  ) {
    this.members = members ?? [];
  }

  /** Factory bound to one device profile. */
  static forDevice(device: {
    min: number;
    max: number;
  }): EnsembleDetector {
    return new EnsembleDetector(
      [
        new ThresholdRule(device.min, device.max),
        new EwmaDetector(),
        new ZScoreDetector(),
      ],
      { clearTicks: 3 },
    );
  }

  update(reading: SensorReading): {
    result: DetectorResult;
    votes: DetectorResult[];
  } {
    const votes = this.members.map((m) => m.update(reading));
    const agree = votes.filter((v) => v.fired).length;
    const candidate = agree >= 2;
    const clearTicks = this.options.clearTicks ?? 3;

    if (candidate) {
      this.cleared = 0;
      this.raised = true;
    } else {
      this.cleared += 1;
      if (this.raised && this.cleared >= clearTicks) this.raised = false;
    }

    const lead = votes.find((v) => v.fired) ?? votes[1] ?? votes[0];
    return {
      result: {
        detector: this.id,
        score: lead.score,
        baseline: lead.baseline,
        fired: this.raised,
      },
      votes,
    };
  }

  reset(): void {
    this.cleared = 0;
    this.raised = false;
    for (const m of this.members) m.reset();
  }
}
