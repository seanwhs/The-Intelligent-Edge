# The Intelligent Edge — Student Guide

This guide is your companion through The Intelligent Edge, a course that takes you from your first sensor reading to a secure, operated AIoT fleet in ten modules. It tells you what to prepare, how the four learning materials fit together, what each module will teach you, how you will be assessed, and what to do with the skill once the course ends. Keep it open beside the book and the workbook; where the book explains and the workbook drills, this guide orients you and keeps the whole map in one page.

## About the author

Sean Wong is an Enterprise Architect, AI-Native Full-Stack Developer, and ACTA-certified Technical Trainer based in Singapore. He works at the intersection of agentic AI engineering and cybersecurity operations, designing secure, AI-augmented systems for high-stakes environments. Through training in Singapore and regulated industries, he helps engineers and technical leaders move from experimental AI pilots to resilient production systems.

## Welcome and outcomes

Welcome to the course. Over ten modules you will follow one running scenario from first principles to fleet operations: a fictional Singapore campus called Marina College, whose kitchen keeps four fridges, a dry store-room and one refrigeration compressor instrumented for a cold-chain pilot. Every idea the course teaches arrives attached to that scenario, and everything you learn is practised against EdgeSense Studio, a reference application whose simulated devices behave like the real ones, right down to the fault patterns that break them. By the last module the scenario has grown from five instruments in one kitchen to the disciplines of a multi-campus fleet, and you will have designed, built, tuned, secured and operated every stage of the loop in between.

The course is built for working engineers and technical leaders. You do not need machine learning experience; the classical detectors in the middle of the course are small, explicit and explained from scratch. You do not need hardware experience; the sensing module walks the bench work at a deliberate pace, and everything after it runs in the browser until you choose to point it at real sensors. You do need basic programming comfort in any language: the course uses Python at the sensing layer and TypeScript for the reference application, and the tutorials rebuild both from nothing if those languages are new to you.

By the end of the course, you will be able to do the following, and every one of them is checked by a lab, a quiz or the capstone brief:

- Explain the loop of sense, connect, decide, act and place a decision at the right layer of an edge system.
- Sketch a five-layer architecture for a site and defend where each decision runs.
- Wire and read sensors on a Raspberry Pi with defined logic levels and a justified sampling rate.
- Design MQTT topics and quality-of-service choices that survive outages and duplicates.
- Build a streaming pipeline of windows, features and quality gates, and trace a strange alert back to the stage that failed.
- Tune anomaly detectors that explain themselves, and reason about the false positives and false negatives they trade.
- Convert a trained model to an int8 quantised file and judge whether it still earns its place beside the classical detectors.
- Threat model a fleet, apply least privilege, align data handling with the PDPA, and plan a canary rollout with automatic rollback.

## How the ecosystem fits together

The course ships four kinds of material, and each has one job. Knowing the job of each saves you from reading everything linearly and from guessing where to look when you are stuck.

The book is depth. Ten chapters carry the full explanations, the worked examples, the pitfalls and the checkpoints. Each chapter opens with four questions (what is it, why does it matter, when do you use it, how does it work) and ends with checkpoints that the portal remembers. Read it before each unit, and return to it whenever a lab raises a why.

The workbook is practice. Lab 0 sets up your environment, Labs 1 to 10 pair with the ten modules, and a capstone brief closes the course. Each lab has answer spaces, data tables to fill and a rubric band it is marked against, so your progress is visible on paper and reviewable by a facilitator.

The tutorials are build. They are guided code walks that reproduce the reference pieces step by step: the sensing scripts, the messaging experiments, the pipeline, the tiny model conversion. Use them when you want to type everything yourself rather than read it, or when a lab leaves you wanting the next level of detail.

The portal is study and mastery. Its reader serves the book with rigour toggles (Applied, Analytical, Deep-Dive) you can set and keep; its live demo runs the EdgeSense Studio pipeline against simulated campus devices; Edge City is a three-dimensional game where you place sensors and gateways on a modelled campus and watch coverage and failures respond; and the Mastery Tracker records the checkpoints and quizzes you answer, schedules review of the ones you missed, and holds your progress across the whole course.

