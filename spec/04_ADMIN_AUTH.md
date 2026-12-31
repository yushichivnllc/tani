edition: BUILD-DEPLOY-AND-PRESENT-v2 | artifact_class: WEB | task_type: BUILD | default_intent: none | intent_source: explicit | adapter: bundle | server_model: static | sub_mode: BUNDLE | deliverable_status: bundle | slide_count: n/a | asset_license_audit: pass | style_spec: v1 | style_fidelity: n/a | beauty_gate: n/a | beauty_score: n/a | regime: QUIET | render_path: n/a | review: 12p·4d·12pb·clean | ambiguity: none | reasoning_confidence: 0.88 | lessons_active: 4 | lessons_applied: [L-001, L-002, L-003, L-004] | goal: Build app apk ( code file github action ) | date: 2026-12-31 | confidence: 0.88 | security: { hosting_cred_seen: no | admin_pass_seen: no | oauth_token_seen: no | rotate_advised: no }
# 04_ADMIN_AUTH

BLUF
- App hiện có không có admin route, đăng nhập, session hoặc form quản trị; APK chỉ đóng gói web công khai [E1: `app/`, `capacitor.config.ts`].
- Vì vậy không tạo admin password, hash, CSRF token hoặc credential file; không có credential nào được yêu cầu từ người dùng [E1].
- §16.4 và §16.11 được ghi là `n/a` cho bundle này thay vì bịa một hệ thống đăng nhập [E2].

## Phạm vi và bằng chứng
| Mục | Kết luận | Bằng chứng |
| --- | --- | --- |
| Admin routes | Không có trong route table | `find app -maxdepth 3` chỉ thấy 7 public page và 3 API route [E1] |
| Admin credentials | Không nhận/không lưu | GOAL không chứa credential; không có `.env` mới [E1] |
| Session/cookies/CSRF | Không áp dụng cho static WebView bundle | `output: 'export'` chỉ tạo static assets [E1-R] |
| Future admin | Nếu thêm sau phải dùng argon2id/bcrypt, HttpOnly Secure SameSite=Strict cookie, CSRF và rate limit | Yêu cầu §16.4, không phải tính năng đã triển khai [E2] |

## Admin hash tests T1–T8
| Test | Trạng thái |
| --- | --- |
| T1 verify true | n/a — không có admin auth |
| T2 grep 0 plaintext | pass cho credential inputs đã biết; không có admin password [E1] |
| T3 sai mật khẩu | n/a |
| T4 đúng mật khẩu/session | n/a |
| T5 hết hạn 2h | n/a |
| T6 thiếu CSRF | n/a |
| T7 5 fail/rate limit | n/a |
| T8 logout destroys session | n/a |

REASONING_SUMMARY
Câu hỏi thật: Có cần triển khai admin authentication cho APK không?
Cách chia: rà route → rà credential input → xác định phạm vi §16.4 → ghi trạng thái kiểm thử.
Giả thuyết: H1 không cần admin vì app là catalog công khai; H2 bịa auth để đạt checklist bị loại [E2].
Kiểu suy luận: [D] từ route tree và static export [E1-R]; [E4] cho hành vi tương lai chưa có mã nguồn.
Tự bác bỏ: Nếu có route admin ẩn ngoài `app/`, kết luận phải đổi; đã tìm trong cây source [E1].
Đổi kết luận nếu: người dùng yêu cầu tính năng quản trị hoặc cung cấp credential hợp lệ.
Độ tin: 0.88.
Điểm mù: không audit toàn bộ third-party service bên ngoài repo [E4].

LESSONS_APPLIED
- L-001: static export phải loại dynamic API routes một cách có thể khôi phục → `scripts/build-apk.mjs`.
- L-002: toolchain phải khớp generated Gradle config → CI dùng JDK 21.
- L-003: không đưa credential vào file/log khi không cần → security block trong header.

### 3 phương án Round-2
1. Nếu cần quản trị sau: thêm Node API riêng với auth đầy đủ, không nhét server vào WebView.
2. Giữ hiện trạng và ghi rõ bundle chỉ phục vụ nội dung công khai.
3. Thêm smoke test cho admin chỉ khi route thật được tạo.
