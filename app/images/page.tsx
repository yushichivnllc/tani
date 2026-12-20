'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Sidebar } from '@/components/Sidebar';
import { Header } from '@/components/Header';
import { BottomNav } from '@/components/BottomNav';
import { SidePanel } from '@/components/SidePanel';
import { OnboardingModal } from '@/components/OnboardingModal';
import { ScanModal } from '@/components/ScanModal';
import { NotificationModal } from '@/components/NotificationModal';
import { WatchPartyPanel } from '@/components/WatchPartyPanel';
import { fetchGalleryBatch, mergeUnique, type GalleryImage } from '@/lib/imageSources';
import { Images, Sparkles, X, Download, ExternalLink, RefreshCw, AlertTriangle, House, ChevronUp } from 'lucide-react';

const SOURCES = ['Nekosia', 'waifu.best', 'Nekos API', 'nekos.moe'] as const;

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
  const [sourceFilter, setSourceFilter] = useState<string>('all');
  const [viewerOpen, setViewerOpen] = useState(false);
  const [viewerIdx, setViewerIdx] = useState(0);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const slideRefs = useRef<(HTMLDivElement | null)[]>([]);
  const busyMoreRef = useRef(false);

  const visible = useMemo(
    () => (sourceFilter === 'all' ? images : images.filter(i => i.source === sourceFilter)),
    [images, sourceFilter]
  );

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
  }, [viewerOpen, viewerIdx, visible.length]);

  const goTo = (i: number) => {
    const sc = scrollerRef.current;
    const clamped = Math.max(0, Math.min(i, visible.length - 1));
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
    if (best >= visible.length - 3 && visible.length > 0) load(true);
  };

  return (
    <>
      {/* Hero tối — đầu mục trang */}
      <div className="relative overflow-hidden rounded-[28px] bg-[#171716] border border-white/10 px-7 py-8 md:px-10 md:py-10 shadow-[0_24px_60px_rgba(0,0,0,0.22)]">
        {/* trang trí lime tối giản */}
        <div className="absolute right-[-50px] top-[-50px] w-[230px] h-[230px] rounded-full border-[3px] border-[var(--terminal-accent)]/25"></div>
        <div className="absolute right-[58px] top-[50px] w-2.5 h-2.5 rounded-full bg-[var(--terminal-accent)] shadow-[0_0_18px_rgba(var(--terminal-accent-rgb),0.8)]"></div>

        <div className="relative z-10 flex flex-col md:flex-row md:items-end justify-between gap-7">
          <div className="max-w-[580px]">
            <span className="inline-flex items-center gap-1.5 border border-white/25 text-white/75 text-[0.72rem] font-medium px-3.5 py-1.5 rounded-full tracking-wide">
              Ảnh anime · SFW
            </span>
            <h1 className="text-white pixel-title text-[2.1rem] md:text-[2.9rem] leading-[1.05] mt-4">
              Thư viện ảnh
            </h1>
            <p className="text-white/55 text-[0.95rem] md:text-[1.02rem] mt-3 leading-relaxed max-w-[440px]">
              Tuyển chọn từ Nekosia, waifu.best, Nekos API và nekos.moe — bấm một bức và lướt như TikTok.
            </p>
          </div>

          <button
            onClick={() => load(true)}
            disabled={loadingMore}
            className="inline-flex items-center gap-3 bg-[var(--terminal-accent)] text-[var(--terminal-accent-contrast)] font-bold text-[1.02rem] pl-7 pr-2 py-2 rounded-full shadow-[0_16px_36px_rgba(var(--terminal-accent-rgb),0.35)] hover:-translate-y-0.5 hover:brightness-105 transition-all cursor-pointer disabled:opacity-60 shrink-0"
          >
            {loadingMore ? 'Đang tải...' : 'Tải thêm ảnh'}
            <span className="w-11 h-11 rounded-full bg-[#111211] text-white flex items-center justify-center">
              <Sparkles size={18} />
            </span>
          </button>
        </div>

        {/* dải thống kê */}
        <div className="relative z-10 flex items-center gap-2.5 flex-wrap mt-7">
          <span className="bg-[var(--terminal-accent)] text-[var(--terminal-accent-contrast)] text-[0.72rem] font-bold px-3.5 py-1.5 rounded-full">
            {loading ? '...' : `${visible.length} ảnh`}
          </span>
          {SOURCES.map(s => (
            <span key={s} className="border border-white/15 text-white/60 text-[0.72rem] font-medium px-3.5 py-1.5 rounded-full">
              {s}
            </span>
          ))}
        </div>
      </div>

      {/* Bộ lọc nguồn */}
      <div className="flex items-center gap-2.5 flex-wrap">
        <button
          onClick={() => setSourceFilter('all')}
          className={`px-5 py-2.5 rounded-full text-[0.82rem] font-bold transition-all cursor-pointer ${
            sourceFilter === 'all'
              ? 'bg-[var(--terminal-accent)] text-[var(--terminal-accent-contrast)] shadow-[0_10px_24px_rgba(var(--terminal-accent-rgb),0.35)]'
              : 'bg-[var(--terminal-panel)] border border-[var(--terminal-border)] text-[var(--terminal-ink-muted)] hover:text-[var(--terminal-ink)] hover:-translate-y-0.5'
          }`}
        >
          Tất cả
        </button>
        {SOURCES.map(s => (
          <button
            key={s}
            onClick={() => setSourceFilter(s)}
            className={`px-5 py-2.5 rounded-full text-[0.82rem] font-bold transition-all cursor-pointer ${
              sourceFilter === s
                ? 'bg-[var(--terminal-accent)] text-[var(--terminal-accent-contrast)] shadow-[0_10px_24px_rgba(var(--terminal-accent-rgb),0.35)]'
                : 'bg-[var(--terminal-panel)] border border-[var(--terminal-border)] text-[var(--terminal-ink-muted)] hover:text-[var(--terminal-ink)] hover:-translate-y-0.5'
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      {/* Lưới ảnh */}
      {loading ? (
        <div className="columns-2 md:columns-3 xl:columns-4 gap-5">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="break-inside-avoid mb-5 rounded-[24px] border border-[var(--terminal-border)] bg-[var(--terminal-panel-2)] animate-pulse" style={{ height: 230 + (i % 3) * 100 }}></div>
          ))}
        </div>
      ) : failed ? (
        <div className="flex flex-col items-center justify-center gap-4 py-24 rounded-[28px] border border-dashed border-[var(--terminal-border-strong)] bg-[var(--terminal-panel)]">
          <div className="w-16 h-16 rounded-full bg-[var(--terminal-panel-2)] flex items-center justify-center">
            <AlertTriangle size={30} className="text-[var(--terminal-ink-muted)]" />
          </div>
          <p className="text-[var(--terminal-ink-muted)] font-semibold">Không tải được ảnh — kiểm tra kết nối mạng rồi thử lại.</p>
          <button
            onClick={() => load(false)}
            className="inline-flex items-center gap-2 bg-[var(--terminal-accent)] text-[var(--terminal-accent-contrast)] font-bold px-7 py-3 rounded-full hover:-translate-y-0.5 transition-all shadow-[0_14px_32px_rgba(var(--terminal-accent-rgb),0.3)]"
          >
            <RefreshCw size={17} /> Thử lại
          </button>
        </div>
      ) : visible.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 py-20 rounded-[28px] border border-dashed border-[var(--terminal-border-strong)] bg-[var(--terminal-panel)]">
          <Images size={34} className="text-[var(--terminal-ink-muted)]" />
          <p className="text-[var(--terminal-ink-muted)] font-semibold">Chưa có ảnh nào từ nguồn này — bấm “Tải thêm ảnh” nhé.</p>
        </div>
      ) : (
        <div className="columns-2 md:columns-3 xl:columns-4 gap-5">
          {visible.map((img, idx) => (
            <button
              key={img.id}
              onClick={() => openViewer(idx)}
              className="break-inside-avoid mb-5 w-full text-left rounded-[24px] overflow-hidden border border-[var(--terminal-border)] bg-[var(--terminal-panel)] shadow-[0_10px_28px_rgba(0,0,0,0.09)] transition-transform duration-300 hover:-translate-y-2 hover:shadow-[0_22px_52px_rgba(0,0,0,0.16)] cursor-pointer group block animate-in fade-in zoom-in duration-500"
              style={{ animationDelay: `${Math.min(idx, 12) * 55}ms` }}
            >
              <div
                className="relative overflow-hidden"
                style={img.color ? { background: `linear-gradient(180deg, ${img.color}26 0%, transparent 48%)` } : undefined}
              >
                <img
                  src={img.thumb}
                  alt={`Ảnh anime từ ${img.source}`}
                  loading={idx < 4 ? 'eager' : 'lazy'}
                  className="w-full h-auto block transition-transform duration-500 group-hover:scale-[1.05]"
                  onError={(e) => {
                    const el = e.currentTarget;
                    if (img.fullAlt && !el.dataset.fallback) { el.dataset.fallback = '1'; el.src = img.full; }
                  }}
                />
                <div className="absolute inset-x-0 bottom-0 p-3.5 bg-gradient-to-t from-black/80 via-black/25 to-transparent flex items-end justify-between gap-2">
                  <span className="text-[0.75rem] font-bold text-white/95 truncate">{img.artist || 'Không rõ tác giả'}</span>
                  <span className="text-[0.66rem] font-bold text-[var(--terminal-accent-contrast)] bg-[var(--terminal-accent)] px-2.5 py-1 rounded-full whitespace-nowrap shadow-[0_6px_16px_rgba(0,0,0,0.25)]">{img.source}</span>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Nút tải thêm cuối lưới */}
      {!loading && !failed && visible.length > 0 && (
        <div className="flex justify-center">
          <button
            onClick={() => load(true)}
            disabled={loadingMore}
            className="inline-flex items-center gap-2.5 bg-[var(--terminal-panel)] border border-[var(--terminal-border-strong)] text-[var(--terminal-ink)] font-bold px-8 py-4 rounded-full shadow-[0_12px_32px_rgba(0,0,0,0.10)] hover:-translate-y-0.5 hover:bg-[var(--terminal-accent)] hover:text-[var(--terminal-accent-contrast)] hover:border-[var(--terminal-accent)] transition-all cursor-pointer disabled:opacity-60"
          >
            <Images size={18} /> {loadingMore ? 'Đang tải...' : 'Xem thêm ảnh'}
          </button>
        </div>
      )}

      {/* Trình xem ảnh kiểu TikTok — lướt dọc để chuyển ảnh */}
      {viewerOpen && visible.length > 0 && (
        <div className="fixed inset-0 z-[3000] bg-[#0b0b0b]">
          {/* Điều khiển cố định */}
          <Link
            href="/"
            className="absolute top-4 left-4 z-20 inline-flex items-center gap-2 bg-white/10 backdrop-blur-md text-white border border-white/15 font-bold text-[0.85rem] pl-4 pr-5 py-2.5 rounded-full shadow-[0_10px_28px_rgba(0,0,0,0.35)] hover:-translate-y-0.5 hover:bg-white/15 transition-all"
          >
            <House size={16} /> Về trang chủ
          </Link>
          <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20 text-[0.78rem] font-bold text-white/85 bg-white/10 backdrop-blur-md border border-white/15 px-4 py-2 rounded-full">
            {viewerIdx + 1} / {visible.length}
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
            {visible.map((img, i) => (
              <div
                key={img.id}
                ref={(el) => { slideRefs.current[i] = el; }}
                className="w-full h-full snap-start flex pb-4 last:pb-0"
              >
                {/* Khung ảnh — trên bo tròn, dưới vuông */}
                <div className="relative w-full h-full rounded-t-[36px] overflow-hidden flex flex-col bg-[var(--terminal-panel)] shadow-[0_-10px_50px_rgba(0,0,0,0.45)]">
                  {/* Phần trên bo tròn — ảnh + ánh sáng theo màu chủ đạo */}
                  <div className="relative flex-1 min-h-0 bg-[#101010] overflow-hidden">
                    <div
                      className="absolute inset-0"
                      style={{ background: `radial-gradient(120% 85% at 50% 38%, ${img.color || '#2a2a28'}38 0%, transparent 62%)` }}
                    ></div>
                    <SlideImage img={img} eager={i < 2} />
                    {i === 0 && (
                      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-1.5 text-white/55 text-[0.74rem] font-semibold pointer-events-none bg-black/25 backdrop-blur-sm px-4 py-2 rounded-full">
                        <ChevronUp size={14} /> Lướt lên để xem ảnh tiếp theo
                      </div>
                    )}
                  </div>

                  {/* Phần dưới vuông — thông tin + nút tải */}
                  <div className="shrink-0 border-t border-[var(--terminal-border-strong)] bg-[var(--terminal-panel)] px-6 md:px-8 py-5">
                    <div className="flex items-center gap-3 flex-wrap">
                      <span className="text-[0.72rem] font-bold text-[var(--terminal-accent-contrast)] bg-[var(--terminal-accent)] px-3.5 py-1.5 rounded-full shadow-[0_8px_20px_rgba(var(--terminal-accent-rgb),0.28)]">{img.source}</span>
                      <span className="text-[1.02rem] font-extrabold text-[var(--terminal-ink)] truncate">{img.artist || 'Không rõ tác giả'}</span>
                      {img.color && (
                        <span className="inline-flex items-center gap-1.5 text-[0.72rem] font-semibold text-[var(--terminal-ink-muted)] border border-[var(--terminal-border)] px-3 py-1.5 rounded-full">
                          <span className="w-3 h-3 rounded-full border border-[var(--terminal-border)]" style={{ background: img.color }}></span>
                          {img.color.toUpperCase()}
                        </span>
                      )}
                    </div>
                    {img.tags && img.tags.length > 0 && (
                      <div className="flex items-center gap-1.5 flex-wrap mt-3">
                        {img.tags.slice(0, 6).map(t => (
                          <span key={t} className="text-[0.68rem] font-semibold text-[var(--terminal-ink-muted)] bg-[var(--terminal-panel-2)] border border-[var(--terminal-border)] px-3 py-1.5 rounded-full">#{t}</span>
                        ))}
                      </div>
                    )}
                    <div className="flex items-center gap-2.5 mt-4">
                      <a
                        href={[img.full, img.fullAlt, img.thumb].filter(Boolean)[0]}
                        download
                        target="_blank"
                        rel="noreferrer"
                        className="flex-1 inline-flex items-center justify-center gap-2 bg-[var(--terminal-accent)] text-[var(--terminal-accent-contrast)] font-bold text-[0.95rem] py-3.5 rounded-full hover:-translate-y-0.5 transition-all shadow-[0_14px_32px_rgba(var(--terminal-accent-rgb),0.3)]"
                      >
                        <Download size={18} /> Tải ảnh
                      </a>
                      {img.href && (
                        <a
                          href={img.href}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center justify-center gap-2 border border-[var(--terminal-border-strong)] text-[var(--terminal-ink)] font-bold text-[0.95rem] px-7 py-3.5 rounded-full hover:bg-[var(--terminal-panel-2)] hover:-translate-y-0.5 transition-all"
                        >
                          <ExternalLink size={18} /> Nguồn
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
      <BottomNav />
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
