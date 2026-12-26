# The Intelligent Edge — Trainer Guide

This guide equips a facilitator to deliver The Intelligent Edge, a course that takes working engineers from sensor to decision to secure, operated fleet across ten modules. It accompanies the ten book chapters, the workbook labs, the tutorial build-alongs and the learning portal, and it assumes no prior facilitation history with the material. Every classroom moment in this guide is anchored to an artefact the participant can open: a book section, a portal screen, a lab page or a piece of the EdgeSense Studio reference application. Read this guide once end to end before your first delivery, then run each module from its facilitation notes on the day.

## About the author

Sean Wong is an Enterprise Architect, AI-Native Full-Stack Developer, and ACTA-certified Technical Trainer based in Singapore. He works at the intersection of agentic AI engineering and cybersecurity operations, designing secure, AI-augmented systems for high-stakes environments. Through training in Singapore and regulated industries, he helps engineers and technical leaders move from experimental AI pilots to resilient production systems.

## How to use this guide

The course runs on five artefacts, and your credibility in the room depends on knowing what each one is for. The book carries the depth: every concept defined on first use, every chapter built around a four-question frame, every pitfall the authors have met written down where you can point at it. The workbook carries the practice: labs with answer spaces, data tables and rubric bands that make learning visible on paper. The tutorials carry the build: guided code walks that assemble the reference pieces step by step for participants who want to type everything themselves. The portal carries the study loop: the reader with rigour toggles, the live demo of the reference application, the Edge City simulation and the Mastery Tracker that records and schedules revision. The deck carries the pacing: slides for taught segments that hold the diagrams and demo screenshots so you are never drawing and talking at the same time.

| Material | Where it lives | What it is for | When you use it |
| --- | --- | --- | --- |
| Book | `books/src/main`, chapters 1 to 10 | Depth: full explanations, pitfalls, misconceptions and checkpoints | Pre-reading before each unit; the reference you open when a question outgrows the room |
| Workbook | `books/src/workbook`, Lab 0 to Lab 10 plus the capstone | Practice: structured hands-on labs with answer spaces and rubric bands | During the lab segment of every unit; marked against the rubric bands |
| Tutorials | `tutorials`, build-along series | Build: guided code walks that reproduce the reference pieces from scratch | Optional deepening between units; homework for the intensive variant |
| Portal | `website`, the learning portal | Study and mastery: reader with rigour toggles, live demo, Edge City, Mastery Tracker | In class for every demo; at home for checkpoint review and the quiz bank |
| Deck | `training`, the facilitator slide deck | Timing: slides that pace taught segments and hold diagrams and screenshots | During taught segments, so your hands stay free for the demos |

Three principles shape the facilitation style this guide assumes. First, evidence before assertion: never state a behaviour you have not just shown or cannot show on screen, because the reference application can replay every claim from its seed. Second, prediction before revelation: before each injection, reset or rollout, ask the room to predict what will happen, then run it and debrief the misses; the misses are where the learning lives. Third, the room is a cohort, not an audience: participants who explain a concept to a neighbour retain it, so every module ends with a discussion prompt run in pairs before you take whole-room answers.

Rigour toggles are the mechanism the course uses to hold one room with mixed experience. The book wraps optional material in three kinds of boxes, and the portal lets each participant persist a preference for which boxes it shows: Applied for hands-on and simulation guidance, Analytical for standard derivations, Deep-Dive for optional depth. In the classroom, default to Applied and read the box titles aloud; the titles tell you what you are skipping. Switch to the Analytical layer when the room includes data scientists or when someone asks why the slope variance formula has the closed form it does, because that question deserves the real answer rather than a wave of the hands. Open a Deep-Dive box when a senior engineer's question cannot be answered any other way, or when the room is fast and hungry; the mulberry32 mixing discussion in chapter 8 is the classic candidate. The rule of thumb: teach the Applied layer as the spine of every module, and treat the other two layers as elevators you take only when someone presses the button.

## Course formats

The six-week cohort runs two units per week at roughly three hours per week. Each unit is about ninety minutes: forty-five minutes of reading and portal work, forty-five minutes of lab. The week is paced so that participants with full-time jobs can hold the rhythm: one weekday evening for the reading unit, one weekend block for the paired labs, and one optional live session of sixty minutes for demonstrations and questions. This format suits working adults who want spacing between encounters with each idea, teams that are not co-located, and anyone who learns best when a week of real work can settle between the detector lecture and the detector lab.

The two-day intensive compresses the same ten modules into two 09:00 to 17:00 days in Singapore time, with the reading absorbed into taught segments and the labs run in the room. This format suits a team about to start a deployment who need shared vocabulary immediately, a regional group that has flown in and cannot spread across six weeks, and participants who prefer immersion and have the stamina for two full lab-heavy days. The intensive trades the spacing effect for immediacy, so it leans harder on the Mastery Tracker: the close of each day ends with the day's quiz, and the facilitator should tell participants explicitly to expect the review schedule to keep serving them checkpoints for the following fortnight.

The two formats share every artefact, so a participant can move between them. A cohort participant who misses a week can join an intensive day for the missed modules; an intensive participant who wants the depth can return to the cohort rhythm for revision. When you convert between formats, the fixed points are the labs and the assessments: every format must cover Lab 0 through Lab 10, the capstone brief, and the full quiz bank, because those are the evidence that the outcomes were met.

## Learning outcomes

By the end of either format, a participant who has completed the labs, the capstone brief and the assessments can do the following. The verbs are chosen deliberately: each one is observable in the workbook, the portal or the capstone, so assessment is a matter of looking at evidence rather than guessing at understanding.

1. Explain the sense, connect, decide, act loop and place a given operational decision at the correct layer of an intelligent edge system, justifying the placement against latency, bandwidth and outage requirements.
2. Diagram a five-layer edge architecture for a new site using a C4-style sketch, naming each layer's quality bar and the cross-cutting qualities of offline-first operation, idempotence, backpressure and graceful degradation.
3. Configure Raspberry Pi GPIO inputs with defined logic levels and select sensors for a given phenomenon, defending the sampling rate against the Nyquist intuition and the accuracy and precision of the probe.
4. Design MQTT topic and payload schemas and assign a quality-of-service level per message class, explaining what each level guarantees, what it costs and how idempotent ingestion covers the remainder.
5. Implement a streaming pipeline with tumbling windows, summary features and data quality gates in TypeScript, and trace a strange alert backwards through the lifecycle to the stage that failed.
6. Tune, justify and audit classical anomaly detectors per device, including a 2-of-3 ensemble with clear-side hysteresis, and reason about precision and recall as a trade paid in human attention.
7. Convert a trained model to int8 quantised TensorFlow Lite using a representative dataset, measure the accuracy shift against the operation's tolerance, and decide when a classical detector should remain the always-on layer.
8. Plan a secure production rollout: threat model the fleet, apply least privilege to device identity and messaging, align data handling with PDPA obligations, and stage releases through a canary batch with automatic rollback triggers.