| Material | One-line job | Use it when |
| --- | --- | --- |
| Book | Depth and reference | Before each unit, and whenever a why needs a real answer |
| Workbook | Structured practice with marking | During every unit; the labs are the evidence you learned |
| Tutorials | Guided build-alongs | Between units, or when you learn by typing |
| Portal | Reader, live demo, Edge City, Mastery Tracker | Daily: read, watch, play, review; the tracker schedules your revision |

A daily routine that works for working adults: on a course day, spend the first twenty to twenty-five minutes reading the unit's book section with the portal reader beside it, then ten minutes in the live demo reproducing the section's demo, then, on lab days, forty-five to sixty minutes on the paired workbook lab. Close every session by answering the chapter's checkpoints in the Mastery Tracker, so the tracker knows what to show you again. On non-course days, five minutes of checkpoint review is enough to keep the schedule warm; the tracker's spaced review does the heavy lifting if you let it.

Two smaller materials round out the kit. The facilitator slide deck, which your trainer presents from, holds the same diagrams and screenshots you will see in class, so you never need to photograph the screen; if you want a slide from a session, ask, because the deck is part of the course package. The Learning Library uploader is how facilitators distribute lab data packs and workshop handouts during the intensive variant; if a lab references a shared data file, it arrives there, and downloading it once at the start of the session avoids a queue at the lab's opening minute.

## Preparation checklist

Complete every row before the first session. Each check command should print a result without an error; the why column says what breaks if the row is skipped.

| Item | Why it matters | Check command |
| --- | --- | --- |
| A current Node.js LTS release | The reference application and its test suite run on Node | `node -v` |
| Git installed | You clone and update the course repository | `git --version` |
| The course repository cloned | Book labs and demos refer to its folders, including `app` | `ls app/package.json` inside the repository |
| App dependencies installed | The app and the test suite fail to start without them | run `npm ci` inside `app`, then check `node_modules` exists |
| The app's test suite passes | Confirms your machine runs the same 36 Vitest tests the course assumes | `npm run test:run` inside `app` |
| Python 3 with pip | The sensing module and the model conversion lab use Python | `python3 --version` |
| A current browser | The portal, the live demo and Edge City run in the browser | Open the portal and load the Edge City scene |
| Portal access and the Mastery Tracker visible | Your progress and quiz records live there from day one | Open the Mastery Tracker and see the module list |
| The workbook available | Labs have answer spaces you will fill and a facilitator will mark | Lab 0 is readable and its checklist is printable |
| One time zone noted for the course | Exports carry UTC timestamps; agreeing the class time zone avoids confusion | Note the zone announced in your first session |

If any row fails, fix it with the troubleshooting section of the trainer guide or ask your facilitator before the first unit; every lab after module 1 assumes the app runs and the portal loads.

## Schedules

The cohort spreads ten modules across six weeks at two units per week, roughly three hours each week. The intensive compresses the same material into two classroom days. Both share the same labs, the same quiz bank and the same capstone brief, so the schedule you choose changes the rhythm, never the content.

Cohort schedule:

| Week | Units (book chapters) | You read and explore | You build | Assessment due |
| --- | --- | --- | --- | --- |
| Week 1 | Modules 1 and 2 | Chapters 1 and 2; live demo orientation; Edge City placement experiments | Lab 0, Lab 1, Lab 2 | Quizzes for chapters 1 and 2; Labs 1 and 2 |
| Week 2 | Modules 3 and 4 | Chapters 3 and 4; sensor families and sampling; topic and QoS design | Lab 3, Lab 4 | Quizzes for chapters 3 and 4; Labs 3 and 4 |
| Week 3 | Module 5 and start of chapter 6 | Chapter 5; lifecycle, windows, features, EWMA; fault taxonomy begins | Lab 5 | Quiz for chapter 5; Lab 5 |
| Week 4 | Modules 6 and 7 | Chapters 6 and 7; detectors, ensemble, hysteresis; quantisation and TinyML | Lab 6, Lab 7 | Quizzes for chapters 6 and 7; Labs 6 and 7 |
| Week 5 | Modules 8 and 9 | Chapters 8 and 9; the reference app, its seeding and embed contract; security | Lab 8, Lab 9 | Quizzes for chapters 8 and 9; Labs 8 and 9 |
| Week 6 | Module 10 and capstone | Chapter 10; pilot to production; the capstone brief | Lab 10 and the capstone plan | Quiz for chapter 10; capstone plan |

