# Lab 6 — Extend and Embed EdgeSense Studio

**Objective.** Extend the reference application with a new device profile — a CO2 monitor for the canteen — verify that the inject UI wires itself up automatically, implement the app's postMessage embed contract in a host page of your own, and export a manifest to inspect the schema that moves data out of the app for offline analysis. Together these three moves teach the app's extension points: the device list, the embed API and the export manifest.

**Prerequisites.** Lab 4 complete; the dev server from Lab 0 running; comfort editing TypeScript.

**Estimated time.** 2 hours.

**Materials.** The EdgeSense Studio repository and its running dev server; `app/src/core/sensorSimulator.ts`, `app/src/core/types.ts`, `app/src/core/exporter.ts` and `app/src/main.ts` open for reference; a browser.

## Steps

1. Add the CO2 device profile. The app's `SensorKind` union already includes `co2`, but no device uses it yet — that is your job. A canteen CO2 monitor tracks air quality during the lunch rush, so give it a generous operating band (illustrative values chosen for the pilot): base 650 ppm, daily-style amplitude 150, noise sigma 25, hard limits 400 to 1500 ppm. Match the exact profile shape the other devices use:

```ts
const CO2_MONITOR: DeviceProfile = {
  deviceId: "co2-monitor",
  label: "CO2 Monitor - Canteen",
  kind: "co2",
  unit: "ppm",
  base: 650,
  amplitude: 150,
  noiseSigma: 25,
  min: 400,
  max: 1500,
};
```

2. Register the profile by adding it to `COLD_CHAIN_DEVICES` in `app/src/core/sensorSimulator.ts`, keeping the app's label convention (a plain hyphen, because labels appear in alert messages and card headings). Restart the dev server and look at the device grid.

3. Verify the inject UI wired itself. The app builds one card per profile in `COLD_CHAIN_DEVICES`, each card carrying four inject buttons generated from the anomaly-kind list, so your fifth device needs no UI code at all. Confirm the new card renders, click `spike` on it, and watch the anomaly feed record the excursion. Healthy first readings for your profile (sample data, seed 1337): 679.411, 664.851, 663.313, 672.074 and 684.151 ppm; an injected spike pushes the stream to about 1289.2 ppm before the ensemble and threshold respond.

4. Pin the behaviour with a test before moving on — new devices are the classic place where a typo in `unit` or an out-of-band `min` hides:

```ts
import { expect, it } from "vitest";
import { SensorSimulator } from "../src/core/sensorSimulator.js";

it("emits co2 telemetry within the operating band", () => {
  const sim = new SensorSimulator([CO2_MONITOR], { seed: 1337 });
  for (let i = 0; i < 20; i++) {
    const r = sim.tick()[0];
    expect(r.kind).toBe("co2");
    expect(r.value).toBeGreaterThanOrEqual(400);
    expect(r.value).toBeLessThanOrEqual(1500);
  }
});
```

   Run the full suite (`npm run test:run`) and confirm the shipped 36 tests plus yours all pass (sample count as shipped).

5. Implement the embed contract in a host page. The app exposes a small postMessage API for a portal-style parent: a message of type `edgesense:reset` resets the sandbox, and `edgesense:get-state` earns a reply of type `edgesense:state` whose payload carries tick, running, storageMode, the alert count and the device list. The app runs with `?embed=1` to hide the seed chip and honours `?seed=N` for reproducibility. Write the host in dependency-free TypeScript, the same style as the app, validating the origin on every inbound message:

```ts
const APP_ORIGIN = "http://localhost:5173";
const frame = document.createElement("iframe");
frame.src = `${APP_ORIGIN}/?embed=1&seed=1337`;
frame.width = "960";
frame.height = "720";
frame.title = "EdgeSense Studio sandbox";
document.body.append(frame);

window.addEventListener("message", (event: MessageEvent) => {
  if (event.origin !== APP_ORIGIN) return;
  const data = event.data as { type?: string; payload?: Record<string, unknown> };
  if (data?.type === "edgesense:state") {
    const devices = data.payload?.devices as { deviceId: string }[];
    console.log(`devices: ${devices.map((d) => d.deviceId).join(", ")}`);
  }
});

function pollState(): void {
  frame.contentWindow?.postMessage({ type: "edgesense:get-state" }, APP_ORIGIN);
}
window.setInterval(pollState, 5000);
```

   Add a button that posts `{ type: "edgesense:reset" }` with `APP_ORIGIN` as the target origin, click it, and confirm the app's tick chip returns to zero — your host page is now a working portal shell.

6. Export a manifest and inspect its schema. In the app, inject one spike, let it alert, then click Export JSON: the exporter bundles everything needed to replay and audit the session. Open the downloaded file and record its top-level schema:

| Field | Type | Meaning |
| --- | --- | --- |
| format | string | always edgesense-manifest, a self-identification tag |
| version | number | schema version, currently 1 |
| exportedAt | string | ISO timestamp of the export |
| storageMode | string | idb or memory, so consumers know persistence quality |
| seed | number | simulator seed; the file replays exactly |
| devices | array | device profiles used |
| readings | array | telemetry records in the six-field shape |
| windows | array | closed windows with their features |
| alerts | array | raised alerts with detector, score and baseline |

7. Interrogate the manifest like an auditor: count the readings and confirm the count matches the series length the app retains, find your injected spike's alert and note its fields (id, deviceId, kind, detector, score, value, baseline, ts, message), and confirm that reloading the app with the same seed reproduces the same numbers. The manifest's promise is that an export is evidence, not a screenshot.

## Deliverables

- The registered CO2 profile with its test passing and the full suite green.
- A note from step 3 recording the fifth card, one injected alert from it, and the healthy sample readings you observed.
- Your host page file implementing reset, get-state and origin validation.
- The manifest schema table plus the count of readings and one alert object copied from your export.

## Checkpoint questions

> [!CHECKPOINT] Why does adding a device need no changes to the UI code?
> The device grid, per-device inject buttons and embed state are all generated from the COLD_CHAIN_DEVICES list, so the device list is the single extension point and UI follows data.

> [!CHECKPOINT] Why must your host page validate event.origin on every message, given that the app replies with a wildcard target origin?
> A wildcard reply accepts any listening window, so the host — not the app — must confine trust by checking the sender's origin before acting on state or accepting control messages; skipping the check lets any framing page impersonate the app.

> [!CHECKPOINT] What makes the export manifest self-describing?
> The format tag and version number let a future reader parse it correctly even years later, and the recorded seed makes the contents reproducible rather than merely archived.

> [!PITFALL] The handshake that trusts the whole room
> It is tempting to skip origin checks in demo code because everything is localhost and everything works. Then the host page is reused for a real deployment, the iframe starts pointing at someone else's deployment, or a malicious page embeds your app inside its own chrome — and every message is believed. Post with an explicit target origin, verify event.origin on every inbound message, and treat any message that fails the check as hostile noise to ignore silently. The few lines of validation are the difference between an integration and an open door.
