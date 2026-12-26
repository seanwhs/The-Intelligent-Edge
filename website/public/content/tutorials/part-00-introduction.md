# Part 0 — Introduction and Architecture

**Status:** Completed: none · Active: part-00 · Next: part-01

## The Target

This series rebuilds the EdgeSense Studio reference application from an empty folder, one part at a time, until the code in your editor matches the code in the repository exactly. EdgeSense Studio is a small but complete edge analytics system: it simulates four cold-chain sensors, streams their telemetry through tumbling windows and an ensemble of anomaly detectors, persists everything to IndexedDB, exports the session to CSV and JSON, and renders a live dashboard with no UI framework at all. By the end of Part 8 you will have written every line of it, run its 36 tests green, built its production bundle, and embedded it behind a postMessage control API.

Nothing is built in this part. Part 0 is the map: what the application does, how the pieces fit, where everything lives, and what you need installed. The verification is still real, though. At the end of this part you will clone or locate the repository, run two npm commands, and see the suite report exactly 36 passing tests. If that works on your machine now, every later part will work too, because those two commands are the same quality gate the project's own CI pipeline runs on every commit.

Verify your orientation with three checks. First, the repository contains an `app/` directory whose `src/core` folder holds seven TypeScript modules. Second, `app/tests` holds five test files plus a setup file. Third, running the two commands in The Verification prints a green summary ending in `Tests  36 passed (36)`. When all three hold, you are ready for Part 1.

## The Concept

The scenario is a Singapore campus cold-chain pilot. Marina College keeps perishable food in fridges across its store rooms, and every fridge carries sensors for temperature, humidity and vibration. The college wants a sentinel: software that watches each sensor stream, learns what healthy looks like, and raises an alert the moment a reading pattern stops being healthy — a door left open, a compressor wearing out, a sensor that has frozen. EdgeSense Studio is the training version of that sentinel, built so that every idea can be exercised deterministically in a browser tab instead of on real hardware.

Ask the four questions this series uses to frame every technique. What is it? EdgeSense Studio is a deterministic IoT edge analytics reference application: a sensor simulator, a streaming pipeline, an anomaly detector ensemble, a storage layer, an export module and a dashboard, all in TypeScript. Why does it matter? Cold-chain failures are silent and expensive; the difference between a functioning monitoring loop and a broken one is measured in spoiled stock, and the same loop generalises to any fleet of edge devices. When do you use it? You use this architecture whenever a device produces continuous telemetry and a human only needs to hear about deviations: fridges, pumps, compressors, air-handling units, CO2 sensors. How does it work? Data moves through six stages, and each stage is one module you will write in this series.

Trace the pipeline in words. Stage one is the **sensor simulator** (Part 2): four virtual devices, each with a baseline, a daily-style sinusoid and seeded Gaussian noise, emitting a batch of timestamped readings on every tick, and able to host four injected fault patterns: spike, drift, stuck and noise. Stage two is the **pipeline** (Parts 3 and 4): it collects readings into tumbling windows of ten samples, computes summary features for each closed window, and feeds every individual reading to a detector ensemble. Stage three is **detection** (Part 4): three per-sample detectors — a hard-limit threshold rule, an exponentially weighted moving average baseline, and a rolling z-score — vote together, two of three agreement raises an alert, and three quiet ticks release it; two window-level guards catch the faults per-sample detectors cannot see. Stage four is **storage** (Part 5): readings and alerts land in IndexedDB through an adapter interface, with an in-memory fallback when the browser blocks storage. Stage five is the **dashboard and export** (Part 6): a dependency-free UI with device cards, a canvas chart, an accessible alert feed, plus CSV and JSON export. Stage six is the **embed API** (Part 8): the built app accepts `edgesense:reset` and `edgesense:get-state` messages so a parent page can drive it from a sandboxed iframe.

Two properties make this a teaching system rather than a toy. Determinism: every random number flows from one seeded generator, so seed 1337 replays the same telemetry forever, on any machine. Explaining: every alert carries the detector that raised it, the score, the observed value and the baseline, so you can always answer the question "why did it fire". Those two properties — reproducible data and explainable alerts — are the habits the series is really teaching.

## The Implementation

The series assumes you are comfortable with TypeScript basics: interfaces, unions, generics are familiar, and you have run `npm` scripts before. You need Node.js version 20 or newer (the app's `engines` field enforces `node >=20`, and the project's CI uses Node 22) and npm, which ships with Node. A current Chromium, Firefox or Safari is needed only in Part 6, when you run the dashboard.

