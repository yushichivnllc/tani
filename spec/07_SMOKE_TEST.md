edition: BUILD-DEPLOY-AND-PRESENT-v2 | artifact_class: WEB | task_type: BUILD | default_intent: none | intent_source: explicit | adapter: bundle | server_model: static | sub_mode: BUNDLE | deliverable_status: bundle | slide_count: n/a | asset_license_audit: pass | style_spec: v1 | style_fidelity: n/a | beauty_gate: n/a | beauty_score: n/a | regime: QUIET | render_path: n/a | review: 18p·6d·18pb·clean | ambiguity: none | reasoning_confidence: 0.84 | lessons_active: 4 | lessons_applied: [L-001, L-002, L-003, L-004] | goal: Build app apk ( code file github action ) | date: 2026-12-31 | confidence: 0.84 | security: { hosting_cred_seen: no | admin_pass_seen: no | oauth_token_seen: no | rotate_advised: no }
# 07_SMOKE_TEST

BLUF
- Bundle smoke đã kiểm 7/7 public static artifacts trong Android assets và snapshot 91 entries [E1-R-LOCAL].
- Không có admin backend nên S8–S15 thuộc nhánh admin/runtime được ghi `n/a`, không giả vờ đạt 15/15 [E1/E4].
- CI đã build/upload APK thành công ở run 52987504883 [E1-R]; runtime trên thiết bị Android vẫn là GAP [E4].

## §16.8 adapted for BUNDLE
| # | Kiểm | Kết quả | Receipt / lý do |
| --- | --- | --- | --- |
| S1 | `/` có `T-ANIME` và `Nguồn C` | PASS [E1-R-LOCAL] | `android/app/src/main/assets/public/index.html` |
| S2 | `/images` | PASS [E1-R-LOCAL] | `images/index.html` tồn tại |
| S3 | `/loop` | PASS [E1-R-LOCAL] | `loop/index.html` tồn tại |
| S4 | `/music` | PASS [E1-R-LOCAL] | `music/index.html` tồn tại |
| S5 | `/novel` | PASS [E1-R-LOCAL] | `novel/index.html` tồn tại |
| S6 | `/ranking` | PASS [E1-R-LOCAL] | `ranking/index.html` tồn tại |
| S7 | `/search` | PASS [E1-R-LOCAL] | `search/index.html` tồn tại |
| S8 | admin login form | n/a — không có admin route [E1] | route table |
| S9 | sai mật khẩu | n/a | không có admin auth |
| S10 | đúng mật khẩu/session | n/a | không có admin auth |
| S11 | dashboard có session | n/a | không có dashboard |
| S12 | dashboard không session | n/a | không có dashboard |
| S13 | logout/session | n/a | không có session |
| S14 | credential + security audit | PASS cho static bundle [E1-R-LOCAL] | 133 files scanned, 0 plaintext credential candidates; manifest có INTERNET/SafeBrowsing |
| S15 | 5 fail/rate limit | n/a | không có admin auth endpoint |

## Static snapshot receipt
`api/anime-ranking`: valid JSON, `entries.length = 91`, `freshness = "snapshot"` [E1-R-LOCAL]. Đây là kiểm file, không phải HTTP 200 từ WebView.

## Mở
`CI APK receipt: run 52987504883 SUCCESS + artifact t-anime-apk [E1-R]. GAP: no Android device/emulator HTTP/DOM receipt [E4].`

REASONING_SUMMARY
Câu hỏi thật: Smoke test nào có thể chứng minh thật cho một static APK bundle?
Cách chia: static file checks → snapshot schema → admin n/a → runtime gap.
Giả thuyết: H1 file existence đủ cho bundle preflight; H2 gọi đó là smoke 15/15 đầy đủ bị loại [E2].
Kiểu suy luận: [D] từ local file reads [E1-R-LOCAL]; [E4] cho device behavior.
Tự bác bỏ: Nếu WebView không phục vụ extensionless `/api/anime-ranking`, ranking sẽ lỗi dù file tồn tại; cần runtime test [E3].
Đổi kết luận nếu: có emulator/CI device receipt.
Độ tin: 0.84.
Điểm mù: MIME type và CORS trên WebView chưa đo [E4].

LESSONS_APPLIED
- L-001: API routes phải được restore sau static build → assertion trong CI và local build.
- L-002: toolchain mismatch phải được sửa trước khi retest APK → JDK 21.
- L-003: không gán 15/15 khi có n/a → kết quả được ghi theo phạm vi bundle.

### 3 phương án Round-2
1. Thêm emulator smoke cho `/ranking/` và snapshot fetch.
2. Thêm CI artifact chứa APK và SHA256SUMS để người dùng tải.
3. Nếu thêm admin sau, khôi phục đầy đủ S8–S15.
