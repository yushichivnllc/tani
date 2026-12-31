edition: BUILD-DEPLOY-AND-PRESENT-v2 | artifact_class: WEB | task_type: BUILD | default_intent: none | intent_source: explicit | adapter: bundle | server_model: static | sub_mode: BUNDLE | deliverable_status: bundle | slide_count: n/a | asset_license_audit: pass | style_spec: v1 | style_fidelity: n/a | beauty_gate: n/a | beauty_score: n/a | regime: QUIET | render_path: n/a | review: 18p·6d·18pb·clean | ambiguity: none | reasoning_confidence: 0.82 | lessons_active: 4 | lessons_applied: [L-001, L-002, L-003, L-004] | goal: Build app apk ( code file github action ) | date: 2026-12-31 | confidence: 0.82 | security: { hosting_cred_seen: no | admin_pass_seen: no | oauth_token_seen: no | rotate_advised: no }
# 05_RESPONSIVE_SPEC

BLUF
- APK giữ nguyên responsive CSS của Next.js; không thay đổi layout web để “vừa” WebView [E1].
- `trailingSlash: true` chỉ dành cho static export và giúp route `/ranking/` trỏ tới `out/ranking/index.html` [E1-R].
- Chưa có device/Android emulator để đo overflow, touch target hoặc INP thật; các mục runtime được ghi `GAP`, không bịa điểm [E4].

## Breakpoints và Android mapping
| Bối cảnh | CSS breakpoint hiện có | Kiểm tra cần làm |
| --- | --- | --- |
| XS | 320–479px | 320dp portrait, không horizontal overflow |
| SM | 480–767px | 375dp/414dp portrait và landscape |
| MD | 768–1023px | tablet portrait |
| LG | 1024–1279px | tablet landscape/desktop WebView |
| XL | 1280–1535px | large tablet/desktop |
| 2XL | 1536px+ | large display |

## QA matrix — trạng thái thực
| Matrix | Trạng thái |
| --- | --- |
| 320×568, 375×667, 667×375 | GAP: chưa chạy trên Android device/emulator [E4] |
| 768×1024, 1024×768 | GAP: chưa render device [E4] |
| 1440×900, 1920×1080 | GAP: không có browser runtime receipt trong phiên này [E4] |
| 375×667@200%, 1440×900@200% | GAP: chưa kiểm zoom [E4] |

## Touch/focus/reflow checklist
- Giữ nguyên component và hit area hiện có; không tuyên bố đạt ≥44×44 khi chưa đo [E1/E4].
- Kiểm tra bàn phím-only, focus-visible, dark mode, Vietnamese diacritics và mất mạng khi có device [E3: ca kiểm adversarial đề xuất, chưa chạy].
- Không dùng fixed height mới cho viewport; Capacitor chỉ tải static HTML/CSS/JS [E1].

REASONING_SUMMARY
Câu hỏi thật: APK cần thay đổi responsive web hay chỉ cần bundle đúng route?
Cách chia: giữ CSS gốc → kiểm tra static route → liệt kê device QA còn thiếu.
Giả thuyết: H1 responsive gốc đủ cho wrapper; H2 thay đổi CSS để đạt điểm có thể phá preservation [E2].
Kiểu suy luận: [D] từ `next.config.ts` và route output [E1-R]; [E2] cho device risks.
Tự bác bỏ: Nếu có overflow ở 320px thì responsive score phải hạ và UI cần consent để sửa [E3].
Đổi kết luận nếu: người dùng cung cấp device/emulator hoặc yêu cầu redesign.
Độ tin: 0.82.
Điểm mù: không có runtime viewport evidence [E4].

LESSONS_APPLIED
- L-001: static export phải giữ trailing slash để route không rơi 404 → `next.config.ts`.
- L-002: không giả định JDK/SDK khi generated config cho thấy yêu cầu khác → CI JDK 21.
- L-003: ghi GAP thay vì bịa runtime result → bảng QA matrix.

### 3 phương án Round-2
1. Chạy emulator 320dp/375dp/landscape và ghi screenshot receipt.
2. Thêm Playwright device emulation nếu cần regression tự động.
3. Chỉ sửa touch target sau khi có consent cho thay đổi UI gốc.
