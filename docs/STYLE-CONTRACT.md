# Style & Format Contract (binding for all corpus authors)

All book chapters, workbook labs, tutorials and guides in this repository are written
against this contract. It defines the exact Markdown subset that both the DOCX builder
(`scripts/build_docs.mjs` toolchain) and the website reader can parse.

## Voice and audience

* English (Singapore spelling: organise, centre, licence for nouns, analyse).
* Dummies-friendly but professionally rigorous: define every technical term the first
  time it appears, in one clause, before using it.
* Second person ("you") for guidance; third person for explanations.
* Short declarative sentences. Paragraphs of 3–5 sentences that develop one idea.
* No novelty claims ("new in 2026"), no changelogs, no meta commentary about prompts,
  drafts or authorship. Never mention that material is draft in body text — the
  publisher styling adds "Draft Edition" marks automatically.
* Never fabricate: no invented statistics, laws, benchmarks or citations. Numbers that
  are illustrative must be labelled "illustrative" or "sample data" in the sentence or
  caption introducing them.
* The eight source books are cited only by title/author/publisher in
  `books/src/main/references.md` (further reading). Never reproduce their text.

## Pedagogical frame

* Every chapter opens with the **Four-Question Framework**: explicit `### What is it?`,
  `### Why does it matter?`, `### When do you use it?`, `### How does it work?` H3
  sections near the top of the chapter.
* Include at least one **misconception** remediation and one **Pitfall Trap** per
  chapter (boxed callouts, see syntax below).
* Rigor levels: wrap optional deep material in `> [!DEEPDIVE]` boxes, standard analytic
  derivations in `> [!ANALYTICAL]`, hands-on/simulation guidance in `> [!APPLIED]`.
  These map to the portal's persisted rigor toggles (Applied / Analytical / Deep-Dive).

## Exact Markdown subset allowed

| Element | Syntax | Notes |
| --- | --- | --- |
| Chapter title | `# Chapter N — Title` | exactly one per file, H1 |
| Section | `## N.1 Title` | H2 |
| Subsection | `### N.1.1 Title` | H3 (also used by Four-Question Framework) |
| Paragraph | plain lines, blank line separated | no indentation |
| Bullet list | `- item` | flat, one level only |
| Numbered list | `1. item` | flat, one level only |
| Inline | `**bold**`, `*italic*`, `` `code` `` | no other inline markup |
| Code block | ```` ```lang ```` fenced, `lang` in ts / python / bash / json / ini | short excerpts, ≤ 24 lines |
| Table | GitHub pipe table | header row required |
| Key concept | `> [!KEYCONCEPT] Title` then `> body lines` | |
| Pitfall | `> [!PITFALL] Title` then `> body lines` | at least one per chapter |
| Misconception | `> [!MISCONCEPTION] Claim -> Correction` then `> body` | |
| Rigor box | `> [!APPLIED]`, `> [!ANALYTICAL]`, `> [!DEEPDIVE]` + title | |
| Checkpoint | `> [!CHECKPOINT] Question` then `> answer lines` | used in guides/workbook |
| Figure | `![Caption — illustrative.](figures/<file>.png)` | one per line, only registered figures |
| Lab header (workbook only) | `# Lab N — Title` | |

Forbidden: HTML tags, headings deeper than H3, nested lists, task lists, footnote
syntax, links (except in references.md), emoji, horizontal rules, `TODO`/`TBD`/`XXX`/
`【】`/`...` placeholders, and any text like "to be completed".

## Terminology (use consistently)

sensor/actuator, edge device, gateway, broker (MQTT), topic, payload, QoS
(quality-of-service), telemetry, window, EWMA (exponentially weighted moving average),
z-score, baseline, anomaly, alert, false positive, false negative, feature, model,
training, inference, quantisation, TinyML, fleet, OTA (over-the-air) update, threat
model, least privilege, audit log.

## Sample project naming

* Reference app: **EdgeSense Studio** (`app/`), modules: `sensorSimulator`, `pipeline`,
  `detectors`, `storage`, `exporter`, `main`.
* Fictional deployment story: a Singapore campus cold-chain monitoring pilot
  ("Marina College cold-chain pilot") — perishable-food fridges instrumented with
  temperature/humidity/vibration sensors. Use it consistently in examples.
* 3D simulation: **Edge City** (portal game). Uploader: **Learning Library**.
  Mastery system: **Mastery Tracker**.
