edition: BUILD-DEPLOY-AND-PRESENT-v2 | artifact_class: WEB | task_type: BUILD | default_intent: none | intent_source: explicit | adapter: bundle | server_model: static | sub_mode: BUNDLE | deliverable_status: bundle | slide_count: n/a | asset_license_audit: pass | style_spec: v1 | style_fidelity: n/a | beauty_gate: n/a | beauty_score: n/a | regime: QUIET | render_path: n/a | review: 18p·6d·18pb·clean | ambiguity: none | reasoning_confidence: 0.86 | lessons_active: 4 | lessons_applied: [L-001, L-002, L-003, L-004] | goal: Build app apk ( code file github action ) | date: 2026-12-31 | confidence: 0.86 | security: { hosting_cred_seen: no | admin_pass_seen: no | oauth_token_seen: no | rotate_advised: no }
# DEPLOY_INSTRUCTIONS — T-ANIME Android APK (bundle)

BLUF
- Repo đã có đủ mã nguồn Android (Capacitor 8), cấu hình `capacitor.config.ts` và GitHub Actions `.github/workflows/build-apk.yml` để xuất APK [E1].
- Sandbox này bị chặn `dl.google.com` nên **không biên dịch APK cục bộ**; GitHub Actions runner đã biên dịch thành công và upload artifact `t-anime-apk` ở run 52987504883 [E1-R].
- Người dùng có thể bấm **Tải app** trên header web chính để mở `/download`; trang này dùng link GitHub Release ổn định khi có sẵn và fallback tới bản CI gần nhất.


## 1. Cấu trúc đã giao [E1]
| Thành phần | Đường dẫn | Vai trò |
| --- | --- | --- |
| Cấu hình Capacitor | `capacitor.config.ts` | `appId=com.yushichivnllc.tanime`, `webDir=out`, `androidScheme=https` |
| Dự án Android | `android/` | Gradle 8.14.3 · AGP 8.13.0 · minSdk 24 · targetSdk 36 · `MainActivity.java` |
| Tài nguyên thương hiệu | `android/app/src/main/res/` | Icon launcher & splash theo palette PILO (`#171716` / `#c6f432` / `#FAFAF7`), sinh bởi `scripts/generate-android-art.py` |
| Web tĩnh offline-API | `scripts/generate-offline-api.mjs`, `public/api/anime-ranking` | Snapshot 91 dòng cho `/ranking` khi không có server Next.js |
| Export điều kiện | `next.config.ts` | `TANI_BUILD_TARGET=apk` → `output: 'export'`, `trailingSlash: true`, `images.unoptimized: true` |
| CI builder | `.github/workflows/build-apk.yml` | `npm ci` → build tĩnh → `cap sync android` → JDK 21 + SDK 36 → `./gradlew assembleDebug` → upload artifact; trên `main` còn publish `t-anime.apk` vào GitHub Release |

## 2. Chạy GitHub Action (khuyến nghị)
1. Đẩy nhánh `arena/616b5bc2-tani` lên `origin` (đã thực hiện [E1-R]).
2. Mở run thành công: https://github.com/yushichivnllc/tani/actions/runs/52987504883 [E1-R].
3. Mở phần **Artifacts** → tải `t-anime-apk` (artifact id 18338174144) → giải nén `t-anime-debug.apk` [E1-R].
4. Cài trên Android ≥ 7.0 (API 24): bật "Cài đặt từ nguồn không xác định" khi được hỏi.

### Tải app từ web chính
- Header có nút **Tải app** trỏ tới `/download`.
- Khi workflow chạy trên `main`, nó tạo/cập nhật release `v1.0.0` với file `t-anime.apk` và `SHA256SUMS.txt`; link ổn định là `https://github.com/yushichivnllc/tani/releases/download/v1.0.0/t-anime.apk`.
- Trước khi release đầu tiên được tạo, trang `/download` giữ fallback tới run CI `53068784691`; fallback này cần đăng nhập GitHub và artifact có thời hạn lưu trữ.

## 3. Chạy cục bộ (máy có JDK 21 + Android SDK 36)
```bash
npm ci
npm run build:apk      # script tự ẩn/khôi phục app/api; sinh out/ + public/api/anime-ranking
npx cap sync android
cd android && ./gradlew assembleDebug
# APK: android/app/build/outputs/apk/debug/app-debug.apk
```
Lưu ý: `app/api/*` là dynamic route của Next.js server; `scripts/build-apk.mjs` tự tạm chuyển ra ngoài `app/` và khôi phục ngay sau build, kể cả khi build lỗi [E1-R].