Intensive schedule, Singapore time:

| Day | Time (SGT) | What happens | Lab |
| --- | --- | --- | --- |
| Day 1 | 08:45-09:00 | Arrival and environment check | None |
| Day 1 | 09:00-09:30 | Orientation and ecosystem tour | None |
| Day 1 | 09:30-10:30 | Module 1, taught and demoed | Lab 1, 20 min |
| Day 1 | 10:30-10:45 | Tea break | None |
| Day 1 | 10:45-12:00 | Module 2, architecture and sketching | Lab 2, 30 min |
| Day 1 | 12:00-13:00 | Lunch | None |
| Day 1 | 13:00-14:15 | Module 3, sensing on the bench | Lab 3, 35 min |
| Day 1 | 14:15-15:30 | Module 4, MQTT and the broker | Lab 4, 35 min |
| Day 1 | 15:30-15:45 | Tea break | None |
| Day 1 | 15:45-17:00 | Module 5, pipelines and features | Lab 5, 30 min |
| Day 1 | 17:00-17:10 | Day 1 quiz and wrap-up | None |
| Day 2 | 09:00-10:15 | Module 6, detectors and ensembles | Lab 6, 35 min |
| Day 2 | 10:15-10:30 | Tea break | None |
| Day 2 | 10:30-11:45 | Module 7, quantisation and TinyML | Lab 7, 30 min |
| Day 2 | 11:45-12:45 | Lunch | None |
| Day 2 | 12:45-13:45 | Module 8, the reference application | Lab 8, 25 min |
| Day 2 | 13:45-14:45 | Module 9, security and PDPA | Lab 9, 30 min |
| Day 2 | 14:45-15:45 | Module 10, pilot to production | Lab 10, 25 min |
| Day 2 | 15:45-16:00 | Tea break | None |
| Day 2 | 16:00-16:45 | Capstone brief and team planning | Capstone plan |
| Day 2 | 16:45-17:00 | Assessment review and the 30/60/90-day plan | None |

## Module summaries

Each summary below tells you what the module teaches, three terms you must own by the end, the lab that pairs with it, and one self-check question with its answer in a box. Try the question before opening the box; the box exists so you can grade yourself, not so you can skip the thinking.

### Module 1 — From Sensor to Insight: How AI and IoT Converge

You will learn the one loop every intelligent IoT system reduces to: the physical world is measured (sense), the measurements travel (connect), something decides what they mean (decide), and something acts (act). You will meet the Marina College cold-chain pilot that carries the whole course, and you will learn the central act of edge architecture: deciding where each decision lives, on the device, on the site gateway or in the cloud, judged by data needs, reaction time and failure tolerance. You will also learn what AI actually adds here, a learned baseline instead of a hand-tuned constant, and what IoT adds back, data, a deployment surface and human feedback.

Key terms: **telemetry** is a measurement bundled with its unit, timestamp and identity so it can travel and be judged later; **broker** is the server through which devices publish and consumers subscribe, decoupling producers from every consumer; **anomaly** is an observation that departs from the device's normal behaviour, wrong in two possible directions (a false positive raises an alert when nothing is wrong, a false negative stays silent while something is).

Paired lab: Lab 1, The Loop Audit. You audit the pilot's channel table, write the decision each channel serves, and name one sensor you would remove and the decision that would die with it.

> [!CHECKPOINT] Which stage turns a drift from baseline into a work order?
> The act stage. The decide stage detects and classifies the anomaly; actuation delivers the consequence, whether that is a dashboard change, a message to a person or a maintenance ticket.

### Module 2 — The Architecture of an Intelligent Edge System

You will learn a five-layer reference architecture: perception (sensing), network (transport), data middleware, analytics, and application and actuation, each with one quality bar worth memorising. You will practise placement decisions with the rule that a decision belongs at the lowest layer that has the data it needs, reacts within the time its consequence demands and keeps working through the failures you expect. You will learn the cross-cutting qualities that separate a robust deployment from a demo: offline-first operation, idempotence (processing the same message twice leaves stored data unchanged), backpressure and graceful degradation, and you will sketch a site in a C4-style diagram a colleague could build from.

