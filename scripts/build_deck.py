#!/usr/bin/env python3
"""Generate training/slide-deck.pptx - 24 slides with speaker notes and lab
cues, DM-1 deep-cyan design. Run from repo root: python3 scripts/build_deck.py
License: MIT. Requires python-pptx (FOSS)."""
from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN
from pptx.util import Inches, Pt

BG, PANEL, ACCENT, TEXT, MUTED = RGBColor(0x16, 0x22, 0x35), RGBColor(0x10, 0x26, 0x3A), RGBColor(0x37, 0xDC, 0xF2), RGBColor(0xEE, 0xF4, 0xF9), RGBColor(0x9F, 0xB2, 0xC4)

prs = Presentation()
prs.slide_width, prs.slide_height = Inches(13.333), Inches(7.5)
blank = prs.slide_layouts[6]

def slide(title=None):
    s = prs.slides.add_slide(blank)
    s.background.fill.solid()
    s.background.fill.fore_color.rgb = BG
    return s

def tx(s, l, t, w, h, text, size=20, color=TEXT, bold=False, align=PP_ALIGN.LEFT):
    box = s.shapes.add_textbox(Inches(l), Inches(t), Inches(w), Inches(h)).text_frame
    box.word_wrap = True
    lines = text.split("\n")
    for i, line in enumerate(lines):
        p = box.paragraphs[0] if i == 0 else box.add_paragraph()
        p.text, p.alignment = line, align
        for r in p.runs:
            r.font.size, r.font.color.rgb, r.font.bold = Pt(size), color, bold
    return box

def notes(s, text):
    s.notes_slide.notes_text_frame.text = text

def bullets(s, l, t, w, items, size=18):
    box = s.shapes.add_textbox(Inches(l), Inches(t), Inches(w), Inches(5)).text_frame
    box.word_wrap = True
    for i, (head, body) in enumerate(items):
        p = box.paragraphs[0] if i == 0 else box.add_paragraph()
        r = p.add_run(); r.text = head
        r.font.size, r.font.bold, r.font.color.rgb = Pt(size), True, ACCENT
        r2 = p.add_run(); r2.text = "  " + body
        r2.font.size, r2.font.color.rgb = Pt(size - 2), TEXT
        p.space_after = Pt(10)

def bar(s, l=0.9, t=1.55, w=1.6):
    shp = s.shapes.add_shape(1, Inches(l), Inches(t), Inches(w), Inches(0.06))
    shp.fill.solid(); shp.fill.fore_color.rgb = ACCENT; shp.line.fill.background()

def section(num, title, tag):
    s = slide()
    tx(s, 0.9, 2.4, 11.5, 1.2, num, 40, ACCENT, True)
    tx(s, 0.9, 3.15, 11.5, 1.2, title, 36, TEXT, True)
    tx(s, 0.9, 4.35, 11.5, 0.8, tag, 18, MUTED)
    bar(s, 0.95, 4.25)
    return s

# 1 Title
s = slide()
tx(s, 0.9, 1.9, 11.5, 0.5, "T R A I N I N G   D E C K  ·  DRAFT EDITION", 14, ACCENT, True)
tx(s, 0.9, 2.45, 11.6, 1.6, "The Intelligent Edge", 54, TEXT, True)
tx(s, 0.9, 3.85, 11.6, 1.0, "Building AI-Powered IoT Systems with Python, Raspberry Pi & TypeScript", 24, MUTED)
tx(s, 0.9, 5.1, 11.6, 0.8, "Sean Wong - Enterprise Architect, AI-Native Full-Stack Developer, ACTA-certified Technical Trainer (Singapore)", 16, MUTED)
notes(s, "Welcome. Two-day intensive covering the full sensor-to-insight loop. Everything shown here maps to the book chapters, workbook labs and the portal. Say up front: this is the Draft Edition and all sample numbers are illustrative.")

