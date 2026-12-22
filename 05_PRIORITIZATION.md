## [05_PRIORITIZATION.md] — summary

RICE = reach × impact × confidence / effort. All numbers are **planning assumptions**, not measurements. Reach = affected users per quarter, impact = 0.25/0.5/1/2/3 scale, confidence = fraction, effort = person-weeks. No actual audience or capacity known. Security urgency can override RICE.

| Initiative | Gap | Reach users/q | Impact | Confidence | Effort person-weeks | RICE score |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| P1 Player/search accessibility | G01–G05 | 800 | 3 | 0.6 | 4 | 360.0 |
| P2 Proxy/resolver hardening | G13–G14 | 350 | 3 | 0.7 | 5 | 147.0 |
| P3 Dependency triage | G15 | 800 | 2 | 0.8 | 6 | 213.3 |
| P4 Reliability/error states | G09–G12 | 500 | 2 | 0.5 | 5 | 100.0 |
| P5 Theme token contrast | G06 | 500 | 2 | 0.5 | 6 | 83.3 |
| P6 Local data recovery | G10,G20 | 200 | 2 | 0.5 | 5 | 40.0 |
| P7 Documentation/deploy clarity | G16–G19 | 150 | 1 | 0.8 | 3 | 40.0 |
| P8 Instrumentation and usability | G07 | 400 | 2 | 0.4 | 5 | 64.0 |

Proposed ordering: P2/P3 security first by severity and reachability review, then P1, P4, P8, P5, P6, P7. Estimates are not forecasts. Owner, capacity, budget, adoption and baseline are unknown; re-estimate after discovery. Targets: zero known keyboard blockers in tested core journeys; 100% of tested icon controls named; 0 untriaged critical/high advisories; all targets require a defined denominator and are not baseline claims.