Key terms: **gateway** is the site's hub computer and its policy enforcement point, where authentication, filtering, buffering and rate limits concentrate; **idempotent ingestion** is receiving a retried message and storing its effect once, which is what makes retries harmless; **graceful degradation** is the system losing capability in steps it has chosen, rather than failing outright when a dependency disappears.

Paired lab: Lab 2, Site Architecture Sketch. You sketch your own or a familiar site in the C4-style notation and annotate each container with its layer and quality bar.

> [!CHECKPOINT] Which layer makes ingestion idempotent and normalises timestamps, and why there?
> The data middleware layer. It receives the firehose from the broker, so it is the first place a retried or reordered message can be recognised and deduplicated, and the first place every clock's output can be brought to one comparable timeline before analytics consume it.

### Module 3 — The Sensing Layer: Raspberry Pi, GPIO and Companion Devices

You will learn how physical signals become readings. You will wire inputs to a Raspberry Pi's GPIO header with defined logic levels (a floating pin drifts, so every input gets a pull-up or pull-down resistor), read a door contact with contact bounce absorbed, and read a DHT22-style sensor while learning to validate before trusting. You will learn the difference between analog sensors, which need an external analog-to-digital converter chip such as the MCP3008 because the Pi has none built in, and digital sensors, which convert themselves and often arrive factory-calibrated. You will also learn the sampling decision: match the rate to the phenomenon's timescale, guided by the Nyquist intuition, and respect the fidelity budget you spend per channel.

Key terms: **ADC** (analogue-to-digital converter) is the chip that maps a continuously varying voltage onto integer counts a computer can store; **accuracy** is how close a reading sits to the true value, while precision is how repeatable it is when nothing changed; **sampling rate** is how often you measure, chosen so the fastest change you care about is captured rather than aliased into a false slow one.

Paired lab: Lab 3, Wiring and First Readings. You wire the door contact and the sensor, record ten readings, and write the sampling rationale for your channel.

> [!CHECKPOINT] Why does a button wired to a GPIO pin with nothing else attached misbehave?
> The pin is floating: it is tied to no logic level, so it drifts with ambient electrical noise and reads high, low or randomly. A pull-up or pull-down resistor holds the line gently at a known level until the button actively drives it, which is why every input in the lab includes one.

### Module 4 — Talking Between Devices: MQTT, HTTP and Resilient Messaging

You will learn how telemetry travels. MQTT's publish/subscribe model decouples producers from consumers through a broker and hierarchical topics such as `campus/marina-college/fridge-01/telemetry`. You will learn quality of service as a per-message contract: QoS 0 at most once, QoS 1 at least once and able to duplicate, QoS 2 exactly once at the cost of a four-step handshake, with the guarantee you receive capped by the weaker of the publisher's and subscriber's levels. You will learn retained messages (the broker hands each new subscriber the last known state) and the last will (the broker publishes a registered message when a client dies without a graceful disconnect), and you will learn HTTP's remaining roles: provisioning, configuration, over-the-air downloads and bulk export.

Key terms: **QoS** (quality of service) is the per-message delivery guarantee a publisher and subscriber agree with the broker; **retained message** is a message the broker stores on its topic and hands immediately to every new subscriber; **last will** is a message a client registers at connect time that the broker publishes on its behalf if the connection dies ungracefully.

Paired lab: Lab 4, Publish, Subscribe, Survive an Outage. You publish to your own topic under the campus hierarchy, demonstrate the offline QoS 1 replay, and record the QoS choice for three message classes with a one-line justification each.

> [!CHECKPOINT] A fridge publishes at QoS 2 but the pipeline subscribed at QoS 0. What delivery does the pipeline get?
> At most once. The effective guarantee is capped by the weaker of the two levels, so the subscriber's QoS 0 wins; if delivery during a blip matters, the subscriber must request at least QoS 1 and ingestion must tolerate the duplicates that QoS 1 can produce.

### Module 5 — From Raw Signals to Features: Streaming Data Pipelines