# 2 How to use / agenda
s = slide(); tx(s, 0.9, 0.7, 11.5, 0.9, "How this deck runs", 32, TEXT, True); bar(s, 0.95, 1.5)
bullets(s, 0.95, 1.9, 11.4, [
    ("Four sections.", "Landscape, sensing & connectivity, data & detection, app + security & operations."),
    ("Lab cues.", "Slides marked LAB send you into the Companion Workbook; checkpoints gate progress."),
    ("Live demo cues.", "The embedded EdgeSense Studio sandbox on the portal runs every detector live."),
    ("Rigor toggles.", "Applied / Analytical / Deep-Dive - the portal reader persists your choice."),
], 20)
notes(s, "Set expectations: sessions alternate 25 minutes of concept, 10 minutes of demo, 30-45 minutes of lab. Misconceptions are named explicitly - invite pushback early.")

# 3 Section 1
section("01", "The landscape", "Chapters 1-2 · sensor-to-insight loop, architecture and placement")
notes(s, "Ground the room: everyone has built dashboards; few have closed the loop from sensor to action. The two chapters give the shared vocabulary.")

# 4 Loop
s = slide(); tx(s, 0.9, 0.7, 11.5, 0.9, "Sense -> Connect -> Decide -> Act", 32, TEXT, True); bar(s, 0.95, 1.5)
bullets(s, 0.95, 1.9, 11.4, [
    ("Sense.", "Telemetry = value + unit + timestamp + sequence (the EdgeSense SensorReading shape)."),
    ("Connect.", "Publish/subscribe through a broker; producers never know consumers."),
    ("Decide.", "Compare against a baseline; raise an anomaly only when behaviour departs."),
    ("Act.", "Alerts, work orders, dashboards - a system without action draws expensive graphs."),
], 20)
tx(s, 0.95, 5.9, 11.4, 0.9, "Running example: Marina College cold-chain pilot (illustrative) - four fridges, a store room, a compressor.", 16, MUTED)
notes(s, "Walk the fridge F-01 example end to end. Emphasise the two error directions: false positives train humans to ignore alerts; false negatives cost stock. Chapter 1, figure 1.")

# 5 Architecture
s = slide(); tx(s, 0.9, 0.7, 11.5, 0.9, "Five layers, one question: what runs where?", 32, TEXT, True); bar(s, 0.95, 1.5)
bullets(s, 0.95, 1.9, 11.4, [
    ("Perception -> Network -> Middleware -> Analytics -> Application.", "Each layer has one job and clear contracts."),
    ("Placement drives latency, bandwidth, privacy and cost.", "Illustrative: 8 ms local vs ~320 ms cloud round trip; ~5 MB vs ~315 MB uplink per device-month."),
    ("Offline-first is a requirement, not a feature.", "Buffer, retry with backoff, idempotent ingest keyed by (deviceId, seq)."),
    ("The gateway is the policy enforcement point.", "Identity, ACLs and local decisions live there."),
], 19)
notes(s, "Draw the five layers on the whiteboard and place the campus components. Ask: where would you decide for a fridge alarm and why? LAB cue: Workbook Lab 2 planning table.")

# 6 Section 2
section("02", "Sensing & connectivity", "Chapters 3-4 · GPIO, sampling, MQTT, QoS and resilience")
notes(s, "Hands-on heart of day one morning. If hardware is scarce, the software-only simulator path in Lab 1 keeps everyone moving.")

# 7 Sensing
s = slide(); tx(s, 0.9, 0.7, 11.5, 0.9, "The sensing layer: honest signals", 32, TEXT, True); bar(s, 0.95, 1.5)
bullets(s, 0.95, 1.9, 11.4, [
    ("Accuracy vs precision.", "Calibrate to engineering units; map raw counts to the DeviceProfile fields."),
    ("Sampling fidelity.", "Sample at least twice the fastest phenomenon you care about (Nyquist intuition)."),
    ("Raspberry Pi patterns.", "GPIO with pull-ups, digital sensors, debouncing; Pi as hub for microcontroller loops."),
    ("Pitfall.", "Floating inputs produce phantom readings - always bias an input."),
], 20)
notes(s, "Demo: read a DHT22 or run the simulator's fridge-01 profile. Misconception to kill: more samples are always better - storage and noise say otherwise. LAB cue: Lab 1.")

