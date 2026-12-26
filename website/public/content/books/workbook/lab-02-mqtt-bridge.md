# Lab 2 — Publish, Subscribe, Persist

**Objective.** Design the messaging layer for the Marina College pilot: a hierarchical topic scheme, a quality-of-service policy per message class, a fixed payload schema shared with the reference app, and a worked arithmetic case for offline buffering. You will verify the design by publishing real messages through a broker and prove the persistence rule — deduplication by device and sequence — by deliberately delivering a duplicate.

**Prerequisites.** Lab 1 complete; you know the six-field telemetry record shape. Reading the main text's messaging chapter first is helpful but not required; this lab defines every term it uses.

**Estimated time.** 90 minutes.

**Materials.** An MQTT broker you are allowed to use: Mosquitto installed locally, or a sandbox broker provided by your course. The Mosquitto client tools `mosquitto_pub` and `mosquitto_sub`. Your Lab 1 session file for realistic payloads.

## Steps

1. Sketch the topic tree before touching the broker. A topic is a hierarchical address a message is published under, such as `campus/marina-college/fridge-01/telemetry`. Three rules keep a scheme healthy: keep it stable, because renaming a topic breaks every subscription pointed at it; keep data out of it, because a timestamp or value inside a topic defeats wildcard subscriptions and retention; keep it verb-free, because the topic says where a message lives and the payload says what happened. Fill in the pilot's scheme:

| Topic | Direction | Purpose |
| --- | --- | --- |
| campus/marina-college/fridge-01/telemetry | device to broker | readings from fridge-01 |
| campus/marina-college/fridge-01/status | device to broker | online-offline state, retained |
| campus/marina-college/fridge-01/cmd | broker to device | commands, for example force a reading |
| campus/marina-college/summary | gateway to broker | one-minute site aggregates |

   Repeat the telemetry and status topics for fridge-02, store-room and compressor. Note the wildcards: `campus/marina-college/+/telemetry` matches every device's telemetry (the single-level plus sign matches exactly one level), and `campus/marina-college/#` matches everything under the site (the multi-level hash).

2. Choose a QoS per message class and write the policy down. QoS (quality-of-service) is the delivery guarantee attached to each message: level 0 sends once and forgets, level 1 retries until acknowledged, so duplicates are possible, and level 2 adds a two-phase handshake so each message arrives exactly once at the cost of extra round trips. The pilot's policy (illustrative, and defensible — argue with it in the checkpoint):

| Message class | QoS | Retain | Rationale |
| --- | --- | --- | --- |
| telemetry readings | 1 | no | small loss risk worth the cost; consumers dedup by seq |
| device status | 1 | yes | a new subscriber must learn state instantly; last will publishes offline state |
| commands | 2 | no | duplicate actuation is harmful; the tiny command stream can afford level 2 |

3. Verify publish and subscribe. Start a wildcard subscriber in one terminal, publish your Lab 1 first record in another, and confirm the subscriber sees it with its topic:

```bash
mosquitto_sub -h localhost -t "campus/marina-college/+/telemetry" -v
mosquitto_pub -h localhost -q 1 \
  -t "campus/marina-college/fridge-01/telemetry" \
  -m '{"deviceId":"fridge-01","kind":"temperature","value":4.168,"unit":"°C","ts":1700000010000,"seq":1}'
```

4. Write the payload schema as a table next to the example message. The pilot reuses the reference app's `SensorReading` shape exactly, so records cross the boundary unchanged:

| Field | Type | Meaning |
| --- | --- | --- |
| deviceId | string | stable device identity, also the topic's device level |
| kind | string | physical quantity: temperature, humidity, vibration or co2 |
| value | number | the measurement, rounded to three decimal places |
| unit | string | unit of the value, for example °C, %RH, mm/s or ppm |
| ts | number | acquisition time in epoch milliseconds |
| seq | number | monotonic per-device sequence number for ordering and dedup |

5. Run the offline-buffer thought experiment with real numbers. Suppose the campus internet link fails for two hours while fridge-01 keeps sampling every 10 seconds and each message is about 120 bytes (illustrative figures, matching the main text). The device must queue 2 × 60 × 60 ÷ 10 = 720 messages, about 86,400 bytes or 84 KB — trivially small for an SD card. Recompute the same outage at one reading per second: 7,200 messages and roughly 844 KB. Then compute the steady state: at 10-second sampling, one fridge produces about 259,200 messages per month, roughly 31 MB of raw telemetry. The structure of the result matters more than the exact figures: sampling rate, not outage length, dominates storage, which is why the pilot rejects faster "just in case" rates.

6. Decide who buffers, and where the sequence counter lives. The broker queues messages for subscribers with persistent sessions, but it cannot queue a publisher's future messages — an offline device must buffer its own readings locally and replay them on reconnect at QoS 1. Replays create duplicates, so the sequence number must not wrap: a 16-bit counter at one sample per 10 seconds wraps in about 7.6 days (illustrative), so the pilot uses a 32-bit counter.

7. Prove the persistence rule: ingestion is idempotent on (deviceId, seq). Publish the same message from step 3 twice at QoS 1 and observe two deliveries at the subscriber. Then state the rule your storage layer must follow: when a record with the same deviceId and seq arrives again, overwrite rather than append. The reference app does exactly this — its IndexedDB adapter stores each reading under the key `deviceId:seq`, so a replayed message updates one record instead of doubling the history.

## Deliverables

- The completed topic scheme table for all four devices, with the two wildcard subscriptions written out.
- The QoS policy table with a one-sentence defence of each row in your own words.
- The payload schema table and one example message captured from your broker.
- A buffer-arithmetic page showing the 720-message outage calculation and the monthly steady state, with the figures labelled illustrative.
- A transcript showing the duplicate delivery, plus the one-sentence dedup rule your ingest will implement.

## Checkpoint questions

> [!CHECKPOINT] Why must timestamps and values stay out of topic names?
> A topic is an address, not a record; embedding data in it defeats wildcard subscriptions such as campus/marina-college/+/telemetry and defeats retention, because each reading would occupy its own address.

> [!CHECKPOINT] Why does the pilot prefer QoS 1 plus deduplication over QoS 2 for telemetry?
> Level 1's retry-then-duplicate behaviour is cheap per message, and deduplication by deviceId and seq makes duplicates harmless; level 2's two-phase handshake would add broker round trips to the highest-volume stream for a guarantee the storage layer already provides.

> [!CHECKPOINT] With a persistent session at the broker, why does the device still need its own offline buffer?
> The broker's queue protects subscribers that are offline, not publishers; a device that disconnects cannot hand the broker messages it has not produced yet, so the device keeps and replays its own readings.

> [!PITFALL] The topic that forgot it is an address
> The first scheme new teams propose usually embeds the reading: campus/marina-college/fridge-01/telemetry/2026-03-14T07:42. It feels tidy and it quietly breaks everything downstream — wildcard subscriptions cannot match an address that changes per message, retention policies cannot group a device's history, and every subscriber now parses topics to find data that belongs in the payload. If you find yourself wanting data in a topic, that is the signal the payload schema is missing a field. Audit your scheme before adding devices, because renaming topics after launch breaks every subscription pointed at them.
