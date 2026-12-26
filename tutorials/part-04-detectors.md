# Part 4 — Streaming Detectors and the Ensemble

**Status:** Completed: part-02 · Active: part-03 · Next: part-05

## The Target

Detection is complete. This part finishes the two files Part 3 introduced: `src/core/detectors.ts` is dissected rule by rule — the threshold rule, the EWMA detector, the rolling z-score detector and the two-of-three ensemble with its release hysteresis — and the window-level guards inside `pipeline.ts` (`evaluateWindowGuards`) get their statistical formulas explained. Two test changes accompany the theory: `tests/detectors.test.ts` is created with nine unit tests, and `tests/pipeline.test.ts` is completed with its `Pipeline` block of seven integration tests, which exercise the whole path from injected fault to raised alert.

When the part ends, the detector file passes alone with nine green tests, and the full suite reports three files and 26 passing tests. Verify with `npx vitest run tests/detectors.test.ts` (expect `Tests  9 passed (9)`) and `npm run test:run` (expect `Tests  26 passed (26)`).

## The Concept

Ask the four questions about anomaly detection at the edge. What is it? A set of small streaming state machines, each consuming one reading at a time and returning a verdict — a score, the baseline it compared against, and a fired flag — plus an ensemble that turns three verdicts into one. Why does it matter? A fridge controller needs to react in milliseconds on a device with no cloud connection, so detection must be incremental: constant memory per device, one update per sample, and an answer immediately. When do you use it? Whenever the healthy behaviour is well described by a baseline and a spread — which covers most physical signals — and interpretability matters more than exotic accuracy. How does it work? Three members with different failure modes vote, and agreement suppresses false positives; window-level guards then catch the two faults the per-sample members are structurally blind to.

Know each member's blindness, because the ensemble is designed around it. The threshold rule sees only absolute values: it cannot tell a fast, legal climb from healthy behaviour, and it is deaf to anything inside the operating band. The EWMA detector adapts its baseline as it reads — which is its strength (no hand-tuned constants) and its weakness: give it a slow enough drift and the baseline follows the fault, so the deviation never looks large. The rolling z-score compares the newest sample against recent history, so a sustained shift eventually stops looking anomalous; worse, as the next section shows, one big outlier can mask the next one. No single rule covers spike, drift, stuck and noise, which is why two independent statistical members vote alongside the absolute rule, and why the pipeline adds window-level guards that see slopes and spreads rather than samples.

A z-score (the standard score of a value) asks: how many standard deviations is this sample from the comparison mean? Under roughly bell-shaped healthy noise, values beyond three standard deviations are rare enough to be signal, which is why both statistical detectors default to `k = 3`. The EWMA (exponentially weighted moving average) is a running average that weights recent samples more heavily than old ones: each update moves the baseline a fraction alpha (0.3 here) toward the newest value. Alongside it, an EWMA of the squared error plays the role of a running variance, so the detector always has a current notion of "normal spread" without storing history.

## The Implementation

Every detector implements one interface, which is what makes the ensemble possible:

```ts
export interface SimpleDetector {
  readonly id: DetectorId;
  update(reading: SensorReading): DetectorResult;
  reset(): void;
}
```

