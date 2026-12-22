## [06_FUNCTIONAL_DESIGN.md] — summary

Functional design (7A) precedes visual treatment. These are proposed behaviors except where explicitly described as existing. Shared rules: provide loading, empty, error, retry, offline and success states where applicable; no silent loss of local data; 44×44 CSS px target preferred, WCAG 2.2 AA minimum 24×24 with exceptions ([W3C](https://www.w3.org/WAI/WCAG22/quickref/)).

| Flow | Preconditions / action | Expected behavior and acceptance |
| --- | --- | --- |
| Search | Type query, choose result | Keyboard and touch can reach each result; Enter navigates; loading, no matches, network error + retry differentiated; focus remains predictable. |
| Watch | Choose episode with direct or embed URL | Prefer same-episode direct stream, fallback to provider embed if direct fails; disclose limits; never silently switch episode/language. |
| Controls | Play, seek, change volume, episodes, fullscreen | All controls named and keyboard operable; announce dynamic state; seek has visible focus; unsupported orientation remains usable. |
| Downloads | Open avatar → Đã tải xuống | Search local metadata, open movie, confirm removal of history only; explain this neither deletes downloaded files nor guarantees offline playback. |
| Ranking | Open list, inspect order | List appears directly; identify A–Z and snapshot/cached state; missing poster has name and fallback; do not claim score ranking. |
| Reader | Open book and TTS | Sentence-only bold lime highlight, preserve progress; recovery if source fails; screen reader remains usable. |
| Images | Tap central image | Advance flashcard; provide named keyboard alternative; hide bars in immersive mode and provide discoverable exit. |
| Music | Open playback | 16:9 video and compact return/list/shuffle controls; embed limitations clear; no global bars in immersive layout. |
| Settings | Select theme, accent, video filters, menu size | Persist per device; reset defaults; validate contrast; filters don't recolor unrelated media; iframe controls may be affected. |
| Storage | Block writes or corrupt local data | Keep session functional and warn; do not overwrite unrecoverable data without user confirmation; recovery/export planned. |

**Data contract proposals:** preserve existing `tanime_*` keys until versioned migration; new records use `{version, data}` with validation, backup and no destructive migration on parse errors. No schema migration implemented. For API response safety limit bytes and validate each redirect; body limits require deployment-layer review. Audit event design must be opt-in, aggregate, avoid content and identifiers; no telemetry currently established.
