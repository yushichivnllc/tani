import type {Metadata} from 'next';
import './globals.css';
import { Providers } from '@/components/Providers';

export const metadata: Metadata = {
 title: 'T-ANIME | Xem phim online miễn phí · KKPhim',
  description: 'Xem phim, anime, chiếu rạp trực tuyến miễn phí — Nguồn dữ liệu KKPhim (kkphim.com), phát HLS mượt, không quảng cáo.',
};

export default function RootLayout({children}: {children: React.ReactNode}) {
 return (
 <html lang="vi" suppressHydrationWarning style={{ '--font-sans': '"Inter", "Segoe UI", sans-serif', '--font-mono': '"Manrope", "Segoe UI", sans-serif' } as React.CSSProperties}>
 <head>
 <script dangerouslySetInnerHTML={{ __html: `(function(){try{if(localStorage.getItem('tanime_theme')==='dark')document.documentElement.setAttribute('data-theme','dark');}catch(e){}})();` }} />
 <link rel="preconnect" href="https://fonts.googleapis.com" />
 <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
 <link href="https://fonts.googleapis.com/css2?family=Manrope:wght@300;400;500;600;700;800&family=Inter:wght@300;400;500;600;700;800&display=swap" rel="stylesheet" />
 </head>
  <body suppressHydrationWarning className="font-sans text-[var(--terminal-ink)] antialiased">
 <Providers>
 {children}
 </Providers>
 </body>
 </html>
 );
}
