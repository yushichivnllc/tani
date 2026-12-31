edition: BUILD-DEPLOY-AND-PRESENT-v2 | artifact_class: WEB | task_type: BUILD | default_intent: none | intent_source: explicit | adapter: bundle | server_model: static | sub_mode: BUNDLE | deliverable_status: bundle | slide_count: n/a | asset_license_audit: pass | style_spec: v1 | style_fidelity: n/a | beauty_gate: n/a | beauty_score: n/a | regime: QUIET | render_path: n/a | review: 18p·6d·18pb·clean | ambiguity: scope | reasoning_confidence: 0.90 | lessons_active: 4 | lessons_applied: [L-001, L-002, L-003, L-004] | goal: Build app apk ( code file github action ) | date: 2026-12-31 | confidence: 0.90 | security: { hosting_cred_seen: no | admin_pass_seen: no | oauth_token_seen: no | rotate_advised: no }
# 12_REVIEW_LOG

BLUF
- Đã chạy đủ **18 lượt** cho **D=6**: `pass_budget = 3 × 6 = 18`, `remaining = 0`; lượt cuối là F fresh-eyes với 0 defect mới [E1-R/E2].
- Sáu defect đều có V1 retest, V2 regression và V3 adversarial; CI run **52987504883** đã build/upload APK thành công [E1-R].
- `review_status: clean` áp dụng cho sáu defect đã đăng ký; device install, web a11y và perf vẫn là GAP rõ ràng, không bị ẩn [E4].

total_passes: 18/18 · review_defects (D): 6 · pass_budget = 18 · review_status: clean

## Defect Registry
| D-ID | vị trí + rule | sev | fix | verify V1/V2/V3 | status |
| --- | --- | --- | --- | --- | --- |
| D-001 | workflow Setup Android SDK · setup-android v3 request deprecated `tools` package | P0 | dùng v4 + `packages: 'platform-tools'` | V1 ✓ run 52986042019 setup pass · V2 ✓ run 52986730161 build/sync pass · V3 ✓ action metadata/no-tools assertion | FIXED |
| D-002 | `package.json` + `scripts/build-apk.mjs` · dynamic API routes phá static export/manual trap | P0 | một Node entrypoint exclude/restore API directory | V1 ✓ local `build:apk` exit 0 · V2 ✓ normal build + CI static build · V3 ✓ exit-42 and missing-Next/nested-API restore tests | FIXED |
| D-003 | workflow JDK/SDK + `android/variables.gradle` · không khớp Capacitor 8 JDK 21/SDK 36 | P0 | Temurin 21, compile/target 36, platform/build-tools 36 | V1 ✓ run 52986730161 assembleDebug · V2 ✓ local normal/APK builds + config assertions · V3 ✓ old JDK/SDK/package attacks absent | FIXED |
| D-004 | spec drafts, `01_SITE_SPEC.md`, `03_PAGE_LAYOUTS.md`, receipts · header/identity/format/cross-file consistency | P1 | header đầu dòng, `org_token: Nguồn C`, 6-column tables, 8 reasoning fields, ≤3 lesson lines, honest receipts | V1 ✓ structural audit · V2 ✓ cross-file identity/receipt checks · V3 ✓ final fresh-eyes/full reread | FIXED |
| D-005 | workflow artifact upload + build summary · APK-only glob excluded SHA256SUMS; failure summary could imply artifact | P1 | upload `apk-output/*`; summary only on `success()` | V1 ✓ run 52987504883 upload/summary pass · V2 ✓ debug build/fingerprint regression pass · V3 ✓ glob/success-only adversarial audit | FIXED |
| D-006 | workflow `HAS_SIGNING` · only keystore base64 checked, incomplete signing secrets could fail release | P1 | require all four signing secrets before release step | V1 ✓ four-secret YAML/truth-table pass · V2 ✓ no-secret debug CI pass · V3 ✓ partial-secret truth-table/no-secret release-skip audit | FIXED |

## Review passes

