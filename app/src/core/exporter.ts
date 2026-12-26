/**
 * Export helpers: CSV serialisation of readings and a JSON manifest that
 * bundles device metadata, window features and alerts for offline analysis.
 * License: MIT (see repository LICENSE).
 */
import type { AnomalyAlert, DeviceProfile, SensorReading, StorageMode, WindowFrame } from "./types.js";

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

/** Build a complete, self-describing export manifest. */
export function buildManifest(input: {
  devices: DeviceProfile[];
  readings: SensorReading[];
  windows: WindowFrame[];
  alerts: AnomalyAlert[];
  storageMode: StorageMode;
  seed: number;
}): ExportManifest {
  return {
    format: "edgesense-manifest",
    version: 1,
    exportedAt: new Date().toISOString(),
    storageMode: input.storageMode,
    seed: input.seed,
    devices: input.devices,
    readings: input.readings,
    windows: input.windows,
    alerts: input.alerts,
  };
}

/** Trigger a client-side file download (browser only). */
export function downloadFile(filename: string, content: string, mime: string): void {
  if (typeof document === "undefined") return;
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}
