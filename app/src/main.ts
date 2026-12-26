/**
 * EdgeSense Studio - application bootstrap.
 * Wires the deterministic simulator, pipeline, detectors and storage into a
 * small dependency-free UI, and exposes a postMessage control API so the
 * learning portal can embed this app in a sandboxed iframe and drive
 * Reset / Sandbox State from outside.
 * License: MIT (see repository LICENSE).
 */
import { drawChart, type ChartPoint } from "./ui/chart.js";
import { buildManifest, downloadFile, readingsToCsv } from "./core/exporter.js";
import { Pipeline } from "./core/pipeline.js";
import { createStorage, MemoryStorage } from "./core/storage.js";
import {
  ANOMALY_TICKS,
  COLD_CHAIN_DEVICES,
  SensorSimulator,
} from "./core/sensorSimulator.js";
import type { AnomalyKind, DeviceProfile, SensorReading } from "./core/types.js";

const SERIES_LIMIT = 60;
const TICK_MS = 1000;

const app = document.getElementById("app");
if (!app) throw new Error("EdgeSense Studio: missing #app mount element");

const params = new URLSearchParams(window.location.search);
const seed = Number.parseInt(params.get("seed") ?? "1337", 10);
const embedMode = params.get("embed") === "1";

interface DeviceSeries {
  profile: DeviceProfile;
  points: ChartPoint[];
  lastValue: number;
  anomalousUntil: number;
}

let simulator = new SensorSimulator(COLD_CHAIN_DEVICES, { seed });
let pipeline = new Pipeline(COLD_CHAIN_DEVICES);
let storage: import("./core/storage.js").StorageAdapter = createStorage();
let running = true;
let tickCount = 0;
let selectedDevice = COLD_CHAIN_DEVICES[0].deviceId;

const series = new Map<string, DeviceSeries>(
  COLD_CHAIN_DEVICES.map((profile) => [
    profile.deviceId,
    { profile, points: [], lastValue: profile.base, anomalousUntil: 0 },
  ]),
);

/* ------------------------------------------------------------------ */
/* Minimal DOM helpers                                                 */
/* ------------------------------------------------------------------ */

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

/* ------------------------------------------------------------------ */
/* Static chrome: header, controls, device grid, chart, feed           */
/* ------------------------------------------------------------------ */

const header = el("header", "es-header");
const title = el("h1", undefined, "EdgeSense Studio");
const chipSeed = el("span", "es-chip", `seed ${seed}`);
const chipStorage = el("span", "es-chip es-chip--ok", `storage: ${storage.mode}`);
const chipTick = el("span", "es-chip", "tick 0");
header.append(title);
if (!embedMode) header.append(chipSeed);
header.append(chipStorage, chipTick);

const controls = el("div", "es-controls");
const playBtn = button("Pause", () => setRunning(!running));
playBtn.setAttribute("aria-pressed", "true");
const speedSel = document.createElement("select");
speedSel.className = "es-btn";
speedSel.setAttribute("aria-label", "Simulation speed");
for (const [label, ms] of [
  ["0.5x", 2000],
  ["1x", 1000],
  ["2x", 500],
  ["4x", 250],
] as const) {
  const opt = document.createElement("option");
  opt.value = String(ms);
  opt.textContent = label;
  speedSel.append(opt);
}
controls.append(
  playBtn,
  speedSel,
  button("Inject anomaly: random", injectRandom),
  button("Export CSV", exportCsv),
  button("Export JSON", exportJson),
  button("Reset sandbox", resetSandbox),
);

const grid = el("div", "es-grid", undefined);
const deviceCards = new Map<string, HTMLElement>();
for (const profile of COLD_CHAIN_DEVICES) {
  const card = el("article", "es-card");
  card.tabIndex = 0;
  const heading = el("h2", undefined, profile.label);
  const valueRow = el("div", "es-value");
  const valueSpan = el("span", undefined, "-");
  const unitSpan = el("span", "es-unit", profile.unit);
  valueRow.append(valueSpan, unitSpan);
  const state = el("div", "es-state", "healthy");
  const injectRow = el("div", "es-inject");
  const cardBundle = { valueSpan, state };
  deviceCards.set(profile.deviceId, card);
  (card as unknown as { bundle?: typeof cardBundle }).bundle = cardBundle;
  for (const kind of Object.keys(ANOMALY_TICKS) as AnomalyKind[]) {
    injectRow.append(button(kind, () => {
      simulator.inject(profile.deviceId, kind);
      selectDevice(profile.deviceId);
    }));
  }
  card.append(heading, valueRow, state, injectRow);
  const activate = (): void => selectDevice(profile.deviceId);
  card.addEventListener("click", activate);
  card.addEventListener("keydown", (e: KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      activate();
    }
  });
  grid.append(card);
}

const chartBlock = el("section", "es-panel-block");
const chartHeading = el("h2", undefined, "Live stream - click a device card to switch");
const chart = document.createElement("canvas");
chart.className = "es-chart";
chart.setAttribute("role", "img");
chart.setAttribute("aria-label", "Live sensor stream with baseline and anomaly markers");
chartBlock.append(chartHeading, chart);

const feedBlock = el("section", "es-panel-block");
const feedHeading = el("h2", undefined, "Anomaly feed");
const feed = el("ul", "es-feed");
feed.setAttribute("aria-live", "polite");
feedBlock.append(feedHeading, feed);

const footer = el("footer", "es-footer");
footer.textContent =
  "EdgeSense Studio reference app - deterministic sample data for training. " +
  `Seed ${seed}; the same seed always replays the same telemetry.`;

app.append(header, controls, grid, chartBlock, feedBlock, footer);

/* ------------------------------------------------------------------ */
/* Behaviour                                                           */
/* ------------------------------------------------------------------ */

