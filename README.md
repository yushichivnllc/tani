# T-ANIME

Web xem phim / anime trực tuyến miễn phí, build bằng **Next.js 15 + React 19 + Tailwind 4**.

## Nguồn dữ liệu

- API: **[KKPhim](https://kkphim.com/)** — `https://phimapi.com` (RESTful, JSON)
- Tài liệu API: <https://kkphim.com/api-document>
- Ảnh poster/thumb: CDN `https://phimimg.com`

Các endpoint đang dùng (`lib/api.ts`):

| Chức năng | Endpoint |
| --- | --- |
| Trang chủ / phim mới | `GET /v1/api/home` |
| Danh sách (phim lẻ/bộ, hoạt hình…) | `GET /v1/api/danh-sach/{type}` |
| Chi tiết phim + tập (`link_m3u8`) | `GET /phim/{slug}` |
| Tìm kiếm | `GET /v1/api/tim-kiem?keyword=` |
| Theo thể loại / quốc gia / năm | `GET /v1/api/the-loai/{slug}` … |

## Anti-Ads cho luồng HLS (.m3u8)

`lib/hlsAdBlock.ts` chặn quảng cáo chèn trong file m3u8 khi phát:

1. **Làm sạch playlist** — loại segment QC (pattern URL QC, `#EXT-X-CUE-OUT/IN`,
   `#EXT-X-DATERANGE` interstitial) và các **"luồng QC"** chèn bằng
   `#EXT-X-DISCONTINUITY` (khác host / khác định dạng file so với nội dung chính).
2. **Chặn request QC** ngay tại loader của hls.js — mọi URL quảng cáo bị chặn, không tải.
3. **Dọn file tải về** — flow download cũng dùng chung bộ lọc, file .ts không dính QC.
4. **UI** — badge `ANTI-ADS` trên player hiển thị số luồng quảng cáo đã chặn.

Áp dụng cho cả trình duyệt dùng hls.js (Chrome/Edge/Firefox/Android) lẫn
Safari (làm sạch playlist trước khi gán cho `<video>`).

## Thiết kế UX/UI — "Fresh Lime" (app nội dung tươi sáng)

- Nền **xanh lá lime + vàng pastel** (gradient glow), thẻ bo tròn lớn, nhiều khoảng trắng
- Font bo tròn: **Baloo 2** (tiêu đề) · **Nunito** (nội dung)
- **Banner đậm bo tròn** với linh vật đậu xanh + sticker hoa/sao + chip "Tuần lễ phim hay"
- Thẻ phim **nền pastel** (vàng/hồng/tím/lục/thanh/cam) bo tròn, poster lồng khung
- **Tab chữ + chấm tròn** (kiểu 全部/小说/短剧), danh sách "Xem tiếp" dạng hàng trắng
- Nút pill xanh gradient + vòng tròn trắng (CTA "Xem ngay", "Gia nhập ngay")
- **Thanh điều hướng tối bo tròn** (`#223020`), tab active màu xanh lá
- Header pill sáng + logo vui + chip "Mới"; tìm kiếm pill trắng + nút tròn xanh
- Chế độ **sáng lime** là mặc định, kèm chế độ đêm xanh rừng (nút ở sidebar/header)


## Chạy dự án

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # build production (static export → thư mục out/)
```

## Cấu trúc chính

```
app/                 # trang (home, search, chat, music)
components/          # UI: HeroPlayer, HeroCarousel, ExploreSection, ...
lib/api.ts           # KKPhim API client + chuẩn hoá dữ liệu phim
lib/hlsAdBlock.ts    # Anti-Ads cho file m3u8 (hls.js loader + playlist sanitizer)
lib/store.tsx        # global state (theme, favorites, history, watch party…)
```