Budget note: D-005/D-006 were found after pass 12; `D: 4→6`, `pass_budget: 12→18`, `remaining: 0→6` before passes 13–18 [E2].
| pass # | angle | n mới | D · budget · remaining | defect ids + vị trí | verify lớp / receipt |
| --- | --- | --- | --- | --- | --- |
| 1 | A COMPLETENESS | 0 | 4 · 12 · 11 | D-001…D-004 registry baseline | 22 checks: files, headers, BLUF, reasoning/lessons, Round-2, API restore, toolchain, assets, XML, identity, receipts |
| 2 | B CONSISTENCY | 0 | 4 · 12 · 10 | cross-file identity/toolchain | 24 checks + 14 lesson headers + receipt consistency + `git diff --check` |
| 3 | C CORRECTNESS | 0 | 4 · 12 · 9 | build/security/YAML | 24 checks + Node syntax + YAML/job + snapshot schema/order/91 rows + build/credential receipts |
| 4 | D ADVERSARIAL | 0 | 4 · 12 · 8 | failure-path/config attacks | 23 checks + missing-Next/spawn-error + nested API restore + deprecated package/JDK/SDK attacks |
| 5 | E REQUIREMENT-TRACE | 0 | 4 · 12 · 7 | GOAL → artifact | 24 checks + requested code/workflow/runbook + branch + no false deploy/Slides claim |
| 6 | F FRESH-EYES | 0 | 4 · 12 · 6 | fresh-eyes read | 27 checks + receipt honesty + actionable runbook read-through |
| 7 | A COMPLETENESS | 0 | 4 · 12 · 5 | full artifact reread | full 14-file reread + 22 automated checks; 0 new |
| 8 | B CONSISTENCY | 0 | 4 · 12 · 4 | full artifact reread | full 14-file reread + 24 automated checks; 0 new |
| 9 | C CORRECTNESS | 0 | 4 · 12 · 3 | full artifact reread | full 14-file reread + 24 automated checks; 0 new |
| 10 | D ADVERSARIAL | 0 | 4 · 12 · 2 | full artifact reread | full 14-file reread + 23 adversarial checks; 0 new |
| 11 | E REQUIREMENT-TRACE | 0 | 4 · 12 · 1 | full artifact reread | full 14-file reread + 24 requirement checks; 0 new |
| 12 | F FRESH-EYES | 0 | 4 · 12 · 0 | D-001…D-004 final sign-off | full 14-file reread + final structural/CI/artifact/receipt checks; 0 new |
| 13 | A COMPLETENESS | 0 | 6 · 18 · 5 | D-005/D-006 registry | full 14-file reread + 22 checks + increased-budget completeness |
| 14 | B CONSISTENCY | 0 | 6 · 18 · 4 | artifact/checksum/summary | full 14-file reread + 24 checks + artifact path consistency |
| 15 | C CORRECTNESS | 0 | 6 · 18 · 3 | CI/signing correctness | full 14-file reread + 24 checks + YAML + 16-case truth table + CI success |
| 16 | D ADVERSARIAL | 0 | 6 · 18 · 2 | artifact/signing attacks | full 14-file reread + 23 checks + glob/summary attacks + no-secret release skip |
| 17 | E REQUIREMENT-TRACE | 0 | 6 · 18 · 1 | latest GOAL/artifact trace | full 14-file reread + 24 checks + latest runbook/artifact trace |
| 18 | F FRESH-EYES | 0 | 6 · 18 · 0 | D-001…D-006 final sign-off | full 14-file reread + final structural/CI/artifact/receipt checks; 0 new |

## Known gaps and regression
- `KNOWN-DEFECTS`: none open within D-001…D-006 [E1-R].
- `GAP`: Android device install/smoke, local artifact ZIP download, web a11y and perf are not measured [E4].
- Regression check: normal build, APK static build, CI `assembleDebug`, XML/YAML, snapshot and credential scans pass [E1-R/E1-R-LOCAL].
- CI receipt: run **52987504883** `SUCCESS`; artifact `t-anime-apk` id **18338174144**, size **4,457,137 bytes**, not expired [E1-R].

REASONING_SUMMARY
Câu hỏi thật: Review có chứng minh được từng defect đã sửa bằng ba lớp độc lập không?
Cách chia: registry → 18 lượt theo A–F → V1/V2/V3 → final F.
Giả thuyết: H1 đủ 18 lượt nếu không phát sinh defect mới; H2 đóng defect chỉ bằng lời bị loại [E2].
Kiểu suy luận: [D] từ CI/local receipts; [E4] cho phần chưa có device evidence.
Tự bác bỏ: Nếu CI vẫn fail hoặc spec audit tìm lỗi mới, D và budget phải tăng, không được đóng cho đủ số [E3].
Đổi kết luận nếu: có receipt mới hoặc defect regression.
Độ tin: 0.90.
Điểm mù: runtime Android và web a11y/perf chưa đo [E4].

LESSONS_APPLIED
- L-001: exclude/restore API routes → D-002 verify.
- L-002: không dùng deprecated setup package → D-001 verify.
- L-003/L-004: toolchain theo generated Capacitor config → D-003 verify.

### 3 phương án Round-2
1. Nếu CI còn fail ở tương lai: mở defect mới, tăng budget và không ký clean.
2. Nếu có device receipt: bổ sung smoke/adversarial cases.
3. Nếu spec có lỗi mới: ghi D-ID mới trước khi tiếp tục.
