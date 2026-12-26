# Part 1 — Scaffold the Project and Domain Types

**Status:** Completed: part-00 · Active: part-01 · Next: part-02

## The Target

When this part ends, `app/` is a real, typechecked TypeScript project with an empty data path. Eight files exist: `package.json` (the project manifest), `tsconfig.json` (compiler policy), `vite.config.ts` (bundler and test runner configuration), `index.html` (the single page the bundler builds around), `src/styles.css` (the stylesheet), `src/core/types.ts` (the domain vocabulary every later module speaks), `src/core/rng.ts` (seeded randomness), and `tests/setup.ts` (global test setup, which Part 5 explains in depth). Dependencies are installed, and `npm run typecheck` passes with no output.

Nothing runs yet — there is no `main.ts` — but the foundation is not idle work: `types.ts` and `rng.ts` are the two modules every other module imports, and they are finished in their final form here. The repository's shipped versions of these two files are exactly what you write in this part, so your tree already matches the app for two of its seven core modules.

Verify the state at the end with three checks: the file list matches the eight files above, `npm run typecheck` exits silently, and a temporary sanity test for the random-number utilities passes and is then removed so the test folder stays clean for Part 2.

## The Concept

Ask the four questions about scaffolding a deterministic edge analytics project. What is it? A build toolchain (Vite, a bundler that compiles and serves the app), a test toolchain (Vitest, a test runner that shares Vite's configuration), a strict compiler policy, and a typed domain vocabulary. Why does it matter? Edge analytics code is stateful and numeric, exactly the kind of code where a loose `any` or an unnoticed `undefined` becomes a wrong sensor value at three in the morning; strictness costs nothing at authoring time and removes a whole class of silent failures. When do you use it? On any project whose data path must be trusted — and you set the policy on day one, because retrofitting strictness onto a grown codebase is painful. How does it work? The compiler checks every file against interfaces that describe the domain, and the two most foundational files define those interfaces and the one source of randomness.

The randomness deserves its own explanation, because it is the app's most important design decision. A pseudo-random number generator (PRNG) is an algorithm that produces a sequence of numbers that looks random but is fully determined by an initial value called the seed: same seed, same sequence, every time. EdgeSense Studio uses mulberry32, a compact 32-bit PRNG chosen because it is small, fast and reproducible. On top of it, a Gaussian sampler produces the healthy wiggle of a sensor — most readings near the baseline, occasional outliers further away — and a clamp helper pins values inside hard limits. Because every random draw in the simulator comes from this one seeded generator, the app can promise that seed 1337 replays byte-for-byte the same telemetry on any machine, which is what makes classroom demos, rehearsals and the 36 tests stable. Real hardware would use `Math.random` freely; a teaching system must not, because an unreproducible stream cannot be asserted against.

The scaffold also commits to two disciplines you will meet in every later part. First, zero runtime dependencies: `dependencies` is empty and the UI is hand-written against the DOM, so the bundle stays small and every line is readable. Second, ESM (ECMAScript modules, the standard JavaScript module system) with explicit import extensions, which is what `"type": "module"` and the compiler's `verbatimModuleSyntax` option together enforce.

## The Implementation

Work inside `app/`. Create the folder, then write `package.json` exactly:

```json
{
  "name": "edgesense-studio",
  "description": "EdgeSense Studio - deterministic IoT edge analytics reference app (sensor simulation, streaming pipeline, anomaly detection, storage, export)",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "license": "MIT",
  "engines": {
    "node": ">=20"
  },
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview",
    "test": "vitest",
    "test:run": "vitest run",
    "typecheck": "tsc --noEmit"
  },
  "dependencies": {},
  "devDependencies": {
    "fake-indexeddb": "^6.0.1",
    "jsdom": "^26.1.0",
    "typescript": "^5.8.3",
    "vite": "^7.0.5",
    "vitest": "^3.2.4"
  }
}
```

Every field earns its place. `"type": "module"` makes `.ts` and `.js` files ES modules, so `import` and `export` work natively. `"engines"` documents the Node floor: 20, matching the CI runner's modern Node 22. The six scripts are the project's whole interface: `dev` serves locally, `build` emits the production bundle, `preview` serves the bundle, `test` runs Vitest in watch mode, `test:run` runs it once (the CI command), and `typecheck` runs the compiler with `--noEmit` so it checks but writes nothing. The dev dependencies use caret ranges (`^7.0.5` means any 7.x at or above 7.0.5), while `package-lock.json` pins the exact installed versions — that combination gives reproducible installs without stale ranges. `fake-indexeddb` is a standards-faithful IndexedDB implementation for tests, `jsdom` simulates the browser DOM for them, and there are deliberately no runtime dependencies.

Install and lock those dependencies:

```bash
cd app && npm ci
```

`npm ci` installs exactly what `package-lock.json` pins. Expect a summary line such as `added 89 packages, and audited 90 packages` — the count and timing vary with npm version and cache state — plus, on some npm versions, a warning about install scripts that does not affect this project.

Next, compiler policy. Write `tsconfig.json`:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "types": ["vite/client"],
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "forceConsistentCasingInFileNames": true,
    "verbatimModuleSyntax": true,
    "isolatedModules": true,
    "skipLibCheck": true,
    "noEmit": true
  },
  "include": ["src/**/*.ts", "tests/**/*.ts", "vite.config.ts"]
}
```

`strict` turns on the full family of null and index safety checks; `noUnusedLocals` and `noUnusedParameters` keep dead code out of a teaching codebase; `noFallthroughCasesInSwitch` stops one detector branch from silently bleeding into another. `verbatimModuleSyntax` preserves your `import type` versus `import` distinction in the emitted code, which is why every repository import of a type uses `import type`. `isolatedModules` guarantees each file can be transpiled independently, which is how the bundler and the test runner both work. `moduleResolution: "bundler"` matches how Vite resolves files. `noEmit` means the compiler only checks; Vite does the emitting. The `include` list covers the app, the tests and the config file itself, so `npm run typecheck` checks all three.

Now the bundler and test configuration. Write `vite.config.ts`:

```ts
import { defineConfig } from "vite";