## Two-day workshop timetable

The timetable below is the spine of the intensive variant. Times are Singapore time. It assumes every participant has completed the preparation checklist in the student guide, that the room network allows laptops to reach the portal and the workshop broker, and that the trainer machine mirrors the room image. If a module's demo depends on external infrastructure, the facilitation notes say so, and the troubleshooting matrix gives the recovery path.

| Day | Time (SGT) | Module | Activity | Lab | Materials |
| --- | --- | --- | --- | --- | --- |
| Day 1 | 08:45-09:00 | Arrival | Registration and environment check against the preparation checklist | None | Preparation checklist, portal access |
| Day 1 | 09:00-09:30 | Orientation | Welcome, outcomes, tour of book, workbook, tutorials, portal and reference app | None | Deck, portal |
| Day 1 | 09:30-10:30 | Module 1 | Taught segment on the sense, connect, decide, act loop, live demo, pair discussion | Lab 1, loop audit, 20 min | Book ch 1, portal live demo, deck |
| Day 1 | 10:30-10:45 | Break | Tea break | None | Catering |
| Day 1 | 10:45-12:00 | Module 2 | Five-layer architecture, placement decisions, C4-style sketching on paper | Lab 2, architecture sketch, 30 min | Book ch 2, deck, workbook |
| Day 1 | 12:00-13:00 | Break | Lunch | None | Catering |
| Day 1 | 13:00-14:15 | Module 3 | Raspberry Pi sensing: GPIO, sensor families, sampling; hardware bench demo | Lab 3, wiring and readings, 35 min | Book ch 3, Pi kit per bench, workbook |
| Day 1 | 14:15-15:30 | Module 4 | MQTT: broker, topics, payload schemas, QoS levels; broker demonstration | Lab 4, publish and subscribe, 35 min | Book ch 4, workshop broker, workbook |
| Day 1 | 15:30-15:45 | Break | Tea break | None | Catering |
| Day 1 | 15:45-17:00 | Module 5 | Pipelines: windows, features, EWMA baseline, quality gates; live demo and export | Lab 5, window features, 30 min | Book ch 5, portal live demo, workbook |
| Day 1 | 17:00-17:10 | Wrap-up | Day 1 quiz in the Mastery Tracker, preview of Day 2, export progress reminder | None | Portal Mastery Tracker |
| Day 2 | 09:00-10:15 | Module 6 | Classical detectors: fault taxonomy, detector zoo, ensemble and hysteresis; live demo | Lab 6, tune and justify, 35 min | Book ch 6, portal live demo, workbook |
| Day 2 | 10:15-10:30 | Break | Tea break | None | Catering |
| Day 2 | 10:30-11:45 | Module 7 | Deep learning at the edge: CNNs, quantisation, TinyML limits; conversion walkthrough | Lab 7, int8 conversion, 30 min | Book ch 7, laptops with Python, workbook |
| Day 2 | 11:45-12:45 | Break | Lunch | None | Catering |
| Day 2 | 12:45-13:45 | Module 8 | EdgeSense Studio: modules, seeding discipline, embed contract, test strategy | Lab 8, app tour and export, 25 min | Book ch 8, repository checkout, workbook |
| Day 2 | 13:45-14:45 | Module 9 | Security: threat modelling, least privilege, transport and storage, PDPA | Lab 9, threat model, 30 min | Book ch 9, deck, workbook |
| Day 2 | 14:45-15:45 | Module 10 | Operations: pilot trap, MLOps, OTA discipline, canary rollouts, monitoring | Lab 10, runbook, 25 min | Book ch 10, workbook |
| Day 2 | 15:45-16:00 | Break | Tea break | None | Catering |
| Day 2 | 16:00-16:45 | Capstone | Capstone brief, team formation, planning time against the readiness checklist | Capstone plan | Workbook capstone, book ch 10 |
| Day 2 | 16:45-17:00 | Close | Assessment review in the Mastery Tracker, progress export, 30/60/90-day plan | None | Portal, student guide |

## Module facilitation notes

Each module below follows the same shape so you can run it from the page on the day: objectives to state at the top, key points to land, a step-by-step demo script, two misconceptions with the remediation wording to use, the lab cue with timing, and a discussion prompt for pairs. The demo scripts name the portal screens and commands exactly as the room will see them; rehearse each one at least once on the room image before delivery. Timings assume the intensive format, where the taught segment is thirty to forty-five minutes and the lab runs in the room; in the cohort variant the same notes apply, but the demo runs in the weekly live session and the lab becomes homework.

### Module 1 — From Sensor to Insight: How AI and IoT Converge

Objectives for this module:

- Explain the four-stage loop of sense, connect, decide, act using the Marina College cold-chain pilot as the running example.
- Distinguish where a decision can live (device, gateway, cloud) and argue the placement for a given consequence.
- Name what AI adds to IoT and what IoT adds to AI, including the division of labour between training and inference.

Key points to land: every intelligent IoT system reduces to one loop, and the loop you meet on page one is the same loop the class will run in code in module 8; placement is the central act of edge architecture, decided by data, reaction time and failure tolerance, not by fashion; capture without a decision loop is the data graveyard, so every measurement must complete the sentence "this measurement will cause this action".

Demo script:

1. Open the learning portal and choose Live Demo; the EdgeSense Studio sandbox loads embedded in the page.
2. Point out the four device cards: fridge-01 for dairy at a 4 degree Celsius baseline, fridge-02 for produce at 6 degrees, the store-room humidity sensor, and the compressor vibration sensor.
3. Confirm the seed chip reads 1337 and explain it: one seeded generator drives every simulated reading, so every screen in the room shows the same telemetry.
4. Start the simulator and let the chart draw roughly thirty seconds of healthy trace for the selected device.
5. Ask the room to predict what a door left open would look like on this trace before you touch anything.
6. Select the fridge-01 card and press the spike injection button; watch the chart marker and the alert feed respond.
7. Open the newest alert and read the evidence aloud: the detector that raised it, the score, the observed value, the baseline and the plain-language message.
8. Press Reset and let the room confirm the replay is identical, then name the loop stages they just watched: sense in the simulator, connect in the message flow, decide in the detectors, act in the feed and the chart.

