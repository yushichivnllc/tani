edition: BUILD-DEPLOY-AND-PRESENT-v2 | artifact_class: WEB | task_type: BUILD | default_intent: none | intent_source: explicit | adapter: bundle | server_model: static | sub_mode: BUNDLE | deliverable_status: bundle | slide_count: n/a | asset_license_audit: pass | style_spec: v1 | style_fidelity: n/a | beauty_gate: n/a | beauty_score: n/a | regime: QUIET | render_path: n/a | review: 12p·4d·12pb·clean | ambiguity: none | reasoning_confidence: 0.89 | lessons_active: 4 | lessons_applied: [L-001, L-002, L-003, L-004] | goal: Build app apk ( code file github action ) | date: 2026-12-31 | confidence: 0.89 | security: { hosting_cred_seen: no | admin_pass_seen: no | oauth_token_seen: no | rotate_advised: no }
# 11_LESSONS_LEDGER

BLUF
- Bốn L-record được tạo từ lỗi thật trong phiên: static API exclusion, deprecated Android setup action và JDK mismatch [E1/E1-R].
- Mọi lesson có luật một câu, cách kiểm chứng và trạng thái; không có user correction nào bị suy diễn [E1].
- Regression check hiện có: normal build, APK static build và CI `assembleDebug` đều pass; API routes được khôi phục; artifact đã upload [E1-R].

## L-records
| ID | Nguồn / chuyện | Nguyên nhân gốc | Luật 1 câu | Kiểm chứng | Trạng thái |
| --- | --- | --- | --- | --- | --- |
| L-001 | S3 · dynamic `/api/*` làm static export fail | Next export không hỗ trợ route handler | Với static APK build phải exclude và luôn restore dynamic API directory | `npm run build:apk` exit 0; `app/api/anime-ranking/route.ts` tồn tại sau build [E1-R] | FIXED |
| L-002 | S3 · setup-android v3 thất bại | v3 mặc định request deprecated `tools` package | Dùng setup action hiện tại và chỉ cài platform-tools khi cần sdkmanager | CI run 52986042019 vượt Setup Android SDK; assemble sau đó được retest [E1-R] | APPLIED |
| L-003 | S5 · JDK 17 không khớp generated config | Capacitor generated `capacitor.build.gradle` dùng Java 21 | Đọc generated Gradle config trước khi chọn JDK | workflow đổi sang Temurin 21; CI run 52986730161 assembleDebug PASS [E1-R] | FIXED |
| L-004 | S3 · SDK 35 không khớp Capacitor 8 | CLI 8 khai báo Android 16/SDK 36 và library mặc định SDK 36 | Với Capacitor 8 phải dùng compile/target SDK 36 và cài đúng platform/build-tools | static assertion Java 21/SDK 36 PASS; CI run 52986730161 assembleDebug/artifact PASS [E1-R] | FIXED |

## AAR theo phase
- P0 FRAME: kỳ vọng build APK; thực tế môi trường thiếu JDK/SDK; vì sao lệch: probe môi trường; lần sau dùng CI từ đầu [E1-R].
- P1 ADAPTER: kỳ vọng hosting; thực tế không có detect → bundle; lần sau ghi adapter trước code [E1].
- P5 BUILD: kỳ vọng một lệnh build; thực tế cần script exclude/restore; lần sau tách build logic vào script [E1-R].
- P8 SMOKE: kỳ vọng 15/15; thực tế chỉ static bundle checks; lần sau thêm device receipt [E4].

## Calibration log
Không có prediction numeric đủ dữ liệu để tính `|p − actual|`; không bịa calibration score [E4].

## Regression check
- Normal `npm run build`: PASS, 13 routes gồm 3 dynamic API [E1-R].
- `npm run build:apk`: PASS, 10 static pages + 404 + snapshot; API restored [E1-R].
- Credential scan: 0 candidate hits [E1-R-LOCAL].
- FIXED lesson lặp lại: không phát hiện regression trong hai build trên [E1-R].

REASONING_SUMMARY
Câu hỏi thật: Những bài học nào đáng giữ lại cho các lần build sau?
Cách chia: lỗi thật → root cause → generalized law → apply/verify → regression.
Giả thuyết: H1 ba lessons đủ cho phiên; H2 tạo lesson cho mọi GAP sẽ làm ledger nhiễu bị loại [E2].
Kiểu suy luận: [D] từ build/CI receipts [E1-R]; [E2] cho generalization.
Tự bác bỏ: Nếu CI JDK 21 vẫn fail, L-003 phải mở lại và budget review tăng [E3].
Đổi kết luận nếu: xuất hiện regression hoặc user correction mới.
Độ tin: 0.89.
Điểm mù: lesson về runtime device chưa có dữ liệu [E4].

LESSONS_APPLIED
- L-001: exclude/restore API routes → `scripts/build-apk.mjs`.
- L-002: dùng setup action không request deprecated package → workflow v4.
L-003/L-004: toolchain theo generated Capacitor config → JDK 21/SDK 36 và CI receipt.

### 3 phương án Round-2
1. Thêm một L-record khi có device smoke result.
2. Gộp các lesson CI nếu lặp lại cùng root cause.
3. Retire lesson chỉ khi có regression evidence mới.
