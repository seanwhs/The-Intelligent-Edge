# Part 8 — Embedding, Build and Deployment

**Status:** Completed: part-07 · Active: part-08 · Next: none — series complete.

## The Target

The series closes the loop. In this part you learn the embed contract that lets the learning portal drive the app from outside, run the production build and watch it land in the portal's public folder, trace the CI pipeline that turns every push into a deployed ecosystem, and read the capstone directions that extend this codebase into Chapter 10's territory. Nothing new is written: `main.ts` already contains the message listener, `vite.config.ts` already aims the build at `../../website/public/app`, and the repository's `.github/workflows/deploy-pages.yml` already automates the whole path. What changes is that you can now explain every stage from a browser tab to a published site.

Verify the part with two builds and one reading. `npm run build` emits the bundle to `../../website/public/app/` with relative asset paths. The workflow file, read top to bottom, shows the order this series has prepared you for: audit, app tests plus build, portal tests, portal build, Playwright smoke tests, deploy. And the message listener in `main.ts` matches the contract table below, line for line.

## The Concept

Ask the four questions about embedding an application in a parent page. What is it? A versioned message contract: three message types exchanged over `postMessage`, the browser API that lets two separately-sandboxed browsing contexts talk without sharing any variables. Why does it matter? The portal does not link to EdgeSense Studio; it embeds it inside a sandboxed iframe — a browsing context isolated from the parent's cookies, storage and privileges, isolated in both directions so a training sandbox cannot touch the portal and the portal cannot be compromised through the app. Embedding buys isolation at the price of communication, and a small, explicit contract is how you pay it. When do you design a message contract like this? Whenever an untrusted or semi-trusted inner page must be remote-controlled: sandboxes, widgets, editors, dashboards. How does it work? The parent sends typed messages; the app validates the shape of every incoming message, acts only on types it recognises, and answers state queries with a single reply format.

The contract has three types. `edgesense:reset`, parent to app, resets the sandbox — exactly the same code path as the Reset button: clear storage, rebuild the simulator and pipeline from the same seed. `edgesense:get-state`, parent to app, asks what the sandbox is doing. `edgesense:state`, app to parent, is the reply, carrying a payload of five fields: `tick` (the tick counter), `running` (the pause flag), `storageMode` (the effective adapter mode), `alerts` (the number of alerts in the feed) and `devices` (the four device summaries, each with `deviceId`, `label` and `kind`). Because the contract is typed and shape-checked, the portal never reaches into the app's internals, and the app can evolve freely behind a stable interface — the same lesson as the `StorageAdapter` interface in Part 5, applied to processes instead of modules.

## The Implementation

The app side of the contract is one listener at the bottom of `main.ts`:

```ts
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
```

Two defensive details and one deliberate simplification. The guard line converts the incoming data to a narrow shape and ignores anything without a string `type`, so stray messages — from browser extensions, from other embedded frames — fall into the `default` branch harmlessly. The state reply reports `storageMode` through an instanceof check on `MemoryStorage`, so the portal sees the adapter that is genuinely serving reads even while the IndexedDB adapter is live but degraded. The simplification is `targetOrigin: "*"`, which replies to any origin; a production deployment should reply only to the portal's own origin, and Chapter 9 returns to that principle under least privilege — it is the first capstone refinement below.

The other half of the embed story was laid in Part 1. `base: "./"` makes the built bundle reference its assets relatively, so the same files work from any base URL — the portal serves the bundle from its own static assets directory, whatever path that is on. `?embed=1` trims standalone chrome: the seed chip is appended only when `embedMode` is false, because the portal presents its own context. One build, two audiences.

Build the production bundle:

```bash
npm run build
```

Verified against this repository, the reference run announces the vite version, reports that eleven modules were transformed and the chunks rendered, then lists the emitted files with their paths relative to `app/` and their raw and gzip sizes:

```
../../website/public/app/index.html                  0.42 kB │ gzip: 0.28 kB
../../website/public/app/assets/index-8cR70qNk.css   2.84 kB │ gzip: 1.03 kB
../../website/public/app/assets/index-BlkRWwFq.js   18.46 kB │ gzip: 7.16 kB
```

Each listed line is prefixed with a green check mark, and the run finishes with a "built in" line whose duration varies (166 milliseconds on the reference machine). The content hashes in the asset filenames differ on every build — that is the cache-busting mechanism — and your byte sizes will differ slightly, but the shape is stable: one HTML entry plus one CSS and one JavaScript file under `assets/`, emitted into `../../website/public/app/` because of the `outDir` you set in Part 1, with `emptyOutDir` cleaning the previous build first. The gzip figures are the number to remember: the whole application ships in about 7 kilobytes compressed, which is what zero runtime dependencies buys.