Misconception one: "IoT means sending everything to the cloud." Remediation wording: "Ask the room what happens during a three-hour internet outage in that kitchen. The defining skill of edge architecture is deciding what must not depend on a round trip; the cloud remains in the picture for storage, training and fleet views, but the local path must protect the site on its own." Misconception two: "Captured data is an asset even if nobody looks at it." Remediation wording: "That is the data graveyard: months of telemetry with no decision attached. Walk the pilot's channel table and show that each row earns its place because a named decision consumes it; if no decision does, the sensor is furniture."

Lab cue: Workbook Lab 1, twenty minutes, run in the final segment. Participants audit the pilot's channel table and write the decision each channel serves, then name one sensor they would remove and what decision would die with it. Discussion prompt for pairs: "Which system you own today would change if its local path had to work with the internet switched off?"

### Module 2 — The Architecture of an Intelligent Edge System

Objectives for this module:

- Name the five layers of the reference architecture and the quality bar each one carries.
- Argue a placement decision for a new feature using the lowest-capable-layer rule.
- Sketch a site architecture in a C4-style diagram that a colleague could implement from.

Key points to land: the five layers are perception, network, data middleware, analytics, and application and actuation, and each has one quality bar worth memorising; the gateway is the site's policy enforcement point, which is why authentication, filtering, buffering and rate limits concentrate there; cross-cutting qualities (offline-first, idempotence, backpressure, graceful degradation) are decided at architecture time, not bolted on later.

Demo script:

1. Put the five-layer diagram from the deck on screen and name each layer and its quality bar in one sentence each.
2. Open the portal and choose Edge City, the three-dimensional campus simulation.
3. Place a gateway in the kitchen wing and show its coverage reaching the four fridges.
4. Drag the gateway to the far car park and let the room watch which fridges go dark when links drop; debrief the placement failure.
5. Restore the gateway and simulate a campus uplink failure; show local decisions continuing while nothing leaves the site.
6. Switch to the live demo and map the application to the layers: sensorSimulator plays perception, pipeline and storage form the middleware, detectors are the analytics layer, exporter and main close the loop.
7. Sketch the Marina College site as a C4-style container diagram on the whiteboard while the room calls out components and their layers.
8. Close on the placement rule: put each decision at the lowest layer that has the data it needs, reacts within the time its consequence demands and keeps working through the failures you expect.

Misconception one: "The gateway is just a router." Remediation wording: "A router forwards packets; this gateway correlates readings across assets, runs detection, enforces what leaves the site and buffers through outages. It is the one place you configure, audit and harden instead of a fleet of trusting devices." Misconception two: "Offline-first means everything eventually syncs to the cloud." Remediation wording: "Offline-first means the local path keeps protecting the site with no uplink at all; synchronisation is a bonus afterwards, never the safety story. If the protection plan needs the cloud to be reachable, it is not an offline-first plan."

Lab cue: Workbook Lab 2, thirty minutes. Participants sketch their own or a familiar site in the C4-style notation and annotate each container with its layer and quality bar. Discussion prompt: "Which decision in your organisation currently runs in the cloud only because nobody considered moving it down, and what would moving it change?"

### Module 3 — The Sensing Layer: Raspberry Pi, GPIO and Companion Devices

Objectives for this module:

- Read and drive GPIO inputs on a Raspberry Pi with defined logic levels and debouncing.
- Choose between analog and digital sensors for a given phenomenon, and name the conversion hardware each requires.
- Defend a sampling rate for a channel against the Nyquist intuition and the fidelity budget.

Key points to land: the Pi's logic is 3.3 volt and a 5 volt feed damages a pin, so level-shifting hardware sits between the Pi and any 5 volt device; an input wired to nothing is floating and drifts with noise, so every input is tied to a known level with a pull-up or pull-down resistor; the Pi has no built-in analog-to-digital converter, so analog signals need an external converter chip such as the MCP3008, while digital sensors do the conversion themselves and often arrive factory-calibrated.

Demo script:

1. Show the Pi and its 40-pin GPIO header; state the 3.3 volt rule before anything is wired.
2. On the Pi's terminal, start Python and import gpiozero, the friendly interface to the header; construct a button on GPIO 17 with an internal pull-up and a bounce time of 0.05 seconds, cast as the fridge-door contact.
3. Press the button several times and show the door events printing cleanly with contact bounce absorbed.
4. Move to the DHT22-style sensor on GPIO 4 and read it; let the class witness an occasional failed read, and explain why the reading is validated before it is trusted rather than trusted before it is validated.
5. Wire the MCP3008, the external analog-to-digital converter chip, and read a potentiometer as a stand-in for an analog probe; show the counts and the conversion into engineering units.
6. Open the portal live demo and set the rhythm beside the bench: the simulator ticks every two seconds, mirroring in miniature the ten-second fridge cadence and the minute-scale compressor windows the book describes.
7. Show the accuracy and precision ice-bath example and ask the room which of two probes needs calibration and which needs replacement.
8. Close on the sampling decision: match the rate to the phenomenon's timescale, because oversampling one channel steals memory, bandwidth and power from the rest of the fleet.

Misconception one: "More samples are always better." Remediation wording: "Extra samples cost storage, bandwidth, power and analysis time forever, and they add information only about changes you actually care about. A fridge's thermal story is fully told at one reading every ten seconds; the vibration channel carries its information at hundreds of hertz, which is why it is captured as short high-rate windows instead." Misconception two: "An unconnected input just reads zero." Remediation wording: "A floating pin drifts with ambient noise and reads high, low or randomly; that is why every input in the lab gets a pull-up or pull-down, and why the button demo would be useless without one."

Lab cue: Workbook Lab 3, thirty-five minutes at the benches. Each bench wires the door contact and reads the sensor, records ten readings, and writes the sampling rationale for the channel. Discussion prompt: "If the pilot's budget halved and you had to drop one channel, which would go, and which decision dies with it?"

### Module 4 — Talking Between Devices: MQTT, HTTP and Resilient Messaging

Objectives for this module:

- Explain publish/subscribe through a broker and design a topic and payload schema for a small fleet.
- Assign a quality-of-service level per message class and state exactly what each level guarantees and costs.
- Describe the remaining roles of HTTP and the resilience practices of buffering, backoff and idempotent ingestion.

