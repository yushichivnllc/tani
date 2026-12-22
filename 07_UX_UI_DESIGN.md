## [07_UX_UI_DESIGN.md] — summary

7B follows 7A (`06_FUNCTIONAL_DESIGN.md`). Proposals do not override the user's page-specific music, image, reader, square-theme and player constraints. No prototypes or rendered visual comparisons made; before is source evidence, not a screenshot.

### Five screen before/after specifications

| Screen | Before: source evidence | Proposed after and acceptance |
| --- | --- | --- |
| Home/search | Clickable results are divs `components/Header.tsx:145,166`; input label added in this patch | Keep compact left-aligned field and square Blue Byte; results become links, focus indicator visible; keyboard user searches, selects and returns without trap; empty and error states differ. |
| Movie | Native control names partially absent baseline `components/HeroPlayer.tsx:919-960`; patch names core controls | Preserve 16:9 player, direct Tani controls and embed fallback; discoverable previous/next/list, stable control visibility on keyboard focus, large target areas; show retry and provider limitation. |
| Downloads | Existing searchable local-history panel `components/DownloadPanel.tsx:51-81` | Keep avatar access, themed list and thumbnail; clearer file-vs-history explanation, empty and no-results states, delete confirmation and focus restoration. No false offline guarantee. |
| Ranking | Current A–Z label and per-card fallback `app/ranking/page.tsx:85-102` | Immediately show list with theme colors; retain truthful compact source/freshness and order in accessible context without restoring removed introductory hero/section; keep actionable retry and image placeholder. |
| Image | Flashcard route `app/images/page.tsx` | Full-screen dark canvas, large rounded image, tap/keyboard next and visible exit; bars hidden; failed image is skipped or retryable with announcement. Preserve artwork colors. |
| Reader | Reader `app/novel/page.tsx`; TTS user constraint | Tatsu/Mihon-style bars without comment, one sentence bold lime, accessible speech state, preserve context and reading position on exit/re-entry. |
| Music | Music route `app/music/page.tsx` | Preserve 16:9 video, home pill and two small list/shuffle circles; no menu bar or centered-card regression; add accessible names and keyboard access. |
| Settings | Categories, theme, accent and menu size `components/SettingsPanel.tsx:63-96` | Group Appearance, Playback, Accessibility and Data with clear descriptions; show input values and resets, preserve selected theme identity; custom accent warning based on actual token pairing. |

### Token diff: baseline → proposed

| Token / property | Baseline evidence | Proposed contract | Validation |
| --- | --- | --- | --- |
| Blue Byte accent | `#003b79`, `lib/interface-style.ts:15` | Keep per-theme customizable accent; retain navy/cream hierarchy | Compute actual rendered pairs, including user accents. |
| Reference paper | Screenshot sample `#eeeee6` at (10,100) | Candidate only, not mandated app value | Screenshot under same color profile. |
| Reference navy | Screenshot sample `#012a58` at (35,150) | Candidate for text/line | Sample pair 12.22:1 only; cannot extrapolate. |
| Radius | Blue Byte scoped reset `app/globals.css:1170-1182` | Square themes remain square; rounded image flashcard is explicit page exception | Visual regression in five themes × two modes. |
| Focus | Several custom focus styles, some removed at baseline | Visible high-contrast 2px indicator as design goal; do not rely on hue alone | Keyboard plus computed contrast by theme; WCAG 2.4.13 is AAA. |
| Target | Existing mix 36–44px e.g. `components/HeroPlayer.tsx:820-825` | Aim ≥44×44 CSS px without changing icon size | Measure bounding boxes, spacing and WCAG exceptions. |
| Density | menu sizes 68/76px header and 56/64px bar `app/globals.css:720-725` | Honor user-selected size and safe areas | 320–1440px, 200% zoom, landscape tests. |
| Motion | `lib/store.tsx:24` preference | Disable nonessential transitions for reduced motion | OS and app preference tests. |
| Media color | Artwork has source color; video filters `lib/video-settings.ts:1-3` | Apply chosen filter to player only; never recolor poster gallery globally | Screenshot check reset, PiP/fullscreen caveats. |

### Interaction details

1. Search result must be native link with meaningful title; Escape closes popup and returns focus to search, arrow navigation only if full combobox semantics are implemented. No invented keyboard behavior should replace browser defaults.
2. Dialogs: focus enters title or first relevant control, Tab remains within modal, Escape closes, focus returns to opener; don't remove entered state on accidental dismissal.
3. Empty states name the object and next action; error states explain cause when known and offer retry; `aria-live` announces results without repeating decorative text.
4. Player direct failure shows retry + provider option; embed cannot promise custom controls or pixel-perfect filters, so users retain the provider's interface.
5. Contrast target: at least 4.5:1 normal text and 3:1 large text; graphical control indicators 3:1 where applicable. These are acceptance criteria, not current measurements.
6. Validate at 320, 375, 768 and 1440 CSS px, 200% zoom, light/dark × five themes, keyboard, screen reader, reduced motion and touch; capture baseline and after screenshots.
7. Existing patch uses labels and focus-within; this does not itself establish accessible conformance.

### Content and state matrix

| State | Search | Player | Local download history |
| --- | --- | --- | --- |
| Loading | Status, no stale response replaces newer query | Announce buffering without stealing focus | Synchronous local read or clear progress |
| Empty | “Không tìm thấy kết quả” and edit query | No playable episode, return to list | Explain no history and where downloads appear |
| Failure | Retry same query | Retry direct or switch provider if available | Explain storage denial, preserve session |
| Success | Keyboard-reachable result links | Named stateful controls | Searchable entries, safe removal |

**Research to validate:** five moderated sessions including at least two assistive-technology users is a suggested minimum, not an achieved sample or statistically representative study. Observe task completion and errors, record consent, keep no content metadata without need. Compare completion time and usability against baseline before setting outcome targets.
