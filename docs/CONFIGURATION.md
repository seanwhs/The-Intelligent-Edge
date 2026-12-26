# Filled Configuration (Master Prompt § 0)

The master prompt's configuration block contained placeholders. The values below were
decided by the agent (no human was available mid-task), grounded in the attached source
materials — the eight IoT/AI books found in `Books.zip`. Every deliverable in this
repository follows these decisions.

| Setting | Decision |
| --- | --- |
| Project / Series Title | **The Intelligent Edge: Building AI-Powered IoT Systems with Python, Raspberry Pi & TypeScript** |
| Topic & Chapters | AI-powered IoT end to end. 10 chapters: (1) Sensor-to-Insight convergence, (2) Reference architecture, (3) Sensing layer & Raspberry Pi, (4) MQTT & resilient messaging, (5) Streaming pipelines & features, (6) Classical ML anomaly detection, (7) Deep learning & TinyML, (8) Building the EdgeSense Studio reference app, (9) Securing the intelligent edge, (10) Pilot to production & MLOps |
| Tech Stack | Portal + reference app: TypeScript 5.x, React 19, Vite, Node.js >= 20 (CI on 22 LTS). Books/tutorials include Python 3.12 + Raspberry Pi GPIO companion recipes to mirror the source books |
| Target Audience | Working adults and professional developers in Singapore and the wider region; educators building AIoT courses; assumes basic programming, no prior IoT/ML experience |
| Duration / Format | 6-week self-paced cohort (2 units/week) **plus** a 2-day intensive workshop variant (training materials cover both) |
| Attached Source Materials | `Books.zip` — 8 published books (see `books/src/main/references.md`). Used strictly as topical grounding and further-reading metadata; **no text reproduced** (they are commercially licensed works) |
| GitHub Repository Name (`VITE_BASE`) | `intelligent-edge` (build: `VITE_BASE=/intelligent-edge/`) |
| FOSS License | MIT for all code; **CC BY-SA 4.0** for books, training material, diagrams and other documentation/media (see `LICENSE`) |
| Main Book Depth | ≥ 25,000 words body prose, 10 full chapters, zero summaries/placeholders |
| Companion Workbook Depth | ≥ 10,000 words, 9 full labs + capstone + worked answer keys + rubrics |

## Audit thresholds derived from these decisions

* Main book body word count (excluding markdown syntax) must be ≥ 25,000.
* Companion workbook word count must be ≥ 10,000.
* Every assessment item must carry an answer and a rationale.
* `website/src` may contain only `.ts`/`.tsx` source files (no plain JS portal code).
* Total repo zip (without `node_modules`) budget: ≤ 60 MB.