Key points to land: quality of service is a per-message contract, not a rating; QoS 0 is at most once, QoS 1 is at least once and can duplicate, QoS 2 is exactly once at the cost of a four-step handshake and broker-side state; the guarantee a subscriber receives is capped by the weaker of the publisher's and subscriber's levels; a retained message gives every new subscriber the last known state, and a last will raises the device-offline alert when a client dies without a graceful disconnect.

Demo script:

1. Confirm the workshop broker at `trainer-broker.local` on the room network is reachable from every bench, and say now what the fallback is if the venue Wi-Fi isolates clients.
2. In a terminal on one bench, subscribe to the campus telemetry wildcard: `mosquitto_sub -h trainer-broker.local -t "campus/marina-college/+/telemetry" -v`.
3. From another terminal, publish one fridge reading to `campus/marina-college/fridge-01/telemetry` with a JSON payload carrying the device identifier, sequence number, unit and timestamp; watch it arrive on the subscriber.
4. Stop the subscriber, publish two readings at QoS 1 with a persistent session, restart the subscriber and watch both arrive; point out that a duplicate is still possible and that idempotent ingestion by identifier and sequence is what makes retries harmless.
5. Repeat the offline test at QoS 0 and show that nothing is queued for the offline subscriber; land the per-message contract with this contrast.
6. Publish the latest fridge reading with the retain flag, start a fresh subscriber and show it receiving the last known state immediately.
7. Register a last will on a client with `--will-topic` and `--will-payload`, end that client without a graceful disconnect, and watch the broker publish the will on its behalf as the device-offline alert.
8. Close on the division of labour: streams flow over MQTT, fetches flow over HTTP for provisioning, configuration and over-the-air downloads, and browser dashboards receive pushed updates over WebSockets.

Misconception one: "QoS 2 everywhere is the safe choice." Remediation wording: "It multiplies handshake traffic and broker bookkeeping for messages that do not deserve it, and it still does not give global ordering. Reserve QoS 2 for must-not-duplicate commands, use QoS 1 with idempotent ingestion for telemetry, and order streams by sequence numbers rather than by arrival." Misconception two: "MQTT guarantees message order." Remediation wording: "Ordering is promised only within one topic from one client at QoS 1 or 2; across topics and devices nothing is promised. A consumer that assumes global ordering will misplace events the moment the fleet grows, which is why the sequence number travels in every payload."

Lab cue: Workbook Lab 4, thirty-five minutes. Each bench publishes its own topic under the campus hierarchy, demonstrates the offline QoS 1 replay and records the QoS choice for three message classes with a one-line justification each. Discussion prompt: "Which message in your estate genuinely deserves QoS 2, and what breaks if a duplicate of each message class is processed twice?"

### Module 5 — From Raw Signals to Features: Streaming Data Pipelines

Objectives for this module:

- Walk the six-verb telemetry lifecycle: ingest, validate, enrich, window, feature, serve.
- Explain the three window types and why the reference app chose tumbling windows of ten samples.
- Tune the EWMA baseline's alpha with an understanding of the responsiveness and stability trade.

Key points to land: validation runs before anything else because one implausible sample poisons every feature computed over its window; a tumbling window of ten samples at the two-second tick covers twenty seconds of physical time and keeps windows comparable across devices; the EWMA baseline updates as a blend in which each new sample contributes thirty per cent at the default alpha of 0.3, and alerts stay suppressed for the first ten samples of warm-up because a freshly restarted detector knows nothing worth alerting about.

Demo script:

1. Open the live demo and press Reset; confirm the seed chip reads 1337 so the session is reproducible.
2. Point at the tick rhythm: readings arrive every two seconds, so a tumbling window of ten samples closes every twenty seconds.
3. Let the simulator run healthy for about a minute, then press Export JSON and open the downloaded `edgesense-manifest.json`; find the window features and read one window's mean, standard deviation, minimum, maximum and slope aloud.
4. Back in the sandbox, wait out the warm-up of ten samples after a reset and explain why the alert feed stays quiet during it.
5. Open the alpha dial, raise it towards 0.8, inject a spike on fridge-01 and watch the baseline chase the fault; reset.
6. Lower alpha towards 0.05, repeat the injection and watch the baseline barely move; ask the room which setting they would ship for a fridge and why.
7. Walk the four quality gates on the deck with the app's reading fields: unit against the device profile, value against physical plausibility, the per-device sequence counter against gaps, and the timestamp against pipeline time.
8. Export CSV and open it in the room's spreadsheet to show the serve stage handing validated, enriched readings over for offline work.

Misconception one: "Machine learning starts at the model." Remediation wording: "It starts at the features and the quality gates. A simple rule over clean, well-chosen features routinely beats a clever model over raw, unvalidated values; the model choice comes later precisely because these stages matter more." Misconception two: "Validation can happen later in the data warehouse." Remediation wording: "By then every feature computed over the bad sample is poisoned: a single three-hundred-per-cent humidity reading drags a window mean, inflates a standard deviation and can fire detectors on its own. The gate refuses the sample before it contaminates anything, which is why it runs first."

Lab cue: Workbook Lab 5, thirty minutes. Participants export a manifest from the sandbox and compute the five features for one window by hand in Python, then compare against the manifest's stored values and explain any difference. Discussion prompt: "Which quality gate would have saved a dataset you have lost time on, and what did the bad data cost before anyone noticed?"

### Module 6 — Classical ML at the Edge: Anomaly Detection That Explains Itself

Objectives for this module:

- Recognise the four fault patterns of spike, drift, stuck and noise by shape, and name the detector that catches each.
- Explain the 2-of-3 ensemble and the three-tick clear-side hysteresis as the cure for flapping and single-witness failures.
- Tune the z-score threshold per device and reason about the precision and recall trade as a cost paid in human attention.

Key points to land: a single detector is a single witness and single witnesses flap, so the threshold rule, the EWMA detector and the rolling z-score vote on every sample and two of three must agree; once raised, an alert stays raised until the ensemble sees three consecutive quiet ticks, because detectors disagree most exactly at fault boundaries; the EWMA baseline follows a slow drift and absorbs the fault, which is why the window-level drift guard exists, and a frozen value deviates from nothing, which is why the stuck guard watches window variance collapse below 0.2 times the device's expected noise; every alert carries its evidence chain so a reviewer can reconstruct the decision without re-running the pipeline.

Demo script:

