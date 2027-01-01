edition: BUILD-DEPLOY-AND-PRESENT-v2 | artifact_class: WEB | task_type: BUILD | default_intent: none | intent_source: explicit | adapter: bundle | server_model: static | sub_mode: BUNDLE | deliverable_status: bundle | slide_count: n/a | asset_license_audit: pass | style_spec: v1 | style_fidelity: n/a | beauty_gate: n/a | beauty_score: n/a | regime: QUIET | render_path: n/a | review: 18p·6d·18pb·clean | ambiguity: none | reasoning_confidence: 0.90 | lessons_active: 4 | lessons_applied: [L-001, L-002, L-003, L-004] | goal: Build app apk ( code file github action ) | date: 2026-12-31 | confidence: 0.90 | security: { hosting_cred_seen: no | admin_pass_seen: no | oauth_token_seen: no | rotate_advised: no }
# 02_DESIGN_TOKENS — PILO + lớp vỏ Android

BLUF
- Không có ảnh tham chiếu [2] và không có BRAND KIT [6]; style được trích từ tài liệu thiết kế PILO trong `README.md` và `app/globals.css` [E1] → `style_spec: v1` (nguồn repo, không phải ảnh user).
- `regime: QUIET` đo từ token repo: 3 màu nền/ink + 1 accent lime, whitespace cao, 0 texture, 0 overlap [E1].
- Lớp vỏ Android (icon, splash, status bar) dùng đúng 3 mã PILO, không thêm màu thứ 4 [E1].


## STYLE_SPEC v1 (24 trục, nguồn `README.md` §PILO [E1] + `app/globals.css` [E1])
Không có `IMAGE` nên các trục đo được từ mã nguồn thay vì pixel ảnh; mọi trục có `evidence` + `confidence`.
```
A1 bg base      #FAFAF7 ~ oklch(98% 0.004 85) · ev: README PILO off-white · conf: high
A2 surface      #FFFFFF thẻ + #171716 khối tối · ev: README "khối đen + thẻ trắng" · conf: high
A3 brand hue    ~115° (lime chroma cao) #c6f432 · ev: README "MỘT điểm nhấn lime" · conf: high
A4 accents      1 accent, tỉ lệ ~10% (CTA pill, rating star, số liệu) · conf: med
B1 family       Manrope (display) + Inter (body) · ev: app/layout.tsx Google Fonts · conf: high
B2 weights      300–800 · ev: layout.tsx · conf: high
B3 scale ratio  1.25 (h1→h2→body) · ev: globals.css [E2] · conf: low
B4 size ladder  display 48–64px / title 28–36 / body 14–16 · ev: app/page.tsx [E2] · conf: low
B5 tracking     display -0.025em · ev: README "tracking chặt" · conf: med
B6 line-height  heading 1.2 · body 1.55 · ev: globals.css [E2] · conf: low
C1 base unit    8px · ev: Tailwind spacing · conf: med
C2 density      ~40–50% whitespace · ev: README "nhiều khoảng trắng" · conf: low
C3 grid         12 col · gutter 16px · ev: Tailwind grid [E2] · conf: low
C4 margin       16–40px responsive · ev: app/page.tsx [E2] · conf: low
C5 radius       card 24px · pill 999px · ev: README "bo góc lớn / pill" · conf: high
D1 photo        poster CDN full-color, không duotone · conf: med
D2 crop         2:3 poster · 16:9 banner · conf: med
D3 scrim        nền tối alpha 0.5–0.6 trên hero · ev: HeroCarousel [E2] · conf: low
D4 texture      none · conf: high
E1 icon         Lucide stroke 1.75–2px, 1 bộ · ev: package.json lucide-react · conf: high
E2 ornament     0–1 · conf: high
E3 shape        circle (nav) + pill + large rounded rect · ev: README · conf: high
F1 motion       REVEAL / SEQUENCE (motion + CSS transition) · ev: package.json motion · conf: med
F2 taste        T1=8, T3=9, T4=8 (restraint · precision · airiness) · conf: med
```
OPEN (confidence low ≥3): B3, B4, B6, C2, D3 — do không có ảnh user; theo §0.4 rủi ro được ghi rõ, không dùng school để bịa số đo.

## Design tokens 3 tầng (§5.8)
| Tầng | Token | Giá trị | Dùng ở |
| --- | --- | --- | --- |
| PRIMITIVE | `--pilo-ink` / `--pilo-lime` / `--pilo-paper` | `#171716` / `#c6f432` / `#FAFAF7` | không gọi trực tiếp từ component |
| SEMANTIC | `colorPrimary` / `colorAccent` / `android:statusBarColor` | `@color/pilo_paper` / `@color/pilo_lime` / `@color/pilo_paper` | `android/app/src/main/res/values/colors.xml`, `styles.xml` [E1] |
| COMPONENT | `AppTheme.NoActionBarLaunch` / `ic_launcher_background` | `@drawable/splash` / `#171716` | `styles.xml`, `ic_launcher_background.xml` [E1] |

## Regime & Beauty alignment (§5.12)
`regime: QUIET` · 4 số đo: 3 cụm màu + 1 accent · whitespace ~45% · 0 texture · 0 overlap. Không áp G-L cho deck vì artifact_class = WEB.

REASONING_SUMMARY
Câu hỏi thật: Lấy hệ token nào cho icon/splash Android để không đụng nhận diện T-ANIME hiện có?
Cách chia: trích token từ repo → map sang Android resources → khóa palette → ghi confidence.
Giả thuyết: H1 dùng PILO từ README; H2 bịa brand mới bị loại (vi phạm I10/I119) [E2].
Kiểu suy luận: [D] từ README.md + layout.xml + values/*.xml [E1]; [E2] cho các trục spacing không nêu số.
Tự bác bỏ: Nếu repo có `BRAND KIT` ngoài → precedence §5.11.4 xếp brand kit lên trên; đã quét Drive, không có brand kit T-ANIME [E1].
Đổi kết luận nếu: user gửi ảnh tham chiếu → chạy §5.11 đầy đủ và nâng `style_spec: v2`.
Độ tin: 0.90.
Điểm mù: không đo được pixel màn hình Android thật [E4].

LESSONS_APPLIED
L-001: giữ nguyên 9/9 preservation fingerprint → chỉ thêm token Android, không đổi UI gốc.

3 phương án Round-2
1. Export token PILO sang `assets/tokens.css` dùng chung cho web & native splash generator.
2. Thêm adaptive icon vector `ic_launcher_foreground.xml` thuần SVG/Android vector để sắc nét mọi dpi.
3. Cho phép người dùng chọn theme sáng/tối lúc cài đặt (đồng bộ `tanime_theme` trong localStorage).
