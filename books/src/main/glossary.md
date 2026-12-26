# Glossary

Definitions below follow the usage in this book. Terms are ordered alphabetically.

### Actuator

A device that converts an electrical command into a physical action, such as opening a valve or switching on a compressor.

### Alert fatigue

The numbing that sets in when people receive too many low-value alerts and begin ignoring all of them. It is the operational cost of false positives.

### Anomaly

A measurement that deviates significantly from the expected baseline for that sensor and context; anomaly detection is the task of finding such deviations automatically.

### Baseline

The level a signal is expected to take under healthy conditions, fixed or learned; detectors score new samples against it.

### Broker

The central server in a publish-subscribe messaging system: it receives published messages and forwards them to every subscriber of the matching topic, as in MQTT.

### Canary rollout

A release strategy that ships an update to a small, representative batch of devices first and watches defined metrics before advancing to the fleet. Rollback triggers turn canary regression into a bounded event.

### Cold start

The period before a system has enough data to work well, such as a detector with no baseline yet; warm-up windows and conservative defaults are the usual remedies.

### Drift

A gradual change in a signal's statistics, or in a model's match with the world it was trained on. Slow drift is easy to miss because the baseline follows the fault.

### Edge device

A computer placed close to the physical world it senses or controls, processing locally rather than relying entirely on remote servers.

### Ensemble detector

A detector that combines several simpler ones and raises an alert only when enough agree, such as a 2-of-3 vote. It trades a little sensitivity for far fewer false positives.

### EWMA

Exponentially weighted moving average: a running average that weights recent samples more heavily, controlled by a smoothing factor; an adaptive baseline for streaming detectors.

### Feature

A computed property of a signal used as model input, such as a window's mean, standard deviation or slope.

### Gateway

A device that connects local edge devices to wider networks, aggregating telemetry, buffering during outages and translating between protocols.

### Hysteresis

Requiring more evidence to leave a state than to enter it, so a borderline signal cannot cause rapid on-off switching; in alerting, quiet ticks must accumulate before an alert clears.

### Idempotent ingestion

Ingestion designed so that receiving the same message twice has the same effect as receiving it once, typically by keying records on device identity and sequence number.

### IndexedDB

A built-in browser database for structured client-side data; EdgeSense Studio persists readings and alerts there, with an in-memory fallback when storage is unavailable.

### Least privilege

Granting every identity — device, user, service or assistant — exactly the permissions it needs and nothing more. At the broker, each device may publish and subscribe only to its own topics.

### MQTT

A lightweight publish-subscribe messaging protocol for IoT telemetry, standardised by OASIS; clients publish to topics on a broker, which delivers them to subscribers.

### Nyquist rate

The sampling rule that a signal must be sampled at more than twice its highest frequency of interest to be captured faithfully.

### OTA update

Over-the-air update: remote delivery of new firmware or models to deployed devices. Safe practice uses signed images, A/B partitions and tested rollback paths.

### Payload

The data carried inside a message, apart from addressing and transport metadata; its design drives bandwidth, battery life and cloud cost.

### PDPA

The Personal Data Protection Act, Singapore's baseline law for the collection, use and disclosure of personal data, overseen by the Personal Data Protection Commission. Telemetry that can identify individuals falls within its scope.

### Precision

The share of raised alerts that were real faults: of everything flagged, how much was worth flagging. High precision protects operator trust.

### QoS

Quality of service: in MQTT, the delivery guarantee chosen per message, from at-most-once to exactly-once; higher QoS costs more overhead.

### Quantisation

Reducing a model's numerical precision, typically from 32-bit floats to 8-bit integers, so it runs faster and smaller on constrained hardware; the standard route to TinyML.

### Recall

The share of real faults that were caught: of everything that went wrong, how much was flagged. High recall protects safety; it trades off against precision.

### Retention policy

A rule for how long data is kept before deletion or archival; it limits storage cost and satisfies privacy duties not to keep data longer than needed.

### Sample data

Data explicitly labelled as illustrative or synthetic, generated for teaching and testing rather than measured from real hardware. All EdgeSense Studio telemetry is sample data.

### Sensor

A device that converts a physical quantity — temperature, humidity, vibration — into an electrical signal a computer can read.

### Seq

Sequence number: a per-device counter that increments with each reading, letting receivers order samples, detect gaps and deduplicate retries.

### Spectrogram

A visual representation of how a signal's frequency content changes over time, turning a time series into an image-like feature for vibration and audio analysis.

### Stuck-at fault

A sensor failure in which the output freezes at one value regardless of the physical quantity; window standard deviation is its natural detector.

### Telemetry

Measurements transmitted automatically from devices to a collection point; the raw material of every analytics and alerting system in this book.

### Threat model

A structured account of what a system must be protected from: assets, entry points, credible attackers and the controls answering each threat. STRIDE is a common walk-through method.

### TinyML

Running compact machine learning models directly on microcontroller-class devices, made practical by quantisation and efficient runtimes such as LiteRT.

### Topic

The named channel to which MQTT messages are published and from which subscribers receive them, arranged hierarchically such as `campus/fridge-01/telemetry`. Broker access control is expressed in topics.

### Warm-up

The initial period during which a detector accumulates statistics without alerting, so its baseline stabilises before it judges samples.

### Window

A fixed-size batch of consecutive readings over which summary statistics are computed; tumbling windows close after a set number of samples and do not overlap.

### Z-score

The distance between a value and a baseline measured in standard deviations, making unusualness comparable across different sensors.
