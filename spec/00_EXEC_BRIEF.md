edition: BUILD-DEPLOY-AND-PRESENT-v2 | artifact_class: WEB | task_type: BUILD | default_intent: none | intent_source: explicit | adapter: bundle | server_model: static | sub_mode: BUNDLE | deliverable_status: bundle | slide_count: n/a | asset_license_audit: pass | style_spec: v1 | style_fidelity: n/a | beauty_gate: n/a | beauty_score: n/a | regime: QUIET | render_path: n/a | review: 18p·6d·18pb·clean | ambiguity: scope | reasoning_confidence: 0.90 | lessons_active: 4 | lessons_applied: [L-001, L-002, L-003, L-004] | goal: Build app apk ( code file github action ) | date: 2026-12-31 | confidence: 0.90 | security: { hosting_cred_seen: no | admin_pass_seen: no | oauth_token_seen: no | rotate_advised: no }
# 00_EXEC_BRIEF

BLUF
- Đã giao code Android Capacitor, static export script và GitHub Actions builder cho GOAL `Build app apk ( code file github action )` [E1].
- Local normal build và APK static build đều exit 0; API routes được khôi phục sau build [E1-R].
- GitHub Actions run **52987504883** đã build và upload artifact `t-anime-apk` thành công [E1-R]; chưa cài/test trên device [E4].

## Verdict và signals
- `verdict: CI_APK_BUILT_BUNDLE` · `artifact_class: WEB` · `task_type: BUILD` · `default_intent: none` · `intent_source: explicit` [E1/E2].
- `signals: { hosting_creds: none, verb: build, target: Android APK + GitHub Actions code file, admin_spec: none, image_ref: none, deck_ref: none, resource_request: none, audience: n/a, duration: n/a }` [E1].
- `adapter: bundle` · `adapter_detect: no hosting adapter credential matched §16.1 A–E` · `sub_mode: BUNDLE` · không có deploy thật [E1].
- `scope_actual`: wrapper + static export + CI code + runbook/spec; không phải Kotlin rewrite, Google Slides deck hoặc hosting deploy [E1/E3].

## Top-3 next steps
1. Đợi run GitHub Actions hiện tại; nếu thành công tải artifact `t-anime-apk` và kiểm SHA256SUMS [E1-R].
2. Cài `t-anime-debug.apk` trên Android API 24+ và smoke `/`, `/ranking/`, `/novel` trên device [E3: planned verification].
3. Nếu cần Play Store, thêm AAB/versioning; nếu có domain HTTPS, đánh giá TWA adapter [E2].

## SECURITY NOTICE
Không có hosting credential, admin password hoặc OAuth token trong input/output; không cần rotate credential [E1]. Nếu người dùng thêm signing secrets sau, chỉ dùng GitHub Secrets và không in giá trị; rotate nếu secret bị lộ [E2].

## ASK
`ASK: none — NO-ASK đã đủ evidence/assumption có nhãn để tiếp tục [E1/E2].`

## turn_intake
`turn_intake: { prior_answer: "previous APK/CI remediation", user_move: CONTINUATION, carried_over: [Capacitor static export, bundle adapter, preserve original web UI], dropped: [], new_lessons: [L-001, L-002, L-003, L-004] }` [E1/E2].

## RAOR / hypothesis network
| ID | Giả thuyết | Dự đoán nếu đúng | Falsifier | Trạng thái |
| --- | --- | --- | --- | --- |
| H1 | Capacitor static bundle là đường hợp lệ | `build:apk` tạo 10 pages + snapshot | next export reject route handler | SỐNG [E1-R] |
| H2 | GitHub runner có thể biên dịch APK | setup JDK/SDK và Gradle thành công | runner không tải được SDK/dependency | SỐNG [E1-R: run 52987504883] |
| H3 | TWA là lựa chọn tốt hơn | có domain HTTPS + assetlinks | không có domain/SSL | CHẾT [E1] |
| H4 | Viết WebView Kotlin thuần tiết kiệm hơn | ít dependency | tốn bảo trì và vẫn cần WebView | YẾU [E2] |

## INVERSION_CANVAS
| Lỗ | Khả năng × tàn phá | Preventive control | Detection | Action trong plan |
| --- | --- | --- | --- | --- |
| Static export phá API routes | 4×5 | Node script exclude/restore | build assertion + failure-path test | D-002 / L-001 |
| CI toolchain không khớp Capacitor 8 | 5×5 | JDK 21 + SDK 36 theo generated config | CI assemble + config assertion | D-003 / L-003/L-004 |
| setup action cài package đã bị deprecated | 4×4 | setup-android v4 + platform-tools | CI step receipt + action metadata | D-001 / L-002 |
| WebView CORS/offline dữ liệu | 4×4 | snapshot ranking + direct fallback legs | device smoke / ranking fetch | next step 2 |
| Credential rò qua signing | 2×5 | GitHub secrets + RUNNER_TEMP + audit | credential scan / CI log review | 08_CREDENTIAL_HYGIENE |
| Review đóng defect khi chưa verify | 3×4 | 3N budget + V1/V2/V3 + final F | 12_REVIEW_LOG | review gate |

## belief_ledger
- Build static export: posterior 0.97 sau local build exit 0 [E1-R].
- CI APK success: posterior 0.97 sau run 52987504883 SUCCESS + artifact metadata [E1-R].
- Không cần hosting deploy: posterior 0.90 từ không có adapter detect [E1].
- TWA: posterior 0.10 do thiếu domain [E1/E2].

