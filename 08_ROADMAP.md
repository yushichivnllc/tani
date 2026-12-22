## [08_ROADMAP.md] — summary

DEFAULT_UX staged rollout, five stages in two-week sprints (assumes 2 cross-functional person-weeks per sprint; not staffing commitment). Dependencies and owner are proposed; dates start only after approval. No user-facing implementation beyond the small accessibility patch has been deployed.

| Stage / sprint | Deliverable / demo | Dependencies and accountable role | Acceptance / gate | Rollback trigger |
| --- | --- | --- | --- | --- |
| 1 / weeks 1–2 | Baseline and keyboard player/search fixes; demo search and direct + embed | Engineering + accessibility reviewer; inventory and security triage | Unit/build/lint, keyboard smoke, named controls, record baseline; triage critical/high | Core playback/search fails or keyboard regression |
| 2 / weeks 3–4 | Safe proxy and bounded resolver, updated dependencies; demo timeout/invalid cases | Security engineer, Stage 1 fixtures | Redirect, private IP, concurrency, size, timeout tests; advisory triage | Normal provider access fails or security regression |
| 3 / weeks 5–6 | Theme/token and Settings contrast; demo five styles in light/dark | Design + frontend, screenshot baseline | Theme matrix, 200% zoom, no media recolor; preserve theme-specific shapes | Any selected theme loses legibility or user accent |
| 4 / weeks 7–8 | Downloads/ranking and reader recovery; demo local-only history and snapshot | Frontend + content owner, data-contract review | Empty/error/retry, label provenance, non-destructive local migration tests | Lost favorites/history or false freshness |
| 5 / weeks 9–10 | Image/music immersive accessibility and release readiness | QA + product; prior stages stable | Device/AT matrix, real-provider smoke, signed-off rollback drill and measured performance | Core task completion fails or incident threshold exceeded |

### Migration and rollback

Do not alter existing `tanime_*` keys or remove tracked `out/` until deployment and schema ownership confirmed. For future schema migration: validate old value, copy to versioned backup, write new envelope atomically where feasible, read back, then retain backup for ≥30 days (proposed), never clear user storage on rollback. Back up app artifacts and environment configuration through the deployment platform; exclude secrets and user local data from logs. Test direct and embed, ranking fallback, novel proxy and user preferences before promotion.

Rollback below is a **template**, not an executed deployment; `<release-id>` must be replaced with the platform's immutable prior artifact, and commands depend on the actual platform. It avoids `git reset` or deleting user data. No five-minute guarantee has been measured.

```sh
#!/bin/sh
set -eu
# Operator: use the deployment platform to redeploy the prior immutable artifact.
# Example contract only; replace deployctl with the actual approved CLI.
: "${PREVIOUS_RELEASE:?Set previous known-good immutable release ID}"
deployctl release promote "$PREVIOUS_RELEASE"
deployctl release status "$PREVIOUS_RELEASE"
# Smoke-test public home and all three API endpoints using approved test fixtures.
```

Before running, verify platform command semantics and authorization; if unsupported, use documented platform UI. Rollback does not undo localStorage migrations; use backwards-compatible readers and a separately tested recovery path. Time from decision to restored service must be rehearsed and recorded, not assumed.

### Self-critique and open verification

The audit is source-based with one presumed historic reference, not a user study or visual regression. The image sample colors do not demonstrate rendered contrast. No actual screen-reader, mobile, touch, orientation, latency, live-provider, security exploit, privacy-law, license, deployment or field performance test was performed. Audit counts reflect npm's database at execution, not exploitability. Estimates and targets require owners and measured denominators. 27 unit tests do not imply coverage. Runtime hosting, cohort size and rollout tooling remain unknown. Fixes made locally passed a production build but still need browser tests and review before release.
