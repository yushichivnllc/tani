## [04_FAILURE_MODES.md] — summary

Failure modes are proposals unless explicitly marked otherwise. They cover network, upstream, API, security, storage, playback, accessibility, mobile, performance, privacy, deployment, concurrency and content.

| ID | Class | Trigger | Expected mitigation / recovery | Verification |
| --- | --- | --- | --- | --- |
| F01 | Network | Nguồn C offline | Timeout/error and retry; preserve state | Mock timeout |
| F02 | Upstream data | Malformed catalogue | Reject invalid records, retain valid ones | Fixture bad JSON/schema |
| F03 | API | Ranking 12s timeout | Label cache/snapshot; never imply live | Force 504, cold and warm |
| F04 | Security | Redirect to private address | Block each hop and resolved private network | Adversarial redirect tests |
| F05 | Security | Resolver huge list | Limit body/items/concurrency with 4xx | Over-limit and timeout tests |
| F06 | Storage | localStorage quota/blocked | UI warning; keep in-memory session | Deny setItem |
| F07 | Storage | Bad saved JSON/version | Validate, recover, backup before migration | Corrupt fixture |
| F08 | Playback | Direct HLS fails | Offer embedded fallback and retry | Mock HLS fatal |
| F09 | Playback | Embed-only server | Explain provider controls and limits | Embed-only fixture |
| F10 | A11y | Keyboard cannot reach result | Native interactive elements, focus return | Tab/Enter/Space E2E |
| F11 | A11y | Icon control unnamed | Accessible name with state | Accessibility-tree assertions |
| F12 | UI | Poster 404 | Show title + placeholder | Broken image fixture |
| F13 | Mobile | Orientation lock rejected | Remain usable in portrait | iOS/Android manual |
| F14 | Performance | Large home bundle on slow mobile | Measure LCP/INP; split on evidence | Lighthouse simulated, field later |
| F15 | Privacy | Third-party proxy sees requested URL | Disclose and minimize third-party requests | Network inventory review |
| F16 | Deploy | Static host serves old out/ | Use server deployment and smoke API routes | Staging smoke endpoints |
| F17 | Concurrency | Out-of-order searches | Cancel/version requests | Controlled delayed responses |
| F18 | Accessibility | Custom accent reduces contrast | Show warning and reset without blocking | Test token pair calculator |
| F19 | Recovery | Release regression | Redeploy previous known-good artifact | Timed rollback drill |
| F20 | Content | Ranking A–Z mistaken for score | Expose order and date in context | Content comprehension test |

No failure injection, penetration test, live-provider availability test, rollback timing, or browser accessibility audit was performed in this turn. Redirect issue F04 is a risk based on implementation, not an assertion of exploitability.