The portal side is documented in the repository README and is worth reading as the consumer's view of your work. The Live Demo page embeds the built bundle in a sandboxed frame and surfaces four controls, each mapped to something you built: a Reset button and a Sandbox State query, which send `edgesense:reset` and `edgesense:get-state` and read the `edgesense:state` reply; view-source links that open the matching tutorial step, so the running app and the series cross-reference each other; a full-screen toggle for classrooms; and a banner reading "Running in client-side sandbox mode" that tells the learner exactly what isolation they are in. Because the app is driven entirely through the message contract, the portal needs none of its internals.

Deployment is automated end to end in `.github/workflows/deploy-pages.yml`, and the stage order is the quality-gate ladder of Part 7 extended to the whole ecosystem:

1. Audit the repository — the scripts under `scripts/audit/` check hygiene, licences, schemas and content depth.
2. Build and test the reference app — `cd app && npm ci && npm run test:run && npm run build`, the exact gates you have run in every part since Part 1; the app build also refreshes `website/public/app/`.
3. Test the portal — `cd website && npm ci && npm run test:run`, the unit and component suite for the React portal.
4. Build the portal with the GitHub Pages base — with the environment variable `VITE_BASE: /intelligent-edge/` (the workflow derives it from the repository name), so every asset path in the portal's own bundle is prefixed with the repository name; the step then checks that `dist/404.html` exists, the SPA fallback that lets deep links survive a static host, which the README documents as a copy of `index.html`.
5. Run the Playwright smoke tests — a real Chromium drives the built portal, with `VITE_BASE=/intelligent-edge/` set for the test environment.
6. Deploy — the workflow uploads `website/dist` as a Pages artifact and publishes it with `actions/deploy-pages`.

The two bases coexist by design. The app bundle uses relative `./` paths and therefore needs no base variable at all; the portal is a multi-page React application whose router needs absolute paths, so it receives `VITE_BASE=/intelligent-edge/` at build time. When the pipeline finishes, the published site serves the books, the tutorials you have just written through, the training materials, and the live embedded EdgeSense Studio that this series built from an empty folder.

The capstone directions follow from code you now know line by line, and each is a genuine extension rather than a rewrite. Add a CO2 device: the `SensorKind` union already admits `"co2"`, so a fifth entry in `COLD_CHAIN_DEVICES` flows through the simulator, pipeline, storage and UI with no changes to any module. Light up the chart's anomaly markers: `ChartPoint.anomalous` is drawn as a red dot by the renderer, and `main.ts` already tracks `anomalousUntil` per device, so flagging points inside that window is a small, satisfying change. Harden the embed contract by checking `event.origin` against the portal's origin before acting, the Chapter 9 refinement. Grow the ensemble with a fourth member and study how the two-of-three bar should change — or leave the bar and reason about why. And introduce a manifest version 2 with an explicit migration story, since `buildManifest` currently stamps version 1 with fixed literal types that the compiler will help you evolve. Chapter 10 of the book is the companion text for all of these.

## The Verification

```bash
npm run build
```

Expect the shape quoted in The Implementation: eleven modules transformed, one HTML entry and hashed assets emitted under `../../website/public/app/`, a successful finish line — with hashes and timings that differ per build. Confirm the emission by listing that folder: `index.html` plus an `assets/` directory. Then re-read `.github/workflows/deploy-pages.yml` and check the six stage names appear in the order listed above; the pipeline is the series' own ladder, automated.

> [!CHECKPOINT] Why does the built app need relative asset paths (base "./") while the portal needs the absolute base /intelligent-edge/?
> Because of where each is served from. The app bundle is copied into the portal's static assets directory and embedded from there, so its HTML must reference its own CSS and JavaScript relative to wherever it lands — any base URL, any deployment. The portal is the top-level React application on GitHub Pages, served from /intelligent-edge/, so its router and asset links must carry that absolute prefix or deep links would 404. Relative paths make the app portable; the absolute base makes the portal addressable; one build variable separates the two concerns.

The series is complete: nine parts, seven core modules, 36 tests, one deployed ecosystem. Reset the sandbox one more time and watch the same telemetry replay — that determinism, and the explainable alerts built on top of it, are the two habits that carry from this codebase to every edge system you build next.
