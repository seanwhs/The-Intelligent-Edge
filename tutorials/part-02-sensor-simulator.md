# Part 2 — The Deterministic Sensor Simulator

**Status:** Completed: part-01 · Active: part-02 · Next: part-03

## The Target

This part gives the project its hardware. One new module, `src/core/sensorSimulator.ts`, defines the four Marina College cold-chain devices and the `SensorSimulator` class that emits their telemetry; one new test file, `tests/simulator.test.ts`, pins the simulator's behaviour with eight tests. When the part ends, `npm run test:run` reports one test file and eight passing tests, and the simulator is finished in its final repository form — no later part touches it.

The simulator you can drive from a scratch script or from the tests: call `tick()` to advance every device by one sample, call `inject(deviceId, kind)` to schedule a fault, call `isAnomalous(deviceId)` to ask whether a fault is still active. Verify the part with the suite (eight green tests) plus two behaviours you can see in the test run: identical seeds replay identical telemetry, and every injected fault clears itself after its configured duration.

## The Concept

Ask the four questions about simulating sensors. What is it? A deterministic sensor simulator: a table of device profiles, each describing what healthy looks like, plus a state machine that advances every device one sample per tick and can overlay four fault patterns on top of healthy behaviour. Why does it matter? Edge analytics is a discipline of comparisons — is this value abnormal for this sensor? — and you cannot study abnormality without a trustworthy model of normality. A simulator gives you a ground truth to inject faults against, which real hardware cannot offer safely: nobody wants to spoil a fridge for a lesson. When do you use it? In teaching, in tests, and in pre-production rehearsals of dashboards and alert logic — anywhere you need streams that are realistic enough to exercise detection and reproducible enough to assert against. How does it work? Each tick, every device produces a healthy value from its profile, the simulator overlays any active anomaly, the result is rounded and wrapped in a `SensorReading`, and the anomaly decays.

The healthy signal model is deliberately simple and worth memorising, because every detector later learns its shape:

```
healthy = base + amplitude * sin(seq / 12) + gaussian(rand) * noiseSigma
```

`base` is the healthy mean (4 degrees Celsius for the dairy fridge), `amplitude * sin(seq / 12)` is a smooth daily-style cycle driven by the sequence number — one full cycle every 12 by 2 times pi, roughly 75 samples, standing in for a day of compressor duty — and `gaussian(rand) * noiseSigma` is the bell-shaped measurement noise, drawn from the seeded PRNG. Determinism is the point: `rand` is the mulberry32 closure seeded once in the constructor (1337 by default), so the entire future of every device is fixed from the moment of construction. The four anomaly kinds sit on top: a **spike** adds one large offset for two ticks, a **drift** grows an offset every tick for 24 ticks, **stuck** freezes the reported value for 16 ticks, and **noise** multiplies the healthy noise by six for 10 ticks. Each pattern teaches a different detection lesson, and Part 4 shows why no single detector can catch all four.

## The Implementation

The device table comes first, as the exported constant `COLD_CHAIN_DEVICES` in `src/core/sensorSimulator.ts`. It is an array of four `DeviceProfile` objects; the table below lists every field so you can type the constant and understand it at once.

| deviceId | label | kind | unit | base | amplitude | noiseSigma | min | max |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| fridge-01 | Fridge 01 - Dairy | temperature | °C | 4 | 0.8 | 0.15 | 0 | 8 |
| fridge-02 | Fridge 02 - Produce | temperature | °C | 6 | 1.0 | 0.2 | 1 | 10 |
| store-room | Store Room - Ambient | humidity | %RH | 55 | 5 | 1.2 | 30 | 80 |
| compressor | Compressor - Vibration | vibration | mm/s | 2.4 | 0.4 | 0.12 | 0 | 4.5 |

Read the table as a hardware catalogue. The dairy fridge runs cold and tight: base 4, gentle cycle of amplitude 0.8, noise of only 0.15, legal band from 0 to 8. The produce fridge is warmer and looser, with a legal band from 1 to 10. The store room is a humidity sensor whose healthy range is wide (55 percent relative humidity plus or minus a 5-point cycle and 1.2 points of noise). The compressor measures vibration in millimetres per second, base 2.4, with a hard ceiling at 4.5 — vibration above that suggests bearing wear. Every column of the table is one field of `DeviceProfile`, which Part 1 defined.

Fault durations are a single exported record, one value per anomaly kind:

```ts
/** Default anomaly durations, in ticks. */
export const ANOMALY_TICKS: Record<AnomalyKind, number> = {
  spike: 2,
  drift: 24,
  stuck: 16,
  noise: 10,
};
```

