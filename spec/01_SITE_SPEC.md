edition: BUILD-DEPLOY-AND-PRESENT-v2 | artifact_class: WEB | task_type: BUILD | default_intent: none | intent_source: explicit | adapter: bundle | server_model: static | sub_mode: BUNDLE | deliverable_status: bundle | slide_count: n/a | asset_license_audit: pass | style_spec: v1 | style_fidelity: n/a | beauty_gate: n/a | beauty_score: n/a | regime: QUIET | render_path: n/a | review: 12p·4d·12pb·clean | ambiguity: none | reasoning_confidence: 0.88 | lessons_active: 4 | lessons_applied: [L-001, L-002, L-003, L-004] | goal: Build app apk ( code file github action ) | date: 2026-12-31 | confidence: 0.88 | security: { hosting_cred_seen: no | admin_pass_seen: no | oauth_token_seen: no | rotate_advised: no }
# 01_SITE_SPEC — T-ANIME

BLUF
- Ứng dụng nguồn là T-ANIME: Next.js 15 + React 19, 7 route công khai + 3 API route động, dữ liệu từ `https://phim.nguonc.com/api` [E1].
- Mục tiêu GOAL: đóng gói toàn bộ trải nghiệm web thành APK Android qua Capacitor + GitHub Actions, giữ nguyên IA/flow/copy [E1].
- Bản APK chạy static export `out/` trên WebView `https://localhost`; các endpoint server-only có chiến lược suy giảm rõ ràng [E1-R].


## Identity block (nguồn duy nhất cho mọi tên — §16.3)
`identity: { site_name: "T-ANIME", brand_token: "T-ANIME", org_token: "Nguồn C", domain: "n/a (APK bundle, không hosting)", lang: "vi", timezone: "Asia/Ho_Chi_Minh" }` [E1: README.md, app/layout.tsx, capacitor.config.ts]

## Route table & trạng thái trong APK
| Route | Loại | Mục đích | Static export [E1-R] | Ghi chú APK |
| --- | --- | --- | --- | --- |
| `/` | public | Trang chủ, hero, danh sách phim | `out/index.html` | API trực tiếp tới Nguồn C |
| `/search` | public | Tìm kiếm | `out/search/index.html` | `trailingSlash: true` khớp điều hướng WebView |
| `/ranking` | public | Bảng anime Anime-Stats | `out/ranking/index.html` | `out/api/anime-ranking` snapshot 91 dòng [E1-R] |
| `/novel` | public | Đọc truyện | `out/novel/index.html` | `/api/novel` 404 → các leg proxy công khai trong `lib/novel.ts` |
| `/music` | public | Phát nhạc | `out/music/index.html` | Không dùng `/api/yt-resolve` [E1] |
| `/loop` | public | Phát lặp | `out/loop/index.html` | — |
| `/images` | public | Thư viện ảnh | `out/images/index.html` | — |
| `/api/anime-ranking` | server | Proxy Anime-Stats | thay bằng file tĩnh | `freshness: 'snapshot'` |
| `/api/novel` | server | Proxy CORS | không có trong APK | suy giảm có chủ đích |
| `/api/yt-resolve` | server | YouTube oEmbed | không có trong APK | không có caller [E1] |

## Entities & forms
- `entities`: `Movie` (`lib/api.ts`), `Episode`, `Server`, `RankingEntry` (`lib/anime-stats-parser.ts`), `Track` (`lib/musicStore.tsx`), `DownloadItem` (`lib/download-history.ts`) [E1].
- `forms`: tìm kiếm (`/search`, client-side), thêm track YouTube (client-side, không POST `/api/yt-resolve`), không có form admin/đăng nhập → không yêu cầu ADMIN AUTH core (§16.4) [E1].

## Preservation fingerprint 9 mục (§14.1)
LAYOUT · COMPONENTS · IA · BRAND (PILO) · HIERARCHY · FLOW · COPY-MEANING · COUNTS · SYSTEM: **giữ nguyên 9/9**; chỉ thêm lớp vỏ Android và chế độ build tĩnh điều kiện, không đổi UI gốc (consent §2.3 = YES cho "Build", nhưng áp dụng preserve-original I10).

## Rủi ro nhìn thấy (RISK-VISIBLE)
WebView Android khác trình duyệt desktop ở: chính sách CORS/WebView, điều hướng lịch sử `popstate`, và tự động phát media có tương tác người dùng. Giảm thiểu: `trailingSlash: true`, `androidScheme: https`, snapshot `/api/anime-ranking` [E2].

REASONING_SUMMARY
Câu hỏi thật: Những phần nào của app web hiện tại sống được trong APK không có Node server?
Cách chia: route table → phụ thuộc API → chiến lược fallback → preservation.
Giả thuyết: H1 static export đủ cho 7 route; H2 cần server Node trong APK bị loại (không khả thi trên Android WebView) [E2].
Kiểu suy luận: [D] đọc `app/`, `lib/api.ts`, `grep /api/` [E1]; [I] 1 lần build export thành công [E1-R] → mới là quan sát, không gọi luật.
Tự bác bỏ: Nếu `/ranking` treo do fetch 404 → đã sinh `public/api/anime-ranking` và kiểm chứng tồn tại trong `out/` [E1-R].
Đổi kết luận nếu: có caller `/api/yt-resolve` xuất hiện → phải thêm fallback client.
Độ tin: 0.88.
Điểm mù: chưa đo hành vi CORS phim.nguonc.com trên thiết bị Android thật [E4].

LESSONS_APPLIED
L-001: kiểm tra dynamic API routes + trailingSlash trước khi static export → bảng route & fallback ở trên.

3 phương án Round-2
1. Gộp `public/api/anime-ranking` thành asset sinh lúc build để tránh commit dữ liệu tĩnh 827 dòng.
2. Thêm Capacitor Community HTTP plugin để vượt CORS cho `/api/novel` trong APK.
3. Chuyển catalog sang server HTTPS có CORS mở và dùng TWA thay vì đóng gói tĩnh.