// EdgeSense Studio is embedded by the portal from website/public/app/, so the
// bundle must use relative asset paths ("./") to work from any base URL.
export default defineConfig({
  base: "./",
  build: {
    outDir: "../../website/public/app",
    emptyOutDir: true,
    target: "es2022",
    sourcemap: false,
  },
  server: { port: 5174 },
  test: {
    environment: "jsdom",
    include: ["tests/**/*.test.ts"],
    setupFiles: ["tests/setup.ts"],
  },
});
```

Three choices matter. `base: "./"` makes the built bundle reference its assets relatively, so the same files work from any base URL — essential because the portal embeds the bundle from its own static assets directory (Part 8 uses this). `outDir: "../../website/public/app"` sends the production build straight into the portal's public folder, so one `npm run build` refreshes the embedded demo. The `test` block tells Vitest to run every file matching `tests/**/*.test.ts` inside a jsdom environment, after loading one setup file. That file must exist before any test run, so create `tests/setup.ts` now; its full purpose is taught in Part 5:

```ts
/**
 * Vitest global setup: provide a deterministic fake IndexedDB in jsdom so the
 * storage adapter tests run the real IndexedDB code path everywhere.
 */
import "fake-indexeddb/auto";
import { IDBFactory } from "fake-indexeddb";
import { afterEach } from "vitest";