The durations are the drama of each fault: a spike is a two-tick jolt, a drift is a slow 24-tick climb, a stuck sensor freezes for 16 ticks, and a burst of electrical noise lasts 10. The UI (Part 6) imports this record to label its inject buttons, so the constant is shared vocabulary, not a private detail.

The class itself holds the clock, the per-device sequence counters and the active anomalies:

```ts
export class SensorSimulator {
  readonly devices: DeviceProfile[];
  private readonly rand: () => number;
  private readonly tickMs: number;
  private clock: number;
  private readonly seqs = new Map<string, number>();
  private readonly active = new Map<string, InjectedAnomaly>();

  constructor(devices: DeviceProfile[] = COLD_CHAIN_DEVICES, options: SimulatorOptions = {}) {
    this.devices = devices.map((d) => ({ ...d }));
    this.rand = mulberry32(options.seed ?? 1337);
    this.tickMs = options.tickMs ?? 2000;
    this.clock = options.startTs ?? 1_700_000_000_000;
  }
```

The constructor copies each profile (so callers cannot mutate the shared table through the simulator), seeds the PRNG once, and sets the tick interval and the starting timestamp. The defaults matter: `tickMs` of 2000 means each simulated sample is two seconds apart, and the clock starts at 1,700,000,000,000 milliseconds (14 November 2023, Unix time) purely as a believable epoch. An `InjectedAnomaly` — a private interface — records the fault's `kind`, its `remainingTicks`, and a `state` number that each pattern uses in its own way.

The heart of the class is `tick()`, which advances the whole fleet by one sample:

```ts
  /** Advance the simulation by one sample per device. */
  tick(): SensorReading[] {
    this.clock += this.tickMs;
    const readings: SensorReading[] = [];
    for (const device of this.devices) {
      const seq = (this.seqs.get(device.deviceId) ?? 0) + 1;
      this.seqs.set(device.deviceId, seq);
      const healthy =
        device.base +
        device.amplitude * Math.sin(seq / 12) +
        gaussian(this.rand) * device.noiseSigma;
      const value = this.applyAnomaly(device, healthy);
      readings.push({
        deviceId: device.deviceId,
        kind: device.kind,
        value: Number(value.toFixed(3)),
        unit: device.unit,
        ts: this.clock,
        seq,
      });
      this.decayAnomaly(device.deviceId);
    }
    return readings;
  }
```

The semantics repay a close read. One call to `tick()` returns one batch: a `SensorReading` for every device, all sharing the same new timestamp. Each device's `seq` increments monotonically, so a device's readings are always orderable even if batches are processed out of order. The healthy value comes from the model above, the anomaly overlay comes from `applyAnomaly`, and the result is rounded to three decimal places with `toFixed(3)` before being stored as a number — real telemetry is quantised, and the rounding also makes exported CSV tidy. The order of operations inside the loop is subtle and load-bearing: the noise draw happens per device, in device order, so any change to the number or order of devices would change every subsequent noise sample and therefore the whole stream. That is why the device table is a frozen constant.

Injection is a three-rule function:

```ts
  /** Schedule an anomaly on a device; returns false if one is already active. */
  inject(deviceId: string, kind: AnomalyKind, magnitude = 1): boolean {
    if (!this.devices.some((d) => d.deviceId === deviceId)) return false;
    if (this.active.has(deviceId)) return false;
    const device = this.devices.find((d) => d.deviceId === deviceId)!;
    const span = (device.max - device.min) || 1;
    this.active.set(deviceId, {
      kind,
      remainingTicks: ANOMALY_TICKS[kind],
      state: magnitude * span * 0.45,
    });
    return true;
  }
```

Rule one: an unknown device identifier is rejected with `false`, so a mistyped button cannot corrupt state. Rule two: a device already hosting an anomaly refuses a second one — faults do not stack, which keeps every scenario explainable. Rule three: the fault's strength is scaled to the device (`magnitude` times 0.45 of the operating span), so a spike on the compressor is as visible, proportionally, as a spike on the fridge. The `state` field means different things per pattern, which is exactly what `applyAnomaly` shows:

```ts
  private applyAnomaly(device: DeviceProfile, healthy: number): number {
    const a = this.active.get(device.deviceId);
    if (!a) return clamp(healthy, device.min, device.max);
    switch (a.kind) {
      case "spike":
        return clamp(healthy + a.state, device.min, device.max * 1.5);
      case "drift":
        a.state += (device.max - device.min) * 0.012;
        return clamp(healthy + a.state, device.min, device.max * 1.5);
      case "stuck":
        if (a.remainingTicks === ANOMALY_TICKS.stuck) a.state = healthy;
        return a.state;
      case "noise":
        return clamp(
          healthy + gaussian(this.rand) * device.noiseSigma * 6,
          device.min,
          device.max * 1.5,
        );
    }
  }
```

