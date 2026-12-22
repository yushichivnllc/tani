'use client';

import React from 'react';
import { Play, ChevronRight } from 'lucide-react';
import { useAppContext } from '@/lib/store';
import { resolveImage, FALLBACK_POSTER, onImgError } from '@/lib/api';

export const ContinueWatching = () => {
  const { history, setCurrentMovieSlug, openSidePanel } = useAppContext();

  if (!history || history.length === 0) return null;

  // Filter out completed items and show up to 5 recent items
  const recentHistory = history.filter(item => (item.progress || 0) < 100).slice(0, 5);
  if (recentHistory.length === 0) return null;

  return (
    <section className="w-full">
      {/* đầu mục thoáng */}
      <div className="flex items-end justify-between mb-4 px-1">
        <div>
          <h2 className="pixel-title text-[1.55rem] md:text-[1.9rem] leading-none flex items-center gap-2.5"><span className="w-2.5 h-2.5 rounded-[4px] bg-[var(--terminal-accent)] shadow-[0_0_12px_rgba(var(--terminal-accent-rgb),0.7)] inline-block"></span>Xem tiếp</h2>
          <p className="text-[0.88rem] text-[var(--terminal-ink-muted)] font-semibold mt-1.5">Tiếp tục từ nơi bạn dừng lại</p>
        </div>
        <button type="button" onClick={() => openSidePanel('history')} className="pixel-badge text-[0.78rem] cursor-pointer">
          Xem tất cả <ChevronRight size={13} />
        </button>
      </div>

      {/* danh sách hàng — hàng trắng bo tròn */}
      <div className="flex flex-col gap-3">
        {recentHistory.map((item, idx) => (
          <button type="button"
            key={`${item.slug}-${idx}`}
            className="group w-full text-left flex items-center gap-4 bg-[var(--terminal-panel)] border border-[var(--terminal-border)] rounded-[18px] p-3 pr-5 shadow-[0_10px_28px_rgba(0,0,0,0.10)] cursor-pointer transition-transform duration-300 hover:-translate-y-0.5 hover:shadow-[0_16px_38px_rgba(0,0,0,0.16)]"
            onClick={() => {
              setCurrentMovieSlug(item.slug);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          >
            {/* ảnh thumb */}
            <div className="relative w-[88px] sm:w-[128px] shrink-0 aspect-[16/10] overflow-hidden rounded-[13px]">
              <img
                src={item.snapshot || resolveImage(item.thumb_url) || FALLBACK_POSTER}
                alt={item.name}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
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
              <div className="absolute inset-0 bg-[#111211]/25 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
                <div className="w-9 h-9 bg-white rounded-full flex items-center justify-center shadow-[0_8px_18px_rgba(0,0,0,0.3)]">
                  <Play size={14} className="fill-[#111211] text-[var(--terminal-ink)] ml-0.5" />
                </div>
              </div>
            </div>

            {/* thông tin */}
            <div className="flex-1 min-w-0">
              <div className="text-[1.02rem] font-extrabold text-[var(--terminal-ink)] leading-snug line-clamp-1">
                {item.name}
              </div>
              <div className="flex items-center gap-2 mt-1.5">
                <span className="text-[0.72rem] font-bold text-white bg-[#171716] px-2.5 py-0.5 rounded-full">
                  Tập {item.epName}
                </span>
                <span className="text-[0.78rem] font-semibold text-[var(--terminal-ink-muted)]">
                  Đã xem {item.progress ? `${Math.round(item.progress)}%` : '0%'}
                </span>
              </div>
              {/* thanh tiến độ */}
              <div className="mt-2.5 h-[6px] w-full max-w-[280px] bg-[var(--terminal-panel-2)] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[var(--terminal-accent)] rounded-full"
                  style={{ width: `${item.progress || 0}%` }}
                ></div>
              </div>
            </div>

            <ChevronRight size={18} className="text-[var(--terminal-ink-faint)] shrink-0 transition-transform group-hover:translate-x-0.5" />
          </button>
        ))}
      </div>
    </section>
  );
};
