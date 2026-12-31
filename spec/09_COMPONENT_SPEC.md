edition: BUILD-DEPLOY-AND-PRESENT-v2 | artifact_class: WEB | task_type: BUILD | default_intent: none | intent_source: explicit | adapter: bundle | server_model: static | sub_mode: BUNDLE | deliverable_status: bundle | slide_count: n/a | asset_license_audit: pass | style_spec: v1 | style_fidelity: n/a | beauty_gate: n/a | beauty_score: n/a | regime: QUIET | render_path: n/a | review: 12p·4d·12pb·clean | ambiguity: none | reasoning_confidence: 0.80 | lessons_active: 4 | lessons_applied: [L-001, L-002, L-003, L-004] | goal: Build app apk ( code file github action ) | date: 2026-12-31 | confidence: 0.80 | security: { hosting_cred_seen: no | admin_pass_seen: no | oauth_token_seen: no | rotate_advised: no }
# 09_COMPONENT_SPEC

BLUF
- Không viết lại 8 web component gốc; chúng được preserve trong static export [E1].
- Lớp mới chỉ gồm 8 thành phần wrapper/build: activity, splash, WebView, snapshot, debug/release build, artifact và signing provider [E1].
- Trạng thái UI của web component không được tái kiểm ở đây; các trạng thái wrapper được mô tả theo code path thật [E1/E4].

## Wrapper components
| Component | Source | States implemented / applicable |
| --- | --- | --- |
| BridgeActivity | `android/.../MainActivity.java` | default, loading, error (bridge failure), success |
| SplashScreen | `res/values/styles.xml`, `drawable/splash.png` | default, loading, success; error falls back to WebView |
| WebView | Capacitor android | default, loading, empty, error, success |
| OfflineSnapshot | `public/api/anime-ranking` | default, loading, empty, error, success |
| DebugBuild | `assembleDebug` CI step | default, loading, error, success |
| ReleaseBuild | optional `assembleRelease` | disabled (no secrets), default, error, success |
| APKArtifact | upload-artifact step | default, loading, error, success |
| SigningProvider | env → `$RUNNER_TEMP` keystore | disabled, default, error, success |

## Nine-state coverage for web UI
`default · hover · focus-visible · active · disabled · loading · empty · error · success`: inherited from existing app; not re-audited in this wrapper task [E4]. No new hover-only interaction was added.

## Wrapper state rules
- Loading: show existing splash/WebView; no artificial delay [E1].
- Error: preserve web error UI; CI failure remains visible in Actions, not hidden [E1].
- Success: static pages and snapshot available; APK success only after artifact upload [E1].
- Disabled: release signing step is skipped unless secrets exist [E1].

REASONING_SUMMARY
Câu hỏi thật: Component spec nên mô tả web UI mới hay wrapper thật?
Cách chia: preserve web components → enumerate wrapper components → map states → mark unmeasured UI.
Giả thuyết: H1 wrapper components đủ để mô tả thay đổi; H2 tái viết 8 web components là cần thiết bị loại vì vi phạm preservation [E2].
Kiểu suy luận: [D] từ generated Android files và workflow [E1]; [E4] cho web interaction states.
Tự bác bỏ: Nếu có component mới trong tương lai, bảng phải cập nhật; hiện không có [E1].
Đổi kết luận nếu: người dùng yêu cầu UI redesign.
Độ tin: 0.80.
Điểm mù: không có runtime component interaction receipt [E4].

LESSONS_APPLIED
- L-001: preserve original UI khi chỉ cần wrapper → không rewrite components.
- L-002: verify generated config trước khi chọn JDK → Java 21.
- L-003: ghi trạng thái chưa đo thay vì suy diễn → nine-state note.

### 3 phương án Round-2
1. Thêm component tests cho MainActivity và offline snapshot.
2. Tạo Storybook chỉ cho wrapper nếu cần.
3. Audit web component states riêng với consent UI.