A healthy device is clamped into its legal band. A spike adds the frozen offset `state` — big, but clamped to half as much again as the ceiling (`max * 1.5`), so even a fault stays on the chart. A drift grows its offset by 1.2 percent of the span every tick, which is why it needs 24 ticks to become obvious. A stuck sensor has the cleverest line: on its first tick it captures the current healthy value into `state`, then returns that captured number unchanged — a genuinely frozen sensor, not a low-noise one. The noise pattern adds six times the normal noise sigma, simulating electrical interference. After every applied reading, `decayAnomaly` decrements `remainingTicks` and deletes the entry at zero, so every fault self-clears and the stream returns to healthy on its own. The companion query `isAnomalous(deviceId)` returns whether an entry is still in the map — the UI uses it to show the state line "injected pattern active".

Now pin all of this with tests. Create `tests/simulator.test.ts` with the eight tests the repository ships, inside one `describe("SensorSimulator")` block. The eight test names, in order, are: `replays identical telemetry for identical seeds`, `produces different telemetry for different seeds`, `keeps healthy values inside hard operating limits`, `inject() rejects unknown devices and double injection`, `stuck pattern freezes the reported value`, `drift pattern climbs above the operating maximum`, `anomalies self-clear after their configured duration`, and `advances the sequence number monotonically per device`. Two of them are worth quoting as style guides for the rest of the series. The determinism test builds two simulators with the same seed and compares 25 ticks of output exactly:

```ts
  it("replays identical telemetry for identical seeds", () => {
    const a = new SensorSimulator(COLD_CHAIN_DEVICES, { seed: 42 });
    const b = new SensorSimulator(COLD_CHAIN_DEVICES, { seed: 42 });
    for (let i = 0; i < 25; i++) {
      const ra = a.tick();
      const rb = b.tick();
      expect(ra.map((r) => r.value)).toEqual(rb.map((r) => r.value));
    }
  });
```

And the stuck test asserts the freezing behaviour by collecting one full fault's worth of readings into a set and expecting exactly one distinct value:

```ts
  it("stuck pattern freezes the reported value", () => {
    const sim = new SensorSimulator(COLD_CHAIN_DEVICES, { seed: 7 });
    sim.inject("fridge-01", "stuck");
    const readings = Array.from({ length: ANOMALY_TICKS.stuck }, () =>
      sim.tick().find((r) => r.deviceId === "fridge-01")!.value,
    );
    expect(new Set(readings).size).toBe(1);
  });
```

The remaining six follow the same discipline — fixed seeds, exact assertions: seed 1 versus seed 2 must produce different first-device values; 50 ticks of healthy telemetry must stay inside each profile's limits (at least `min - 0.001` and at most `max * 1.5`, the fault-time ceiling); `inject` must return `false` for an unknown device and for a double injection but `true` for a good one; drift readings must exceed the device maximum somewhere in their 24 ticks; a spike must have fully self-cleared after `ANOMALY_TICKS.spike` ticks; and the second tick must carry sequence number 2 on every device. Write all eight, save, and run the suite.

## The Verification

Run the suite:

```bash
npm run test:run
```

Expected output, verified against the repository: one test file line, `tests/simulator.test.ts (8 tests)`, a few milliseconds of per-test timing that will differ on your machine, and the summary:

```
 Test Files  1 passed (1)
      Tests  8 passed (8)
```

Two spot checks beyond the suite, both covered by the tests you wrote: two simulators constructed with seed 42 produce identical value lists for 25 ticks, and after injecting a spike and ticking twice, `sim.isAnomalous("fridge-01")` returns `false`.

> [!CHECKPOINT] Why does the stuck pattern produce exactly the same value on every tick, while a healthy low-noise sensor would still wobble slightly?
> Because the stuck branch does not recalculate the healthy signal at all: on the first tick of the fault it captures the current healthy value into `state` and then returns that captured number for the remaining ticks, bypassing both the sinusoid and the noise draw. A healthy sensor recomputes base, cycle and Gaussian noise every tick, so it always varies a little; a stuck sensor replays one captured number, so its window standard deviation collapses to zero — which is precisely the signature the stuck guard in Part 4 detects.

Next: Part 3 groups this stream into windows and compresses each window into features.