function selectDevice(deviceId: string): void {
  selectedDevice = deviceId;
  chartHeading.textContent = `Live stream - ${series.get(deviceId)?.profile.label ?? deviceId}`;
}

function setRunning(next: boolean): void {
  running = next;
  playBtn.textContent = running ? "Pause" : "Resume";
  playBtn.setAttribute("aria-pressed", String(running));
}

function injectRandom(): void {
  const device = COLD_CHAIN_DEVICES[Math.floor(Math.random() * COLD_CHAIN_DEVICES.length)];
  const kinds = Object.keys(ANOMALY_TICKS) as AnomalyKind[];
  const kind = kinds[Math.floor(Math.random() * kinds.length)];
  simulator.inject(device.deviceId, kind);
  selectDevice(device.deviceId);
}

function resetSandbox(): void {
  void (async () => {
    await storage.clearAll();
    pipeline = new Pipeline(COLD_CHAIN_DEVICES);
    simulator = new SensorSimulator(COLD_CHAIN_DEVICES, { seed });
    for (const s of series.values()) {
      s.points = [];
      s.anomalousUntil = 0;
      s.lastValue = s.profile.base;
    }
    tickCount = 0;
    chipTick.textContent = "tick 0";
    renderFeed();
    drawSelected();
  })();
}

function collectReadings(): SensorReading[] {
  const all: SensorReading[] = [];
  for (const s of series.values()) {
    s.points.forEach((p, i) => {
      all.push({
        deviceId: s.profile.deviceId,
        kind: s.profile.kind,
        value: p.value,
        unit: s.profile.unit,
        ts: (tickCount - s.points.length + i) * 2000,
        seq: i + 1,
      });
    });
  }
  return all;
}

function exportCsv(): void {
  downloadFile("edgesense-readings.csv", readingsToCsv(collectReadings()), "text/csv");
}

function exportJson(): void {
  const manifest = buildManifest({
    devices: COLD_CHAIN_DEVICES,
    readings: collectReadings(),
    windows: pipeline.windows,
    alerts: pipeline.alerts,
    storageMode: storage.mode,
    seed,
  });
  downloadFile(
    "edgesense-manifest.json",
    JSON.stringify(manifest, null, 2),
    "application/json",
  );
}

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

function drawSelected(): void {
  const s = series.get(selectedDevice);
  if (!s) return;
  drawChart(chart, s.points, {
    label: s.profile.label,
    unit: s.profile.unit,
    min: s.profile.min,
    max: s.profile.max,
  });
}

function tick(): void {
  if (!running) return;
  tickCount += 1;
  chipTick.textContent = `tick ${tickCount}`;
  const readings = simulator.tick();
  const report = pipeline.ingest(readings);

  for (const reading of readings) {
    const s = series.get(reading.deviceId);
    if (!s) continue;
    s.lastValue = reading.value;
    s.points.push({ value: reading.value, baseline: s.profile.base });
    if (s.points.length > SERIES_LIMIT) s.points.shift();
  }
  for (const alert of report.alerts) {
    const s = series.get(alert.deviceId);
    if (s) s.anomalousUntil = alert.ts + ANOMALY_TICKS.spike * 2000;
  }
  for (const reading of readings) {
    const s = series.get(reading.deviceId);
    if (!s) continue;
    const bundle = (deviceCards.get(reading.deviceId) as unknown as {
      bundle?: { valueSpan: HTMLElement; state: HTMLElement };
    })?.bundle;
    if (!bundle) continue;
    bundle.valueSpan.textContent = reading.value.toFixed(2);
    const isAnomalous = report.alerts.some((a) => a.deviceId === reading.deviceId);
    bundle.state.textContent = isAnomalous
      ? `ANOMALY - ${reading.kind}`
      : simulator.isAnomalous(reading.deviceId)
        ? "injected pattern active"
        : "healthy";
    bundle.state.className = `es-state${isAnomalous ? " es-state--anomaly" : ""}`;
  }
  if (report.alerts.length > 0) {
    void storage.appendAlert(report.alerts[report.alerts.length - 1]);
  }
  for (const reading of readings) void storage.appendReading(reading);
  renderFeed();
  drawSelected();
}

let timerId = window.setInterval(tick, TICK_MS);
speedSel.addEventListener("change", () => {
  window.clearInterval(timerId);
  timerId = window.setInterval(tick, Number(speedSel.value));
});

/* ------------------------------------------------------------------ */
/* Portal embed API (postMessage)                                      */
/* ------------------------------------------------------------------ */

window.addEventListener("message", (event: MessageEvent) => {
  const data = event.data as { type?: string } | null;
  if (!data || typeof data.type !== "string") return;
  switch (data.type) {
    case "edgesense:reset":
      resetSandbox();
      break;
    case "edgesense:get-state":
      event.source?.postMessage(
        {
          type: "edgesense:state",
          payload: {
            tick: tickCount,
            running,
            storageMode: storage instanceof MemoryStorage ? "memory" : storage.mode,
            alerts: pipeline.alerts.length,
            devices: COLD_CHAIN_DEVICES.map((d) => ({
              deviceId: d.deviceId,
              label: d.label,
              kind: d.kind,
            })),
          },
        },
        { targetOrigin: "*" },
      );
      break;
    default:
      break;
  }
});

/* Initial paint */
renderFeed();
drawSelected();
void (async () => {
  // Surface the effective storage mode (IndexedDB may degrade to memory).
  await new Promise((r) => setTimeout(r, 50));
  chipStorage.textContent = `storage: ${storage.mode}`;
  chipStorage.className = `es-chip ${storage.mode === "idb" ? "es-chip--ok" : "es-chip--warn"}`;
})();