afterEach(() => {
  // Deterministic teardown: every test starts from a fresh IndexedDB universe.
  indexedDB = new IDBFactory();
});
```

For now read it as a promise: after every test, the global IndexedDB factory is replaced with a brand-new one, so no test can inherit another test's database state. The first line, importing `fake-indexeddb/auto`, installs the fake IndexedDB implementation into the global scope.

The page shell and the stylesheet come next. Write `index.html`:

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>EdgeSense Studio</title>
    <link rel="stylesheet" href="/src/styles.css" />
  </head>
  <body>
    <div id="app" class="es-app"></div>
    <script type="module" src="/src/main.ts"></script>
  </body>
</html>
```

The empty `#app` element is the mount point: Part 6 fills it entirely from TypeScript. The script tag points at the entry module the bundler will trace. Create `src/styles.css` too — copy the stylesheet from the repository verbatim. It defines the dark theme variables (`--es-bg`, `--es-accent`, `--es-danger` and the rest), the chip, card, button and feed styles, a responsive grid for the device cards, a shorter chart on narrow screens, and it disables button transitions under `prefers-reduced-motion`. It uses no external fonts, so the app renders identically offline.

Now the domain vocabulary, `src/core/types.ts`. Start with the small unions:

```ts
/** Physical quantity a simulated device reports. */
export type SensorKind = "temperature" | "humidity" | "vibration" | "co2";

/** Anomaly patterns the simulator can inject into a device stream. */
export type AnomalyKind = "spike" | "drift" | "stuck" | "noise";
```

`SensorKind` is closed but forward-looking: no simulated device emits CO2 yet, yet the type already admits one, so adding such a device in the capstone touches data, not code. `AnomalyKind` names the four fault patterns the simulator can inject, one per classroom storyline. The `DetectorId` union follows the same pattern, listing `threshold`, `ewma`, `zscore`, the `ensemble` itself and the two window-level guards `drift-guard` and `stuck-guard` — every alert will carry the identifier of what raised it.

The device description is the configuration object for one simulated sensor:

```ts
/** Static description of one simulated edge device. */
export interface DeviceProfile {
  deviceId: string;
  label: string;
  kind: SensorKind;
  unit: string;
  /** Mean of the healthy signal. */
  base: number;
  /** Amplitude of the healthy daily-style sinusoid. */
  amplitude: number;
  /** Standard deviation of healthy noise. */
  noiseSigma: number;
  /** Hard operating limits used by the threshold rule. */
  min: number;
  max: number;
}
```

Field by field: `deviceId` is the stable machine identifier used as every map key; `label` is the human-readable card title; `kind` ties the device to a `SensorKind`; `unit` is printed next to every value; `base` is the healthy mean around which the signal oscillates; `amplitude` scales the daily-style sinusoid; `noiseSigma` is the standard deviation of the healthy Gaussian noise, and it later doubles as the yardstick for statistical significance; `min` and `max` are the hard operating limits the threshold rule enforces. One interface, and you can already predict how a fridge differs from a compressor: different `base`, `amplitude`, `noiseSigma` and limits.

The central travelling object is the reading:

```ts
/** A single timestamped telemetry sample. */
export interface SensorReading {
  deviceId: string;
  kind: SensorKind;
  value: number;
  unit: string;
  /** Epoch milliseconds of the (simulated) acquisition. */
  ts: number;
  /** Monotonic per-device sequence number. */
  seq: number;
}
```

Six fields that cross the entire system: everything downstream — windows, features, detectors, storage, export — consumes `SensorReading`. `ts` carries the acquisition time in epoch milliseconds (the number of milliseconds since 1 January 1970, the Unix timestamp convention), and `seq` is a per-device counter that increases by one with each reading, giving the pipeline an order guarantee independent of clock behaviour.

The remaining interfaces are declared now and filled with meaning in Parts 3, 4 and 6, so summarise them precisely: `WindowFrame` holds one closed window (a device identifier, kind, start and end timestamps, the raw `values` array, and its computed `features`); `WindowFeatures` holds the five summary numbers `mean`, `std`, `min`, `max` and `slope`; `AnomalyAlert` carries `id`, `deviceId`, `kind`, `detector`, `score`, `value`, `baseline`, `ts` and a human-readable `message`; `DetectorResult` is one detector's verdict — `detector`, `score`, `baseline`, `fired`; and `StorageMode` is the union `"idb" | "memory"`. Write them into `types.ts` exactly as the repository has them.

