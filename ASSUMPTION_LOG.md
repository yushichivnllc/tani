## [ASSUMPTION_LOG.md] — summary

All assumptions remain open until independently validated; repeated where consequential in each deliverable. No user question was asked.

| ID | Assumption / uncertainty | Impact | Validation / fallback |
| --- | --- | --- | --- |
| A1 | Prior HEY shop JPEG is intended reference; no new uniquely identified image | Visual direction may be wrong | Compare with intended reference when available; avoid replacing existing designs. |
| A2 | Empty goal means DEFAULT_UX | Prioritize accessibility, clarity and reliability | Review stated product goal when supplied. |
| A3 | RICE reach, impact, confidence and effort are estimates | Ordering is indicative | Obtain analytics, capacity and research; security can override. |
| A4 | Stages consume two cross-functional person-weeks per two-week sprint | Timeline not commitment | Confirm actual staffing and dependencies. |
| A5 | Deployment platform supports a server runtime | API routes require it | Confirm hosting; static-only cannot provide routes unchanged. |
| A6 | Prior immutable artifact can be redeployed | Rollback template might not work | Confirm platform commands, rehearse and time rollback. |
| A7 | External APIs and licenses permit intended usage | Product and compliance risk | Confirm terms, rights, availability and ownership. |
| A8 | Current unit tests are useful regression evidence | No UI or coverage conclusion | Add browser and integration coverage; measure explicitly. |
| A9 | Screenshot JPEG color samples approximate intent | Visual mismatch and contrast risk | Measure original assets and rendered UI. |
| A10 | Browser localStorage is device-local, not guaranteed durable | User data may be lost | Test blocked/quota/migration and offer recovery. |
| A11 | Server redirect behavior may enable unsafe destinations | Security risk is unconfirmed | Threat-model and test all redirects/DNS; don't claim exploit. |
| A12 | No live traffic, user demographics or telemetry were available | Impact and performance unknown | Obtain consent-based aggregated baselines. |
| A13 | Source line references may shift due to patch | Reproducibility | Use base commit for baseline and current working tree for patch. |
| A14 | Package audit includes dev and transitive findings | Total overstates any single runtime risk | Evaluate advisory paths, versions and deployed exposure. |
| A15 | Today's date is 2026-12-18 UTC despite repository commit timestamps in the future | Temporal inconsistency | Treat Git metadata as recorded, not evidence of today's date. |
| A16 | `deployctl` is a placeholder, not a known installed tool | Rollback script cannot run unchanged | Replace with verified platform CLI; test first. |
