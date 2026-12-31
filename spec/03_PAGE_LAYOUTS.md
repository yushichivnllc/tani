edition: BUILD-DEPLOY-AND-PRESENT-v2 | artifact_class: WEB | task_type: BUILD | default_intent: none | intent_source: explicit | adapter: bundle | server_model: static | sub_mode: BUNDLE | deliverable_status: bundle | slide_count: n/a | asset_license_audit: pass | style_spec: v1 | style_fidelity: n/a | beauty_gate: n/a | beauty_score: n/a | regime: QUIET | render_path: n/a | review: 12p·4d·12pb·clean | ambiguity: none | reasoning_confidence: 0.84 | lessons_active: 4 | lessons_applied: [L-001, L-002, L-003, L-004] | goal: Build app apk ( code file github action ) | date: 2026-12-31 | confidence: 0.84 | security: { hosting_cred_seen: no | admin_pass_seen: no | oauth_token_seen: no | rotate_advised: no }
# 03_PAGE_LAYOUTS — ≥3 hướng cho lớp vỏ & luồng APK

BLUF
- Ba hướng đóng gói được so sánh trước khi chốt: A Capacitor static bundle (chọn) · B TWA/Bubblewrap · C WebView Kotlin thuần [E2].
- Layout của 7 trang web **giữ nguyên 100%** (preserve-original I10); phần thiết kế mới chỉ là màn hình Launch/Splash Android [E1].
- Mỗi hướng ≥3/8 trục C1–C8 và có RISK-VISIBLE + falsifier rõ ràng [E2].


## Bảng 3 hướng (§6.4)
| Hướng | Ingredients + Moves | Signature + Tension | Falsifier | Cost | Breakpoints |
| --- | --- | --- | --- | --- | --- |
| **A. Capacitor static bundle (CHỌN)** | `out/` + Capacitor 8 + Android Gradle + snapshot `/api/anime-ranking`<br>CM13 full-bleed splash + CM01 split nền đen/lime | Monogram TA hình học + thanh lime trên splash đen<br>Offline asset vs online catalog | Runner build lỗi SDK 36 / Gradle 8.14 → hạ targetSdk | M | 320–480dp, tablet, landscape |
| B. TWA / Bubblewrap | Domain HTTPS công khai + `assetlinks.json`<br>CM13 + chrome custom tab | APK ~100 KB<br>Nhẹ vs phụ thuộc hosting | Không có domain/SSL → loại ngay [E1] | S | theo browser |
| C. WebView Kotlin thuần | `MainActivity.kt` + `WebSettings` tự quản<br>CM01 | Kiểm soát loader tuyệt đối<br>Tự do vs bảo trì cao | ≥300 LOC native cho cùng kết quả, dễ lỗi WebView API | L | tự xử lý |

## Chốt hướng A — lý do
- Không cần hosting/domain (tín hiệu `hosting_creds = none` [E1]) → B loại.
- `npx cap add android` sinh dự án Gradle chuẩn, đồng bộ `out/` bằng một lệnh, giữ 9/9 fingerprint → C không kinh tế [E1-R].
- C1 Focus = splash + monogram · C2 Tension = ink/lime · C4 Balance = đối xứng tâm · C7 Negative space L2 (~45%) · C8 Articulation = rounded/pill · ≥3/8 [E2].

## Anti-pattern đã quét (§6.5)
AP01 Dashboard hero = 0 · AP03 Gradient blob = 0 · AP04 Stock handshake = 0 · AP05 Icon-card grid = 0 · AP07 >1 accent = 0 · AP09 3 cột mặc định = 0 → 0 vi phạm [E1].

## Luồng điều hướng APK (giữ nguyên IA)
`Launch (splash) → / (home) → /search | /ranking | /novel | /music | /loop | /images` · Back button = WebView `popstate` (Capacitor mặc định) · Không dead-end [E2].

REASONING_SUMMARY
Câu hỏi thật: Hướng đóng gói nào cho APK vừa giữ được UI gốc vừa không đòi hỏi hạ tầng ngoài repo?
Cách chia: liệt kê 3 hướng → đối chiếu tín hiệu hosting → rubric chi phí/rủi ro.
Giả thuyết: H1 Capacitor thắng; H2 TWA chết vì thiếu domain; H3 WebView thuần tốn hơn lợi ích [E2].
Kiểu suy luận: [D] từ `capacitor.config.ts` + `android/` sinh thật [E1-R]; [A] giải thích lựa chọn.
Tự bác bỏ: Nếu user có domain công khai sẵn thì TWA rẻ hơn → đã kiểm tra `.env.example`/README, không có domain [E1].
Đổi kết luận nếu: yêu cầu phát hành AAB lên Play Store hoặc deep-link tùy biến → đánh giá lại B.
Độ tin: 0.84.
Điểm mù: trải nghiệm back gesture trên Android 12+ chưa đo trên máy thật [E4].

LESSONS_APPLIED
L-001: giữ `trailingSlash: true` để điều hướng 7 route không rơi vào 404 trên WebView.

3 phương án Round-2
1. Thêm `android:windowSoftInputMode="adjustResize"` nếu gặp lỗi bàn phím che ô tìm kiếm.
2. Tùy biến `onBackPressed` để xác nhận thoát ở màn hình home.
3. Hỗ trợ tablet/landscape với splash riêng (đã sinh `drawable-land-*` [E1]).
