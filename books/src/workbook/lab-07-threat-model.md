# Lab 7 — Threat-Model the Cold Chain

**Objective.** Produce the pilot's first written threat model: an inventory of assets and entry points, a STRIDE worksheet with one countermeasure per threat category, a per-device credential design enforced by broker ACLs, and PDPA data-minimisation decisions for the pilot's most tempting data sources. The deliverable is a document you can defend — which controls you adopt, which risks you accept, and why.

**Prerequisites.** Labs 2 and 6 complete (you know the topic scheme and the embed surface). The main text's security chapter is useful background; this lab stands alone.

**Estimated time.** 2 hours, mostly writing.

**Materials.** Your Lab 2 topic table; your Lab 6 host page; the device list; a fresh document to serve as the threat model. A local Mosquitto instance if you want to test the ACL excerpt.

## Steps

1. List the assets and why each matters. A threat model is a document, not a vibe, and it starts with what is worth stealing or breaking. For the pilot: sensor data (temperature histories carry compliance and commercial value), device credentials (the keys that let a device speak), the detectors and their tuning (thresholds encode weeks of your Lab 4 effort), the broker (every message flows through it), the dashboards (where humans act) and the audit trail (the school's evidence of diligence).

2. List the entry points that reach those assets: a physical serial or USB port on each device; the Wi-Fi link between device and network; the broker's TCP listener; the cloud ingest API; the update channel for firmware and configuration; and, since Lab 6, the host page that embeds the app. Write each entry point beside the assets it can reach.

3. Walk STRIDE across the entry points and fill the worksheet. STRIDE is a mnemonic for six threat categories — Spoofing, Tampering, Repudiation, Information disclosure, Denial of service, Elevation of privilege — and the discipline is to ask, per category, whether a credible attack exists here and what one countermeasure would be. One defensible worksheet row per category (illustrative, written for this pilot):

| Category | Pilot threat | One countermeasure |
| --- | --- | --- |
| Spoofing | a laptop on staff Wi-Fi publishes fake store-room humidity to mask a real excursion | per-device credentials; the broker authenticates every publisher |
| Tampering | serial access to fridge-01's Pi edits the detector limits to hide warm fridges | signed configuration and images, verified on the device |
| Repudiation | after an excursion, nobody will say who silenced compressor alerts | append-only audit log of acknowledgements with identity and time |
| Information disclosure | sniffed Wi-Fi traffic reveals delivery patterns and operating hours | TLS on every hop; no staff identifiers anywhere in telemetry |
| Denial of service | a flood of garbage connections starves real publishers at the broker | connection limits, per-client quotas, network segmentation |
| Elevation of privilege | a compromised dashboard container reaches the broker's admin interface | firewall rules and least-privilege ACLs separating admin from dashboards |

4. Design per-device credentials and enforce least privilege at the broker. Every device authenticates with its own credential — never a shared fleet secret — and the broker's access control list (ACL) grants each identity exactly the topics its job needs: write to its own telemetry and status topics, read its own command topic. Mosquitto expresses this in an ACL file; the fridge-01 entry reads:

```ini
user fridge-01
topic write campus/marina-college/fridge-01/telemetry
topic write campus/marina-college/fridge-01/status
topic read campus/marina-college/fridge-01/cmd
```

   Write the equivalent entries for the other devices (the pattern substitution `%u` in place of the device name is worth knowing: one templated rule covers the fleet). Then write the credential practice: long random per-device secrets stored on the device, never committed to the repository, rotated each term (illustrative schedule), with revocation tested by deliberately breaking one device and confirming the broker refuses it while the rest keep flowing.

5. Make the PDPA data-minimisation decisions. The Personal Data Protection Act (PDPA) is Singapore's baseline law for the collection, use and disclosure of personal data, overseen by the Personal Data Protection Commission (PDPC); read the PDPC's current guidance for compliance work. The engineering habit that satisfies most obligations at once is minimisation — collect what a decision consumes, nothing more. Apply it to the items proposed for the pilot (illustrative decisions, argued in the answer key):

| Proposed data item | Decision | Reason |
| --- | --- | --- |
| temperature, humidity, vibration | collect | each channel serves a named goal from Chapter 1 |
| door open or closed events | collect | explains excursions without identifying anyone |
| staff badge ID nearest the fridge | reject | joins telemetry to people; enables staff monitoring |
| CCTV in the kitchen | reject | no goal needs it; costly to govern |
| technician name in maintenance notes | pseudonymise | store the work-order ID, not the person |

   Add retention to the same table's spirit: raw telemetry kept 30 days, alert and audit records kept one school year (illustrative), both shorter than forever and both tied to the purpose that justified collection.

6. Update the model with what you built in Lab 6. The host page is a new entry point, and the app's embed API replies to state requests with a wildcard target origin — a finding worth writing down. Record the mitigation you already implemented (origin validation in the host) and one you have not yet (origin checking inside the app), marked as accepted risk or backlog item. A threat model that never mentions what you actually shipped is theatre.

7. Close with the accept-decision table: for each STRIDE row, decide mitigate (done in this lab), accept (with the reason a school pilot tolerates it) or monitor (a detection you will add). The output of threat modelling is decisions you can defend, and the table is where you defend them.

## Deliverables

- The asset and entry-point inventories, each with a one-line justification.
- The completed STRIDE worksheet table with pilot-specific threats.
- The per-device credential matrix and the Mosquitto ACL entries for all five identities.
- The PDPA minimisation table with your decisions and reasons, plus retention periods.
- The accept-decision table distinguishing mitigate, accept and monitor.

## Checkpoint questions

> [!CHECKPOINT] Why give every device its own credential instead of one shared fleet secret?
> With per-device credentials a leak or a compromised device is revocable without touching the fleet, and the broker can enforce least privilege per identity; a shared secret makes every device impersonate every other device the moment it leaks.

> [!CHECKPOINT] Which STRIDE category does a shared credential undermine first?
> Spoofing: the credential no longer identifies a device, so any holder can publish as any device; repudiation collapses with it, because nothing binds an action to an identity.

> [!CHECKPOINT] Why is door-state telemetry acceptable while badge-correlated presence is not, under PDPA?
> Door state describes an asset and attaches to no person, so it stays outside personal-data obligations; joined with badge data the same stream can reasonably identify who entered a room, at which point consent, purpose limitation and retention duties attach.

> [!PITFALL] The dashboard that quietly becomes staff monitoring
> The pilot collects door events to explain food-safety excursions. Months later someone asks a helpful-sounding question: which staff member is nearest the fridge when it is left open? The moment badge, roster or access-control data joins telemetry, a food-safety system becomes a performance-monitoring system without anyone deciding to build one — a purpose-limitation failure and a trust failure in one step. Hold the line in the threat model: every data item lists the decision it serves, and a new purpose requires a new, explicit decision, not a spare join in a query.
