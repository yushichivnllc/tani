edition: BUILD-DEPLOY-AND-PRESENT-v2 | artifact_class: WEB | task_type: BUILD | default_intent: none | intent_source: explicit | adapter: bundle | server_model: static | sub_mode: BUNDLE | deliverable_status: bundle | slide_count: n/a | asset_license_audit: pass | style_spec: v1 | style_fidelity: n/a | beauty_gate: n/a | beauty_score: n/a | regime: QUIET | render_path: n/a | review: 18p·6d·18pb·clean | ambiguity: none | reasoning_confidence: 0.78 | lessons_active: 4 | lessons_applied: [L-001, L-002, L-003, L-004] | goal: Build app apk ( code file github action ) | date: 2026-12-31 | confidence: 0.78 | security: { hosting_cred_seen: no | admin_pass_seen: no | oauth_token_seen: no | rotate_advised: no }
# 10_DESIGN_REVIEW

BLUF
- Review tập trung vào thay đổi mới: Capacitor config, Android resources, static export và CI; UI web gốc được preserve [E1].
- Không tuyên bố Design Review 20/20, Taste/Responsive ≥75 hoặc perf budgets vì chưa có device/browser runtime evidence [E4].
- Đây là GAP có chủ đích, không phải điểm bịa để đạt checklist [E2].

## 20 mục §10.5 — trạng thái trung thực
| # | Mục | Trạng thái |
| --- | --- | --- |
| 1 | một h1 | inherited web UI; not re-certified [E4] |
| 2 | không nhảy heading | inherited; not re-certified [E4] |
| 3 | landmarks + skip-link | inherited; not re-certified [E4] |
| 4 | body contrast ≥4.5:1 | tokens present; render contrast not measured [E4] |
| 5 | large UI ≥3:1 | not measured [E4] |
| 6 | focus-visible | inherited; not re-certified [E4] |
| 7 | target ≥44×44 | not measured on Android [E4] |
| 8 | label/autocomplete | not applicable to new wrapper; web not re-certified |
| 9 | aria-invalid/describedby | not applicable to new wrapper; web not re-certified |
| 10 | ARIA live | inherited; not re-certified [E4] |
| 11 | màu không phải tín hiệu duy nhất | inherited; not re-certified [E4] |
| 12 | reduced motion | inherited; not re-certified [E4] |
| 13 | alt text | existing `<img>` usage preserved; not re-certified [E1/E4] |
| 14 | no XS horizontal overflow | GAP: device test pending [E4] |
| 15 | XS/SM journey | GAP: device test pending [E4] |
| 16 | nav no dead-end | static routes exist; runtime nav not tested [E1-R-LOCAL/E4] |
| 17 | hierarchy checks | not run on render [E4] |
| 18 | craft floor/components × states | wrapper states documented; web 8×9 not re-certified [E4] |
| 19 | Taste/Responsive/Style Fidelity | not scored; no user image ref, fidelity n/a [E4] |
| 20 | LCP/CLS/INP | GAP: perf unmeasured [E4] |

## Wrapper-specific checks
- `appId`, `appName`, `webDir`, `androidScheme` khớp `capacitor.config.ts` [E1].
- Launcher/splash resources exist and XML parses [E1-R-LOCAL].
- Static export contains 10 pages + 404 and snapshot [E1-R].
- No third-party logo/font was downloaded for Android art; PIL geometric art is generated locally [E1: `scripts/generate-android-art.py`].

## Scores
`Taste: not scored [E4] · Responsive: not scored [E4] · Style Fidelity: n/a (no IMAGE) · Perf: unmeasured [E4]`.

REASONING_SUMMARY
Câu hỏi thật: Có thể ký Design Review 20/20 cho wrapper không?
Cách chia: wrapper static checks → inherited web UI → runtime gaps → honest score.
Giả thuyết: H1 static checks đủ cho phần mới; H2 suy ra a11y/perf từ source bị loại vì không phải runtime evidence [E2].
Kiểu suy luận: [D] từ file/resource checks [E1-R-LOCAL]; [E4] cho unmeasured criteria.
Tự bác bỏ: Nếu device test pass, nhiều mục inherited có thể được nâng lên; hiện chưa có receipt [E3].
Đổi kết luận nếu: có browser/Android runtime và measurement.
Độ tin: 0.78.
Điểm mù: toàn bộ visual/a11y/perf runtime [E4].

LESSONS_APPLIED
- L-001: preserve UI thay vì sửa để đạt điểm [E1].
- L-002: verify toolchain separately from design score [E1].
- L-003: ghi GAP thay vì bịa số [E2].

### 3 phương án Round-2
1. Chạy Lighthouse trên static bundle và Android emulator.
2. Thêm automated a11y/overflow tests.
3. Đánh giá lại 20 mục sau khi có render receipt.
