# Part 6 — Export and the Dependency-Free UI

**Status:** Completed: part-04 · Active: part-05 · Next: part-07

## The Target

The app gets a face and a filing cabinet. Three files join the project in this part: `src/core/exporter.ts` (CSV serialisation, the JSON manifest builder and the browser download helper), `src/ui/chart.ts` (a dependency-free canvas line chart) and `src/main.ts` (the bootstrap that wires simulator, pipeline, storage, export and UI into the running application). One new test file, `tests/exporter.test.ts`, adds three tests and brings the suite to its full strength: five files, 36 passing tests. The production build now works too, because `main.ts` gives the bundler a complete module graph to trace.

When the part ends you can run `npm run dev`, open `http://localhost:5174/`, and see the whole sandbox: the header with its seed, storage and tick chips; the control row; four device cards with inject buttons; the live chart; the anomaly feed; and the footer. Verify with the suite (36 passed), a single exporter file run (3 passed), and the dev server serving the page on port 5174.

## The Concept

Ask the four questions about building an interface without a framework. What is it? A UI written directly against the standard DOM (the browser's document object model, the tree of elements a page is made of) plus an immediate-mode canvas chart, with export buttons that serialise the session's data to files. Why does it matter? The interesting complexity of this app is in the data path, not in view management; a framework would add vocabulary, bundle weight and dependency risk while teaching nothing about edge analytics, and a small bundle boots fast on modest hardware — which is where edge dashboards actually run. When do you skip a framework? When the interface is small and bounded: one chart, one feed, four cards, a timer. When would you not? When views and state interactions grow beyond what a few helper functions express clearly. How does it work? Part 6 builds the UI as plain element construction — a tiny `el` helper, a `button` helper, `append` calls — and redraws the full chart and rebuilds the full feed every tick, which is fast at this scale and eliminates a whole class of stale-node bugs.

Export is the bridge from the app to every other tool you know. CSV (comma-separated values, a text table format) carries the raw readings into spreadsheets and notebooks; the JSON manifest (JavaScript Object Notation, a text format for structured data) carries a complete, self-describing session — devices, readings, window frames, alerts, the storage mode and, crucially, the seed. Because the seed is in the manifest, anyone can replay your exact telemetry: the export is not a screenshot, it is a reproducible record.

## The Implementation

Start with the exporter, `src/core/exporter.ts`, because it is pure and testable. The CSV writer is defined by its column list and its escaping rule:

```ts
const CSV_COLUMNS = [
  "deviceId",
  "kind",
  "seq",
  "ts",
  "value",
  "unit",
] as const;

function escapeCsv(value: string): string {
  return /[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

/** Serialise readings to RFC 4180-style CSV (header row included). */
export function readingsToCsv(readings: SensorReading[]): string {
  const rows = readings.map((r) =>
    [r.deviceId, r.kind, r.seq, r.ts, r.value, r.unit]
      .map((v) => escapeCsv(String(v)))
      .join(","),
  );
  return [CSV_COLUMNS.join(","), ...rows].join("\n");
}
```

The escaping rule is the whole correctness story: a field containing a comma, a double quote or a newline would otherwise corrupt the column structure, so such fields are wrapped in double quotes and any inner quotes are doubled, which is the RFC 4180 convention for CSV. Every field goes through `escapeCsv` (stringified first), rows are joined with commas, and the header row leads. The unit column shows why the rule exists: a device labelled `deg,C` would split into two columns without quoting.

The manifest builder stamps a fixed schema:

```ts
export interface ExportManifest {
  format: "edgesense-manifest";
  version: 1;
  exportedAt: string;
  storageMode: StorageMode;
  seed: number;
  devices: DeviceProfile[];
  readings: SensorReading[];
  windows: WindowFrame[];
  alerts: AnomalyAlert[];
}
```

`buildManifest` copies its input into that shape with `exportedAt` set to the current time as an ISO 8601 string (the international standard timestamp format, for example `2026-01-01T09:00:00.000Z`). The literal types `format` and `version` are the self-describing part: any consumer can check it is holding an `edgesense-manifest` version 1 before parsing the rest, and Part 8's capstone discussion returns to how a version 2 would be introduced. The last helper, `downloadFile(filename, content, mime)`, is browser-only and safe by construction: it builds a `Blob` (a binary large object, the browser's in-memory file), creates an object URL for it, makes an invisible anchor element with a `download` attribute, clicks it, and revokes the URL. If `document` is undefined — a test or Node context — it returns without doing anything.

