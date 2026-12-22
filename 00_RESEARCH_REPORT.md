## [00_RESEARCH_REPORT.md] — summary

Evidence-based baseline for DEFAULT_UX. Scope is source at base `6365399544b4365c5607f584b15bbd8e9850fbb1` plus this working-tree accessibility patch; no production telemetry or user study. See `ASSUMPTION_LOG.md`. Captured 2026-12-18 UTC; upstream timestamps may disagree.

| Research category | Evidence / finding | Implication |
| --- | --- | --- |
| Product | `app/layout.tsx:5-7` Vietnamese anime/movie product, also books, images and music | Prioritize a coherent multi-media shell. |
| Audience | Vietnamese language in `app/layout.tsx:12`; actual demographics unknown | Research assistive-tech and mobile users; do not infer size. |
| Architecture | App Router pages `app/`, client components `components/`, utilities `lib/`; three server routes `app/api/` | Server runtime required; do not deploy as static-only without redesign. |
| Dependencies | `package.json`, `package-lock.json`; Next 15, React 19 | Pin and regularly review vulnerable packages. |
| Setup | Node v22.22.3, npm 10.9.8; `npm ci`; `.env.example:1` has APP_URL placeholder | Reproduce in clean CI; environment necessity not verified. |
| Delivery | `next.config.ts:4-9` strict mode, build ignores lint, type errors fail; no `output: export` | README static export claim is stale; `out/` contains 34 tracked files and may mislead deployment. |
| Tests | 9 files under `tests/`; 27/27 Node tests passed, 0 failed; no coverage measurement | Unit success is not browser, integration, or coverage proof. |
| Build | `npm run build` passed baseline in 32 s elapsed; 13.4 s compilation; lint skipped; home first-load JS 316 kB, shared 102 kB | Target bundle investigation; these are Next build estimates, not field transfer or performance metrics. |
| Lint | `npm run lint`: 0 errors, 22 warnings | Make CI explicit; resolve warnings progressively. |
| Security | `npm audit` on installed lockfile: 71 advisories (5 critical, 29 high, 35 moderate, 2 low), includes tooling and transitive packages; direct Next critical, direct cheerio high and postcss high | Triage reachability and compatible fixed versions; do not equate advisories to confirmed exploits. |
| Interfaces | Movie API `lib/api.ts:1-6,178-220`; ranking fetch timeout and fallback `app/api/anime-ranking/route.ts:12-27`; novel proxy `app/api/novel/route.ts:3-37` | Monitor provider failures and clearly label stale content. |
| Persistence | Browser localStorage keys for profile, favorites, history, downloads, searches `lib/store.tsx:207-240` | No cross-device guarantee; errors and migrations need explicit UX. |
| Maintainability | Tracked TS/TSX 9,511 lines; CSS 1,240 lines; `HeroPlayer.tsx` 1,293 and `app/novel/page.tsx` 1,486 lines before this patch | Split by behavior after regression coverage. Counts include tracked generated output only if matching extensions. |
| Community / governance | GitHub API: 0 stars, 0 forks, issues disabled, no license metadata, no open PRs or releases at capture; no root LICENSE/CONTRIBUTING/CHANGELOG/SECURITY found | Usage, contributors, legal rights, release policy unknown; establish ownership and license. |
| UX indicators | 463 six-digit hex occurrences in `app components lib`, 16 `style={{` occurrences in app/components; regex counts, not unique tokens or rendered elements. `components/Header.tsx:145,166` clickable divs; player icon labels absent at baseline | Audit semantics and focus; migrate tokens without recoloring media. |
| Operations | No `.github` files discovered; no observed CI or monitoring configuration | Production SLAs, deployment owner and incident data unknown. |

**Documentation discrepancy:** `README.md:7-19` states KKPhim while `lib/api.ts:1-6` uses Nguồn C; README also describes static export while build reports dynamic API routes. `out/` tracked artifacts are not proof of current deployment.

**Actual patch:** named core direct-player controls and search input, improved slider keyboard visibility and disabled/named carousel buttons. Verified TypeScript, 27 unit tests and production build after patch; browser accessibility not yet verified. Evidence and recommendations elsewhere distinguish baseline from patch. No metrics on conversion, accessibility conformance, user counts or real-world speed are available. External references: [Next build](https://nextjs.org/docs/app/guides/building), [WCAG 2.2](https://www.w3.org/TR/WCAG22/).
