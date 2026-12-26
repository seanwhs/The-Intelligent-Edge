# Lab 1 — First Signals: Sense and Sample

**Objective.** Plan and run a sensing session for one fridge in the Marina College cold-chain pilot: choose a sampling rate, produce telemetry records in the same six-field shape the EdgeSense Studio simulator uses, and calibrate a temperature sensor with a two-point method. You can follow the hardware path on a Raspberry Pi or the software-only path through the reference app's simulator; both paths produce the same deliverables.

**Prerequisites.** Lab 0 complete (toolchain green, dev server familiar). For the hardware path only: a Raspberry Pi with Python 3, a DS18B20 1-wire temperature probe, and a push button wired to a GPIO pin as a fridge-door contact.

**Estimated time.** 90 minutes.

**Materials.** The EdgeSense Studio repository from Lab 0; for the hardware path, the Pi kit above; a second thermometer of known accuracy to act as the calibration reference; a notebook or spreadsheet for the tables you will produce.

## Steps

1. Choose your path and record it. The hardware path uses real GPIO reads; the software-only path produces identical record shapes from the deterministic simulator. Everything downstream in the workbook accepts either.

2. Plan the sampling rate before wiring anything. A fridge's core temperature changes on the scale of minutes, so a reading every 10 seconds captures every event that matters — a door left ajar, a delivery rush — while staying cheap to store and transmit. The pilot's rates (illustrative, chosen to match the main text) are:

| Asset | Channel | Rate | Rationale |
| --- | --- | --- | --- |
| fridge-01 | temperature | every 10 s | door events last tens of seconds; 10 s sees them all |
| fridge-01 | door contact (event) | on change | interrupts beat polling; each edge is one record |
| store-room | temperature, humidity | every 60 s | ambient changes slowly; context, not alarms |

3. Hardware path: wire the DS18B20 probe to the 1-wire bus and enable it in `raspi-config`; wire the door button to GPIO 4 with the internal pull-up enabled. The script below polls temperature every 10 seconds, prints one JSON record per reading, and mirrors the six fields of the app's `SensorReading` type (deviceId, kind, value, unit, ts, seq):

```python
import json, time, glob
from gpiozero import Button

door = Button(4, pull_up=True, bounce_time=0.05)
W1_FILE = glob.glob("/sys/bus/w1/devices/28-*/temperature")[0]
seq = 0

def read_temperature():
    with open(W1_FILE) as f:
        return int(f.read().strip()) / 1000

while True:
    seq += 1
    record = {
        "deviceId": "fridge-01",
        "kind": "temperature",
        "value": round(read_temperature(), 3),
        "unit": "°C",
        "ts": int(time.time() * 1000),
        "seq": seq,
    }
    print(json.dumps(record))
    time.sleep(10)
```

   Run it for a few minutes with the fridge door opened deliberately once, and confirm the printed values react.

4. Software-only path: save the following as `app/tests/lab01-session.test.ts` and run `npm run test:run -- lab01`. It records 90 simulated readings — fifteen minutes at a 10-second tick (illustrative) — to a file, using the same seed discipline as the app:

```ts
import { expect, it } from "vitest";
import { writeFileSync } from "node:fs";
import { COLD_CHAIN_DEVICES, SensorSimulator } from "../src/core/sensorSimulator.js";

const fridge = COLD_CHAIN_DEVICES[0];

it("records a sensing session", () => {
  const sim = new SensorSimulator([fridge], { seed: 1337, tickMs: 10000 });
  const lines: string[] = [];
  for (let i = 0; i < 90; i++) {
    lines.push(JSON.stringify(sim.tick()[0]));
  }
  writeFileSync("fridge-01-session.jsonl", lines.join("\n"));
  expect(lines.length).toBe(90);
});
```

   The first record should match the app's first fridge-01 reading: value `4.168`, unit `°C`, ts `1700000010000`, seq `1` (sample data, seed 1337). Delete the scratch test after exporting the file, or move it into your own notes folder.

5. Calibrate the sensor with the two-point method. Give the probe two known conditions, record the raw output at each, and fit the straight line between them. For this exercise use the reference measurements below (sample data for a raw-count sensor): raw count 120 in an ice bath, which reads 0.0 °C by definition, and raw count 455 against a reference thermometer reading 25.0 °C. Compute the slope in degrees per count and the corrected value for every raw count, then check one middle point — a raw count of 300 — against the reference thermometer to test the linearity assumption.

6. Record a full session: 15 minutes of readings (90 records at the 10-second rate) from either path, saved as one JSON record per line. Note the session size: 90 records of roughly 120 bytes each is about 10.8 KB (sample data) — small enough to email, which is the point; good sampling plans stay cheap.

7. Annotate the session by hand. Mark the timestamps of every deliberate event (door opened, probe moved, delivery arrived). For the simulated path, mark the tick numbers where the sinusoid peaks. The annotations become your ground truth when you tune detectors in Lab 4: an alert is only correct if it lands on an event you caused or can explain.

## Deliverables

- A completed sampling-plan table for at least two assets, with a one-line rationale per rate.
- The two-point calibration result: slope in degrees per count, and a corrected-value table for at least four raw counts including the two anchor points and the middle check.
- A session file of 90 telemetry records in the six-field shape, from either path.
- An annotated event log linking each deliberate event to its timestamp or tick number.

## Checkpoint questions

> [!CHECKPOINT] Why sample fridge temperature every 10 seconds when its thermal time constant is measured in minutes?
> The events worth catching — door openings, delivery rushes — unfold over tens of seconds, so 10 s sees them without waiting; slower rates would smooth those events away, while faster rates add bytes and battery drain for no new information.

> [!CHECKPOINT] What breaks if a device reboots and its seq counter restarts at 1?
> Sequence numbers stop being unique per device, so any consumer that deduplicates or resumes by seq will collide old records with new ones; the counter must persist across reboots or be anchored to something that does, such as the timestamp.

> [!CHECKPOINT] Two-point calibration assumes the sensor is linear. What observation would falsify that assumption?
> A middle check point whose reference reading differs from the line's prediction by more than the sensor's noise; a curved response means you need more calibration points or a different sensor.

> [!PITFALL] The input that reads ghosts
> A GPIO input wired to nothing in particular is floating: with no pull-up or pull-down holding it at a defined level, it drifts with ambient electrical noise and reads high, low or randomly, so your door contact fires phantom events that poison the session log. The symptom is events with no physical cause, often worse in humid weather or with long unshielded wires. Always tie inputs to a defined level — `pull_up=True` on gpiozero devices for simple switches, an external resistor for noisy environments — and when you see unexplained readings, audit the wiring before blaming the code.