Three tests pin the exporter in `tests/exporter.test.ts`: `emits a header row and one row per reading`, `quotes fields containing commas or quotes`, and `produces a self-describing export manifest`. The first asserts the exact header and a known data row for a hand-built reading; the last checks `format`, `version`, `seed`, `storageMode`, the device and reading counts, and that `exportedAt` parses as a valid date. Run them now with `npx vitest run tests/exporter.test.ts` and expect `Tests  3 passed (3)`.

The chart, `src/ui/chart.ts`, is one function, `drawChart(canvas, points, options)`, called every tick. Its one genuinely subtle piece is device pixel ratio (DPR) handling — on a high-density display one CSS pixel may correspond to two or more physical pixels, and sizing the canvas in CSS pixels alone renders blurry:

```ts
  const dpr = window.devicePixelRatio || 1;
  const width = canvas.clientWidth || 600;
  const height = canvas.clientHeight || 240;
  if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
  }
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);
```

The backing store is sized in physical pixels and a matching transform is applied to the drawing context, so all later coordinates stay in CSS pixels while rendering stays sharp. The rest of the function is honest immediate-mode drawing: it computes the vertical scale from the values and baselines, clamps it to the device profile's `min` and `max` when provided, pads it by 15 percent, and paints in order — a frame with five labelled gridlines, the baseline as a dashed line in green (`rgba(98,210,162,0.8)`), the series as a two-pixel cyan line (`#37dcf2`), a four-pixel red dot (`#ff7a6b`) for every point whose `anomalous` flag is set, and a legend naming the series with its unit. A `ChartPoint` carries `value`, an optional `baseline` and an optional `anomalous` flag; the app tracks an `anomalousUntil` timestamp per device for exactly that flag, and the shipped tick loop pushes points with value and baseline, so the anomaly signal surfaces through the card state line and the feed — flagging chart dots is left as straightforward capstone work, and the renderer is ready for it.

The bootstrap, `src/main.ts`, starts with state and URL parameters:

```ts
const SERIES_LIMIT = 60;
const TICK_MS = 1000;

const app = document.getElementById("app");
if (!app) throw new Error("EdgeSense Studio: missing #app mount element");

const params = new URLSearchParams(window.location.search);
const seed = Number.parseInt(params.get("seed") ?? "1337", 10);
const embedMode = params.get("embed") === "1";
```

The chart keeps 60 points per device (the old ones shift out), the real-world timer fires every 1000 milliseconds, and two URL parameters configure the page: `seed` (defaulting to 1337) and `embed` (Part 8 uses `?embed=1` to trim standalone chrome). A `DeviceSeries` map then holds per-device chart points, the last value and the anomaly window.

The UI is built with two helpers and a lot of `append`:

```ts
function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function button(label: string, onClick: (event: MouseEvent) => void): HTMLButtonElement {
  const btn = el("button", "es-btn", label);
  btn.type = "button";
  btn.addEventListener("click", onClick);
  return btn;
}
```

`el` is a typed element factory: tag, optional class, optional text content (set with `textContent`, which never parses HTML, so no injection risk). The header gets the title and three chips — the seed chip (hidden in embed mode), the storage chip and the tick counter. The control row gets the pause button (`aria-pressed` is kept in sync as you pause and resume, so screen readers hear the state), the speed select with options 0.5x, 1x, 2x and 4x mapping to 2000, 1000, 500 and 250 real milliseconds, the random-inject button, both export buttons and the reset button.

The four device cards are built from `COLD_CHAIN_DEVICES`. Each card is a focusable `article` (`tabIndex = 0`) whose heading, value row and state line are cached in a small bundle object attached to the element, and whose inject row holds one button per anomaly kind — the button labels come from the keys of `ANOMALY_TICKS`, so the simulator's fault vocabulary is the UI's button row. Selecting a card is possible three ways: click, Enter or Space (the keydown handler calls `preventDefault` and activates), which is keyboard accessibility as design rather than decoration. The chart section carries `role="img"` and a descriptive `aria-label`; the feed section is a `ul` with `aria-live="polite"`, so screen readers announce new alerts without interrupting whatever the user is doing.