The repository is a learning ecosystem; this series lives in `tutorials/` and works exclusively inside `app/`. The map below shows what you will touch, with the files you create in each part:

```
intelligent-edge/
├── app/                        # the reference application (Parts 1 to 8)
│   ├── index.html              # Vite entry page (Part 1)
│   ├── package.json            # scripts, engines, dev dependencies (Part 1)
│   ├── tsconfig.json           # strict TypeScript settings (Part 1)
│   ├── vite.config.ts          # bundler and Vitest configuration (Part 1)
│   ├── src/
│   │   ├── styles.css          # dependency-free stylesheet (Part 1)
│   │   ├── ui/chart.ts         # canvas line chart (Part 6)
│   │   ├── main.ts             # bootstrap, UI wiring, embed API (Part 6)
│   │   └── core/               # the seven domain modules
│   │       ├── types.ts        # shared domain vocabulary (Part 1)
│   │       ├── rng.ts          # seeded PRNG, gaussian, clamp (Part 1)
│   │       ├── sensorSimulator.ts  # devices and fault injection (Part 2)
│   │       ├── pipeline.ts     # windows, features, guards (Parts 3 and 4)
│   │       ├── detectors.ts    # threshold, EWMA, z-score, ensemble (Parts 3 and 4)
│   │       ├── storage.ts      # IndexedDB and memory adapters (Part 5)
│   │       └── exporter.ts     # CSV and manifest export (Part 6)
│   └── tests/                  # 36 tests in five files plus setup.ts (Parts 2 to 7)
├── tutorials/                  # this series, part-00 to part-08
├── books/                      # the ten-chapter book corpus
├── docs/                       # style contract and configuration decisions
├── website/                    # the React portal that embeds the built app
├── training/                   # trainer and student guides
├── scripts/audit/              # repository hygiene audits
└── .github/workflows/          # CI: audits, tests, builds, Pages deploy
```

Each part follows the same four-section shape. **The Target** states what exists on your disk when the part ends and how to check it. **The Concept** teaches the IoT or AI idea behind the code, framed by the four questions. **The Implementation** walks through the exact files and commands, quoting the repository's real code. **The Verification** gives commands, expected output, and a checkpoint quiz. Every command's expected output in this series was verified against the repository, so when a part says a run prints `Tests  36 passed (36)`, that line is what appears.

The application is the running companion of the book *The Intelligent Edge*. Chapter 2 sets out the reference architecture this code implements; Chapter 5 explains the streaming pipeline and feature computation you build in Part 3; Chapter 6 is the theory behind the detectors in Part 4, including the pitfall of slow drift defeating per-sample detectors; Chapter 8 tours the finished application module by module; Chapter 9 motivates the origin checks you will discuss in Part 8; Chapter 10 sets capstone work that extends this codebase. The portal's Live Demo page embeds the very bundle you build, with a Reset button, a sandbox-state query, view-source links into tutorial steps and a full-screen toggle, so your work is visible in the wider ecosystem the moment Part 8 ends.

Two commands are enough to prove the repository is healthy on your machine. Install the pinned dev dependencies, then run the test suite:

```bash
cd app && npm ci
cd app && npm run test:run
```

The install resolves the five dev dependencies declared in `package.json`; the test run prints one green line per test file and the summary you will see again and again in this series: five files passed, 36 tests passed. If either command fails, stop and resolve that before Part 1 — everything later assumes this state.

## The Verification

Run the two commands from The Implementation. The install should end with a package-count summary line (the count and timing vary with npm version and cache state; on the reference machine it read `added 89 packages, and audited 90 packages`). The test run should print, in some order, one line per file — 7 tests for storage, 8 for the simulator, 9 for the pipeline, 9 for the detectors, 3 for the exporter — followed by the summary:

```
 Test Files  5 passed (5)
      Tests  36 passed (36)
```

The per-file timings are milliseconds on the reference machine and will differ on yours; the counts are exact. Also confirm the tree: `app/src/core` contains exactly seven `.ts` files and `app/tests` contains five `.test.ts` files plus `setup.ts`.

> [!CHECKPOINT] Why can this series promise that seed 1337 produces the same telemetry on your machine as on the author's?
> Because every random number in the simulator comes from one seeded pseudo-random number generator rather than from the platform's random source. A seeded generator produces the same number sequence from the same seed, so the simulated readings, the detector scores and the alerts are identical everywhere. Part 1 builds that generator and Part 2 wires it into the devices.

You are oriented. Part 1 scaffolds the project and writes the domain types.