1. Open the live demo, press Reset, and let the class watch the warm-up of ten samples pass with the alert feed silent; say why.
2. Inject a spike on fridge-01 and watch the ensemble raise within a tick or two; name the three voters and ask which two fired.
3. Press Reset and inject a drift on the compressor; note that the per-sample detectors stay quiet at first because the EWMA baseline follows the fault, then watch the drift guard fire on the closed window when the slope exceeds 4 slope-sigmas.
4. Press Reset and inject a stuck pattern on fridge-02; watch the stuck guard fire when the window's standard deviation collapses, and ask why the sample-level detectors never see anything unusual.
5. Press Reset and inject a noise burst on the store-room; watch the rolling z-score struggle while its own buffer is partly poisoned by the outliers it is scoring.
6. Return to a spike on fridge-01 and count the three consecutive quiet ticks before the alert clears; name the mechanism, clear-side hysteresis.
7. Open the alert and read the evidence chain field by field: detector, score, value, baseline, timestamp and message.
8. Press Export JSON and show where the alerts and window features land in the manifest for offline incident review.

Misconception one: "Classical statistics are obsolete now that deep learning exists." Remediation wording: "For streaming numeric telemetry at the edge, the classical detectors are usually the better product: microseconds of compute, one line of explanation, failures you can reason about afterwards. Deep learning earns its keep when the fault lives in a shape rather than a level, which is the boundary module 7 draws." Misconception two: "A threshold that works on one sensor works on the next." Remediation wording: "The compressor's vibration channel and a fridge's temperature channel differ in both centre and width; copying thresholds between them produces permanent silence or permanent alarm. Share the method for deriving a threshold, never the number, and tune per device."

Lab cue: Workbook Lab 6, thirty-five minutes. Participants tune the z-score threshold for one device against a scripted set of injections, record the precision and recall consequences they observe, and write the one-line evidence statement for each alert they keep. Discussion prompt: "If you had to remove one member of the ensemble, which would go, and which fault pattern would go dark with it?"

### Module 7 — Deep Learning Meets Tiny Hardware: CNNs, Quantisation and TinyML

Objectives for this module:

- State when classical methods run out and what class of fault justifies a neural network at the edge.
- Compare pruning, distillation and quantisation as compression strategies, and explain what int8 quantisation costs and buys.
- Follow the deployment path of train, convert, deploy, monitor and explain where retraining fits.

Key points to land: classical detectors ask how big and deep models ask what shape, so spectra, audio and images are the deep-learning territory while level shifts belong to the classical stack; int8 quantisation stores each weight and activation in 8-bit integers instead of 32-bit floats, quartering the model's memory because a weight costs one byte instead of four, at the price of outputs shifting slightly as values snap to 256 levels; the representative dataset is the step most often skipped and most often regretted, because it calibrates those levels against the ranges the model actually sees.

Demo script:

1. Open the tutorial build-along for the vibration detector on the trainer laptop, with the terminal already in the project folder.
2. Show the small convolutional network over spectrogram windows of compressor vibration, and state the classical alternative it sits beside in the reference stack.
3. Run the conversion script: `python3 convert_vibration_cnn.py`, which converts the trained model to TensorFlow Lite and quantises it to int8 using a representative dataset of training windows.
4. List the output files with their sizes and compare the float and int8 models; read the quarter-memory consequence off the listing.
5. Run the evaluation snippet that re-scores the int8 model on the held-out test set and prints the shift; the decision rule is that the printed loss must sit inside the margin the operation actually tolerates.
6. Show the two deployment destinations: a file copied to a Raspberry Pi running the Lite interpreter, or a model compiled into firmware for a Cortex-M class microcontroller and shipped later as an over-the-air update.
7. Open the live demo beside the notebook and point out that the classical detectors run as the always-on layer while a model would be a specialist called in for shape-borne faults.
8. Close on the honest limits: energy, memory and the retraining story are part of the product, and the right-sized model beats the biggest one at the edge.

Misconception one: "A bigger model is always a better product." Remediation wording: "At the edge the product includes latency, energy per inference, memory headroom and the retraining burden of a fleet. A model that doubles an accuracy margin nobody measures while quadrupling the energy of every inference is a worse product on a battery-powered node; choose the smallest model that meets the operation's real requirement." Misconception two: "Quantisation is lossless compression." Remediation wording: "Every weight snaps to one of 256 levels and outputs shift slightly; for most edge tasks the shift sits well inside sensor noise, but that is a measurement you make, not an assumption you make. Convert, re-evaluate on the same test set, and ship only when the loss is inside the tolerated margin."

Lab cue: Workbook Lab 7, thirty minutes on laptops with Python. Participants run the conversion and the evaluation, record both file sizes and the printed accuracy shift, and write the go or no-go sentence for shipping the int8 model. Discussion prompt: "What shape-borne fault in your own estate would justify a deep model, and what would its retraining story be?"

### Module 8 — EdgeSense Studio: Building the Reference Application

Objectives for this module:

- Tour the seven core modules of the reference application and state each one's single responsibility.
- Explain the seeding discipline and why deterministic simulation converts demos and tests from hope into guarantees.
- Describe the embed contract and the test strategy as reusable patterns for your own projects.

Key points to land: the modules are types, rng, sensorSimulator, detectors, pipeline, storage and exporter, wired together by main, and single responsibility is what makes each testable in isolation; every random number in the data path comes from one mulberry32 generator seeded at 1337 unless the page URL overrides it, so the same seed replays the same telemetry on any machine; the app is built with relative asset paths from base `'./'` so the portal can serve it from any base URL inside a sandboxed iframe, and communicates only through the versioned postMessage contract of `edgesense:reset`, `edgesense:get-state` and `edgesense:state`.

Demo script:

1. From the repository's `app` folder run `npm ci` and then `npm run dev`, and open the printed local address in the browser.
2. Confirm the seed chip reads 1337; then reopen the page with the seed overridden through the URL to show the stream change, and remove the override.
3. Walk the module table from the book, naming each module's single responsibility as the room follows in the source.
4. Press Reset, inject a spike on fridge-01, watch the ensemble respond, then press Export JSON and open `edgesense-manifest.json`; find the seed, the device profiles, the window features and the alerts in the file.
5. Run the test suite with `npm run test:run` and report the count: 36 Vitest tests across five files; point at the storage tests running against fake-indexeddb and at the shared setup that gives every test a fresh database.
6. Open the portal beside the app and use the portal's remote controls to reset the sandbox and query its state; identify the three message types on the wire as you do.
7. Show the browser console while a stray message is posted to the iframe and note that the app ignores anything without a recognised type string; mention that production should also check the origin of each message.
8. Close on the framework-free interface: one chart, one feed, four cards and a timer, drawn with standard DOM methods, because the interesting complexity lives in the data path.

