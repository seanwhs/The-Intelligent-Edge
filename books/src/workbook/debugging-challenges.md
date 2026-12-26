# Six Debugging Challenges

Each challenge below describes a real failure from a system built like the pilot: one symptom, one tempting but wrong first hypothesis, and the evidence you should collect before touching code. Work them with the labs' tools — the simulator's determinism, the detector walkthroughs, the manifest exports — and resist fixing anything until you can state what the evidence proves. Every challenge is solvable with the material in Labs 0 to 8; the worked answer key at the end of the workbook walks each one to its root cause, but reading it first only robs you of the detective work.

## Challenge 1 — The Door That Opens Itself

**Symptom.** Overnight, the facilities feed shows dozens of fridge-01 door-open events. Nobody was in the kitchen after 19:40, and the door latch checks out mechanically. The event count on humid nights is roughly triple the count on dry ones (sample data from one week's log), and each phantom event looks byte-identical to a real one.

**The misleading first hypothesis.** The debounce window is too short, so contact bounce is multiplying each real press into several events; shorten `bounce_time` and the ghosts will go away. The team burns an afternoon tuning the bounce constant and the ghosts survive every value, including one so long that genuine quick openings start disappearing.

**Evidence to collect.** Log the raw GPIO level at high frequency for one hour with the door contact physically disconnected from the switch but still wired to the header, and count the edges. Record the same hour with the input explicitly tied to a defined logic level, and compare edge counts. Note wiring length, humidity and time of day alongside every phantom edge, and check whether the internal pull-up was actually enabled in code, not just intended.

## Challenge 2 — The Alarm That Fires at Breakfast

**Symptom.** Every weekday around 07:30, minutes after the monitoring service restarts, the alert feed reports a temperature excursion on fridge-01 that no probe or thermometer confirms. The kitchen staff have learned to ignore it, and the same pattern has appeared on every device since the fleet restart was scheduled.

**The misleading first hypothesis.** The morning kitchen warm-up genuinely heats the fridges — compressors cycle harder at opening time, so the detector is correctly reporting a small real excursion. The team spends a day cross-checking a standalone thermometer against the feed and finds nothing: the fridge is steady while the alerts continue, always within the first minutes after a restart.

**Evidence to collect.** Align alert timestamps against service restart times rather than clock times, and count how many alerts fall within the first dozen samples after any restart, morning or otherwise. For one restart, replay the same stream into a freshly constructed detector and an aged one side by side, and print each detector's sample counter, running variance and fired flag for the first fifteen ticks. Compare the running variance at the moment of firing against its value an hour later.

## Challenge 3 — The Second Spike That Vanished

**Symptom.** Two spikes hit fridge-02 within a minute of each other during a compressor start. The feed caught the first and said nothing about the second, whose peak was actually larger (sample data: 8.9 against the first's 8.3). The auditor reviewing the excursion asks the question nobody wants to answer: what else has the feed missed?

**The misleading first hypothesis.** The second spike was smaller than the first, or landed between samples and was smoothed away by the 10-second sampling. The team re-runs the raw capture and confirms both spikes are fully present in the stored readings with the second one larger, so the sampling explanation dies — and the detector itself becomes the suspect.

**Evidence to collect.** For the stored window around the two spikes, print the rolling window's mean, standard deviation and computed z-score at each tick, and mark which readings each statistic included. Compare the z-score of the first spike against the z-score of the second when it arrived, then recompute the second spike's z-score against a window that excludes the first. Note how long each spike's influence survives inside the 30-sample history.

## Challenge 4 — The Compressor That Aged Gracefully

**Symptom.** Over three weeks the compressor's mean vibration reading climbs from 2.4 towards 3.1 mm/s (sample data from the pilot's trend charts), the daily rhythm stays smooth, and not a single alert fires: every per-sample detector stays quiet, every closed window looks ordinary, and the weekly KPI review shows nothing unusual. The climb is discovered by hand during a maintenance visit, when the technician remarks that the machine has been running rough all term.

**The misleading first hypothesis.** The detectors are too insensitive, so the fix is to lower k until the climb trips them. Lowering k to 2 does make the trend visible — and simultaneously floods the feed with false alerts on every healthy device, because the same sensitivity now fires on ordinary noise. The fleet is no better off than before, and the team is about to conclude that detection is impossible.

**Evidence to collect.** Plot the EWMA baseline alongside the raw stream over the three weeks and observe how tightly the baseline hugs the drifting signal. For each week, compute the rolling window's standard deviation and confirm the climb never looks anomalous against a window that has absorbed the drift. Then do the guard arithmetic: convert the observed climb into a slope per sample, and compare it with the slope that the window's drift guard can even see — four slope-sigmas. The gap between those two numbers is the size of the blind spot, and it tells you which layer of the system must own this fault.

## Challenge 5 — The History That Doubled

**Symptom.** After a broker maintenance window, fridge-01's stored history for the affected hour contains each reading twice: identical values, identical timestamps, identical sequence numbers. Charts jag at the duplicated points, the day's record count is 1,440 instead of 720 (sample data), and the storage count for that device runs double its peers for weeks until someone notices.

**The misleading first hypothesis.** The device double-published. The team captures the device's outbound traffic during the next reconnect and sees each reading transmitted once — QoS 1 retransmission produces a duplicate delivery at the broker, which is exactly what the delivery guarantee promises, so the duplicate is born downstream of the wire, not on it.

**Evidence to collect.** Take the stored records for the affected hour and inspect their keys or primary identifiers: are duplicates stored under distinct storage slots or the same one? Replay the capture into the ingest path twice on purpose and count stored records after each pass. Check whether the ingest step checks for an existing deviceId and sequence pair before appending, and whether the storage layer's write operation replaces or blindly adds on a repeated key.

## Challenge 6 — The Store That Promised Everything

**Symptom.** A learner's dashboard shows a healthy live chart, the counters at the top of the page update every second, and the anomaly feed scrolls — yet the persistence page reads zero stored records, and after an hour of running there is still nothing to export from storage. Refreshing the page restores nothing; the data exists only until the tab closes.

**The misleading first hypothesis.** Storage is broken — the adapter falls back to memory in this browser, or IndexedDB is blocked by privacy settings. The team checks the storage chip, confirms it reports the persistent mode rather than the fallback, opens the browser's storage inspector, and finds the database present and empty. Whatever is failing, it is failing silently inside an apparently successful write.

**Evidence to collect.** In the write path, check whether the code awaits each write before counting, or fires the write and reads the count immediately afterwards — and in which order those two operations actually run. Trigger one deliberate quota failure (store a payload far larger than the limit) and observe whether the rejection surfaces anywhere or disappears. Log the resolved value of every write call for one minute, then compare the number of resolved promises against the count the page displays.
