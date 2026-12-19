'use client';

import React, { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Sidebar } from '@/components/Sidebar';
import { Header } from '@/components/Header';
import { MobileNav } from '@/components/MobileNav';
import { SidePanel } from '@/components/SidePanel';
import { OnboardingModal } from '@/components/OnboardingModal';
import { ScanModal } from '@/components/ScanModal';
import { NotificationModal } from '@/components/NotificationModal';
import { WatchPartyPanel } from '@/components/WatchPartyPanel';
import { fetchGalleryBatch, mergeUnique, type GalleryImage } from '@/lib/imageSources';
import { Images, Sparkles, X, Download, ExternalLink, RefreshCw, AlertTriangle, House, ChevronUp } from 'lucide-react';

/* Ảnh có chuỗi URL dự phòng khi lỗi */
const SlideImage = ({ img, eager }: { img: GalleryImage; eager?: boolean }) => {
  const srcs = [img.full, img.fullAlt, img.thumb].filter(Boolean) as string[];
  const [srcIdx, setSrcIdx] = useState(0);
  return (
    <img
      key={srcs[srcIdx]}
      src={srcs[srcIdx]}
      alt={`Ảnh anime từ ${img.source}`}
      loading={eager ? 'eager' : 'lazy'}
      className="absolute inset-0 w-full h-full object-contain"
      onError={() => { if (srcIdx < srcs.length - 1) setSrcIdx(i => i + 1); }}
    />
  );
};