# 8 MQTT
s = slide(); tx(s, 0.9, 0.7, 11.5, 0.9, "MQTT without tears", 32, TEXT, True); bar(s, 0.95, 1.5)
bullets(s, 0.95, 1.9, 11.4, [
    ("QoS 0/1/2.", "At most once / at least once (duplicates possible) / exactly once (heavier handshake)."),
    ("Retained + last will.", "New subscribers see the latest state; silent deaths are announced."),
    ("Topic design.", "campus/<site>/<device>/telemetry - hierarchical, filterable, least-privilege friendly."),
    ("Resilience.", "Buffer offline, choose QoS per message class, idempotent ingest on (deviceId, seq)."),
], 20)
notes(s, "Live demo cue: open the broker topic tree and publish to campus/marina/fridge-01/telemetry. Misconception: lightweight protocols cannot be secure - TLS plus per-device credentials disagree. LAB cue: Lab 2.")

# 9 Section 3
section("03", "Data & detection", "Chapters 5-6 · pipelines, features, EWMA, ensembles")
notes(s, "The statistical core. Keep it applied: every formula is followed by the portal demo where learners can watch it move.")

# 10 Windows
s = slide(); tx(s, 0.9, 0.7, 11.5, 0.9, "From raw signals to features", 32, TEXT, True); bar(s, 0.95, 1.5)
bullets(s, 0.95, 1.9, 11.4, [
    ("Tumbling windows of 10.", "Each window closes into mean, std, min, max and slope."),
    ("Slope is the drift radar.", "OLS slope over the window - significance measured in slope-sigmas."),
    ("EWMA baseline.", "s_t = a*x_t + (1-a)*s_(t-1), alpha 0.3; warm-up suppresses early alerts."),
    ("Data quality first.", "Unit validation, range checks, seq-gap detection, timestamp skew."),
], 20)
notes(s, "Misconception: ML starts at the model - no, it starts at features and quality gates. LAB cue: Lab 3 (computeFeatures, exact tests).")

# 11 Detector zoo
s = slide(); tx(s, 0.9, 0.7, 11.5, 0.9, "A detector for every failure mode", 32, TEXT, True); bar(s, 0.95, 1.5)
bullets(s, 0.95, 1.9, 11.4, [
    ("Threshold rule.", "Hard limits, N consecutive breaches - cheap, explainable."),
    ("EWMA + z-score.", "Deviation from an adaptive baseline; catches spikes fast."),
    ("Rolling z-score.", "Windowed distribution; note the masking effect - outliers inflate std."),
    ("Window guards.", "Drift guard on slope significance (4 slope-sigmas); stuck guard on variance collapse."),
], 19)
tx(s, 0.95, 5.9, 11.4, 0.8, "Classroom fact: slow drift defeats every per-sample detector - only the window guard sees it.", 16, MUTED)
notes(s, "This is the pitfall-trap slide. Show it live: inject drift in the sandbox, watch per-sample detectors stay quiet, then the drift-guard alert lands. LAB cue: Lab 4 observation table.")

# 12 Ensemble
s = slide(); tx(s, 0.9, 0.7, 11.5, 0.9, "Ensembles and hysteresis end alert flapping", 32, TEXT, True); bar(s, 0.95, 1.5)
bullets(s, 0.95, 1.9, 11.4, [
    ("2-of-3 voting.", "Threshold + EWMA + rolling z-score must agree before an alert is raised."),
    ("Clear-side hysteresis.", "Three consecutive quiet ticks release an alert - no on/off flicker."),
    ("Alert fatigue is an operational cost.", "The cartoon: the sensor that cried wolf."),
    ("Explainability.", "Every alert carries detector, score, value, baseline and a human message."),
], 20)
notes(s, "Tie to Chapter 6. Ask the room to recall an on-call story about flapping alerts. LAB cue: Lab 4 hysteresis exercise; portal quiz module ch-06.")

# 13 Section 4
section("04", "Build, secure, operate", "Chapters 8-10 · EdgeSense Studio, threat models, fleet operations")
notes(s, "Afternoon of day two: the reference app, security and the road to production. Capstone follows Lab 9.")

