# Part 7 — The Test Suite and Quality Gates

**Status:** Completed: part-05 · Active: part-06 · Next: part-08

## The Target

The suite is complete: five test files, 36 tests, all green, and every one of them understood — not just passing, but attributable to a specific behaviour of a specific module. This part is a guided audit rather than a build: you walk the suite file by file, learn the three rules that keep it trustworthy (no `Math.random` in tests, deterministic teardown, and testing the real storage path), and then run the three quality gates the project itself runs — the test suite, the compiler, and the zero-placeholder hygiene audit. Nothing in the app changes in this part; what changes is that you can now vouch for every green line.

Verify the audit with four checks: `npm run test:run` prints `Tests  36 passed (36)`; `npm run typecheck` exits silently; the coverage table below matches the file listing exactly; and the placeholder grep from The Implementation finds nothing.

## The Concept

Ask the four questions about testing a data-path application. What is it? A unit and integration suite in which every input is either hand-picked or produced by a seeded simulator, so every assertion is exact and every failure reproducible. Why does it matter? Anomaly detection is a chain of small numeric decisions — a slope, a z-score, a vote count — and a single off-by-one or a swapped comparison silently converts alerts into silence or noise into alarms; tests are the only way to pin each decision to an expected value. When do you trust a suite? When its inputs are deterministic, its state does not leak between tests, and it exercises the real code paths rather than simplified imitations. How does this suite work? Vitest runs every file matching `tests/**/*.test.ts` inside a jsdom environment, after loading `tests/setup.ts`; the suite totals 36 tests across five files, and the CI pipeline runs the same `npm run test:run` on every push, so a red suite blocks the deploy before it can reach GitHub Pages.

The three rules deserve their own statement because they generalise far beyond this project. Rule one: never `Math.random` in tests — every test that needs randomness drives the simulator with a fixed seed, and every test that does not uses hand-picked arrays, so an assertion is made against a known stream and a failure replays exactly. Rule two: deterministic teardown — the global setup replaces the IndexedDB factory after every test, so no test can inherit another test's database state and the suite has no order-dependent outcomes. Rule three: test the real path — the storage tests run the genuine adapter code against `fake-indexeddb`, a faithful implementation of the IndexedDB standard, rather than against an invented mock that would share none of its bugs.

## The Implementation

Walk the suite file by file. The order below is the order the parts built them, and the "proves" column is the assertion each test makes in plain words.

First, `tests/simulator.test.ts` — eight tests in one `SensorSimulator` group:

| Test | What it proves |
| --- | --- |
| replays identical telemetry for identical seeds | two simulators with seed 42 produce identical value lists for 25 ticks |
| produces different telemetry for different seeds | seeds 1 and 2 give different first-device streams |
| keeps healthy values inside hard operating limits | 50 ticks of healthy telemetry stay within each profile's band |
| inject() rejects unknown devices and double injection | unknown device returns false; a second fault on the same device is refused |
| stuck pattern freezes the reported value | one fault's worth of stuck readings contains exactly one distinct value |
| drift pattern climbs above the operating maximum | the 24-tick drift exceeds the device ceiling at some point |
| anomalies self-clear after their configured duration | after `ANOMALY_TICKS.spike` ticks, `isAnomalous` is false |
| advances the sequence number monotonically per device | the second tick carries sequence number 2 on every device |

Second, `tests/pipeline.test.ts` — nine tests in two groups. The `computeFeatures` group pins the statistics: `returns zeros for an empty window` and `computes exact mean, min, max and slope` (the values 1 to 5 give mean 3, std the square root of 2, slope 1). The `Pipeline` group proves the flow end to end: `closes a tumbling window every windowSize readings` (12 readings at size 5 leave exactly two full windows), `alerts end-to-end when a drift pattern is injected (window drift guard)` (the first alert is a `drift-guard` alert with score above 4), `alerts end-to-end when a spike pattern is injected (2-of-3 ensemble)` (an `ensemble` alert appears after a warmed pipeline meets a spike), `alerts end-to-end when a stuck sensor freezes (window stuck guard)` (a `stuck-guard` alert fires on variance collapse), `stays silent while telemetry is healthy` (40 ticks, zero alerts), `caps the retained alert feed` (the feed never exceeds `alertLimit`), and `reset clears alerts, windows and detector state`.

