# Assessment Rubrics

Each table below describes the four performance levels for one lab group. Use them for self-assessment before consulting the answer key, and for marking peer work: find the row that matches the work, then move up or down until the descriptors fit. A level is earned as a whole — a submission that hits every Proficient descriptor except one sits in Developing with a note, because partial mastery is honest and gradable. The general code-quality rubric at the end applies to every lab that produces code.

## Sensing and environment (Labs 0 and 1)

| Level | What it looks like |
| --- | --- |
| Novice | Toolchain installed but unverified; sampling rates copied without rationale; telemetry records miss fields; no calibration |
| Developing | Verification checklist partially run; sampling plan states rates but not reasons; records complete; calibration anchors only |
| Proficient | Full checklist green with logged outputs; every rate justified against an event timescale; two-point calibration with a mid-point check; session annotated |
| Exemplary | All of Proficient, plus a stated condition for revising the sampling rate and a calibration residual analysis that quantifies sensor trustworthiness |

## Messaging (Lab 2)

| Level | What it looks like |
| --- | --- |
| Novice | Topics named ad hoc, data inside topic names; QoS chosen at random; schema fields invented per message |
| Developing | Hierarchical scheme present; QoS stated but undefended; schema matches the record shape; buffer arithmetic attempted |
| Proficient | Stable, data-free, verb-free scheme; per-class QoS defended in writing; schema table complete; outage arithmetic shown with labelled figures; dedup rule stated and demonstrated |
| Exemplary | All of Proficient, plus wildcard subscriptions exercised against the broker and a retention or sequence-width decision argued from the arithmetic |

## Pipeline and windows (Lab 3)

| Level | What it looks like |
| --- | --- |
| Novice | Features computed but untested; windows grow silently; empty-window behaviour unspecified |
| Developing | Exactness tests for some features; windows close but buffer handling leaks; population std used inconsistently |
| Proficient | All five features pinned by hand-checkable tests; tumbling windows close and clear reliably; edge cases (empty, constant, single sample) specified and tested |
| Exemplary | All of Proficient, plus a written comparison with the reference implementation that names each guard the reference adds and why |

## Detectors and the ensemble (Lab 4)

| Level | What it looks like |
| --- | --- |
| Novice | Detectors fire on first breach; no warm-up; k tuned against one anomaly; ensemble unspecified |
| Developing | Warm-up present but untested; k chosen with partial healthy-run evidence; ensemble votes but flaps |
| Proficient | Streak, warm-up and minimum-samples tested; k chosen from a healthy-run false-positive table; 2-of-3 ensemble with tested three-tick release; four-pattern observation table completed from own runs |
| Exemplary | All of Proficient, plus a written tuning record (including a window-guard decision) that a successor engineer could inherit without asking questions |

## TinyML experiment plan (Lab 5)

| Level | What it looks like |
| --- | --- |
| Novice | Model named without data plan; spectrogram parameters copied; metrics missing or unmeasurable |
| Developing | Collection plan exists; window or spectrogram choices partly justified; metrics stated as ambitions |
| Proficient | Question, collection plan, leakage-proof split rule, spectrogram arithmetic, model choice with flip condition, quantisation plan and measurable scorecard all present and mutually consistent |
| Exemplary | All of Proficient, plus a classical-versus-deep decision table defended per row and a stated condition under which the experiment concludes in favour of staying classical |

## Integration and the app (Lab 6)

| Level | What it looks like |
| --- | --- |
| Novice | Profile added but untested; embed code posts and reads without origin checks; manifest treated as a black box |
| Developing | Profile tested; embed works with partial validation; manifest schema listed |
| Proficient | Profile registered with band test and green suite; host page validates origin in both directions and drives reset and get-state; manifest audited down to a single alert object |
| Exemplary | All of Proficient, plus the extension point named as a design principle and a reproducibility check that replays the export from the recorded seed |

## Security and privacy (Lab 7)

| Level | What it looks like |
| --- | --- |
| Novice | Threat list generic or copy-pasted; one shared credential; PDPA treated as a mention |
| Developing | STRIDE rows present but device-generic; per-device credentials designed; minimisation decisions made without reasons |
| Proficient | Pilot-specific threats per category with one countermeasure each; credential matrix plus ACL entries per identity; minimisation and retention decisions each tied to a purpose |
| Exemplary | All of Proficient, plus accept, mitigate and monitor decisions separated explicitly, and the embed surface from Lab 6 folded into the model as a first-class entry point |

## Operations (Lab 8)

| Level | What it looks like |
| --- | --- |
| Novice | Rollout described as install-everywhere; gates and triggers absent; OTA checklist generic |
| Developing | Canary chosen; gates listed but unthresholded; rollback described as an intention; KPI list without sources |
| Proficient | Canary justified by device class; gates thresholded; rollback triggers objective with owners; OTA checklist includes signing, staging and the rehearsed kill switch; KPIs sourced with review cadence |
| Exemplary | All of Proficient, plus evidence of a tabletop run: gaps found, runbook amended the same day, and the tuning log linked to the gates |

## Capstone (Lab 9)

| Level | What it looks like |
| --- | --- |
| Novice | Device added; guard runs; tests thin; report is a screenshot; documents untouched |
| Developing | Profile and guard justified partly; happy-path tests; report lists alerts; threat model and runbook updated minimally |
| Proficient | Full stack working with healthy, gap and boundary tests; incident report explains evidence and action with the manifest attached; both documents updated coherently |
| Exemplary | All of Proficient, plus honest guard limits, inherited-able tuning records, and one deliberate improvement to an earlier lab's deliverable |

## General code quality (all labs)

| Level | What it looks like |
| --- | --- |
| Novice | Code runs by accident; names mislead; failures unhandled; tests absent or tautological |
| Developing | Readable names and small functions; main paths tested; errors surfaced somewhere |
| Proficient | Pure, testable units; meaningful names; failure paths handled and asserted; suite green before and after every change |
| Exemplary | All of Proficient, plus the repo's own conventions followed (module boundaries, deterministic seeds, comments that explain why), and code reviewed by a peer with findings acted on |