Misconception one: "A serious product needs a heavyweight framework for every widget." Remediation wording: "A framework earns its cost when an interface has intricate, interdependent state. This application has one chart, one feed, four cards and a timer, and plain DOM expresses that completely with no dependency risk; reading this code teaches the platform itself, which transfers to every framework you will ever use." Misconception two: "A bit of Math.random in tests is harmless." Remediation wording: "A test that uses true randomness can fail today and pass tomorrow with no code change, and nobody can say what changed; the team learns to ignore red builds. Drive the simulator with a fixed seed so assertions are made against a known telemetry stream."

Lab cue: Workbook Lab 8, twenty-five minutes. Participants run the suite, export a manifest and answer three questions in the workbook about which module owns which responsibility. Discussion prompt: "Which module would you extend first for your own pilot, and what is its single responsibility?"

### Module 9 — Securing the Intelligent Edge

Objectives for this module:

- Threat model an AIoT fleet by naming assets, attackers, entry points and assumptions before choosing controls.
- Apply least privilege to device identity and messaging, and describe transport and storage protections.
- Align an edge deployment's data handling with PDPA obligations and incident readiness duties.

Key points to land: the threat model is the discipline of writing down what you are protecting, from whom, what they want and what you assume they can do; least privilege means every device has a unique credential and broker access control scopes each device to its own topics, so a compromised device cannot impersonate the fleet; telemetry joined with rosters or access logs can identify people, and once data can reasonably identify individuals the PDPA obligations attach: consent and notification, purpose limitation, protection, retention limitation, and breach notification within statutory timelines.

Demo script:

1. Put the four threat-model questions on the whiteboard: what are we protecting, from whom, what do they want, and what do we assume they can do; answer them for the Marina College pilot in five minutes with the room.
2. In the portal, open the live demo sandbox and the browser developer tools; post an `edgesense:get-state` message to the iframe and show the `edgesense:state` reply arriving.
3. Post a well-formed message with an unknown type string and show the app ignoring it; explain that shape validation alone is not enough because any page that can reach the frame can send a well-formed message, so production checks the origin too.
4. On the broker host, show the access control file that scopes each device to its own topics and restart the broker; then attempt to publish fridge-02 data using fridge-01's credentials and show the refusal.
5. Show the broker listener configuration that terminates TLS on port 8883, and state the two hops that need it: device to broker and broker to consumers.
6. Walk the PDPA obligations on the deck, one slide each, and stress that compliance work starts by reading the Personal Data Protection Commission's current guidance directly; this course teaches the shape of the duties, not legal advice.
7. Role-play an incident: a laptop holding the fleet's exported readings is lost; walk the questions the retention policy and the audit log must answer, and who must be notified.
8. Close on AI-specific risks: poisoned training data, exfiltration of the model file, and manipulated inputs; the model is part of the attack surface too.

Misconception one: "Our sensors only record temperatures, so privacy law does not apply." Remediation wording: "A sensor stream is impersonal; a sensor stream joined with room bookings, shift rosters or access-control logs can reveal when a specific person entered a specific cold room. The moment a dataset can reasonably identify individuals, the obligations attach, and they shape the pipeline from collection to retention." Misconception two: "Security is a phase we schedule before launch." Remediation wording: "Controls are cheapest when the threat model comes first, because the model tells you which controls actually defend against your attackers; a security phase at the end hardens the system you built, not the one you should have built."

Lab cue: Workbook Lab 9, thirty minutes. Participants write a one-page threat model for their own site from module 2's sketch, choose the single control they would implement first, and justify it against their attacker list. Discussion prompt: "Which single control would have stopped the last edge or IoT incident you have read about?"

### Module 10 — From Pilot to Production: Operating AIoT Fleets

Objectives for this module:

- Diagnose the pilot trap and name the practices that industrialise a pilot into an operated fleet.
- Explain staged rollouts, canary batches and automatic rollback triggers, and why retraining is a cadence rather than an event.
- Write the operating disciplines of over-the-air updates, monitoring the monitors, cost tracking and enablement.

Key points to land: a pilot optimises for a demonstration while production optimises for hundreds of ordinary days, and hardware variance is the first thing that breaks thresholds tuned on a handful of golden devices; models and firmware never reach the whole fleet at once: internal devices first, then a small canary batch watched on defined metrics, then the fleet, with automatic rollback triggers on alert rate, precision and data completeness; over-the-air updates survive power loss because they install into an inactive slot, write atomically and fall back to the previous slot after repeated failed boots.

Demo script:

1. Open the capstone brief in the workbook and read the scenario aloud: take the Marina College pilot from five devices to a multi-campus fleet.
2. In the live demo, show that the reading type union already includes a carbon dioxide kind, so a new device profile fits the pipeline without code changes; this is the extension the capstone exploits.
3. Press Export JSON and frame the manifest as the versioning dataset: every session is reproducible from its seed, which is what makes a model decision traceable to its inputs.
4. On the deck, walk the staged rollout path: internal devices, then a small canary batch, then the fleet; name the pre-agreed metrics and the thresholds that trigger automatic rollback.
5. Run the canary sizing thought experiment from the book: detection probability rises only gradually with batch size, so choose the batch so the expected failure mode has a high chance of appearing while the blast radius stays acceptable.
6. Walk the four over-the-air practices: signed images, A/B partitions, atomic writes and boot-verification fallback; relate each to a power cut in a cold room.
7. Show monitoring the monitors: uptime, alert precision, data completeness and drift, dashboarded, with a scheduled threshold review and an on-call owner for every component.
8. Close with the readiness checklist from the book's applied box; any unticked box is a known risk to accept explicitly, not to discover later.

Misconception one: "The pilot worked, so production is just more devices." Remediation wording: "Production devices arrive in boxes, get installed by whoever is available and drift apart from day one; a pipeline tuned on five golden devices meets its first fifty ordinary ones and the thresholds are wrong in both directions. Per-device profiles, staged rollouts and monitoring the monitors are how fleets survive variance." Misconception two: "Retraining is an event we schedule when the model goes stale." Remediation wording: "Retraining is a cadence on a schedule, evaluated against a fixed benchmark dataset, with only models that beat the incumbent registered and rolled out through the same staged path every time. Fleets punish improvisation; they reward boring repeatability."

