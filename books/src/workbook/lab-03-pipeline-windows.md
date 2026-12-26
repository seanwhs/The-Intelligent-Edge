# Lab 3 — Build the Streaming Pipeline

**Objective.** Implement the two heart-of-the-pipeline pieces yourself — a `computeFeatures` function and a tumbling-window builder — guided by unit tests you write first, then compare your code line by line with the reference implementation in the EdgeSense Studio app. One reading says almost nothing; a window of ten with its summary features is the unit the detectors actually reason about, and building it by hand is the fastest way to understand what the reference app does.

**Prerequisites.** Labs 0 to 2 complete. Working TypeScript at the level of interfaces, arrays and `reduce`. No prior signal-processing knowledge; every formula is stated here.

**Estimated time.** 2 hours.

**Materials.** The EdgeSense Studio repository with a green test suite; your editor; the reference files `app/src/core/pipeline.ts` and `app/src/core/types.ts` open for the comparison step.

## Steps

1. Write the contract first. Save the interface below as `app/src/lab/computeFeatures.ts` (create the `lab` folder) — this is the feature vector every closed window carries, identical to the reference app's `WindowFeatures`:

```ts
export interface WindowFeatures {
  /** Arithmetic mean of the window's values. */
  mean: number;
  /** Population standard deviation (divide by n, not n - 1). */
  std: number;
  min: number;
  max: number;
  /** Ordinary least squares slope per sample over index 0 to n - 1. */
  slope: number;
}
```

2. Write the exactness tests before the implementation, in `app/tests/lab03-features.test.ts`. Exactness is the point: a detector tuned against your features is only as good as your arithmetic, so the tests pin every feature to a hand-checkable value:

```ts
import { describe, expect, it } from "vitest";
import { computeFeatures } from "../src/lab/computeFeatures.js";

describe("computeFeatures exactness", () => {
  it("computes exact features for 1 to 5", () => {
    const f = computeFeatures([1, 2, 3, 4, 5]);
    expect(f.mean).toBeCloseTo(3);
    expect(f.std).toBeCloseTo(Math.sqrt(2));
    expect(f.min).toBe(1);
    expect(f.max).toBe(5);
    expect(f.slope).toBeCloseTo(1);
  });

  it("handles two samples and a descending series", () => {
    const f = computeFeatures([0, 10]);
    expect(f.mean).toBeCloseTo(5);
    expect(f.std).toBeCloseTo(5);
    expect(f.slope).toBeCloseTo(10);
    expect(computeFeatures([3, 2, 1]).slope).toBeCloseTo(-1);
  });

  it("returns zeros for empty and constant windows", () => {
    expect(computeFeatures([])).toEqual({ mean: 0, std: 0, min: 0, max: 0, slope: 0 });
    const c = computeFeatures([7, 7, 7, 7, 7]);
    expect(c.std).toBe(0);
    expect(c.slope).toBe(0);
  });
});
```

3. Implement `computeFeatures` to make those tests pass, using these definitions. The mean is the sum divided by n. The standard deviation is the population form: the square root of the mean of squared deviations from your own mean, divided by n — and guard it with a maximum against zero, because floating-point subtraction can produce a tiny negative variance on constant windows. Minimum and maximum are self-explanatory. The slope is the ordinary least squares fit of value against sample index: with n samples at indices 0 to n - 1, the mean index is (n - 1) / 2, and the slope is the sum of (i - meanIndex) × (value - mean) divided by the sum of (i - meanIndex) squared; when the denominator is zero — a single-sample window — the slope is defined as 0. The empty window returns all zeros.

4. Implement the tumbling windower in the same file. A tumbling window is a fixed-size, non-overlapping batch: the first ten readings close window one, the next ten close window two. Keep one buffer per device, push each incoming reading, and when the buffer reaches the window size (the app's default is 10), close a frame with this shape from the reference types — the frame records the window's span so later guards can reason about time, not just values:

```ts
export interface WindowFrame {
  deviceId: string;
  kind: SensorKind;
  startTs: number;
  endTs: number;
  values: number[];
  features: WindowFeatures;
}
```

5. Run your suite: `npm run test:run -- lab03`. All three tests should pass before you look at the reference code — the struggle with the slope denominator and the constant-window variance is where the learning lives.

6. Now compare against the reference. Open `app/src/core/pipeline.ts` and read its `computeFeatures` beside yours. Confirm three deliberate details: the reference floors the variance at zero before the square root (the same guard your tests forced on you); it returns zero slope when the denominator is zero; and it returns all zeros for an empty input rather than throwing. Note two operating decisions in the surrounding class: the default window size is 10, and the retained window list is capped at 200 frames so a long-running sandbox cannot grow without bound.

7. Produce a real feature row. Feed your implementation the first ten fridge-01 readings from the simulator with seed 1337 (sample data): 4.168, 4.073, 4.055, 4.100, 4.164, 4.433, 4.292, 4.575, 4.689, 4.716. Compute all five features with your code, then with the reference `computeFeatures` imported from the app, and confirm the two agree to three decimal places. As a demonstration of a finished row, a calibration window with values 3.92 to 4.42 across ten samples (sample data) yields mean 4.100, std 0.164, min 3.88, max 4.42 and slope 0.007 — a nearly flat window, which is exactly what a healthy fridge should produce.

8. Wire the windower into a trivial end-to-end check: simulate 25 fridge-01 ticks with `SensorSimulator`, feed them through your windower, and assert that exactly two full windows closed with ten values each, plus five readings left in the buffer. This mirrors the closure test in the app's own pipeline suite.

9. Finally run the app's own pipeline tests — `npm run test:run -- tests/pipeline.test.ts` — and skim what they prove: windows close on schedule, a drift pattern raises a window-guard alert end to end, a spike raises an ensemble alert, healthy telemetry stays silent, the alert feed is capped, and reset clears all state. Your two small pieces are the substrate all of that runs on.

## Deliverables

- `app/src/lab/computeFeatures.ts` containing your interface, feature function and windower.
- `app/tests/lab03-features.test.ts` with the three exactness tests passing, plus the closure assertion from step 8.
- A comparison note listing three differences you found between your implementation and the reference, and what each protects against.
- The computed feature row for the seed-1337 window of step 7, from your code and from the reference, side by side.

## Checkpoint questions

> [!CHECKPOINT] Why does population standard deviation (divide by n) matter more than the small value difference from the sample form (divide by n - 1)?
> Consistency, not magnitude: thresholds and guard sensitivities are tuned against one definition, and mixing definitions silently shifts every statistic, so the fleet-wide rule is that every window, detector and test uses the population form.

> [!CHECKPOINT] Why does the slope use index positions rather than timestamps?
> With a fixed tick the index slope is the per-sample trend, which is what the drift guard compares against noise; timestamps would be needed only when samples arrive unevenly, and carrying that complexity into the common case buys nothing.

> [!CHECKPOINT] What changes if windows slide (overlap) instead of tumbling?
> Every step would re-evaluate a mostly unchanged window, so alert volume and compute rise while each alert's evidence shrinks; tumbling windows trade a little detection latency for stable, non-redundant evidence.

> [!PITFALL] The window that never empties
> The classic windowing bug is closing a frame but forgetting to clear the buffer. Nothing crashes: the next window then holds ten fresh readings plus the old ten, features silently average over longer horizons, and detectors tuned for ten-sample windows start misfiring in ways that look like sensor faults. Guard against it structurally — close and clear in one expression, and add the step-8 closure assertion, which fails loudly if the buffer ever grows past one window's worth of leftovers.