You will learn the pipeline that turns noisy samples into decision-ready summaries, through six verbs: ingest, validate, enrich, window, feature, serve. You will learn the three window shapes (tumbling, sliding and session) and why the reference app uses tumbling windows of ten samples, which at the two-second tick cover twenty seconds of physical time and keep every device's windows comparable. You will learn the five features computed per window (mean, standard deviation, minimum, maximum and slope), the EWMA baseline that always lags but never goes stale, and the four quality gates (unit, range, sequence and time) that refuse bad samples before they contaminate anything.

Key terms: **window** is a fixed-size batch of consecutive samples from one stream, the unit over which features are computed; **feature** is one number summarising many samples, such as a window's mean or slope; **EWMA** (exponentially weighted moving average) is a running baseline that blends each new sample in at weight alpha, 0.3 by default in the app, so recent readings weigh more than old ones.

Paired lab: Lab 5, Window Features from the Manifest. You export a manifest from the sandbox, compute the five features for one window by hand in Python, and compare against the stored values.

> [!CHECKPOINT] Readings arrive with sequence numbers 41, 42 and then 47. What happened, and what should the pipeline do?
> Five samples were lost between the device and the pipeline, most likely a network dropout or QoS 0 publishing. The gate records the gap, because a window spanning it mixes two periods of physical time and its features are not comparable with their neighbours; the pipeline can continue with the surviving samples, and the gap belongs in the audit log.

### Module 6 — Classical ML at the Edge: Anomaly Detection That Explains Itself

You will learn the detector stack that the reference app runs, built from the ground up. You will learn the four fault patterns a cold chain produces (spike, drift, stuck, noise) and which detector catches each: the threshold rule for breaches of hard limits, the EWMA z-score for excursions from an adaptive baseline, the rolling z-score for outliers against recent history, and two window-level guards, the drift guard on window slope beyond 4 slope-sigmas and the stuck guard on window standard deviation collapsing below 0.2 times the device's expected noise. You will learn why a single detector is a single witness, how the 2-of-3 ensemble votes, and why alerts release only after three consecutive quiet ticks. You will finish with precision and recall as a trade paid in human attention, and the evidence chain that makes every alert auditable.

Key terms: **baseline** is the detector's model of normal, what the value should be and how much it usually wobbles; **ensemble detector** is the 2-of-3 vote of threshold, EWMA and rolling z-score that raises an alert only when at least two agree on the same tick; **hysteresis** is the asymmetric rule that raises easily and releases slowly, keeping an alert raised until the stream has been quiet for three consecutive ticks.

Paired lab: Lab 6, Tune and Justify. You tune the z-score threshold for one device against scripted injections, record the precision and recall you observe, and write the one-line evidence statement for each alert you keep.

> [!CHECKPOINT] Why does the ensemble release an alert only after three quiet ticks instead of the first?
> Detectors disagree most at fault boundaries, exactly where they are least reliable. As a spike decays, the threshold rule clears first, the EWMA a tick later and the rolling z-score later still; releasing on the first quiet tick would flap three times in one recovery. Three consecutive quiet ticks mean the stream is genuinely calm, and one alert corresponds to one incident.

### Module 7 — Deep Learning Meets Tiny Hardware: CNNs, Quantisation and TinyML

You will learn when classical methods run out and what deep learning buys at the edge. Classical detectors ask how big; deep models ask what shape, which makes spectra, audio and images their territory, such as a bearing fault visible in a vibration spectrogram. You will learn the three compression techniques (pruning, distillation and quantisation) and why int8 quantisation is the workhorse: each weight and activation stored as an 8-bit integer instead of a 32-bit float quarters the model's memory, with outputs shifting slightly as values snap to 256 levels. You will follow the deployment path of train, convert, deploy, monitor, and learn why the representative dataset is the step most often skipped and most often regretted, and why the classical detectors stay on as the always-on layer.

Key terms: **quantisation** is mapping a model's floating-point values onto a small grid of integers, described by a scale and a zero point; **TinyML** is the practice of running shrunken models on very small, low-power devices; **representative dataset** is the sample of real input ranges given to the converter so its 256 levels are calibrated against what the model actually sees.

Paired lab: Lab 7, Convert and Compare. You run the conversion and the evaluation, record both file sizes and the printed accuracy shift, and write the go or no-go sentence for shipping the int8 model.

