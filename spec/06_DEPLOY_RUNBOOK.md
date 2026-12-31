edition: BUILD-DEPLOY-AND-PRESENT-v2 | artifact_class: WEB | task_type: BUILD | default_intent: none | intent_source: explicit | adapter: bundle | server_model: static | sub_mode: BUNDLE | deliverable_status: bundle | slide_count: n/a | asset_license_audit: pass | style_spec: v1 | style_fidelity: n/a | beauty_gate: n/a | beauty_score: n/a | regime: QUIET | render_path: n/a | review: 18p·6d·18pb·clean | ambiguity: none | reasoning_confidence: 0.87 | lessons_active: 4 | lessons_applied: [L-001, L-002, L-003, L-004] | goal: Build app apk ( code file github action ) | date: 2026-12-31 | confidence: 0.87 | security: { hosting_cred_seen: no | admin_pass_seen: no | oauth_token_seen: no | rotate_advised: no }
# 06_DEPLOY_RUNBOOK

BLUF
- Adapter được chọn là `bundle`: không có hosting credential, domain hoặc deploy target khớp §16.1 [E1].
- Deliverable là mã nguồn Android + GitHub Actions workflow; không tuyên bố đã deploy lên hosting [E1].
- GitHub Actions runner là nơi biên dịch APK; artifact `t-anime-apk` chứa debug APK và release APK chỉ khi có đầy đủ signing secrets [E1: workflow].

## Adapter record
| Trường | Giá trị |
| --- | --- |
| id / detect | `bundle` / không có cpanel, FTP, SSH, panel UI, static_api hoặc paas_cli credential [E1] |
| probe A–E | không thực hiện login ngoài phạm vi; không có credential để probe [E1] |
| docroot / server_model | `n/a` / `static` |
| sub_mode / deliverable_status | `BUNDLE` / `bundle` |
| security_files | không có `.htaccess`; Android manifest chỉ khai INTERNET và SafeBrowsing [E1] |

## Build và phát hành
1. `actions/checkout` → `actions/setup-node` Node 22 → `npm ci` [E1: workflow].
2. `npm run build:apk`: script sinh snapshot và tạm chuyển `app/api` sang `.apk-build/api`, luôn khôi phục sau build [E1-R: local run].
3. Kiểm `out/index.html`, `out/ranking/index.html`, `out/api/anime-ranking`, và `app/api/*/route.ts` đã được khôi phục [E1: workflow assertions].
4. `npx cap sync android` sao chép `out/` vào Android assets [E1-R].
5. JDK 21 Temurin + Android SDK 36/build-tools 36.0.0 → `./gradlew assembleDebug` [E1: workflow; JDK 21 xuất phát từ `android/app/capacitor.build.gradle`].
6. Tùy chọn `assembleRelease` khi `ANDROID_KEYSTORE_BASE64` và các signing secrets tồn tại; keystore chỉ ghi vào `$RUNNER_TEMP` [E1].
7. Tạo SHA256SUMS và upload artifact `t-anime-apk` giữ 30 ngày [E1].

## CI receipt
Run **52987504883** đã `SUCCESS`: `assembleDebug`, fingerprint và upload artifact đều pass [E1-R]. Artifact `t-anime-apk` id **18338174144**, size **4,457,137 bytes**, `expired=false` [E1-R]. Run: https://github.com/yushichivnllc/tani/actions/runs/52987504883. Local ZIP download bị chặn bởi sandbox và device install chưa chạy [E4].

## Local commands
```bash
npm ci
npm run build:apk
npx cap sync android
cd android && ./gradlew assembleDebug
```
Yêu cầu JDK 21 và Android SDK 36 [E1]. Không cần thao tác thủ công với `app/api` nữa.

## Rollback
- Nếu CI thất bại: artifact không được tạo; sửa commit và push lại nhánh hiện tại [E2].
- Nếu artifact xấu: giữ run trước, tạo run mới từ commit rollback; không xóa lịch sử GitHub [E2].
- Không có production deploy nên không có docroot/DB để rollback [E1].

REASONING_SUMMARY
Câu hỏi thật: Làm sao giao APK mà không giả định hosting adapter?
Cách chia: dò adapter → chọn bundle → build trên runner → upload artifact → rollback bằng Git.
Giả thuyết: H1 runner có JDK/SDK và mạng; H2 hosting deploy là bắt buộc bị loại vì thiếu detect [E2].
Kiểu suy luận: [D] từ workflow và adapter registry [E1]; [A] chọn runner để vượt hạn chế local SDK [E2].
Tự bác bỏ: Nếu runner không tải được SDK, phải ghi failure và thử self-hosted runner; không tuyên bố thành công [E3].
Đổi kết luận nếu: người dùng cung cấp hosting credential hoặc domain.
Độ tin: 0.87.
Điểm mù: kết quả runner phụ thuộc phiên CI cuối cùng [E4].

LESSONS_APPLIED
- L-001: dùng một script để exclude/restore API routes thay vì shell trap rời rạc → `scripts/build-apk.mjs`.
- L-002: generated Capacitor config dùng Java 21 → workflow setup JDK 21.
- L-003: không có adapter thì ghi bundle, không nói đã deploy → header và runbook.

### 3 phương án Round-2
1. Xuất thêm AAB và versionCode theo `github.run_number` cho Play Console.
2. Thêm artifact retention dài hơn hoặc upload release manually.
3. Khi có domain HTTPS, đánh giá TWA adapter mới.