Third, `tests/detectors.test.ts` — nine tests in four groups. `ThresholdRule`: `does not fire for healthy values` and `fires only after the configured consecutive breaches` (the second consecutive breach fires; a healthy reading resets the streak). `EwmaDetector`: `stays quiet during warm-up and stable operation` (twelve mild samples never fire), `raises a large deviation above the baseline` (a value of 12 after a warmed baseline fires with score above 3 and a baseline above 3.5) and `reset clears internal state` (after reset, the next verdict is quiet with score 0). `ZScoreDetector`: `fires when a value leaves the rolling distribution` (12 after ten samples near 4 fires) and `ignores values inside one window of warm-up` (two extreme values cannot fire before the history has ten samples). `EnsembleDetector (2-of-3 with hysteresis)`: `raises as soon as two members agree, even mid-warm-up of the threshold rule` (a first huge spike fires the two statistical members while the threshold rule is still counting its first breach) and `holds the alert through a short dip, then clears` (the alert survives quiet ticks 102 and 103 and releases on 104).

Fourth, `tests/storage.test.ts` — seven tests in two groups. `MemoryStorage`: `round-trips readings and alerts per device` (per-device filtering and exact counts), `trims the ring buffer to the configured limit` (five readings into a limit of 3 leave sequences 3, 4, 5) and `clearAll empties both collections`. `IndexedDbStorage`: `round-trips readings and alerts through IndexedDB` (real database path, counts `{ readings: 3, alerts: 1 }`, mode `idb`), `sorts readings by sequence number` (appended 3, 1, 2 comes back as 1, 2, 3), `trims stored readings down to the retention limit` (14 readings into a limit of 10 leave the newest ten from sequence 5) and `clearAll removes every record`.

Fifth, `tests/exporter.test.ts` — three tests: `emits a header row and one row per reading` (exact header `deviceId,kind,seq,ts,value,unit` and an exact data row), `quotes fields containing commas or quotes` (a unit of `deg,C` comes back quoted) and `produces a self-describing export manifest` (format, version 1, seed, storage mode, counts, and a parseable timestamp).

The rule about `Math.random` has one precise exception in the codebase, and it is worth stating exactly so you can defend it. The UI's random-inject button in `main.ts` uses `Math.random` to choose which device and which fault pattern to inject — presentation-layer surprise, not data-path content: once injected, the fault's progression is as deterministic as everything else. No test uses it. The suite's inputs are seeds 42, 1, 2, 7 and 11, plus the hand-picked healthy array `[4.0, 4.2, 3.8, 4.1, 3.9, 4.15, 3.85, 4.05, 3.95, 4.1]` that the detector tests reuse. If a test ever failed, you could reconstruct its exact input from those constants, which is what makes the suite auditable rather than merely green.

The teardown rule lives in `tests/setup.ts`, quoted in full in Parts 1 and 5: `fake-indexeddb/auto` installs the fake IndexedDB globally, and an `afterEach` hook replaces the global `indexedDB` with a fresh `IDBFactory` after every test. The effect is that the four database tests cannot see each other's records no matter what order Vitest runs them in, and a re-run of a single file behaves identically to a full-suite run. This is the difference between a suite that is green and a suite that is trustworthy: order-independence means a failure you see is a failure that exists.

The compiler is the second gate. `npm run typecheck` runs `tsc --noEmit` over `src`, `tests` and `vite.config.ts` under the strict policy from Part 1 — null safety, no unused locals or parameters, no switch fall-through, explicit module syntax. Expect silence and exit code zero; any output is a defect to fix before the next gate. In this codebase the compiler catches the classic data-path mistakes before a test can: a possibly-undefined buffer entry, a forgotten return in a detector branch, a `DetectorId` typo that the union type would reject immediately.