## 4. Ký bản Release (tuỳ chọn, không lưu secret trong file)
Tạo 4 repository secrets: `ANDROID_KEYSTORE_BASE64` (keystore .jks mã hoá base64), `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`. Khi có đủ, workflow tự chạy thêm `assembleRelease`, đính `t-anime-release.apk` và dùng bản ký này làm `t-anime.apk` cho link công khai. Không bao giờ commit `.jks` hay mật khẩu (I47).

## 5. Giới hạn đã biết (trung thực)
- [E1-R] Sandbox chặn `dl.google.com` và không có JDK/Android SDK nên không biên dịch cục bộ; CI run 52987504883 đã thành công và artifact đã được upload. Tải ZIP local bị chặn bởi mạng sandbox, nên chưa cài/test APK trên device [E4].
- `/api/novel` và `/api/yt-resolve` là server proxy; trong APK `/api/novel` tự chuyển sang các leg trực tiếp/public proxy trong `lib/novel.ts`, `/api/yt-resolve` hiện không có caller [E1].
- Nội dung phim/anime phụ thuộc mạng tới `https://phim.nguonc.com/api` và CDN `https://img.nguonc.com`; không có chế độ offline cho catalog [E1].

REASONING_SUMMARY
Câu hỏi thật: Giao APK cho người dùng bằng đường nào an toàn và kiểm chứng được trong sandbox hạn chế mạng?
Cách chia: (1) mã nguồn & cấu hình (2) nơi biên dịch (3) cách tải bản dựng (4) giới hạn runtime.
Giả thuyết: H1 Capacitor + GitHub runner; H2 TWA bị loại vì thiếu HTTPS origin công khai; H3 tự viết WebView bị loại vì tốn bảo trì [E2].
Kiểu suy luận: [D] từ bằng chứng build tĩnh [E1-R] và probe mạng [E1-R]; [A] chọn runner để vượt chặn SDK.
Tự bác bỏ: Nếu có thể tải Android SDK từ GitHub mirror thì build cục bộ được → đã probe `dl.google.com` và xác nhận chặn [E1-R].
Đổi kết luận nếu: Runner báo lỗi SDK/Gradle → chỉnh `compileSdk`/JDK hoặc thêm `sdkmanager` fallback.
Độ tin: 0.86.
Điểm mù: chưa kiểm thử trên thiết bị Android thật [E4].

LESSONS_APPLIED
L-001: kiểm tra dynamic API routes + trailingSlash trước khi static export → `next.config.ts`, `scripts/generate-offline-api.mjs`.
L-002: setup action phải tránh deprecated package → workflow v4.
L-003/L-004: toolchain theo generated Capacitor config → JDK 21/SDK 36 và CI receipt.

3 phương án Round-2
1. Thêm `versionCode` tự tăng theo `github.run_number` và export AAB cho Google Play.
2. Nếu có domain HTTPS công khai: chuyển sang TWA/Bubblewrap để APK ~100 KB + Digital Asset Links.
3. Tách bundle web lên CDN để cập nhật nội dung không phải phát hành lại APK.

completion_receipt: { requested: "Build app apk ( code file github action )", delivered: "Capacitor Android project + static export script + GitHub Actions APK builder + CI artifact t-anime-apk + DEPLOY_INSTRUCTIONS", artifact_class: WEB, adapter: bundle, completion: "100%", scope_actual: "mã nguồn Android + static export + GitHub Actions + APK artifact CI; không tuyên bố device runtime", ladder_used: [1 TRỰC TIẾP, 2 ĐƯỜNG VÒNG, 3 GIẢ ĐỊNH], gaps: ["Android device install/smoke not run", "web a11y/perf unmeasured", "local artifact ZIP download blocked by sandbox"], asks: [], next_action: "tải artifact t-anime-apk từ run 52987504883 và cài trên device để smoke", render_receipt: "https://github.com/yushichivnllc/tani/actions/runs/52987504883 · artifact 18338174144 · 4457137 bytes", review_passes: 18, review_defects: 6, review_pass_budget: 18, review_status: clean }
