'use client';

import React from 'react';
import { Play, ChevronRight } from 'lucide-react';
import { useAppContext } from '@/lib/store';
import { resolveImage, FALLBACK_POSTER, onImgError } from '@/lib/api';

export const ContinueWatching = () => {
  const { history, setCurrentMovieSlug } = useAppContext();

  if (!history || history.length === 0) return null;

  // Filter out completed items and show up to 5 recent items
  const recentHistory = history.filter(item => (item.progress || 0) < 100).slice(0, 5);
  if (recentHistory.length === 0) return null;

  return (
    <section className="w-full">
      {/* tiêu đề thoáng, ít chữ */}
      <div className="flex items-end justify-between mb-4 px-1">
        <div>
          <h2 className="pixel-title text-[1.55rem] md:text-[1.85rem] leading-none">Xem tiếp</h2>
          <p className="text-[0.85rem] text-[var(--terminal-ink-muted)] font-semibold mt-1">Tiếp tục từ nơi bạn dừng lại</p>
        </div>
        <button className="pixel-badge pixel-badge-dark text-[0.75rem] cursor-pointer">
          Xem tất cả <ChevronRight size={13} />
        </button>
      </div>

      <div className="flex gap-5 overflow-x-auto pb-4 pt-1 snap-x snap-mandatory scrollbar-none scroll-smooth px-1">
        {recentHistory.map((item, idx) => (
          <div
            key={`${item.slug}-${idx}`}
            className="movie-card snap-start shrink-0 w-[268px] md:w-[320px] flex flex-col group"
            onClick={() => {
              setCurrentMovieSlug(item.slug);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          >
            <div className="relative w-full aspect-[16/9] overflow-hidden">
              <img
                src={item.snapshot || resolveImage(item.thumb_url) || FALLBACK_POSTER}
                alt={item.name}
                className="w-full h-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
                onError={(e) => {
                  const img = e.currentTarget;
                  if (!img.dataset.fallback && item.thumb_url && img.src !== resolveImage(item.thumb_url)) {
                    img.dataset.fallback = '1';
                    img.src = resolveImage(item.thumb_url) || FALLBACK_POSTER;
                  } else {
                    onImgError(e);
                  }
                }}
              />

              {/* lớp phủ tối nhẹ khi hover + nút play tròn */}
              <div className="absolute inset-0 bg-[#17253f]/20 opacity-0 transition-opacity duration-300 group-hover:opacity-100 z-10 pointer-events-none"></div>
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[20] opacity-0 group-hover:opacity-100 transition-all duration-300 scale-75 group-hover:scale-100 pointer-events-none">
                <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-[0_12px_28px_rgba(23,24,28,0.3)]">
                  <Play size={19} className="fill-[#3b7bf0] text-[#3b7bf0] ml-0.5" />
                </div>
              </div>

              {/* chip tập phim — chỉ 1 chip cho gọn */}
              <span className="absolute top-3 left-3 sticker text-[0.72rem] font-extrabold px-2.5 py-1 z-[15]">
                Tập {item.epName}
              </span>

              {/* thanh tiến độ */}
              <div className="absolute bottom-0 left-0 w-full h-[5px] bg-white/40 z-20">
                <div
                  className="h-full bg-[#3b7bf0] rounded-r-full"
                  style={{ width: `${item.progress || 0}%` }}
                ></div>
              </div>
            </div>

            <div className="w-full px-4 py-3.5 flex flex-col">
              <div className="text-[1.02rem] font-extrabold text-[var(--terminal-ink)] leading-snug line-clamp-1">
                {item.name}
              </div>
              <div className="text-[0.8rem] text-[var(--terminal-ink-muted)] font-semibold mt-1">
                Đã xem {item.progress ? `${Math.round(item.progress)}%` : '0%'}
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};