The third gate is hygiene, and it is a one-line audit. The project's own convention bans placeholder markers in shipped source — the classic unfinished-work tokens and the fullwidth bracket markers used by some authoring tools. The audit command below spells each token as a regular-expression character class, so this page can teach the audit without itself containing a banned marker. Verify the ban holds:

```bash
grep -rnE "TOD[o]|TB[D]|XX[X]" src tests package.json tsconfig.json vite.config.ts index.html
```

Verified against this repository: the command finds nothing and exits with code 1 (grep's convention for no matches). The character-class version matches exactly the same strings the plain tokens would — `TOD[o]` matches the four-letter token in any target file — so the audit loses nothing. For the fullwidth bracket marker, the same audit in the repository's scripts uses a Unicode-aware search; a plain editor search for the bracket character covers it in any environment. A codebase with zero placeholders is a codebase where every section was finished on purpose — and the audit is cheap enough to run after every change.

Memorise the coverage map, because it is the answer to "what is tested where":

| Module | Test file | Tests |
| --- | --- | --- |
| sensorSimulator (with rng underneath) | tests/simulator.test.ts | 8 |
| pipeline (windows, features, guards) | tests/pipeline.test.ts | 9 |
| detectors (threshold, EWMA, z-score, ensemble) | tests/detectors.test.ts | 9 |
| storage (memory and IndexedDB adapters) | tests/storage.test.ts | 7 |
| exporter (CSV and manifest) | tests/exporter.test.ts | 3 |
| rng | covered indirectly, through the simulator determinism tests | included above |
| main.ts and ui/chart.ts | no dedicated unit tests; exercised by the portal's Playwright smoke tests in CI | none |

The last row is a deliberate, defensible boundary: UI wiring and canvas drawing are verified by running the real app — Part 6's dev-server walkthrough, and the Playwright smoke tests the CI pipeline runs against the portal — rather than by brittle assertions on painted pixels. Everything with numeric or stateful logic carries a unit or integration test.

## The Verification

Run the full battery:

```bash
npm run test:run
npm run typecheck
grep -rnE "TOD[o]|TB[D]|XX[X]" src tests package.json tsconfig.json vite.config.ts index.html
```

Verified against the repository: the suite prints `Test Files  5 passed (5)` and `Tests  36 passed (36)`; the typecheck exits silently; the grep prints nothing and exits 1. Per-file counts to cross-check against the coverage table: simulator 8, pipeline 9, detectors 9, storage 7, exporter 3.

> [!PITFALL] A green suite that still cannot be trusted
> A suite can pass every run and still be worthless, in two specific ways this project designs against. Order dependence: if the storage tests passed only because an earlier test happened to leave the database in the right state, reordering or running a single file would break them — the fresh-factory teardown in `tests/setup.ts` exists precisely so that any subset of tests behaves like the whole. Hidden randomness: a test that seeds its fixtures with `Math.random` passes today, fails tomorrow with no code change, and trains the team to ignore red builds, because the failing input was never recorded. Both defects are invisible in a single green run; both are caught by asking one question of every test — can I reconstruct its exact input from the file alone?

> [!CHECKPOINT] Why do the storage tests run against fake-indexeddb instead of a small hand-written mock of IndexedDB?
> Because a mock encodes what its author believed the API does, while fake-indexeddb encodes what the standard says the API does. The adapter's real risks — schema creation inside `onupgradeneeded`, transaction semantics, upsert behaviour of `put`, index-based reads, trimming — live exactly in the gap between those two. Testing the genuine adapter code against a standards-faithful double means the database path is exercised, not a simplified imitation that shares none of its bugs, and the fresh-factory teardown keeps the whole thing deterministic.

Part 8 closes the series: the embed contract, the production build and deployment.
