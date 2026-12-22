## [01_IMAGE_AUDIT.md] — summary

Reference-selection assumption A1: prior HEY blue/cream shop screenshot `/tmp/arena-coding-uploads/7b33eed6150f793512a11f484023e669.jpg`; latest request supplied no uniquely identified image. It is a visual direction, not an instruction to replace user-required page-specific layouts. Image is 736 × 1104 px, measured using sharp; JPEG single-pixel colors are approximate, not design tokens. No current rendered screenshots or viewport comparison were captured.

| Layer | Reference evidence / interpretation | Existing evidence | Diff / action |
| --- | --- | --- | --- |
| Canvas | 736×1104; pixel (10,100) `#eeeee6` cream | `app/globals.css:1133-1153` Blue Byte palette | Preserve navy/cream concept; validate at 360/768/1440 CSS px. |
| Composition | Tall portrait product/shop page; clear sectioned vertical flow | `app/page.tsx`, `components/ExploreSection.tsx` | Organize content density, keep app navigation and media tasks. |
| Color | sample (35,150) `#012a58`, (360,800) `#d0deeb` | `lib/interface-style.ts:15` blue accent `#003b79` | Test rendered text combinations; do not filter artwork. |
| Type | Bold display / compact pixel-retro styling, inferred visually | `app/globals.css:1175-1182` Courier styling | Legibility first; ensure Vietnamese glyph coverage and fallback. |
| Geometry | Rectilinear framing and rules, inferred visually | `app/globals.css:1170-1182` scoped square treatment | Preserve square Blue Byte / Pixel / WinXP; avoid global rounding overrides. |
| Hierarchy | Prominent title, section dividers, concentrated imagery, inferred | Carousel title `components/HeroCarousel.tsx:76-77` | Retain clear page titles and accessible heading order. |
| Imagery | Product photos remain in original colors | Posters `app/ranking/page.tsx:97-99` | No page-wide color filters; provide non-color fallback. |
| Interaction / states | Static image contains no observable focus, mobile gestures, loading or error behavior | ranking states `app/ranking/page.tsx:98-102`, player error `components/HeroPlayer.tsx:851-854` | Specify independently; image cannot prove behavior or accessibility. |

Calculated WCAG luminance contrast of sampled opaque pixels `#012a58` vs `#eeeee6` = 12.22:1 and vs `#d0deeb` = 10.40:1, assuming solid sRGB colors. This is **not** a rendered-app contrast measurement and does not establish that these pixels are text/background pairs. Reference [W3C contrast guidance](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html). Fonts, spacing, exact bounding boxes and responsive behavior are unmeasured.
