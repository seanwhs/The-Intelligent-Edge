# Part 3 — Windows and Features

**Status:** Completed: part-01 · Active: part-03 · Next: part-04

## The Target

The pipeline exists. Two files join the project in this part: `src/core/pipeline.ts`, which introduces `computeFeatures`, the `Pipeline` class with its per-device buffers, window closing and bounded window history, and the window-level guard machinery that Part 4 explains; and `src/core/detectors.ts`, which the pipeline imports and which Part 4 dissects detector by detector. Both are saved in their final repository form now, so the project compiles, but this part's teaching focus is the windowing half of the pipeline. The test file `tests/pipeline.test.ts` is created with its `computeFeatures` block — two exactness tests — and the suite grows to two files and ten passing tests.

Verify the part with three checks. `npm run typecheck` passes, because `pipeline.ts` imports `EnsembleDetector` and the module graph is complete. The two new `computeFeatures` tests pass, proving the statistics are exact. And `npm run test:run` prints `Tests  10 passed (10)` across `tests/simulator.test.ts` and `tests/pipeline.test.ts`.

## The Concept

Ask the four questions about windowing a telemetry stream. What is it? A tumbling window is a fixed-size, non-overlapping batch of consecutive readings: every reading belongs to exactly one window, and when the tenth reading arrives the window closes and a new one opens. Why does it matter? Individual samples are noisy, and most useful questions about a sensor are questions about a span: is the temperature trending upward, has the signal gone flat, how wide is the spread? A window converts those span questions into five numbers. When do you use it? Whenever you need periodic summaries rather than per-sample reactions — dashboard aggregates, hour-level reports, and the window-level fault guards you meet in Part 4. How does it work? The pipeline keeps a buffer per device, appends each reading, and on the tenth appends computes a feature vector, emits a `WindowFrame`, and clears the buffer.

The feature vector is the compression. For values v with n samples, `computeFeatures` returns the mean (the arithmetic average), the standard deviation (std, the typical distance of samples from the mean — the spread of the window), the minimum and maximum (the envelope), and the slope. The slope is the one that needs unpacking, because it is the pipeline's drift signal. It is the ordinary least squares (OLS) slope — the line through the samples that minimises the squared vertical error — computed over sample index rather than over time:

```
slope = sum over i of (i - xMean) * (values[i] - mean)
        divided by sum over i of (i - xMean) squared
```

with `xMean = (n - 1) / 2`, the average index. Using the index instead of the timestamp is sound here because samples arrive at a fixed interval (2000 simulated milliseconds), so index is just time in a smaller unit. The denominator, the sum of squared index deviations, is a fixed number for a given window size — for n samples it equals n times (n squared minus 1), divided by 12 — and that identity becomes the drift guard's significance formula in Part 4. Intuitively the slope asks: if I fit the best straight line through this window, by how many units does it rise per sample? A healthy sensor's slope jitters around zero; a drifting sensor's slope is consistently positive or negative, and the bigger the consistent climb relative to the noise, the more statistically significant the slope.

Why ten samples per window? The choice is a latency-versus-stability trade, and the numbers make it concrete. With 2000 simulated milliseconds per tick, ten samples cover twenty seconds of device time per window: long enough that the mean and std are stable summaries and the slope has nine index steps to work with, short enough that a window-level alert is never more than about twenty seconds behind the fault. Four samples would make the statistics ragged; sixty would make the guards half a minute late. Ten is the textbook compromise, and because the size is a constructor option (`windowSize`, default 10), the tests can shrink it freely.

## The Implementation

One ordering fact first. `pipeline.ts` imports the ensemble from `detectors.ts`, so the project will not compile with only half the pair. Save `src/core/detectors.ts` now, complete and unchanged from the repository — all four detector classes and the ensemble factory. Part 4 quotes every member and explains the detection theory; this part treats the module as the pipeline's engine block. The one member to understand immediately is the factory the pipeline calls in its constructor, which binds one ensemble to one device profile:

```ts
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
```

Each device gets its own three-member ensemble — a hard-limit rule bound to that device's operating band, plus two statistical detectors — and release-side hysteresis of three quiet ticks. Everything else in the file waits for Part 4.

Now the pipeline. Its statistics live in one pure function at the top of `src/core/pipeline.ts`:

```ts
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
```

Four details to notice. The empty window returns an all-zero feature vector rather than throwing, so callers never special-case it. The standard deviation divides by n — the population formula — and the summed squared deviation is floored at zero before the square root, so a floating-point wobble below zero can never produce a NaN. The mean is computed first and reused, so the squared deviations are measured from the actual centre, not a rounded one. And the slope's denominator is guarded: when every index deviation is zero (a one-sample window), the slope is defined as zero rather than dividing by zero.

The `Pipeline` class holds per-device runtime state in a map. Its constructor takes the device profiles and a `PipelineOptions` object whose defaults encode the part's decisions — `windowSize` 10, `alertLimit` 100 (the alert feed never holds more than one hundred entries), `driftK` 4 and `stuckRatio` 0.2 (both used by the guards in Part 4):

```ts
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
```

Each `DeviceRuntime` is a profile, that device's own ensemble, and the window buffer. Nothing is shared between devices, so one device's fault can never contaminate another device's statistics.

Ingestion is one method that takes a whole simulator tick and returns a report:

```ts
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
```

Read it as two parallel tracks through the same loop. The per-sample track pushes the reading into the device's buffer and hands it to the ensemble; if the ensemble fires, an alert is built and added to the batch's report. The window track watches the buffer length; at ten readings it closes the window, clears the buffer, appends the frame both to the batch report and to the pipeline's own history, and runs the window-level guards (Part 4 explains their formulas). Readings from unknown device identifiers are skipped rather than crashing — the pipeline trusts its map.

Window closing is a mechanical, honest operation:

```ts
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
```

The frame records the window's real time span from the first and last reading timestamps, keeps the raw values for export and debugging, and carries the feature vector computed once at close time. Two bounded collections keep the pipeline honest about memory: the window history (`this.windows`) is a ring capped at 200 frames — the oldest frame is shifted out when a 201st arrives — and the alert feed is capped by `alertLimit` in the private `pushAlert` helper, which also assigns each alert its sequential identifier `alert-1`, `alert-2` and upward. The class also exposes `reset()`, which clears every buffer, resets every ensemble, empties both collections and zeroes the alert counter — the operation behind the UI's Reset button in Part 6.

Now prove the statistics are exact. Create `tests/pipeline.test.ts` with the `computeFeatures` block (the `Pipeline` block is added in Part 4, when the detectors it exercises are on the table):

```ts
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
```

The second test is worth doing by hand once, because it validates every formula in the function. For the values 1, 2, 3, 4, 5: the mean is 3; the squared deviations are 4, 1, 0, 1, 4, summing to 10, so the population variance is 10 divided by 5, giving a std of the square root of 2; the minimum is 1 and the maximum is 5; and the best-fit line through a perfectly linear ramp rises exactly one unit per index step, so the slope is 1. Import `computeFeatures` from `../src/core/pipeline.js` and run the suite.

## The Verification

```bash
npm run test:run
```

Expected, verified against the repository: two test files pass and the summary reads:

```
 Test Files  2 passed (2)
      Tests  10 passed (10)
```

(8 simulator tests plus the 2 feature tests; per-file timings vary by machine.) `npm run typecheck` also passes now that `detectors.ts` completes the import graph — expect silence. Confirm the two new files exist with their repository shapes: `pipeline.ts` defines `computeFeatures`, `PipelineOptions`, `DeviceRuntime` (private), `PipelineTickReport` and `Pipeline`; `detectors.ts` defines `SimpleDetector`, `ThresholdRule`, `EwmaDetector`, `ZScoreDetector`, `EnsembleOptions` and `EnsembleDetector`.

> [!CHECKPOINT] Why does computeFeatures divide by n rather than n minus 1 when computing the standard deviation?
> Because the code standardises on the population formula for every spread measurement in the app — window features, the z-score detector's rolling std, all of them. For a fixed finite window the population formula is the direct measure of how far the window's samples sit from the window's mean, and every threshold in Part 4 is calibrated against that same definition, from the stuck guard's variance ceiling to the drift guard's slope sigma. A consistent definition matters more here than the estimator debate: an inconsistent mix of the two formulas would silently change what every threshold means.

Part 4 opens the detector module and gives the pipeline's guards their statistics.