The behaviour lives in one `tick()` function on a `setInterval`. Each pass increments the tick counter, calls `simulator.tick()` and `pipeline.ingest(readings)`, appends the new points to every device's series (shifting past the 60-point limit), extends each alerting device's `anomalousUntil` window, updates every card's value and state line — `ANOMALY - temperature` when an alert fired this tick, `injected pattern active` while the simulator still hosts a fault, `healthy` otherwise — persists the batch's last alert and every reading to storage, rebuilds the feed, and redraws the selected device's chart. The feed rebuild is deliberately wholesale:

```ts
function renderFeed(): void {
  feed.replaceChildren();
  const alerts = pipeline.alerts.slice(-8).reverse();
  if (alerts.length === 0) {
    feed.append(el("li", "es-empty", "No anomalies detected yet - inject one from a device card."));
    return;
  }
  for (const alert of alerts) {
    const item = el("li");
    const strong = document.createElement("strong");
    strong.textContent = alert.detector.toUpperCase();
    item.append(strong, document.createTextNode(` ${alert.message}`));
    feed.append(item);
  }
}
```

`replaceChildren()` empties the list, the newest eight alerts are taken, reversed to newest-first, and appended as fresh items with the detector name in bold. For a bounded feed, full replacement is simpler and faster than incremental patching, and it cannot leave a stale node behind. The Reset button, `resetSandbox`, clears storage, builds a fresh pipeline and a fresh simulator from the same seed, empties the series, zeroes the tick chip and repaints — so a reset session replays identically, which is the whole point of the seed.

Export reads from the chart series, and the mechanism deserves a precise description rather than a gloss. `collectReadings()` walks each device's retained points (up to 60) and rebuilds `SensorReading` objects, deriving each timestamp from the tick count — `(tickCount - points.length + i) * 2000` — and each `seq` from the position. It is a reconstruction from what the dashboard shows, not a dump of the storage layer, so an export always matches the visible chart. `exportCsv` hands that to `readingsToCsv` and downloads `edgesense-readings.csv`; `exportJson` builds the manifest — devices, readings, `pipeline.windows`, `pipeline.alerts`, the storage mode and the seed — and downloads `edgesense-manifest.json`.

Run it. `npm run dev` starts Vite and prints its address (verified against this repository: the server announces version 7.3.8, reports ready in a fraction of a second, and serves `Local: http://localhost:5174/`). Open that address in a browser. Expect the dark header with `seed 1337`, `storage: idb` (a normal browser; a hardened or private configuration may legitimately show `storage: memory` — the chip settles after about 50 milliseconds, once the adapter's open attempt resolves), `tick 0` climbing once per second, four cards warming up, the fridge chart tracing its dashed baseline, and an empty feed with the invitation line. Click `spike` on Fridge 01: within a tick or two the card state flips to `ANOMALY - temperature`, a feed entry appears naming the `ENSEMBLE`, and the state line returns to healthy as the two-tick fault clears. Pause, change speed, switch cards, export both files, then press Reset sandbox and watch the same telemetry replay.

## The Verification

```bash
npm run test:run
```

Expected, verified against the repository: five file lines — simulator 8, pipeline 9, detectors 9, storage 7, exporter 3 — and the full-strength summary:

```
 Test Files  5 passed (5)
      Tests  36 passed (36)
```

Then `npm run build` should succeed silently through its progress lines and emit the bundle into `../../website/public/app/` (an `index.html` plus an `assets/` folder with hashed CSS and JavaScript files; the hashes differ per build, the success does not). And `npm run dev` serves the page on `http://localhost:5174/` as described above — the tick chip climbing is the simplest proof the whole data path runs.

> [!CHECKPOINT] Why does the app rebuild the whole alert feed every tick instead of appending just the new entries?
> Because the feed is bounded to the newest eight alerts and rebuilt from a single source of truth, wholesale replacement is simpler, fast at this size, and immune to a whole class of incremental-update bugs: stale nodes left by a patched list, duplicates after a reset, or entries that outlive the alerts they describe. The feed can never disagree with `pipeline.alerts`, because it is re-derived from that array on every pass.

Part 7 audits the whole suite and the quality gates that hold the codebase honest.
