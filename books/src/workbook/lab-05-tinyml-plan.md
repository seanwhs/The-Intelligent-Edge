# Lab 5 — Plan a TinyML Experiment

**Objective.** Design, end to end but without training anything, a vibration-spectrogram anomaly experiment for the pilot's compressor: a data collection plan, windowing and spectrogram parameters, a model choice with its justification, an int8 quantisation plan, and success metrics that would convince a facilities manager. TinyML means running small trained models on modest edge hardware, and the discipline this lab teaches is that the design decisions — made before any code — determine whether the model ever earns its keep.

**Prerequisites.** Labs 1 to 4 complete; you know the compressor's healthy vibration profile (base 2.4 mm/s, limits 0 to 4.5 mm/s) and how the Lab 4 detectors behave on it.

**Estimated time.** 90 minutes of design work, plus optional arithmetic checks.

**Materials.** Your Lab 4 observation table; the pilot's operating notes (when the compressor idles, runs and defrosts); a spreadsheet; optionally a Python notebook to check the FFT arithmetic in step 4. No training framework is required — this lab produces a design, not a model.

## Steps

1. Write the question the experiment must answer, in one sentence: does a spectral model detect bearing or mounting faults in the compressor earlier than the Lab 4 energy detectors? The classical detectors watch overall vibration energy; a loosening mounting foot changes the *frequency content* of the vibration before the total energy moves much, which is the hypothesis the experiment tests. Write down what earlier means operationally — for the pilot, one service cycle caught before failure (illustrative target) — because a metric without a deadline is a wish.

2. Plan the data collection. Vibration is sampled in short bursts rather than continuously: 200 Hz for 1.28 seconds (illustrative) gives one 256-sample frame per minute, which is enough for a slow-moving mechanical signature. Collect at least two weeks of healthy data spanning every operating state — idle, running and the defrost cycle — because a model that has only seen running data will call every idle period an anomaly. Plan the fault data honestly: real faults are rare, so the pilot seeds them under controlled conditions (a qualified technician loosens a mounting foot by a known amount, illustrative) and mines past work orders for naturally occurring examples. Record per frame: device, operating state, timestamp, and a label of healthy or seeded-fault. Collect vibration only — no audio, no extra channels — because data minimisation keeps the experiment cheap to approve.

3. Choose the windowing. Frames of 256 samples with a 50 per cent hop (illustrative) overlap so that a short-lived signature cannot slip between frames. Then fix the evaluation rule before any data exists: split train and evaluation sets by *session*, never by randomly shuffled frames. Overlapping frames are near-copies of their neighbours, so a random split leaks the answer from training into evaluation and reports accuracy the model does not have.

4. Fix the spectrogram parameters and check the arithmetic. A spectrogram turns a frame into a picture of frequency content over time. With a 256-point FFT at 200 Hz, one frame yields 129 magnitude bins of about 0.78 Hz each (sample data); apply a Hann window to tame edge effects and store log-magnitudes, because vibration energy is multiplicative in practice. Compress the 129 bins to 32 bands (illustrative) so the model input is a small image rather than a long vector, and normalise per device — each compressor has its own signature, and a shared normalisation would make one machine look anomalous against another's baseline.

5. Choose the model with the labels you actually have. A small CNN classifier (two convolutional layers with 8 to 16 filters, then a dense head — illustrative sizes) needs labelled examples of each fault class. An autoencoder trained on healthy frames only learns to reconstruct normal vibration and flags whatever it reconstructs badly, which matches the pilot's reality: healthy data is abundant, fault labels are scarce. Design for the autoencoder first, with the CNN as the follow-up once seeded-fault data accumulates. Write the choice in your design document together with the condition that would flip it.

6. Write the int8 quantisation plan. Quantisation shrinks the model's weights from 32-bit floats to 8-bit integers so it fits edge memory and runs faster, at the cost of a small accuracy delta that you must measure, not assume. Plan post-training full-integer quantisation with a representative calibration set — a few hundred frames spanning all operating states (illustrative) — because calibration data that misses a state causes accuracy to collapse exactly where the model must work. Set a size budget (under 100 KB, illustrative) and an acceptance rule: the quantised model ships only if its evaluation metrics stay within a stated tolerance of the float model on your held-out sessions.

7. Define the success metrics before touching a training loop. The pilot's scorecard (illustrative targets, chosen to be argued with): recall of at least 0.9 on seeded faults; at most one false alert per device per week across the fleet; inference well under one second per window on the gateway; and a head-to-head rule — the spectral model must detect at least one fault class that the Lab 4 RMS-based detectors miss, otherwise the experiment concludes that classical detection is enough and the fleet stays simple. That last rule keeps the experiment honest: the alternative to a model is not nothing, it is the detectors you already trust.

8. Complete the classical-versus-deep decision table. For each criterion below, write which approach wins for *this* pilot and why; the answer key shows one defensible completion:

| Criterion | What to ask |
| --- | --- |
| Labels | do labelled fault examples exist, and can you seed them safely? |
| Compute | what runs on the gateway, and what does the model cost per window? |
| Interpretability | can you explain an alert to a technician in physical terms? |
| Drift | what happens when the compressor is replaced or ages? |
| Data volume | how many frames does each approach need to be useful? |
| Failure cost | what does a missed fault cost, and what does a false alarm cost? |

## Deliverables

- A one-page experiment design containing: the question, the data collection plan table (phase, duration, operating states, labels), windowing and spectrogram parameters with your arithmetic check, the model choice and its flip condition, the quantisation plan, and the metrics scorecard.
- The completed decision table with one sentence of justification per row.
- A leakage check written as a rule your future training script must obey (split by session).

## Checkpoint questions

> [!CHECKPOINT] Why start with an autoencoder trained on healthy data instead of a CNN classifier?
> Healthy frames are abundant while fault labels are scarce; an autoencoder learns normal reconstruction and scores departures from it, so it needs no fault examples, whereas a classifier is only as good as its rarest label.

> [!CHECKPOINT] Why does a spectrogram beat raw samples for periodic mechanical faults?
> Bearing and mounting faults live in specific frequency bands, so the spectrogram exposes them as stable patterns while raw samples bury the same information in thousands of nearly identical oscillations.

> [!CHECKPOINT] Why must the quantisation calibration set span every operating state?
> Calibration teaches the converter the value ranges it must represent; a set missing the defrost cycle produces a model that quietly degrades during defrost, which is precisely when the fleet is most sensitive.

> [!PITFALL] The accuracy that leaked
> Randomly shuffling overlapping frames into train and evaluation sets puts near-identical neighbours on both sides, and the evaluation score soars on knowledge that never leaves the training set. The trap is silent because every number looks wonderful. The fix is structural: cut the dataset into sessions, assign whole sessions to each side, and check that no window in evaluation is adjacent in time to a training window. If a model's evaluation score drops sharply when you fix the split, the earlier score was the lie.