> [!CHECKPOINT] Why does int8 quantisation quarter a model's memory?
> A 32-bit float stores each value in four bytes; an int8 stores it in one. Four bytes become one, so the model's footprint falls to a quarter, and integer arithmetic also runs faster and draws less power on edge hardware; the cost is that each value snaps to one of 256 levels, which is why you measure the accuracy shift before shipping.

### Module 8 — EdgeSense Studio: Building the Reference Application

You will learn the reference application as it is actually built. Seven small modules in `src/core` (types, rng, sensorSimulator, detectors, pipeline, storage, exporter) are wired by main, each with a single responsibility that makes it testable in isolation. You will learn the seeding discipline: every random number in the data path comes from one mulberry32 generator seeded at 1337 unless the page URL overrides it, so the same seed replays the same telemetry anywhere, which converts demos, lectures and tests from hope into guarantees. You will learn the embed contract (built with relative asset paths from base `'./'`, embedded in a sandboxed iframe, spoken to through the `edgesense:reset`, `edgesense:get-state` and `edgesense:state` message types) and the test strategy: fixed seeds instead of true randomness, real storage paths via fake-indexeddb, and deterministic teardown between tests.

Key terms: **deterministic simulation** is one that produces the same outputs from the same inputs every run, because all randomness flows from a fixed seed; **postMessage** is the browser API that lets the parent page and an iframe of different origins pass messages without sharing variables; **manifest** is the self-describing JSON export (format `edgesense-manifest`, version 1) bundling the seed, device profiles, window features and alerts.

Paired lab: Lab 8, App Tour and Export. You run the test suite, walk the module table in the source, and export a manifest you can open offline.

> [!CHECKPOINT] Why does the same seed always produce the same chart?
> Every simulated value is derived from one mulberry32 generator seeded at start-up, 1337 by default. The healthy signal is a fixed rhythm plus Gaussian noise drawn from that generator, and the generator's sequence depends only on its seed, so the readings, the detector scores and the chart replay identically on every machine and every run.

### Module 9 — Securing the Intelligent Edge

You will learn to defend the system you have built. You will threat model a fleet by naming what you are protecting, from whom, what the attacker wants and what you assume they can do, before choosing controls. You will apply least privilege: every device gets a unique credential and broker access control scopes it to its own topics, so a compromised device cannot impersonate the fleet. You will cover transport and storage protections, and the AI-specific risks of poisoned training data, model exfiltration and manipulated inputs. You will learn the privacy shape of the PDPA: consent and notification, purpose limitation, protection, retention limitation and breach notification, with the Personal Data Protection Commission's guidance as the source for compliance work, and you will learn incident readiness rather than incident hope.

Key terms: **threat model** is the written answer to what you are protecting, from whom, what they want and what you assume they can do; **least privilege** is giving every device and component the minimum access that lets it do its job and nothing more; **audit log** is the append-only record of what the system knew and when, kept off-device so it survives the incident it records.

Paired lab: Lab 9, Threat Model Your Site. You write a one-page threat model for your own site from module 2's sketch and choose the single control you would implement first, justified against your attacker list.

> [!CHECKPOINT] Why must a production embed check the origin of an incoming message even when its shape is valid?
> Shape validation only proves the message looks like the contract, and any page that can reach the frame can produce a well-formed message. Checking the origin binds the contract to the parties you intended, which is least privilege applied to the embed; without it, a stranger with a valid-shaped message could reset or query your sandbox.

### Module 10 — From Pilot to Production: Operating AIoT Fleets

You will learn the disciplines that turn a working pilot into an operated fleet. The pilot trap is a family of failures sharing one cause: a pilot optimises a demonstration, production optimises hundreds of ordinary days, and hardware variance breaks thresholds tuned on a handful of golden devices. You will learn MLOps for the edge: versioned datasets and models, retraining on a schedule against a fixed benchmark, and staged rollouts (internal devices, then a small canary batch, then the fleet) with automatic rollback triggers on alert rate, precision and data completeness. You will learn over-the-air update discipline with signed images, A/B partitions and boot-verification fallback, and monitoring the monitors: uptime, alert precision, data completeness and drift.

Key terms: **canary rollout** is shipping a change to a small, representative batch of devices first and watching defined metrics before advancing; **OTA update** (over-the-air) is remote delivery of new firmware or models to deployed devices, simultaneously your greatest lever and your most dangerous operation; **drift** is the world changing under a deployed model, the one component whose reality moves underneath it and whose live behaviour must therefore be watched.