# 14 EdgeSense
s = slide(); tx(s, 0.9, 0.7, 11.5, 0.9, "EdgeSense Studio: the reference app", 32, TEXT, True); bar(s, 0.95, 1.5)
bullets(s, 0.95, 1.9, 11.4, [
    ("Deterministic core.", "mulberry32 seed 1337 - same seed, same telemetry, reproducible demos and tests."),
    ("Modules.", "sensorSimulator -> pipeline -> detectors -> storage -> exporter, zero runtime dependencies."),
    ("36 tests.", "Vitest + fake-indexeddb; deterministic teardown with a fresh IDBFactory per test."),
    ("Embed contract.", "postMessage: edgesense:reset / get-state / state - the portal sandbox drives it."),
], 20)
notes(s, "Live demo cue: portal /live-demo - Reset / Sandbox State, get-state chip, View Source links jump straight to tutorial parts. LAB cue: Lab 6.")

# 15 Security
s = slide(); tx(s, 0.9, 0.7, 11.5, 0.9, "Threat-model the fleet before the fleet exists", 32, TEXT, True); bar(s, 0.95, 1.5)
bullets(s, 0.95, 1.9, 11.4, [
    ("STRIDE on the cold chain.", "Spoofed devices, tampered payloads, repudiation, disclosure, DoS, privilege escalation."),
    ("Least privilege.", "Per-device credentials + broker ACLs: fridge-01 cannot publish compressor topics."),
    ("AI-specific risks.", "Data poisoning, model theft, adversarial inputs, prompt injection in agentic components."),
    ("Privacy.", "Data minimisation and retention limits under Singapore's PDPA."),
], 20)
notes(s, "Run the 30-minute STRIDE workshop from Lab 7 in pairs. Misconception: air-gapped devices cannot be attacked - supply chains and USB drives disagree. LAB cue: Lab 7.")

# 16 Operations
s = slide(); tx(s, 0.9, 0.7, 11.5, 0.9, "Pilot to production: the operations loop", 32, TEXT, True); bar(s, 0.95, 1.5)
bullets(s, 0.95, 1.9, 11.4, [
    ("Version everything.", "Datasets, models, firmware - unversioned artefacts cannot be rolled back."),
    ("Canary rollouts.", "Small batches first, automatic rollback triggers, signed A/B OTA images."),
    ("Monitor the monitors.", "Uptime, alert precision over time, battery curves, drift metrics."),
    ("Capstone.", "Extend EdgeSense: new device, new guard, tests, manifest incident report."),
], 20)
notes(s, "Close the loop back to slide one: the pilot is a loaner, the fleet is a promise. LAB cue: Lab 8 runbook + capstone brief; rubrics govern grading.")

# 17 Assessment
s = slide(); tx(s, 0.9, 0.7, 11.5, 0.9, "Mastery, assessments and what happens next", 32, TEXT, True); bar(s, 0.95, 1.5)
bullets(s, 0.95, 1.9, 11.4, [
    ("40-question bank.", "Ten modules x four questions; every item carries an answer rationale."),
    ("Mastery Tracker.", "Visited docs, lab check-offs and quiz scores persist locally and export as JSON."),
    ("Six-week cohort variant.", "Two units per week - the student guide carries the schedule."),
    ("Your action plan.", "30/60/90-day goals template in the student guide."),
], 20)
tx(s, 0.95, 5.9, 11.4, 0.9, "Portal: /mastery for quizzes · /reader for the corpus · /downloads for PDFs, DOCX and this deck.", 16, MUTED)
notes(s, "Show the Mastery Tracker export/import round-trip live. Assign the capstone and remind: Draft Edition material, feedback welcome.")

# 18 Closing
s = slide()
tx(s, 0.9, 2.2, 11.5, 1.2, "Thank you", 44, TEXT, True)
tx(s, 0.9, 3.5, 11.5, 1.6, "Slides, speaker notes and the full ecosystem:\nrepository root - README.md · portal home\nLicences: MIT (code) · CC BY-SA 4.0 (books, guides, figures)", 18, MUTED)
notes(s, "Collect feedback; point to the repository README quick start for the follow-up cohort. Slide deck ends here.")

prs.save("training/slide-deck.pptx")
print(f"saved training/slide-deck.pptx with {len(prs.slides._sldIdLst)} slides")
