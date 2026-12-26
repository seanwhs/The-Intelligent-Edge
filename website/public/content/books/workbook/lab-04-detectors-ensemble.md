# Lab 4 — Detectors and the Ensemble

**Objective.** Implement the three per-sample detectors yourself — `ThresholdRule`, `EwmaDetector` and `ZScoreDetector` — tune their sensitivity against healthy data, assemble them into the 2-of-3 ensemble with three-tick clear hysteresis, and then inject all four anomaly patterns into the simulator and record which detector fires in an observation table. After this lab you will know not just what each detector does, but which failure pattern each one owns.

**Prerequisites.** Lab 3 complete (you have built windows and features). The main text's anomaly-detection chapter is helpful background but not required.

**Estimated time.** 2.5 hours.

**Materials.** The EdgeSense Studio repository with a green suite; `app/src/core/detectors.ts` open for the compare step; a notebook or spreadsheet for the observation table.

## Steps

1. Write `ThresholdRule` in `app/src/lab/detectors.ts` before reading the reference. The rule breaches when a value is below `min` or above `max`, counts consecutive breaches, and fires only once the streak reaches `consecutive` (the app's default is 2). The streak exists because a single noisy sample brushing the limit is weather, not a fault; two in a row is a trend. Fridge-01's limits are 0 to 8 °C, so a value of 8.4 followed by a healthy 4.5 must not alert, while 8.4 then 8.2 must.

2. Write `EwmaDetector` with alpha 0.3, k 3 and a warm-up of 10 samples. An EWMA (exponentially weighted moving average) is a running average that weights recent readings more heavily. The first reading seeds the baseline and sets the running variance to zero. From then on, each reading computes the error against the current baseline, then updates the baseline and an EWMA of squared error, which serves as the running variance. Walk the arithmetic once by hand (sample data): baseline mean 4.0, running variance 0.02, new reading 4.6 gives an error of 0.6 and a z-score of 0.6 ÷ 0.141, about 4.24 — above k, so it fires. The update then moves the mean to 0.3 × 4.6 + 0.7 × 4.0 = 4.18 and the variance to 0.3 × 0.36 + 0.7 × 0.02 = 0.122. The warm-up matters: until the running variance has seen ten samples of healthy variation, the z-score is noise, so alerts are suppressed for the first ten ticks.

3. Write `ZScoreDetector` over a rolling window of 30 samples with k 3, staying silent until it holds at least 10 samples. Each tick it computes the population mean and standard deviation of the recent history and fires when the newest value is more than k standard deviations from the window mean. Note what a rolling window forgets: thirty samples ago is out of the argument entirely, which is a feature for changing baselines and a hazard you will meet in the debugging challenges.

4. Tune k against healthy data, not against the anomaly you fear. Run each statistical detector over 300 healthy fridge-01 ticks (seed 1337) and count false alerts at k = 2, 3 and 4. The reference runs produced this table (sample data):

| Detector | k = 2 | k = 3 | k = 4 |
| --- | --- | --- | --- |
| EwmaDetector | 22 | 3 | 1 |
| ZScoreDetector | 50 | 0 | 0 |

   Read it carefully. Lower k buys sensitivity and pays in false positives — the rolling z-score at k 2 fired 50 times in 300 healthy ticks. The EWMA at k 3 still fired 3 times because the daily sinusoid outpaces the baseline now and then; those single-witness stragglers are exactly what the ensemble vote exists to absorb. Keep k 3 and let the vote decide.

5. Assemble the 2-of-3 ensemble. Members are the three detectors above; a candidate alert needs at least two `fired` votes on the same tick; release-side hysteresis holds the raised state until three consecutive quiet ticks (the app's `clearTicks` default). This test, which passes against the reference ensemble, pins the whole contract — raise on agreement, hold through quiet ticks, release on the third:

```ts
import { expect, it } from "vitest";
import { EnsembleDetector } from "../src/core/detectors.js";

const fake = (v: number) => ({
  deviceId: "fridge-01", kind: "temperature" as const,
  value: v, unit: "°C", ts: 0, seq: 0,
});

it("raises on two votes and releases after three quiet ticks", () => {
  const ens = EnsembleDetector.forDevice({ min: 0, max: 8 });
  for (let i = 0; i < 12; i++) ens.update(fake(4 + i * 0.01));
  expect(ens.update(fake(9.5)).result.fired).toBe(true);
  expect(ens.update(fake(4.5)).result.fired).toBe(true);
  expect(ens.update(fake(4.5)).result.fired).toBe(true);
  expect(ens.update(fake(4.5)).result.fired).toBe(false);
});
```

   While the alert is raised, `result.fired` stays true each tick, so the alert feed records the ongoing excursion; point the import at your own class once yours behaves identically.

6. Build the observation table. For each of the four anomaly patterns — spike, drift, stuck, noise — run a fresh simulator (seed 1337, fridge-01), warm all detectors with 20 healthy ticks, inject the pattern, then run 30 ticks and record the first tick on which each detector fired, the ensemble's release tick, and the peak value. As the worked demonstration, the spike row (sample data): ewma and zscore both fired on tick 1, the ensemble raised immediately and released after tick 4, the threshold needed its two-tick streak and fired on tick 2, and the peak was 8.382 °C. Complete the remaining three rows yourself — the answer key shows one valid completion, but your table must come from your own runs.

7. Meet the window guards from Lab 3's pipeline: the drift guard fires when a closed window's slope exceeds 4 slope-sigmas, where one slope-sigma is the profile's noise sigma divided by the square root of n(n² − 1) ÷ 12 (about 0.0165 °C per sample for fridge-01 at window size 10), and the stuck guard fires when a window's standard deviation collapses below 0.2 × noise sigma (0.03 °C for fridge-01). Then tune with open eyes: the healthy sinusoid's steepest possible window slope is about 4.04 slope-sigmas, and one illustrative healthy run tripped the drift guard at 4.657. Decide deliberately whether to raise `driftK` to 5 for fridge-01 or accept occasional guard chatter — and write the reasoning down, because that decision is a tuning record, not a code change.

## Deliverables

- Your three detector implementations with unit tests covering streak behaviour, warm-up silence and the 10-sample minimum.
- The completed k-tuning table with a one-paragraph choice of k and its false-positive cost.
- Your ensemble implementation passing the hysteresis test from step 5.
- The completed four-row observation table with first-fire ticks, release ticks and peak values, each run labelled with its seed.
- A written tuning decision for `driftK` with the arithmetic that justified it.

## Checkpoint questions

> [!CHECKPOINT] Why does the EWMA detector suppress alerts for its first ten samples?
> The baseline and the running variance start uninformed, so early z-scores are meaningless noise that would flood the alert feed; the warm-up lets the statistics stabilise before they are allowed to raise alarms.

> [!CHECKPOINT] Why vote 2-of-3 rather than OR-ing the detectors or requiring all three?
> OR inherits every member's false positives and AND inherits every member's false negatives; requiring two independent witnesses filters single-detector quirks while still catching real departures that any two detectors can see.

> [!CHECKPOINT] What exactly does the three-tick release hysteresis purchase?
> It stops alert flapping — the raised state survives the quiet ticks that follow a real excursion, so an oscillating value produces one sustained alert instead of a confusing on-off stutter.

> [!PITFALL] Tuning against the anomaly you fear
> The lazy way to tune k is to lower it until your one favourite demo anomaly fires. That guarantees the demo works and tells you nothing about the cost: the same loosened threshold now fires on healthy morning ramps, the facilities team learns to ignore the feed, and the next real anomaly drowns in dismissed alerts. Tune in the opposite order — establish the false-positive rate on healthy data first, choose the tightest k that keeps it near zero, and only then check that the anomaly you care about still fires. Sensitivity is cheap; trust is not.