Lab cue: Workbook Lab 10, twenty-five minutes. Participants write a one-page runbook for a failed over-the-air update on their site, including the rollback trigger, the evidence source and the on-call owner. Discussion prompt: "What is the first thing that would break if your pilot scaled to fifty sites tomorrow, and who would notice first?"

## Troubleshooting matrix

Every row below has been placed here because a classroom will meet it. Scan the matrix during each break; most rows are preventable by the room checklist, and the prevention column is the column to internalise.

| Symptom | Likely cause | Fix | Prevention |
| --- | --- | --- | --- |
| `npm ci` fails with peer dependency or lockfile mismatch errors | Stale `node_modules`, a partial earlier install, or a Node version unlike the one the repository expects | Remove `node_modules` and run `npm ci` again; verify `node -v` against the version the repository README names; check the registry is reachable from the venue network | Use `npm ci`, never a loose `npm install`, in class; pin the Node version on the room image and rehearse the install there before delivery day |
| The dev server refuses to start and reports the port is already in use | A previous participant's or session's Vite process still holds the port | Stop the stale process, or start the server on the next port with `npm run dev -- --port 5174` | One shared account per bench; close terminals at every break; the room checklist includes a port check before the module starts |
| Storage tests fail on one machine only, with records leaking between tests | The shared test setup's teardown is missing on that checkout, so the fake-indexeddb factory carries state across tests | Confirm the setup file replaces the global IndexedDB factory in an `afterEach` hook; pull the latest main branch and run `npm run test:run` in a clean clone | Never remove the deterministic teardown; keep fixture creation inside each test and forbid shared mutable fixtures |
| The portal's remote Reset does nothing for the embedded sandbox | The iframe and portal are not on the origins the embed expects, a browser extension interferes, or the app was not built with relative asset paths | Rebuild the app so the bundle keeps base `'./'`, serve it where the portal expects it, reload both frames, and check the browser console for blocked message errors; try a clean browser profile | Keep the embed contract versioned and rehearse the embed on the room image; test the remote controls during room setup, not mid-class |
| Edge City renders a blank canvas or a flat fallback scene | The venue machine lacks hardware WebGL acceleration, so the portal falls back to a software renderer | Close heavy applications, update the graphics driver, or accept the fallback and teach from it; move the Edge City segment to a machine with hardware acceleration | Run the portal on the room image a week early and choose a machine with hardware acceleration for the Edge City segment |
| Alert history and exports vanish after a long session in a private browser window | IndexedDB is restricted in private mode, so the storage module fell back to the in-memory buffer, which the reload cleared | Run long sessions in a normal window, or export before closing the tab; check the effective storage mode reported in the state message before relying on history | Teach the state check as a habit: confirm the storage mode is persistent before any session you intend to export |
| Laptops cannot reach the workshop broker during the MQTT module | Client isolation on the venue Wi-Fi blocks device-to-device traffic on the room LAN | Switch the room network to allow clients to see each other, or move the broker onto the trainer laptop and share its hotspot; verify reachability before the module | The room checklist includes a broker reachability test from two benches during setup, thirty minutes before the module |
| The DHT22-style sensor intermittently returns unreadable values in Python | The read interval violated the sensor's minimum cadence, or the timing handshake glitched on a busy processor | Retry after the required delay, validate each reading before use, and drop failed readings at the validation gate rather than passing them on | Read at or above the sensor's minimum interval; teach validation as the first pipeline stage, not an optional nicety |
| Alerts display timestamps hours apart from the wall clock | Clock skew between device, broker and pipeline machines; one of them is not synchronised | Run a network time service on every machine in the chain and re-check; inspect the timestamp-skew gate's report for the offending stream | Never trust device clocks across machines; normalise timestamps at ingestion, which is the middleware layer's quality bar |
| One technician receives dozens of alerts per shift and starts clearing them unread | Alert fatigue from thresholds tuned too low, or thresholds shared across unlike devices | Retune per device; raise the z threshold towards 5 for dramatic faults such as door-open events and lower it towards 2.5 only for subtle faults such as early wear; keep the ensemble and hysteresis in place | Schedule threshold reviews; never copy thresholds between sensor kinds; monitor alert precision, not just uptime |
| Healthy devices raise drift alerts after a legitimate regime change, such as a seasonal setpoint | The baseline absorbed the old regime, and the transition itself trips the window slope guard, or the profile no longer matches the operating policy | Accept the transition window explicitly, allow warm-up to pass after the change, and review the device profile against the current operating policy | Version device profiles with the reason for each change and review thresholds on a schedule, not only after incidents |
| The test runner or its browser dependencies cannot download during setup | The venue network blocks the download endpoint the tooling uses | Install on the room image beforehand, or point the download at the venue proxy; worst case, run the suite on the trainer machine and share the output | Rehearse `npm ci` on the venue network during room setup, never for the first time on the morning of delivery |
| Exported timestamps confuse participants who joined from another time zone | The exports carry UTC epoch timestamps and the viewer assumes local time | Open the data with an explicit UTC interpretation or convert with a documented offset; explain the two clocks once, early | Fix one time zone for the class, state it on the deck and in the student guide, and say what the timestamps mean before the first export |
| The exported CSV shows garbled characters for degree symbols in some spreadsheet tools | The file is UTF-8 and the tool assumed a legacy encoding | Import the file as UTF-8, or open it in a tool that honours the encoding; the JSON manifest avoids the issue entirely | State the encoding in the class notes and demonstrate the correct import once during the export segment |
| Two benches see different telemetry despite the same seed | One bench has a URL seed override, or one bench reset mid-sequence while the other carried on; injections consume generator draws, so sequences diverge once histories differ | Remove any URL override, press Reset on both benches, and replay the identical injection sequence | Teach the reset-before-demo habit: the seed chip reads 1337 and every bench resets before each scripted moment |
| The Raspberry Pi's readings freeze mid-demo and the board drops off the network | Undervoltage or thermal throttling on the board | Check the undervoltage flag, move to a powered hub or the official power supply, let the board cool, and rerun the bench | Use the official power supply in every kit; log the voltage flag during room setup so a weak supply is caught before the class |

## Assessment and rubrics