Paired lab: Lab 10, Runbook and Readiness. You write a one-page runbook for a failed over-the-air update on your site, including the rollback trigger, the evidence source and the on-call owner.

> [!CHECKPOINT] Why is a canary batch better than a longer internal testing phase?
> Internal testing runs on clean devices in clean conditions, while production failures come from variance internal testing cannot reproduce. A canary batch tests the change on real, representative production devices while bounding the blast radius to that batch, and its rollback trigger turns any regression into an automatic, bounded event rather than a fleet-wide incident discovered by users.

## Assessments and mastery

The course assesses you with three instruments, and none of them is a barrier designed to catch you out; each one is a mirror that shows you what to review next.

Checkpoints are the boxed questions inside every book chapter. Answer them in the portal's Mastery Tracker, which records what you answered and schedules review of the ones you missed. A wrong answer costs nothing except an appointment: the tracker will bring the missed checkpoint back before the next unit, and answering it correctly a second time is what secures it.

Quizzes draw from the assessment bank the portal serves, four questions per module, each with a difficulty level of standard, applied or deep-dive. Every question shows its explanation after you answer: why the correct option is right and why the best distractor is wrong. Read the explanation even when you were correct, because the rationale is where the course compresses its most examinable ideas into two sentences. A module is secure when you have answered all four of its questions correctly, and re-attempting after reading is expected, not embarrassing.

The difficulty levels are a study signal, not a ranking of your worth. Standard questions check that you own the vocabulary and the defaults: which detector catches which fault, what each quality-of-service level guarantees, what the app's baseline settings are. Applied questions put you in the operator's seat: a reading stream behaves in a described way, and you must name the diagnosis and the next action. Deep-dive questions test the reasoning under the rules: why the rolling z-score masks a second outlier, why the drift guard needs a closed window before it can speak, why a canary batch beats a longer internal test. Expect two standard, one applied and one deep-dive question in every module; if the deep-dive one stops you, that is precisely the section the book's Deep-Dive boxes exist for, and the explanation after answering will point you back to it.

The Mastery Tracker is the system that holds all of this together. Your progress (the checkpoints you answered, the quizzes you completed, the review schedule) is persisted in localStorage, the browser's local key-value storage on your own device, which means it survives closing the tab and restarting the machine but is tied to that browser on that device. When you move between machines, use the tracker's export and import: export writes your progress to a file you carry, and import restores it on the new machine, so your review schedule travels with you. Check the tracker at the start and end of every study session; it is the shortest possible status report on where you actually stand.

Expectations for assessment are plain. Complete every lab and submit it for rubric marking; answer every checkpoint and every quiz question; secure every module before the course's live finale; and complete the capstone brief, which is marked with the same rubric bands as the labs. The rubric bands run from Emerging through Developing to Proficient and Exemplary, and the difference between the middle bands is evidence: Proficient work cites a measurement, a detector name or a book section for every claim, so a colleague could reproduce your reasoning from the page alone.

## Study strategies for working adults

The course is designed around three facts of working life: your attention comes in fragments, your week has exactly one reliable block, and forgetting starts the moment you close the book. Each strategy below turns one of those facts into an advantage.

Use spacing rather than volume. Two shorter sessions across the week beat one long session of the same total length, because each return to the material forces retrieval, which is what strengthens memory. The cohort schedule is built on this: one weekday evening for reading, one weekend block for labs, five minutes of checkpoint review on the days between.

Retrieval beats rereading. After each unit, answer the chapter's checkpoints in the Mastery Tracker before looking back at the book, and answer the module's four quiz questions the same way. The struggle to recall an answer, even a failed one, prepares your memory far better than a fourth pass over the same paragraphs; the tracker's scheduled review exists to keep that struggle arriving at the right interval.

Do the lab, then read deeper. If you are short on time, skim the chapter's four opening questions, run the lab, and then read the sections the lab made you curious about. Curiosity-driven rereading covers more ground per minute than sequential reading, and the lab gives the reading somewhere to land.

Work in timed blocks. Set a timer for twenty-five to forty minutes, decide the block's single output (one section read, one lab step done, one checkpoint secured), and stop when the timer stops. The stopping matters as much as the starting: a block that ends on time is a block you will begin again tomorrow.

