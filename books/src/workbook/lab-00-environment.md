# Lab 0 — Set Up the Workbench

**Objective.** Stand up the complete development environment for the Companion Workbook: a Node.js toolchain that runs the EdgeSense Studio reference application and its test suite, an optional Python 3.12 track for the Raspberry Pi sensing labs, a configured editor, and a cloned repository with dependencies installed from the lockfile. Everything later in the workbook builds on this workbench, so do not skip the verification checklist at the end.

**Prerequisites.** Comfort with a terminal (changing directories, running commands), basic Git (cloning a repository), and curiosity. No prior IoT, TypeScript or Python experience is assumed; every term used here is defined in the main book chapters this lab accompanies.

**Estimated time.** 60 to 90 minutes, most of it one-time downloads.

**Materials.** A laptop running macOS, Windows or Linux; internet access for the one-time tool downloads; a code editor with TypeScript support (VS Code or an equivalent); the repository remote address supplied with this book or by your course; and, only if you intend to follow the hardware track of Lab 1, a Raspberry Pi 4 or 5 running Raspberry Pi OS with Python 3 installed.

## Steps

1. Confirm you can open a terminal and reach the internet. Every command in this workbook is shown for a POSIX-style shell; on Windows, use Git Bash, WSL or PowerShell with the same commands unless noted.

2. Install Node.js version 20 or newer, which is the baseline the reference application is written against. Use the installer from the Node.js website or a version manager such as nvm. Verify the toolchain:

```bash
node --version
npm --version
```

   An output such as `v22.14.0` and `10.9.3` (sample data from one machine) confirms Node 20 or newer plus the bundled npm; any Node 20+ pair is acceptable.

3. Install Python 3.12 for the optional sensing track. On macOS or Windows, download it from the Python website; on Linux, use the system package manager; on the Raspberry Pi, Python already ships with Raspberry Pi OS. Verify with `python3 --version` and expect an output such as `Python 3.12.8` (sample data). This track is optional: every lab that uses hardware also offers a software-only path through the simulator, so a laptop alone completes the workbook.

4. Configure your editor. Open the folder you will clone into. TypeScript support, an ESLint-friendly setup and a terminal panel are enough; the reference application deliberately uses no frameworks, so no special extensions are required beyond what your editor ships.

5. Clone the repository. Run `git clone` followed by the remote address your course or the book's companion page supplies; the clone creates a folder named `intelligent-edge`. Change into the application directory, which is where the npm project lives:

```bash
cd intelligent-edge/app
```

6. Install dependencies from the lockfile with a clean, exact install:

```bash
npm ci
```

   The application's only development dependencies are Vitest for testing, fake-indexeddb for browser-storage tests under Node, Vite for the dev server and the TypeScript compiler. `npm ci` deletes any existing `node_modules` and installs precisely the versions recorded in `package-lock.json`, which is what makes your machine behave like the authors' machine.

7. Verify the code compiles and the test suite is green before you change anything:

```bash
npm run typecheck
npm run test:run
```

   The typecheck runs the TypeScript compiler with `--noEmit`; it should finish silently. The test run should report 36 passing tests across five suites: `detectors.test.ts`, `exporter.test.ts`, `pipeline.test.ts`, `simulator.test.ts` and `storage.test.ts` (sample data; the count grows if your course adds exercises). If anything fails here, fix the environment before continuing — later labs assume a green baseline.

8. Start the development server and open the application:

```bash
npm run dev
```

   Vite prints a local address, by default `http://localhost:5173`. Open it in a browser. You should see the EdgeSense Studio header with its seed, storage and tick chips, a grid of device cards for `fridge-01`, `fridge-02`, `store-room` and `compressor`, a live chart of the selected device, and an anomaly feed. Each device card carries four inject buttons, one per anomaly pattern.

9. Exercise the controls once. Press Pause and Resume, click one inject button (for example `spike` on fridge-01) and watch the anomaly feed record the alert, then press Reset sandbox and confirm the feed empties and the tick returns to zero. Note the footer: the same seed always replays the same telemetry, which is why the seed chip matters.

10. If you installed Python for the hardware track, confirm the sensing library used in Lab 1 is importable on your Raspberry Pi:

```bash
python3 -c "import gpiozero; print(gpiozero.__version__)"
```

   A version string (sample data: `2.0`) confirms the library is ready. On a plain laptop this import may be missing; that is expected, because the software-only path needs no GPIO library at all.

## Deliverables

- A workbench log recording the outputs of `node --version`, `npm --version` and, if installed, `python3 --version`.
- The final line of `npm run test:run` showing 36 tests passing (sample count as shipped).
- The local URL of the running dev server together with the seed you chose in the address bar.
- A one-paragraph note on which path you will follow for Lab 1: hardware (Raspberry Pi) or software-only (simulator).

## Checkpoint questions

> [!CHECKPOINT] Why does this lab use `npm ci` instead of `npm install`?
> `npm ci` installs exactly the versions pinned in `package-lock.json`, so every learner gets the same dependency tree; a plain `install` can resolve newer transitive versions and make labs behave subtly differently from machine to machine.

> [!CHECKPOINT] The suite reports 36 tests across five files. Name the five core modules under test and one behaviour each proves.
> Detectors (rules, baselines and the ensemble), the exporter (CSV and manifest output), the pipeline (windowing and end-to-end alerts), the simulator (healthy streams and injected patterns) and storage (persistence with a graceful fallback).

> [!CHECKPOINT] Why does the same seed value always replay the same telemetry?
> The simulator draws its randomness from a seeded pseudo-random generator, mulberry32, so the whole stream is a deterministic function of the seed; tests and classroom demos become reproducible instead of flaky.

> [!PITFALL] The drifting dependency tree
> Installing with `npm install` when a lockfile exists can silently upgrade transitive dependencies, and a lab written against the pinned versions may then fail in ways that look like your fault. Treat the lockfile as part of the specification: install with `npm ci`, commit the lockfile whenever you deliberately change dependencies, and never debug a failing lab before re-running the suite on a clean install. The same discipline applies to the Python track — record the versions you verified in your workbench log so a future you can reproduce today's results.