One method consumes a reading and returns a `DetectorResult` (the detector's identifier, score, baseline and fired flag); one method clears all internal state. No DOM, no timers, no I/O — pure state machines, testable with hand-picked numbers.

The threshold rule is the absolute limits from the device profile, hardened by a consecutive-breach requirement:

```ts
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
```

The constructor takes `min`, `max` and a `consecutive` count (default 2). A single breach increments the streak but does not fire; the second consecutive breach fires; any healthy reading resets the streak to zero. That single-tick forgiveness is deliberate: a one-sample glitch above the ceiling should not page anybody, but two in a row is a pattern. The score is the streak itself, so an alert raised by this rule carries how long the breach has lasted.

The EWMA detector is the part's deepest member, and its `update` method is worth quoting in full:

```ts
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
```

Walk the ticks. The very first sample is swallowed: it becomes the initial baseline and the variance starts at zero, with no verdict (there is nothing to compare against yet). On every later tick, `err` is the deviation of the newest sample from the previous baseline; the z-score divides that error by the running standard deviation, flooring the variance at a tiny constant so the square root is always real; then, and only then, the baseline and variance are updated with the exponential blends — the line `this.mean = this.alpha * x + (1 - this.alpha) * baseline` moves the baseline 30 percent toward the new sample. Order matters: the comparison happens against the pre-update baseline, so the sample is judged against what the detector believed before it arrived. Two guards shape when the detector may speak: `std > 0` refuses to fire while the variance has never been nudged away from zero, and `this.count > this.warmup` (default 10) suppresses alerts during warm-up, the first few samples while the baseline stabilises. The constructor defaults are `alpha = 0.3`, `k = 3`, `warmup = 10`.

The rolling z-score detector takes the other approach to "normal": it keeps the last `windowSize` values (default 30) in a plain array and recomputes the mean and standard deviation over that window on every tick. Its warm-up is shorter but stricter: it returns a quiet, zero-score result until the history holds at least `Math.min(10, this.windowSize)` samples, so the first few readings can never fire. When the newest sample sits more than `k = 3` standard deviations from the rolling mean, it fires, with the rolling mean as the reported baseline.

Now the mask effect — the reason a second outlier is hidden by an inflated standard deviation. Work an illustrative example (clean numbers, not real telemetry): a detector's history holds ten samples at exactly 4.0, then a spike of 12.0 arrives. The history at that moment contains the spike too, so the rolling mean is about 4.73 and the standard deviation about 2.30, making the spike's own z-score about 3.16 — it fires, barely. Now a second identical spike of 12.0 arrives. The history is ten 4.0 values plus two 12.0 values: the mean has climbed to about 5.33 and the standard deviation has inflated to about 2.98, so the second spike scores about 2.24 — below three, silent. The first outlier moved the statistics so far that it hid its own twin. The EWMA detector suffers the same way from a different angle: after the first spike its baseline has jumped to about 6.4, so a second spike lands only about 1.3 standard deviations away. This is precisely why the ensemble also holds the threshold rule: absolute limits have no history to inflate, and the alert-holding hysteresis below keeps the original alarm sounding while the statistical members go quiet.

The window-level guards live in the pipeline and run when a window closes, because some faults are invisible at sample granularity. Here is `evaluateWindowGuards`:

```ts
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
```

Both guards are significance tests against the profile's own noise sigma. The drift guard asks whether the window's OLS slope is too large to blame on noise. Under healthy noise of standard deviation `noiseSigma`, the slope of a fitted line over n samples has standard deviation `noiseSigma / sqrt(sum of squared index deviations)`, and Part 3's identity gives that sum in closed form: `n * (n squared minus 1) / 12` — for a ten-sample window, 82.5. The fridge's noise sigma is 0.15, so one slope-sigma is about 0.017 units per sample, and the guard fires when the observed slope exceeds `driftK = 4` slope-sigmas — about 0.066 units per sample. The injected drift adds 1.2 percent of the fridge's 8-degree span per tick, about 0.096 units per sample, roughly 5.8 slope-sigmas — clearly significant, which is exactly what the pipeline test asserts when it checks that the guard's score exceeds 4. The stuck guard is the mirror image: a frozen sensor produces a window whose std collapses, so the guard fires when `std` falls below `stuckRatio` (0.2) times the sensor's normal noise, for windows of at least five samples. Healthy windows never pass either test; the drift window's std stays near normal, and a stuck window's slope is essentially zero.

The ensemble binds the three members and adds the release-side hysteresis:

```ts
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
```

On every tick all members evaluate the same reading; if at least two fired, the alert is raised immediately and the quiet counter resets. If fewer than two fired, the quiet counter climbs, and an already-raised alert is released only after `clearTicks = 3` consecutive quiet ticks. That asymmetry — instant to raise, deliberate to release — is hysteresis: it stops a borderline signal from flapping the feed on and off, the sensor that cried wolf. The ensemble returns the first firing member's score and baseline as the alert's face (falling back to the EWMA member, then the first), so every ensemble alert explains itself.

Pin the theory with tests. Create `tests/detectors.test.ts` with nine tests in four groups. `ThresholdRule` contributes `does not fire for healthy values` and `fires only after the configured consecutive breaches`; `EwmaDetector` contributes `stays quiet during warm-up and stable operation`, `raises a large deviation above the baseline` and `reset clears internal state`; `ZScoreDetector` contributes `fires when a value leaves the rolling distribution` and `ignores values inside one window of warm-up`; `EnsembleDetector (2-of-3 with hysteresis)` contributes `raises as soon as two members agree, even mid-warm-up of the threshold rule` and `holds the alert through a short dip, then clears`. The file builds readings from a small helper — a `reading(value, seq)` function returning a `SensorReading` for a test device at 1000-millisecond intervals — and uses one hand-picked healthy sequence, `[4.0, 4.2, 3.8, 4.1, 3.9, 4.15, 3.85, 4.05, 3.95, 4.1]`, so every assertion is exact. The ensemble's hysteresis test shows the release behaviour end to end:

```ts
  it("holds the alert through a short dip, then clears", () => {
    const ensemble = warmedEnsemble();
    ensemble.update(reading(12, 100));
    ensemble.update(reading(4.1, 102));
    expect(ensemble.update(reading(4.2, 103)).result.fired).toBe(true);
    expect(ensemble.update(reading(4.0, 104)).result.fired).toBe(false);
  });
```

Then complete `tests/pipeline.test.ts` with its `Pipeline` block — seven tests, in order: `closes a tumbling window every windowSize readings`, `alerts end-to-end when a drift pattern is injected (window drift guard)`, `alerts end-to-end when a spike pattern is injected (2-of-3 ensemble)`, `alerts end-to-end when a stuck sensor freezes (window stuck guard)`, `stays silent while telemetry is healthy`, `caps the retained alert feed`, and `reset clears alerts, windows and detector state`. Each builds a simulator with seed 11 and a pipeline over the fridge profile, injects a pattern, and asserts on real alerts. The drift test is the one that proves per-sample blindness and window-level sight:

```ts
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
```

Run the detector file, then the whole suite.

## The Verification

Two commands, two verified outcomes. `npx vitest run tests/detectors.test.ts` prints one file line and `Tests  9 passed (9)`. `npm run test:run` prints three file lines — simulator 8, pipeline 9, detectors 9 — and the summary:

```
 Test Files  3 passed (3)
      Tests  26 passed (26)
```

Timings vary with machine load; the counts are exact. As a behavioural spot check, the drift integration test's alert carries `detector: "drift-guard"` and a score above 4 slope-sigmas (about 5.8 for the fridge's injected drift), and the ensemble hysteresis test shows the alert held on tick 103 and released on tick 104 after three quiet ticks.

> [!CHECKPOINT] Why does the ensemble need two of three members to agree before raising, when any single member firing already means something unusual happened?
> Because the members fail in different directions, and agreement is the cheapest available false-positive filter. The threshold rule fires on absolute limits, the EWMA on deviation from a slowly adapting baseline, the rolling z-score on deviation from recent history; a value that shocks all three at once is far more likely to be a real fault than one that startles only one view of the signal. One vote raises the alert rate without raising the catch rate — the mask effect and the warm-up gaps mean single-member firings include a large share of statistical noise, and the two-vote bar trades a little sensitivity for a lot of trust in every alert the feed shows.

Part 5 gives the app somewhere to put its telemetry: storage adapters.