const ImagesContent = () => {
  const [images, setImages] = useState<GalleryImage[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [failed, setFailed] = useState(false);
  const [viewerOpen, setViewerOpen] = useState(false);
  const [viewerIdx, setViewerIdx] = useState(0);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const slideRefs = useRef<(HTMLDivElement | null)[]>([]);
  const busyMoreRef = useRef(false);

  const load = useCallback(async (append: boolean) => {
    if (append) {
      if (busyMoreRef.current) return;
      busyMoreRef.current = true;
      setLoadingMore(true);
    } else {
      setLoading(true);
      setFailed(false);
    }
    try {
      const batch = await fetchGalleryBatch();
      setImages(prev => (append ? mergeUnique(prev, batch) : mergeUnique([], batch)));
      if (!append && batch.length === 0) setFailed(true);
    } catch {
      if (!append) setFailed(true);
    } finally {
      setLoading(false);
      setLoadingMore(false);
      busyMoreRef.current = false;
    }
  }, []);

  useEffect(() => { load(false); }, [load]);

  /* Mở trình xem ảnh kiểu TikTok tại vị trí idx */
  const openViewer = (idx: number) => {
    setViewerIdx(idx);
    setViewerOpen(true);
  };

  /* Cuộn tới ảnh đang chọn khi mở + khóa cuộn nền */
  useEffect(() => {
    if (!viewerOpen) return;
    const sc = scrollerRef.current;
    const el = slideRefs.current[viewerIdx];
    if (sc && el) sc.scrollTop = el.offsetTop;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prevOverflow; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewerOpen]);

  /* Phím tắt: ESC đóng · ↑ ↓ chuyển ảnh */
  useEffect(() => {
    if (!viewerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setViewerOpen(false);
      if (e.key === 'ArrowDown' || e.key === 'PageDown') { e.preventDefault(); goTo(viewerIdx + 1); }
      if (e.key === 'ArrowUp' || e.key === 'PageUp') { e.preventDefault(); goTo(viewerIdx - 1); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewerOpen, viewerIdx, images.length]);

  const goTo = (i: number) => {
    const sc = scrollerRef.current;
    const clamped = Math.max(0, Math.min(i, images.length - 1));
    const el = slideRefs.current[clamped];
    if (sc && el) {
      sc.scrollTo({ top: el.offsetTop, behavior: 'smooth' });
      setViewerIdx(clamped);
    }
  };

  /* Theo dõi ảnh hiện tại khi lướt + tự tải thêm khi gần hết (kiểu feed vô tận) */
  const handleScroll = () => {
    const sc = scrollerRef.current;
    if (!sc) return;
    const top = sc.scrollTop;
    let best = 0;
    let bestDist = Infinity;
    slideRefs.current.forEach((el, i) => {
      if (!el) return;
      const d = Math.abs(el.offsetTop - top);
      if (d < bestDist) { bestDist = d; best = i; }
    });
    setViewerIdx(best);
    if (best >= images.length - 3 && images.length > 0) load(true);
  };

  return (
    <>
      {/* Đầu mục */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="pixel-title text-[1.9rem] md:text-[2.5rem] leading-none flex items-center gap-3">
            <span className="w-3 h-3 rounded-[5px] bg-[#c6f432] shadow-[0_0_14px_rgba(198,244,50,0.7)] inline-block"></span>
            Thư viện ảnh
          </h1>
          <p className="text-[0.92rem] text-[var(--terminal-ink-muted)] font-semibold mt-2">
            Ảnh anime từ Nekosia · waifu.best · Nekos API · nekos.moe — chỉ nội dung SFW
          </p>
        </div>
        <button
          onClick={() => load(true)}
          disabled={loadingMore}
          className="inline-flex items-center gap-2.5 bg-[#c6f432] text-[#111211] font-bold text-[0.95rem] pl-6 pr-2 py-2 rounded-full shadow-[0_14px_32px_rgba(198,244,50,0.35)] hover:-translate-y-0.5 hover:brightness-105 transition-all cursor-pointer disabled:opacity-60"
        >
          {loadingMore ? 'Đang tải...' : 'Tải thêm ảnh'}
          <span className="w-10 h-10 rounded-full bg-[#111211] text-white flex items-center justify-center">
            <Sparkles size={17} />
          </span>
        </button>
      </div>

      {/* Thống kê nhanh */}
      {!loading && !failed && images.length > 0 && (
        <div className="flex items-center gap-2.5 flex-wrap">
          <span className="text-[0.78rem] font-bold bg-[var(--terminal-panel)] border border-[var(--terminal-border)] text-[var(--terminal-ink)] px-4 py-2 rounded-full">
            {images.length} ảnh
          </span>
          {['Nekosia', 'waifu.best', 'Nekos API', 'nekos.moe'].map(s => (
            <span key={s} className="text-[0.72rem] font-semibold text-[var(--terminal-ink-muted)] border border-[var(--terminal-border)] px-3.5 py-2 rounded-full">
              {s}
            </span>
          ))}
          <span className="text-[0.72rem] font-semibold text-[var(--terminal-ink-muted)] border border-[var(--terminal-border)] px-3.5 py-2 rounded-full">
            Bấm ảnh để lướt như TikTok
          </span>
        </div>
      )}

      {/* Lưới ảnh */}
      {loading ? (
        <div className="columns-2 md:columns-3 xl:columns-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="break-inside-avoid mb-4 rounded-[20px] border border-[var(--terminal-border)] bg-[var(--terminal-panel-2)] animate-pulse" style={{ height: 220 + (i % 3) * 90 }}></div>
          ))}
        </div>
      ) : failed ? (
        <div className="flex flex-col items-center justify-center gap-4 py-24 rounded-[24px] border border-dashed border-[var(--terminal-border-strong)] bg-[var(--terminal-panel)]">
          <AlertTriangle size={40} className="text-[var(--terminal-ink-muted)]" />
          <p className="text-[var(--terminal-ink-muted)] font-semibold">Không tải được ảnh — kiểm tra kết nối mạng rồi thử lại.</p>
          <button
            onClick={() => load(false)}
            className="inline-flex items-center gap-2 bg-[#c6f432] text-[#111211] font-bold px-6 py-3 rounded-full hover:-translate-y-0.5 transition-all"
          >
            <RefreshCw size={17} /> Thử lại
          </button>
        </div>
      ) : (
        <div className="columns-2 md:columns-3 xl:columns-4 gap-4">
          {images.map((img, idx) => (
            <button
              key={img.id}
              onClick={() => openViewer(idx)}
              className="break-inside-avoid mb-4 w-full text-left rounded-[20px] overflow-hidden border border-[var(--terminal-border)] bg-[var(--terminal-panel)] shadow-[0_8px_24px_rgba(0,0,0,0.08)] transition-transform duration-300 hover:-translate-y-1.5 hover:shadow-[0_18px_44px_rgba(0,0,0,0.14)] cursor-pointer group block"
            >
              <div className="relative overflow-hidden">
                <img
                  src={img.thumb}
                  alt={`Ảnh anime từ ${img.source}`}
                  loading={idx < 4 ? 'eager' : 'lazy'}
                  className="w-full h-auto block transition-transform duration-500 group-hover:scale-[1.04]"
                  onError={(e) => {
                    const el = e.currentTarget;
                    if (img.fullAlt && !el.dataset.fallback) { el.dataset.fallback = '1'; el.src = img.full; }
                  }}
                />
                <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/70 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end justify-between gap-2">
                  <span className="text-[0.72rem] font-bold text-white/90 truncate">{img.artist || 'Không rõ tác giả'}</span>
                  <span className="text-[0.66rem] font-bold text-[#111211] bg-[#c6f432] px-2.5 py-1 rounded-full whitespace-nowrap">{img.source}</span>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Nút tải thêm cuối lưới */}
      {!loading && !failed && images.length > 0 && (
        <div className="flex justify-center">
          <button
            onClick={() => load(true)}
            disabled={loadingMore}
            className="inline-flex items-center gap-2.5 bg-[var(--terminal-panel)] border border-[var(--terminal-border-strong)] text-[var(--terminal-ink)] font-bold px-7 py-3.5 rounded-full shadow-[0_10px_28px_rgba(0,0,0,0.10)] hover:-translate-y-0.5 hover:bg-[#c6f432] hover:text-[#111211] transition-all cursor-pointer disabled:opacity-60"
          >
            <Images size={18} /> {loadingMore ? 'Đang tải...' : 'Xem thêm ảnh'}
          </button>
        </div>
      )}

      {/* Trình xem ảnh kiểu TikTok — lướt dọc để chuyển ảnh */}
      {viewerOpen && images.length > 0 && (
        <div className="fixed inset-0 z-[3000] bg-[#0b0b0b]">
          {/* Điều khiển cố định */}
          <Link
            href="/"
            className="absolute top-4 left-4 z-20 inline-flex items-center gap-2 bg-white/10 backdrop-blur-md text-white border border-white/15 font-bold text-[0.85rem] pl-4 pr-5 py-2.5 rounded-full shadow-[0_10px_28px_rgba(0,0,0,0.35)] hover:-translate-y-0.5 hover:bg-white/15 transition-all"
          >
            <House size={16} /> Về trang chủ
          </Link>
          <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20 text-[0.78rem] font-bold text-white/85 bg-white/10 backdrop-blur-md border border-white/15 px-4 py-2 rounded-full">
            {viewerIdx + 1} / {images.length}
          </div>
          <button
            onClick={() => setViewerOpen(false)}
            className="absolute top-4 right-4 z-20 w-10 h-10 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-white flex items-center justify-center hover:-translate-y-0.5 hover:bg-white/15 transition-all"
            aria-label="Đóng"
          >
            <X size={18} />
          </button>

          {/* Dòng ảnh lướt dọc — snap từng ảnh */}
          <div
            ref={scrollerRef}
            onScroll={handleScroll}
            className="w-full h-full overflow-y-auto snap-y snap-mandatory"
          >
            {images.map((img, i) => (
              <div
                key={img.id}
                ref={(el) => { slideRefs.current[i] = el; }}
                className="w-full h-full snap-start flex pb-4 last:pb-0"
              >
                {/* Khung ảnh — trên bo tròn, dưới vuông */}
                <div className="relative w-full h-full rounded-t-[32px] overflow-hidden flex flex-col bg-[var(--terminal-panel)] shadow-[0_-10px_50px_rgba(0,0,0,0.45)]">
                  {/* Phần trên bo tròn — ảnh */}
                  <div className="relative flex-1 min-h-0 bg-[#101010]">
                    <SlideImage img={img} eager={i < 2} />
                    {i === 0 && (
                      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 text-white/50 text-[0.72rem] font-semibold pointer-events-none">
                        <ChevronUp size={14} /> Lướt lên để xem ảnh tiếp theo
                      </div>
                    )}
                  </div>

                  {/* Phần dưới vuông — thông tin + nút tải */}
                  <div className="shrink-0 border-t border-[var(--terminal-border-strong)] bg-[var(--terminal-panel)] px-6 py-5">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="text-[0.72rem] font-bold text-[#111211] bg-[#c6f432] px-3 py-1 rounded-full">{img.source}</span>
                      <span className="text-[0.95rem] font-bold text-[var(--terminal-ink)] truncate">{img.artist || 'Không rõ tác giả'}</span>
                    </div>
                    {img.tags && img.tags.length > 0 && (
                      <div className="flex items-center gap-1.5 flex-wrap mt-3">
                        {img.tags.slice(0, 6).map(t => (
                          <span key={t} className="text-[0.68rem] font-semibold text-[var(--terminal-ink-muted)] border border-[var(--terminal-border)] px-2.5 py-1 rounded-full">{t}</span>
                        ))}
                      </div>
                    )}
                    <div className="flex items-center gap-2.5 mt-4">
                      <a
                        href={[img.full, img.fullAlt, img.thumb].filter(Boolean)[0]}
                        download
                        target="_blank"
                        rel="noreferrer"
                        className="flex-1 inline-flex items-center justify-center gap-2 bg-[#c6f432] text-[#111211] font-bold text-[0.92rem] py-3.5 rounded-full hover:-translate-y-0.5 transition-all shadow-[0_14px_32px_rgba(198,244,50,0.3)]"
                      >
                        <Download size={17} /> Tải ảnh
                      </a>
                      {img.href && (
                        <a
                          href={img.href}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center justify-center gap-2 border border-[var(--terminal-border-strong)] text-[var(--terminal-ink)] font-bold text-[0.92rem] px-6 py-3.5 rounded-full hover:bg-[var(--terminal-panel-2)] transition-all"
                        >
                          <ExternalLink size={17} /> Nguồn
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
};

const ImagesShell = () => {
  return (
    <div className="min-h-screen w-full flex opacity-100 transition-opacity duration-500 bg-[var(--terminal-bg-2)] text-[var(--terminal-ink)] font-sans">
      <Sidebar />
      <main className="ml-[100px] max-lg:ml-0 flex-1 flex flex-col min-h-screen relative w-[calc(100%-100px)] max-lg:w-full max-lg:pb-[90px]">
        <Header />
        <div className="pt-[100px] px-10 pb-[60px] max-w-[1600px] mx-auto flex flex-col gap-8 w-full max-md:pt-[86px] max-md:px-4 max-md:pb-[80px] max-md:gap-6">
          <ImagesContent />
        </div>
      </main>
      <MobileNav />
      <SidePanel />
      <WatchPartyPanel />
      <OnboardingModal />
      <ScanModal />
      <NotificationModal />
    </div>
  );
};

export default function ImagesPage() {
  return (
    <Suspense fallback={<div className="min-h-screen w-full bg-[var(--terminal-bg)]"></div>}>
      <ImagesShell />
    </Suspense>
  );
}