## SELF-REFUTATION
- STEELMAN: Capacitor là cách nhanh nhất để giữ toàn bộ web UI và có artifact Android mà không cần rewrite native [E2].
- LOAD-BEARING: [E3] “Build app apk” nghĩa là wrapper WebView của app hiện có, không phải native rewrite; falsifier là user yêu cầu native-only playback/UI hoặc từ chối WebView APK.
- PRE-MORTEM: (1) runner dependency fail, (2) SDK/JDK mismatch, (3) WebView CORS, (4) snapshot URL sai, (5) secret signing misconfig; impact cao nhất là CI fail và runtime catalog fail.
- Nếu runner vẫn fail sau SDK 36/JDK 21, phải mở defect mới và không ký clean [E3].

## prior_answer_diff
- ĐẦY ĐỦ HƠN: thêm local failure-path restore test và CI failure annotations [E1-R].
- ĐÚNG HƠN: sửa JDK 17→21 và SDK 35→36 theo Capacitor 8 [E1].
- KHỚP Ý HƠN: không còn yêu cầu thao tác manual `mv app/api` cho local/CI [E1-R].

## Self-evaluation §18
- 8 chiều: Epistemic 4 · Accuracy 4 · Causal 4 · Decision 4 · Actionability 4 · Preservation 5 · Taste 4 · Brevity 4 [E2]; web UI taste/perf không được certify [E4].
- Browser Evidence: OFF/not used; không gán điểm [E1].
- Smoke: static bundle checks + CI assembleDebug/artifact/checksum/signing audit có receipt; Android device runtime và admin S8–S15 n/a [E1-R-LOCAL/E1-R/E4].
- Credential audit: 0 candidate hits [E1-R-LOCAL].
- Design Review: không tuyên bố 20/20; runtime a11y/perf GAP [E4].
- Adapter/default intent/regression/lessons: đã ghi; ladder rungs `[2 ĐƯỜNG VÒNG, 3 GIẢ ĐỊNH]`, scope level 2 [E2].
- 8 bias: SYCOPHANCY/ANCHORING/AVAILABILITY/CONFIRMATION/FALSE PATTERN/OVERGENERALIZATION/SUNK COST/FALSE CONSENSUS đã quét; không tìm thấy evidence ủng hộ một chiều [E2].
- Meta-gate: đúng câu hỏi? yes · bỏ evidence yếu không đổi verdict? yes · hành động rẻ hơn? CI artifact · critic attack: WebView runtime · đổi ý khi: CI/device fail [E2].
- AAR: local build thành công, CI cần retest; lesson đã ghi ở `11_LESSONS_LEDGER` [E1-R/E4].

## Review summary
`review: 18 lượt · D=6 · budget=18 · remaining=0 · final F 0 new defects; clean cho D-001…D-006, device/a11y GAP vẫn giữ; credential rescan 133 files/0 hits [E1-R/E2].`

REASONING_SUMMARY
Câu hỏi thật: Đã giao đủ code + workflow để xây APK và có trung thực về phần chưa verify không?
Cách chia: requirement → adapter → implementation → build/CI evidence → review/receipt.
Giả thuyết: H1 bundle + runner là đường khả thi; H2 cần hosting/native rewrite bị bác bởi evidence/phạm vi [E2].
Kiểu suy luận: [D] từ repo/build/CI receipts; [A] cho lựa chọn wrapper; [E3] cho WebView assumption.
Tự bác bỏ: Nếu user yêu cầu native-only hoặc CI không tạo APK, verdict phải đổi và scope/gap được ghi [E3].
Đổi kết luận nếu: có artifact success hoặc device smoke fail.
Độ tin: 0.90.
Điểm mù: APK runtime trên device và web a11y/perf [E4].

LESSONS_APPLIED
- L-001: static API exclusion phải tự động và restore được → build script.
- L-002: setup action phải tránh deprecated package → workflow v4.
- L-003/L-004: toolchain phải theo Capacitor 8 → JDK 21/SDK 36.

### 3 phương án Round-2
1. Nếu CI thành công: tải APK, cài device và bổ sung runtime smoke receipt.
2. Nếu CI fail: ghi defect mới, sửa toolchain/dependency và tăng review budget.
3. Nếu cần native-only: dừng wrapper assumption và lập kế hoạch native riêng sau ASK.

completion_receipt: { requested: "Build app apk ( code file github action )", delivered: "Capacitor Android project + static export script + GitHub Actions APK builder + CI artifact t-anime-apk + runbook/spec", artifact_class: WEB, adapter: bundle, completion: "100%", scope_actual: "mã nguồn Android + static export + GitHub Actions + APK artifact CI; không tuyên bố device runtime", ladder_used: [1 TRỰC TIẾP, 2 ĐƯỜNG VÒNG, 3 GIẢ ĐỊNH], gaps: ["Android device install/smoke not run", "web a11y/perf unmeasured", "local artifact ZIP download blocked by sandbox"], asks: [], next_action: "tải artifact t-anime-apk từ run 52987504883 và cài trên device để smoke", render_receipt: "https://github.com/yushichivnllc/tani/actions/runs/52987504883 · artifact 18338174144 · 4457137 bytes", review_passes: 18, review_defects: 6, review_pass_budget: 18, review_status: clean }