Finally the randomness, `src/core/rng.ts`. The generator itself:

```ts
/** mulberry32 - small, fast, seedable 32-bit PRNG. Returns values in [0, 1). */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function next(): number {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
```

Read its shape rather than its bit arithmetic: `mulberry32(seed)` returns a function, a closure capturing one 32-bit state word. Each call mixes the state with shifts and `Math.imul` (JavaScript's true 32-bit integer multiply) and returns the mixed word divided by 2 to the power of 32, giving a uniform value in the interval from zero inclusive to one exclusive. Two companions complete the module. `gaussian(rand)` produces one standard normal sample — a value from the bell-shaped distribution with mean zero and standard deviation one — using the Box-Muller transform: it takes two uniform samples, transforms them with a logarithm, a square root and a cosine, and guards against the logarithm of zero by re-drawing any zero. `clamp(value, min, max)` is the three-line guard `Math.min(max, Math.max(min, value))` that pins a value into a range; the simulator uses it to keep every reading inside a device's physical limits.

Prove the module behaves before building on it. Create a temporary test, `tests/rng.scratch.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { clamp, gaussian, mulberry32 } from "../src/core/rng.js";

describe("rng scratch sanity", () => {
  it("mulberry32 replays the same sequence for the same seed", () => {
    const a = mulberry32(42);
    const b = mulberry32(42);
    expect(Array.from({ length: 8 }, () => a())).toEqual(
      Array.from({ length: 8 }, () => b()),
    );
  });

  it("gaussian samples average near zero", () => {
    const rand = mulberry32(7);
    let sum = 0;
    for (let i = 0; i < 20000; i++) sum += gaussian(rand);
    expect(sum / 20000).toBeCloseTo(0, 1);
  });

  it("clamp pins values into the range", () => {
    expect(clamp(15, 0, 8)).toBe(8);
    expect(clamp(-3, 0, 8)).toBe(0);
    expect(clamp(4.2, 0, 8)).toBe(4.2);
  });
});
```

Run it, confirm it passes, then delete the file:

```bash
npx vitest run tests/rng.scratch.test.ts
```

The expected result is `Test Files  1 passed (1)` and `Tests  3 passed (3)`. The scratch file exists to teach, not to stay: the repository keeps no dedicated rng test file, because Part 2's simulator suite proves determinism permanently through the device stream itself. Deleting keeps your tree one-to-one with the app. (The repository's import paths end in `.js`, not `.ts`: with ESM and bundler resolution the explicit extension refers to the compiled module name, and Vite and Vitest resolve it to the adjacent TypeScript source.)

Close the part with the compiler gate:

```bash
npm run typecheck
```

Expect silence and exit code zero — `tsc --noEmit` prints nothing when everything checks.

## The Verification

Run all three gates. `npx vitest run tests/rng.scratch.test.ts` printed `Tests  3 passed (3)` before you deleted the scratch file (this was verified against the repository). `npm run typecheck` exits with no output, which is the pass condition. And the file listing matches: `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `src/styles.css`, `src/core/types.ts`, `src/core/rng.ts`, `tests/setup.ts`, with no test files left in `tests/`.

> [!CHECKPOINT] Why does every random draw in EdgeSense Studio come from mulberry32 instead of Math.random?
> Because seeded pseudo-randomness is reproducible: the same seed produces the identical number sequence on every machine and every run. That converts classroom demos, rehearsals and tests from hopes into guarantees — an assertion against seed 1337 holds forever, and a failure replays exactly. Math.random is unseeded and unreproducible, so nothing downstream of it can be asserted exactly.
