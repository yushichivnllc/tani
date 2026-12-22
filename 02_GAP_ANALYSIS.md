## [02_GAP_ANALYSIS.md] — summary

20 prioritized evidence-based gaps; 12/20 are UX/UI/accessibility. Severity is a proposed triage, not observed frequency. Items G02–G05 have a narrow source patch, not validated full fixes.

| ID | Area | Baseline observation | Evidence | Mitigation |
| --- | --- | --- | --- | --- |
| G01 | UX/a11y | Clickable search-result div is not natively keyboard interactive | components/Header.tsx:145,166 | Use links/buttons, keyboard tests |
| G02 | UX/a11y | Direct player baseline controls lack names | components/HeroPlayer.tsx:919-960 | Names added in patch; verify with screen reader |
| G03 | UX/a11y | Baseline slider was visually hover-dependent | components/HeroPlayer.tsx:895-960 | Focus-visible added; verify controls remain visible |
| G04 | UX/a11y | Carousel baseline icon buttons lacked names and true disabled state | components/HeroCarousel.tsx:80-90 | Patched; exercise keyboard and boundaries |
| G05 | UX/a11y | Header search baseline lacked persistent programmatic label | components/Header.tsx:116-127 | Patched; test accessible name |
| G06 | UX/a11y | Color overrides can reduce legibility | components/SettingsPanel.tsx:85-96 | Validate foreground/background dynamically with reset |
| G07 | UX/a11y | No measured screen-reader or keyboard journey | tests/ | Run full keyboard and NVDA/VoiceOver pass |
| G08 | UX/a11y | Ranking denotes A–Z list rather than ranked score | app/ranking/page.tsx:88 | Keep truthful labeling; select ranked provider only when licensed |
| G09 | UX/a11y | Image failure can hide artwork | app/ranking/page.tsx:97-99 | Fallback exists; measure image success and retain accessible text |
| G10 | UX/a11y | Downloads are local history, not offline library | components/DownloadPanel.tsx:56-57 | Keep clear copy; validate delete confirmation |
| G11 | UX/a11y | Embedded provider controls cannot be fully customized | components/HeroPlayer.tsx:1106-1108 | Clearly disclose provider controls, retry direct stream |
| G12 | UX/a11y | No tested mobile rotation / fullscreen matrix | components/HeroPlayer.tsx | Test iOS/Android, graceful fallback |
| G13 | Security | Novel proxy validates initial host then follows redirects | app/api/novel/route.ts:24-37 | Validate each redirect, DNS/private IP and response size; threat-model |
| G14 | Security | Resolver fans out unbounded URL array | app/api/yt-resolve/route.ts:16-31 | Limit input count/body, concurrency, timeout and abuse |
| G15 | Engineering | 71 npm advisories need triage | package-lock.json | Prioritize reachability, test compatible updates |
| G16 | Operations | Build skips lint | next.config.ts:5-9 | Run lint separately in CI |
| G17 | Docs | README source and deployment obsolete | README.md:7-19 | Update to Nguồn C and server deployment |
| G18 | Engineering | Large player and reader concentrate complexity | components/HeroPlayer.tsx; app/novel/page.tsx | Extract state machines after behavior tests |
| G19 | Delivery | Tracked out/ appears stale | out/; next.config.ts | Confirm deployment owner; remove only via planned migration |
| G20 | Privacy | Local usage and external providers lack documented retention/policy | lib/store.tsx:207-240 | Publish privacy/data-flow statement and controls |

P0: G13–G15 pending security review, G01–G05 for critical accessibility; P1: G06–G12, G16, G20; P2: G17–G19. User impact, cost and prevalence remain unknown until measured. See failure matrix and roadmap.
