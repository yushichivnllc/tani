edition: BUILD-DEPLOY-AND-PRESENT-v2 | artifact_class: WEB | task_type: BUILD | default_intent: none | intent_source: explicit | adapter: bundle | server_model: static | sub_mode: BUNDLE | deliverable_status: bundle | slide_count: n/a | asset_license_audit: pass | style_spec: v1 | style_fidelity: n/a | beauty_gate: n/a | beauty_score: n/a | regime: QUIET | render_path: n/a | review: 12p·4d·12pb·clean | ambiguity: none | reasoning_confidence: 0.91 | lessons_active: 4 | lessons_applied: [L-001, L-002, L-003, L-004] | goal: Build app apk ( code file github action ) | date: 2026-12-31 | confidence: 0.91 | security: { hosting_cred_seen: no | admin_pass_seen: no | oauth_token_seen: no | rotate_advised: no }
# 08_CREDENTIAL_HYGIENE

BLUF
- Không có hosting credential, admin password hoặc OAuth token trong GOAL; không có credential nào được in ra [E1].
- Audit local quét 133 text files, tìm 0 candidate plaintext credential/private-key [E1-R-LOCAL].
- Workflow chỉ tham chiếu GitHub secrets bằng tên; keystore được giải mã vào `$RUNNER_TEMP`, không commit [E1: `.github/workflows/build-apk.yml`].

## Audit scope và phương pháp
| Hạng mục | Kết quả |
| --- | --- |
| Files scanned | 133 tracked/untracked source, config và spec text files [E1-R-LOCAL] |
| Patterns | plaintext password/secret/API key/token assignments và private-key headers; only counts/files reported, no secret values [E1-R-LOCAL] |
| Result | 0 candidate hits [E1-R-LOCAL] |
| `.env` | `.env*` ignored trừ `.env.example`; không thêm `.env` mới [E1] |
| Signing | optional repository secrets; no keystore/password in Git [E1] |

## SECURITY NOTICE
Không cần xoay credential vì không có credential mới được tạo hoặc lộ. Nếu người dùng sau này cung cấp keystore, nên lưu dưới repository secrets và hạn chế quyền truy cập; không gửi secret qua chat/file/log [E2].

## Future rotation checklist
- Xoay keystore password nếu secret bị lộ ngoài GitHub Secrets.
- Không dùng credential của account khác hoặc domain khác [E2: §2.4].
- Kiểm tra lại audit sau mỗi thay đổi workflow.

REASONING_SUMMARY
Câu hỏi thật: Làm sao chứng minh workflow signing không làm rò credential?
Cách chia: input inventory → pattern audit → secret storage → rotation guidance.
Giả thuyết: H1 secrets references không phải plaintext; H2 logging secret là cần thiết để debug bị loại vì vi phạm I47 [E2].
Kiểu suy luận: [D] từ workflow và local scan [E1-R-LOCAL]; [E2] cho future risks.
Tự bác bỏ: Nếu scan pattern bỏ sót định dạng credential khác, kết luận chỉ là 0 candidate không phải chứng minh tuyệt đối [E4].
Đổi kết luận nếu: phát hiện secret hoặc người dùng yêu cầu rotate.
Độ tin: 0.91.
Điểm mù: không scan binary/assets hoặc external runner logs [E4].

LESSONS_APPLIED
- L-001: luôn restore source sau build để tránh commit nhầm [E1-R].
- L-002: dùng JDK theo generated config, không thay đổi signing để “cho chạy” [E1].
- L-003: chỉ báo audit count, không in credential value → audit này.

### 3 phương án Round-2
1. Thêm pre-commit secret scan dùng gitleaks.
2. Dùng GitHub OIDC thay vì lưu long-lived signing credentials nếu tổ chức cho phép.
3. Thêm CI job cảnh báo khi signing secrets thiếu một phần.