Let the cohort carry you. If your variant has a live session, attend it even when you are behind, because explaining what you half-know to a neighbour is the fastest way to finish knowing it. If you are self-pacing, find one accountability partner and exchange workbook pages weekly; the rubric bands make the exchange concrete, since each of you can mark the other's evidence against the descriptors.

Protect the routine, not the motivation. Motivation is unreliable; a fixed slot and a prepared desk are not. Keep the preparation checklist green, keep the tracker export current, and treat a missed session as a schedule question (when is the replacement slot) rather than a character question.

## Glossary quick reference

The book maintains the full glossary, and this section is the pocket version: the fifteen terms you will meet most often, each defined in one clause. When a definition here feels too short for the question you are answering, go to the book's glossary and then to the chapter that introduced the term.

| Term | One-clause definition |
| --- | --- |
| Telemetry | A measurement bundled with its unit, timestamp and identity so it can travel and be judged later |
| Broker | The server through which devices publish and consumers subscribe, decoupling producers from consumers |
| Topic | The named address on a broker that a message is published to and subscribed to |
| QoS | The per-message delivery guarantee: at most once, at least once, or exactly once |
| Window | A fixed-size batch of consecutive samples from one stream, the unit over which features are computed |
| Feature | One number summarising many samples, such as a window's mean, spread or slope |
| EWMA | A running baseline that blends each new sample in at a fixed weight, so recent readings weigh more |
| Baseline | The detector's model of normal: what the value should be and how much it usually wobbles |
| Z-score | How many standard deviations an observation sits from its baseline |
| Anomaly | An observation that departs from normal behaviour, judged against a baseline |
| Ensemble detector | The 2-of-3 vote of three detectors that raises an alert only when at least two agree |
| Hysteresis | The rule that raises an alert easily and releases it only after the stream is genuinely quiet again |
| Quantisation | Mapping a model's floating-point values onto a grid of integers to shrink and speed it |
| Canary rollout | Shipping a change to a small representative batch of devices first, watched before advancing |
| OTA update | Remote delivery of new firmware or models to deployed devices |

Two habits make this glossary pay off. First, when you miss a quiz question, add its key term to your own notes in your own words; the act of rewriting the clause is the retrieval practice, and the glossary is only the check. Second, use the terms in your workbook answers, because the rubric's Proficient band is written in exactly this vocabulary, and evidence phrased in shared terms is evidence a colleague can act on.

## Your 30/60/90-day action plan

The course ends; the skill compounds only if it lands on real work. The plan below is a template: each horizon has a goal, the concrete steps to reach it, and the evidence you can show at the end of it. Adapt the targets to your own context during the course's final session, and write your version down where a colleague can see it, because a plan nobody can see is a plan nobody reviews.

| Horizon | Goal | Concrete steps | Evidence you can show |
| --- | --- | --- | --- |
| 30 days | Consolidate the course material against real data | Export a manifest from the sandbox and reproduce one full session in Python from its seed; re-run Labs 5 and 6 against your own exported data; secure every module in the quiz bank with all four questions correct | A reproducible analysis notebook and a fully secured Mastery Tracker export |
| 60 days | Extend the reference stack into your own context | Add one device profile of your own (the reading type union already accepts more kinds than the pilot uses); wire one real sensor to a Pi and publish to a broker at the QoS level you can justify; write the threat model for that deployment and have one colleague attack it | A running two-device pipeline, a published topic with an idempotent consumer, and a one-page threat model with a reviewer's comments |
| 90 days | Run a small pilot you can defend in a review | Instrument two assets with the decisions written before the sensors; run the readiness checklist from chapter 10 and close every gap or accept it explicitly; present the pilot's first month of alert precision and data completeness to your team | A decision-to-sensor map, a completed readiness checklist, and one month of monitored metrics with a threshold review scheduled |

Three rules keep the plan honest. Choose goals you can measure with the instruments the course taught you: alert precision, data completeness, a rubric band, a checklist row. Schedule the review dates now, one per horizon, and put them in your calendar before the course ends. And when a goal stalls, shrink it rather than abandon it: a two-device pipeline that runs is worth more than a five-site fleet that stays on the whiteboard.


