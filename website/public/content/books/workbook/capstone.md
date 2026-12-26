# Lab 9 — Capstone: Ship a Guardian

**Objective.** Combine every lab into one shipped result: a new device type on the campus, one window guard of your own design, tests that prove both, an exported incident report that a facilities manager could act on, and the matching threat-model and runbook updates. Where the labs built pieces, the capstone assembles a guardian — a device watched end to end by logic you can explain, defend and operate.

**Prerequisites.** Labs 0 to 8 complete. The capstone reuses their deliverables directly: the environment, the record shape, the topic scheme, the pipeline, the detectors, the embed surface, the threat model and the runbook.

**Estimated time.** 6 to 8 hours spread across a week (illustrative).

**Materials.** The full repository with your Lab 3 and Lab 4 implementations; the exported manifest format from Lab 6; your threat model and runbook from Labs 7 and 8; the grading bands in the final step.

## Steps

1. Choose the asset and add its device profile. The recommended subject is the kitchen's standby freezer, `freezer-01`: a thermal asset like the fridges but with its own normal (a deeper base temperature and a wider recovery swing after door events). Write the profile — deviceId, label, kind, unit, base, amplitude, noiseSigma, min, max — with a one-sentence justification for each number, exactly as the existing four profiles are specified, and register it in the device list. The justification matters more than the values: the capstone grades reasoning, not guesswork that happens to run.

2. Design one new window guard. You may invent your own, and the suggested starting point is a gap guard: a closed window whose time span is implausibly long relative to its sample count indicates missing telemetry — a stall, a silent reboot, a network fold — which no per-sample detector can ever see, because missing data produces no event to detect. Write the specification before the code: the healthy span is (windowSize − 1) × tickMs, which is 18,000 ms at the app's defaults (sample data); the guard fires when a window's span exceeds 1.5 times that, so 27,000 ms; and a 40-second mid-window stall produces a 58,000 ms span, a ratio of about 3.22 — clearly over the line (sample data). State what the guard cannot catch: a stall that starts exactly on a window boundary and ends on the next one leaves both windows clean.

3. Implement the guard in the style of the pipeline's existing guards: a pure function of the window frame and the device profile, with a message that explains itself in physical terms (span observed, span expected, samples missing implied). No timers, no globals, no simulator dependency — the guard is testable with three synthetic frames.

4. Prove it with tests before wiring it in. Write unit tests for the three cases — a healthy window (no fire), a one-stall window (fires, with the expected ratio) and a boundary-aligned stall (silent, per your step 2 caveat) — then add one end-to-end test: the new profile through the simulator and pipeline with a forced gap, asserting the guard alert appears with the right detector identity. Keep the shipped suite green throughout; a capstone that breaks the existing 36 tests (sample count as shipped) has not shipped.

5. Produce the exported incident report. Run a session against the new device with one seeded gap and one injected spike, export the manifest, and write a one-page report from it: what fired and when, the evidence for each alert (score, baseline, window features, the guard's span ratio), what the facilities team should do, and the retention note for the record. The alert feed lists events; the incident report is the decision those events support, and the manifest is the evidence both rest on.

6. Update the threat model. Add the new device's entry points to the inventories, add one new STRIDE row specific to it (a freezer credential leaking matters more than a monitor's, because the freezer's excursion is costlier — argue your row), and confirm the broker ACL entries for the new identity exist and grant only its own topic stem. One paragraph is enough; skipping it is not.

7. Update the runbook. Add the new device to the canary choice with a reason (a new device class always rides the canary), add its rows to the KPI dashboard (uptime, ingest completeness), and record the new guard's tuning — the 1.5 × threshold and the healthy-span arithmetic — in the tuning log, so the next engineer inherits your reasoning rather than your constants.

8. Check yourself against the grading bands (weights illustrative: implementation 30 per cent, tests 25, incident report 15, security 15, runbook 15):

| Band | What it looks like |
| --- | --- |
| Novice | profile added; guard runs; tests copied rather than designed; report is a screenshot |
| Developing | guard tuned with some healthy-run evidence; tests cover the happy path; report lists alerts; documents touched briefly |
| Proficient | full stack works; tests pin healthy, gap and boundary cases; report explains evidence and action; threat model and runbook updated coherently |
| Exemplary | everything in Proficient, plus guard limits stated honestly, tuning records written for the next engineer, and one deliberate improvement to an earlier lab's deliverable |

## Deliverables

- The registered device profile with per-field justification, and the new window guard with its specification.
- The test set: three guard unit tests, one end-to-end test, full suite green.
- The one-page incident report with the export manifest attached as evidence.
- The threat-model delta and the runbook delta, in their own documents.
- A short retrospective note: what surprised you, and which earlier lab you would redo first.

## Checkpoint questions

> [!CHECKPOINT] Why does the gap guard need the window's timestamps rather than its values alone?
> Missing telemetry changes no value in the window — the surviving values look normal — so only the span between startTs and endTs betrays the absence; the frame carries time precisely so guards can reason about it.

> [!CHECKPOINT] Why is a gap a per-window concern rather than a per-sample one?
> A missing sample raises no event at all, so there is nothing for a per-sample detector to evaluate; the absence only becomes visible when a whole window closes short of the time it should span.

> [!CHECKPOINT] How does the incident report differ from the alert feed?
> The feed is a list of events; the report is a decision document — it selects the relevant evidence, explains what it means in physical terms, and states the action taken, with the manifest attached so the reasoning can be audited later.

> [!PITFALL] The guardian that inherits someone else's defaults
> A new device profile copies the existing four, and with them the temptation to inherit their tuning. Every device has its own normal: a freezer's swings, a monitor's lunchtime peak, a compressor's harmonics — each needs its own healthy-run pass like Lab 4's, its own false-positive count, its own guard thresholds in profile terms. A guardian shipped on borrowed constants will either sleep through the faults you built it for or flood the feed until the facilities team mutes it. Budget the tuning pass as part of the capstone, and write the tuning record, because the constants you chose are only defensible while the reasoning that chose them is written down.
