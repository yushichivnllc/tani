import type {Metadata} from 'next';
import './globals.css';
import { Providers } from '@/components/Providers';

export const metadata: Metadata = {
 title: 'T-ANIME | Xem phim online miễn phí · KKPhim',
 description: 'Xem phim, anime, chiếu rạp trực tuyến miễn phí — Nguồn dữ liệu KKPhim (kkphim.com), phát HLS mượt với Anti-Ads chặn quảng cáo trong luồng m3u8.',
};

export default function RootLayout({children}: {children: React.ReactNode}) {
 return (
 <html lang="vi" style={{ '--font-sans': '"Nunito", "Segoe UI", sans-serif', '--font-mono': '"Baloo 2", "Segoe UI", sans-serif' } as React.CSSProperties}>
 <head>
 <link rel="preconnect" href="https://fonts.googleapis.com" />
 <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
 <link href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@400;500;600;700;800&family=Nunito:wght@400;600;700;800&family=Caveat:wght@400;600;700&display=swap" rel="stylesheet" />
 </head>
  <body suppressHydrationWarning className="font-sans text-[var(--terminal-ink)] antialiased pixel-shell">
 <Providers>
 {children}
 </Providers>
 </body>
 </html>
 );
}