Assessment in this course is evidence-based and deliberately light-touch, so the marks never crowd out the labs. Three instruments carry the load. Checkpoints are the boxed questions inside each book chapter; the portal's Mastery Tracker records each answer and schedules review of the ones missed, so a wrong answer is not a failure but an appointment. Quizzes are drawn from the assessment bank served by the portal, four questions per module, each with an explanation shown after answering; the explanation, not the score, is the teaching moment, and participants are expected to re-attempt a module after reading its explanations until the module is secure. Workbook labs are marked against the rubric bands below, and the capstone brief at the end of module 10 is marked with the same bands applied to a plan rather than a lab.

Score checkpoints and quizzes as follows. Award the point for any answer that is correct in substance, even when the wording differs from the book; the rationale lines in the bank tell you what substance to look for. When a participant misses a question, have them read the explanation aloud and then state, in their own words, why the best distractor is wrong; that restatement is the deliverable, not the retry. A module is considered secure when the participant answers all four of its questions correctly, in any order of attempts, with the restatements done; record the attempt count, not just the outcome, because a module secured on the fifth attempt tells you something the cohort schedule should absorb.

Workbook rubric bands:

| Band | What you see in the workbook |
| --- | --- |
| Emerging | Steps were followed but evidence is missing: answers restate the question, sketches name no layers, thresholds are quoted without a source |
| Developing | Evidence is partial: some numbers are cited, but placements, QoS choices or tuning decisions are unexplained, and a colleague could not reproduce the lab from the page |
| Proficient | Evidence is complete: every claim cites a measurement, a detector name, a message type or a book section, and the lab could be reproduced by a colleague from the page alone |
| Exemplary | Proficient, plus transfer: the participant extends the lab to their own context, identifies a limitation the lab did not cover, or finds a fault the scripted steps did not plant |

Calibration advice for facilitators marking in a team. Mark the first five workbooks together and discuss every band judgement until the team converges; disagreement in the first hour is the calibration working, not failing. Keep anonymised exemplars from each band and re-read your band descriptors before each marking session, because bands drift in memory faster than you expect. Record one sentence of evidence per judgement so every band assignment is auditable by another facilitator. Resist the pull towards the middle: a thin lab that cites real evidence is Proficient, and a long lab that cites nothing is Emerging; length is not evidence.

## Room and logistics checklist

| Item | Detail | When to verify |
| --- | --- | --- |
| Room layout | Pairs at benches with aisle access for hardware demos; sight lines to the trainer screen; a bench reserved as the hardware stage | The day before |
| Power | One power strip per bench; the trainer bench has a spare strip; Pi kits run on official supplies | Setup morning |
| Network | A dedicated network for the class with client isolation off; laptops reach the portal, the workshop broker and the package registry; one fallback path documented (trainer hotspot) | Setup morning, then after every break on Day 1 |
| Workshop broker | Broker running at `trainer-broker.local` on the room network, port 1883, with the lab access control file loaded and a TLS listener on port 8883 for the security module | Thirty minutes before the MQTT module |
| Hardware kits | Per bench: a Raspberry Pi with power supply, a microSD card with the room image, a DHT22-style sensor, a push button, an LED with resistor, an MCP3008 chip, a potentiometer, jumper wires; one spare kit per six benches | The day before, then at each bench during the arrival window |
| Trainer machine | Repository cloned, `npm ci` completed, test suite green, portal, live demo and Edge City all opened once, deck loaded, browser profile clean | The evening before |
| Software on benches | Node version matching the repository, Python 3 with pip, a current browser, a text editor, the repository cloned | Arrival window, via the preparation checklist |
| Materials | Printed workbooks, one per participant; spare cables, sensors and buttons in a visible spares box; name tents; markers for the whiteboard | The day before |
| Assessment access | Portal quiz bank reachable from every bench; Mastery Tracker loaded; a spare device logged in as the trainer in case a bench cannot connect | Thirty minutes before Day 1 |
| Time zone | One time zone announced for the class, on the deck and in the student guide, so exports and timestamps are read consistently | Opening session |

## Cohort variant: 6-week schedule

The cohort covers the same ten modules in two units per week. Weekly effort is roughly three hours: forty-five minutes of reading and portal work per unit, the paired labs, and an optional live session of sixty minutes. Assessments close each Friday night; the live session opens with the week's quiz review, because the explanations from the bank are the best material a live hour can carry.

| Week | Units (book chapters) | Reading and portal focus | Labs | Live session agenda | Assessment due |
| --- | --- | --- | --- | --- | --- |
| Week 1 | Modules 1 and 2 (chapters 1 and 2) | The sense, connect, decide, act loop; five-layer architecture; Edge City placement experiments; live demo orientation | Lab 0, environment setup; Lab 1, loop audit; Lab 2, architecture sketch | Ecosystem tour; live demo walk-through; sketch review of two volunteer sites | Quizzes for chapters 1 and 2; Labs 1 and 2 submitted |
| Week 2 | Modules 3 and 4 (chapters 3 and 4) | GPIO and sensor families; topic and payload design; QoS contracts; broker features | Lab 3, wiring and readings; Lab 4, publish and subscribe | Hardware clinic on the bench; broker offline-replay demonstration | Quizzes for chapters 3 and 4; Labs 3 and 4 submitted |
| Week 3 | Module 5 (chapter 5), start of chapter 6 | The six-verb lifecycle; windows and features; EWMA baseline and warm-up; fault taxonomy begins | Lab 5, window features from the manifest | Pipeline demo; alpha tuning session; window feature quiz review | Quiz for chapter 5; Lab 5 submitted |
| Week 4 | Module 6 and Module 7 (chapters 6 and 7) | Detector zoo; ensemble and hysteresis; precision and recall; quantisation and TinyML limits | Lab 6, tune and justify; Lab 7, int8 conversion | Detector tuning clinic; conversion and evaluation walk-through | Quizzes for chapters 6 and 7; Labs 6 and 7 submitted |
| Week 5 | Modules 8 and 9 (chapters 8 and 9) | Reference application tour; seeding discipline; embed contract; threat modelling; PDPA obligations | Lab 8, app tour and export; Lab 9, threat model | Code walk of the reference app; threat model review of two volunteer sites | Quizzes for chapters 8 and 9; Labs 8 and 9 submitted |
| Week 6 | Module 10 (chapter 10) and capstone | Pilot trap; staged rollouts and canaries; OTA discipline; monitoring the monitors; capstone brief | Lab 10, runbook; capstone build and plan | Capstone showcase; readiness checklist review; 30/60/90-day plan commitments | Quiz for chapter 10; capstone plan marked against the rubric bands |



