# Lab 8 — Pilot to Production Runbook

**Objective.** Write the rollout runbook that turns the pilot into an operable production system: choose a canary batch, define objective rollout gates and rollback triggers, build the OTA (over-the-air) update checklist, and plan the fleet KPI dashboard the facilities team will actually review. The pilot's fleet is small — six assets today, and a template worth writing because the same document scales to the campuses that follow (illustrative scale: 40 devices across three sites).

**Prerequisites.** Labs 4 and 7 complete: you need the tuning records (including the driftK decision) and the threat model, because a runbook inherits both.

**Estimated time.** 2 hours of writing, plus a 30-minute tabletop at the end.

**Materials.** The device inventory; your Lab 4 observation and tuning tables; your Lab 7 threat model and credential matrix; a versioned document in the repository, next to the code it operates on.

## Steps

1. Decide what the rollout ships. A production rollout is not "install everything everywhere"; it is a specific change — here, the Lab 4 tuning update (including the raised driftK for fridge-01) plus the new CO2 monitor profile from Lab 6 — applied to a fleet in stages. Write the change, the artifacts (firmware or configuration files with versions), and the two human roles involved: the deployer who stages it and the on-call engineer who watches it.

2. Choose the canary batch deliberately. The canary is the small, watched first group that absorbs the rollout's surprises. Choose one device per class rather than several of one kind: fridge-01 (thermal, the device whose tuning changed) plus the CO2 monitor (the new device type) for a 48-hour soak (illustrative duration). A single-class canary misses class-specific failures — a gateway-side change that only breaks vibration handling sails past two fridges but is caught instantly by the compressor. Write down who watches the canary and on what schedule, because an unwatched canary is just a slow fleet-wide rollout.

3. Define the rollout gates: objective checks that must pass before the next stage begins. Gates are agreed before anyone is tired:

| Gate | Metric | Threshold (illustrative) |
| --- | --- | --- |
| stability | unexplained device restarts | 0 during the soak |
| completeness | readings received versus expected | at least 99 per cent |
| precision | alerts confirmed actionable by human review | at least 80 per cent |
| chatter | guard alerts on healthy telemetry | within the Lab 4 recorded rate |
| commands | unacknowledged commands | 0 |

4. Define the rollback triggers: pre-committed conditions that halt the rollout and revert to the previous version, no discussion required. Recommended triggers (illustrative): three or more unexplained restarts on one device within an hour; ingest completeness below 95 per cent; alert precision below 50 per cent on human review; or any integrity anomaly such as duplicate records surviving the dedup check. Each trigger names the action (halt, revert, notify) and its owner. The point of writing triggers down is that at 02:00 the on-call engineer executes a decision made by a rested team, instead of negotiating with hope.

5. Build the OTA checklist. Updates are the riskiest routine operation a fleet performs, so the checklist carries the security and safety rules from the threat model: every image is cryptographically signed and verified on the device before installation (the tampering countermeasure); the rollout advances canary, then 25 per cent, then 100 per cent (illustrative staging), each stage held for its soak; devices report their installed version on the status topic so the fleet view never guesses; and the kill switch — a pre-authorised, documented procedure for halting the campaign mid-rollout — is tested on the canary, not discovered during an incident. Include power-failure safety in the design: a device that loses power mid-install must boot the previous version, which is what verify-then-activate or dual-partition schemes provide.

6. Plan the fleet KPI dashboard. Weekly operations run on a handful of numbers, each with a source and a review threshold (illustrative):

| KPI | Source | Review threshold |
| --- | --- | --- |
| device uptime | status topic heartbeats | at least 99 per cent weekly |
| ingest lag (95th percentile) | ingest counters | under 30 seconds |
| alerts per device-day with precision | alert feed plus human review | investigate any drift |
| unexpected power events | status topic | 0 |
| storage headroom | broker and gateway metrics | at least 20 per cent |
| OTA campaign success | version reports | 100 per cent on completed campaigns |

   Pair the dashboard with a cadence: a weekly operations review of the KPIs, and a monthly tuning review that revisits the Lab 4 records — false positives, missed anomalies, threshold changes — so the detectors keep earning their keep.

7. Rehearse the runbook with a tabletop exercise. Walk the team through one plausible scenario — fridge-02's credential appears in a public repository — and have each person state what they would actually do: revoke the credential at the broker, confirm the ACL refused the reconnection, check what the impostor published, and record the incident in the audit log. Every gap the exercise surfaces — a permission nobody pre-granted, a step nobody owns — becomes a runbook fix the same day. Rehearsal converts the document from paper into muscle memory.

## Deliverables

- The runbook document, versioned in the repository, containing: the change description, the canary choice with rationale, the gate table, the rollback trigger list with owners, the OTA checklist, and the KPI dashboard plan with review cadence.
- The tabletop transcript with the gaps found and the runbook amendments made in response.

## Checkpoint questions

> [!CHECKPOINT] Why run a canary batch before a percentage rollout?
> The canary exposes class-specific failures on a small, closely watched subset, so the blast radius of a bad artifact is one fridge and one monitor instead of the whole fleet; the percentage stages then scale what has already survived a soak.

> [!CHECKPOINT] What makes a rollback trigger objective rather than a judgement call?
> It is a pre-agreed measurable condition with a threshold, an action and a named owner, written down before the rollout when nobody is tired; judgement calls made mid-incident drift towards hoping the problem heals itself.

> [!CHECKPOINT] Why must OTA images be signed and verified on the device itself?
> Transport security ends at the device's edge; the tampering threat model row attacks the update file on its way in, so the device must verify the signature before installation, not trust the network that delivered it.

> [!PITFALL] The runbook that lives in someone's head
> The most dangerous runbook is the one that exists only as the senior engineer's habits: it works until that person is on leave, and then a routine update becomes an improvisation. Write the runbook down, version it next to the code, and rehearse it — including the kill switch, which must be a pre-authorised procedure with permissions already granted, not a request that starts with asking someone for access. An unrehearsed kill switch is a rumour; a rehearsed one is a control.
